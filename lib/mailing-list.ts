import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { getPool, insert, rows, transaction, type Connection } from '@/lib/mysql/pool'
import { protectMail, unprotectMail } from '@/lib/mysql/mail'
import {
  CONSENT_REVISION,
  CONSENT_TEXT,
  PARTICIPANT_LIMIT,
  studySeatLimit,
  validateStudyInfo,
  type IrbStudyInfo,
} from '@/lib/irb'
import { getStudyAvailability } from '@/lib/enrollment'
import { getCoursePackage } from '@/lib/courses/registry'
import {
  LEARNLAB_RESEARCH_PORTAL_URL,
  MAILING_LIST_SIGNUP_COPY,
  composeCourseAnnouncementEmail,
  normalizeSubscriberEmail,
  type ComposedCourseAnnouncement,
} from './mailing-list-copy'

function sha256Hex(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex')
}

function resolvePublicPortalUrl(): string {
  const configured = process.env.BETTER_AUTH_URL?.trim()
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH?.trim() ?? ''
  if (configured) {
    try {
      const u = new URL(configured)
      const cleanPath = u.pathname.replace(/\/+$/, '')
      const fullPath =
        basePath && !cleanPath.endsWith(basePath) ? `${cleanPath}${basePath}` : cleanPath
      return `${u.origin}${fullPath}`
    } catch {
      // Fallback below
    }
  }
  return LEARNLAB_RESEARCH_PORTAL_URL
}

export function buildUnsubscribeUrl(rawToken: string): string {
  const portal = resolvePublicPortalUrl().replace(/\/+$/, '')
  return `${portal}/mailing-list/unsubscribe?token=${encodeURIComponent(rawToken)}`
}

export class MailingListError extends Error {
  status: number
  code?: string
  constructor(message: string, status = 400, code?: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

export async function subscribeToCourseMailingList(rawEmail: unknown): Promise<{
  ok: true
  message: string
}> {
  const normalized = normalizeSubscriberEmail(rawEmail)
  if (!normalized) {
    throw new MailingListError('Please enter a valid email address.', 400, 'invalid_email')
  }

  const emailHash = sha256Hex(`learnlab-course-list:${normalized}`)
  const newToken = randomBytes(24).toString('base64url')
  const tokenHash = sha256Hex(`learnlab-unsub-token:${newToken}`)

  await transaction(async db => {
    const [clockRow] = await rows(db, 'SELECT UTC_TIMESTAMP(6) AS now')
    const nowIso = String(clockRow?.now ?? new Date().toISOString())

    const [existing] = await rows(
      db,
      'SELECT id, status FROM course_mailing_list_subscribers WHERE email_sha256=? FOR UPDATE',
      [emailHash]
    )

    if (existing) {
      if (String(existing.status) === 'subscribed') {
        // Already subscribed: keep existing token & timestamp idempotently without revealing membership
        return
      }
      await db.query(
        `UPDATE course_mailing_list_subscribers
         SET email_encrypted=?,
             unsubscribe_token_sha256=?,
             unsubscribe_token_encrypted=?,
             status='subscribed',
             subscribed_at=UTC_TIMESTAMP(6),
             unsubscribed_at=NULL,
             unsubscribe_source=NULL
         WHERE id=?`,
        [protectMail(normalized), tokenHash, protectMail(newToken), String(existing.id)]
      )
      return
    }

    await insert(db, 'course_mailing_list_subscribers', {
      id: randomUUID(),
      email_sha256: emailHash,
      email_encrypted: protectMail(normalized),
      unsubscribe_token_sha256: tokenHash,
      unsubscribe_token_encrypted: protectMail(newToken),
      status: 'subscribed',
      subscribed_at: nowIso,
      unsubscribed_at: null,
      unsubscribe_source: null,
    })
  })

  return {
    ok: true,
    message: MAILING_LIST_SIGNUP_COPY.successMessage,
  }
}

async function cancelPendingSubscriberOutboxInTx(db: Connection, subscriberId: string) {
  await db.query(
    `UPDATE course_mailing_list_outbox
     SET payload=NULL, canceled_at=UTC_TIMESTAMP(6)
     WHERE subscriber_id=? AND sent_at IS NULL AND canceled_at IS NULL`,
    [subscriberId]
  )
}

export async function verifyUnsubscribeTokenExists(rawToken: string): Promise<boolean> {
  const cleaned = rawToken.trim()
  if (!cleaned || cleaned.length > 128) return false
  const tokenHash = sha256Hex(`learnlab-unsub-token:${cleaned}`)
  const [row] = await rows(
    getPool(),
    'SELECT id, status FROM course_mailing_list_subscribers WHERE unsubscribe_token_sha256=? LIMIT 1',
    [tokenHash]
  )
  return Boolean(row)
}

export async function unsubscribeByCapabilityToken(rawToken: unknown): Promise<{
  unsubscribed: boolean
  message: string
}> {
  const cleaned = typeof rawToken === 'string' ? rawToken.trim() : ''
  if (!cleaned || cleaned.length > 128) {
    throw new MailingListError('Invalid or expired unsubscribe link.', 400, 'invalid_token')
  }
  const tokenHash = sha256Hex(`learnlab-unsub-token:${cleaned}`)

  const found = await transaction(async db => {
    const [sub] = await rows(
      db,
      'SELECT id, status FROM course_mailing_list_subscribers WHERE unsubscribe_token_sha256=? FOR UPDATE',
      [tokenHash]
    )
    if (!sub) return false
    const subscriberId = String(sub.id)
    if (String(sub.status) === 'subscribed') {
      await db.query(
        `UPDATE course_mailing_list_subscribers
         SET email_encrypted=NULL,
             unsubscribe_token_encrypted=NULL,
             status='unsubscribed',
             unsubscribed_at=UTC_TIMESTAMP(6),
             unsubscribe_source='link'
         WHERE id=?`,
        [subscriberId]
      )
    }
    await cancelPendingSubscriberOutboxInTx(db, subscriberId)
    return true
  })

  if (!found) {
    throw new MailingListError('Invalid or expired unsubscribe link.', 404, 'not_found')
  }

  return {
    unsubscribed: true,
    message: MAILING_LIST_SIGNUP_COPY.unsubscribedMessage,
  }
}

export async function unsubscribeByEmailManual(rawEmail: unknown): Promise<{
  found: boolean
  alreadyUnsubscribed: boolean
}> {
  const normalized = normalizeSubscriberEmail(rawEmail)
  if (!normalized) {
    throw new MailingListError('Enter a valid email address to unsubscribe.', 400, 'invalid_email')
  }
  const emailHash = sha256Hex(`learnlab-course-list:${normalized}`)

  return transaction(async db => {
    const [sub] = await rows(
      db,
      'SELECT id, status FROM course_mailing_list_subscribers WHERE email_sha256=? FOR UPDATE',
      [emailHash]
    )
    if (!sub) {
      return { found: false, alreadyUnsubscribed: false }
    }
    const subscriberId = String(sub.id)
    const wasUnsubscribed = String(sub.status) === 'unsubscribed'
    if (!wasUnsubscribed) {
      await db.query(
        `UPDATE course_mailing_list_subscribers
         SET email_encrypted=NULL,
             unsubscribe_token_encrypted=NULL,
             status='unsubscribed',
             unsubscribed_at=UTC_TIMESTAMP(6),
             unsubscribe_source='researcher_manual'
         WHERE id=?`,
        [subscriberId]
      )
    }
    await cancelPendingSubscriberOutboxInTx(db, subscriberId)
    return { found: true, alreadyUnsubscribed: wasUnsubscribed }
  })
}

export interface MailingListDashboardSummary {
  activeSubscriberCount: number
  unsubscribedCount: number
  pendingOutboxCount: number
  failedOutboxCount: number
  broadcastsByStudy: Record<
    string,
    {
      broadcastCount: number
      lastSentAt: string
      lastQueuedCount: number
    }
  >
}

export async function getMailingListDashboardSummary(
  allowedStudyIds: string[]
): Promise<MailingListDashboardSummary> {
  const pool = getPool()
  const [subCounts] = await rows(
    pool,
    `SELECT
       SUM(CASE WHEN status='subscribed' THEN 1 ELSE 0 END) AS active_n,
       SUM(CASE WHEN status='unsubscribed' THEN 1 ELSE 0 END) AS unsub_n
     FROM course_mailing_list_subscribers`
  )
  const [outboxRow] = await rows(
    pool,
    `SELECT
       SUM(CASE WHEN attempts < 8 THEN 1 ELSE 0 END) AS pending_n,
       SUM(CASE WHEN attempts >= 8 THEN 1 ELSE 0 END) AS failed_n
     FROM course_mailing_list_outbox
     WHERE sent_at IS NULL AND canceled_at IS NULL`
  )

  const broadcastsByStudy: MailingListDashboardSummary['broadcastsByStudy'] = {}
  if (allowedStudyIds.length > 0) {
    const placeholders = allowedStudyIds.map(() => '?').join(',')
    const bRows = await rows(
      pool,
      `SELECT study_id, queued_count, created_at
       FROM course_mailing_list_broadcasts
       WHERE study_id IN (${placeholders})
       ORDER BY created_at ASC`,
      allowedStudyIds
    )
    for (const r of bRows) {
      const sid = String(r.study_id)
      const prev = broadcastsByStudy[sid]
      broadcastsByStudy[sid] = {
        broadcastCount: (prev?.broadcastCount ?? 0) + 1,
        lastSentAt: String(r.created_at),
        lastQueuedCount: Number(r.queued_count ?? 0),
      }
    }
  }

  return {
    activeSubscriberCount: Number(subCounts?.active_n ?? 0),
    unsubscribedCount: Number(subCounts?.unsub_n ?? 0),
    pendingOutboxCount: Number(outboxRow?.pending_n ?? 0),
    failedOutboxCount: Number(outboxRow?.failed_n ?? 0),
    broadcastsByStudy,
  }
}

export interface StudyAnnouncementPreviewPayload {
  studyId: string
  studyTitle: string
  learningTopic: string
  canAnnounce: boolean
  ineligibleReason: string | null
  seatLimit: number
  remainingSeats: number
  activeSubscriberCount: number
  previousBroadcastCount: number
  lastBroadcastAt: string | null
  preview: ComposedCourseAnnouncement
}

async function buildValidatedStudyAnnouncementContext(db: Connection, studyId: string) {
  const [study] = await rows(db, 'SELECT * FROM studies WHERE id=?', [studyId])
  if (!study) {
    throw new MailingListError('Study not found.', 404, 'not_found')
  }

  const conditions = await rows(
    db,
    'SELECT id, max_enrollments, delivery_mode, course_package_id FROM conditions WHERE study_id=?',
    [studyId]
  )
  const [ledgerCount] = await rows(
    db,
    'SELECT COUNT(*) AS n FROM irb_consent_ledger WHERE study_id=?',
    [studyId]
  )
  const [protocolCap] = await rows(
    db,
    'SELECT consented_count FROM protocol_capacity WHERE id=1'
  )

  const consentedInStudy = Number(ledgerCount?.n ?? 0)
  const totalProtocolConsented = Number(protocolCap?.consented_count ?? 0)
  const remainingProtocolSeats = Math.max(0, PARTICIPANT_LIMIT - totalProtocolConsented)

  let seatLimit = Number(study.target_per_condition ?? 500) * Math.max(1, conditions.length)
  let seatConfigValid = false
  try {
    seatLimit = studySeatLimit(
      conditions as { max_enrollments: number | null }[],
      Number(study.target_per_condition)
    )
    seatConfigValid = true
  } catch {
    seatConfigValid = false
  }

  const remainingSeats = Math.max(0, Math.min(seatLimit - consentedInStudy, remainingProtocolSeats))
  const availability = getStudyAvailability(
    {
      status: study.status as 'draft' | 'active' | 'paused' | 'closed',
      enrollment_opens_at: study.enrollment_opens_at ? String(study.enrollment_opens_at) : null,
      enrollment_closes_at: study.enrollment_closes_at ? String(study.enrollment_closes_at) : null,
    },
    remainingSeats <= 0
  )

  const irbValid =
    study.consent_version === CONSENT_REVISION &&
    study.consent_text === CONSENT_TEXT &&
    validateStudyInfo(study as IrbStudyInfo) &&
    seatConfigValid &&
    seatLimit <= remainingProtocolSeats + consentedInStudy

  let ineligibleReason: string | null = null
  if (study.status !== 'active') {
    ineligibleReason = 'Launch the study so its status is Active before sending a mailing list announcement.'
  } else if (!availability.canEnroll) {
    ineligibleReason = availability.reason
  } else if (!irbValid) {
    ineligibleReason = 'Current approved IRB v1.3 consent and valid condition seat limits are required.'
  }

  const isNativeCourse =
    conditions.length > 0 && conditions.every(c => String(c.delivery_mode) === 'native_course')
  const firstPkgId = conditions.find(c => c.course_package_id)?.course_package_id
  const pkg = firstPkgId ? getCoursePackage(String(firstPkgId)) : null

  const postTestForms = pkg?.quizForms ?? []
  const firstPostForm = postTestForms[0]
  const postTestQuestionCount = firstPostForm ? firstPostForm.activityIds.length : null
  const hasOpenEndedPostTestItems = Boolean(
    pkg &&
      postTestForms.some(f =>
        f.activityIds.some(aid => pkg.activities[aid]?.subtype === 'oli_short_answer')
      )
  )

  const [subCountRow] = await rows(
    db,
    "SELECT COUNT(*) AS n FROM course_mailing_list_subscribers WHERE status='subscribed'"
  )
  const activeSubscriberCount = Number(subCountRow?.n ?? 0)

  const prevBroadcasts = await rows(
    db,
    'SELECT id, created_at FROM course_mailing_list_broadcasts WHERE study_id=? ORDER BY created_at DESC',
    [studyId]
  )

  const portalUrl = resolvePublicPortalUrl()
  const preview = composeCourseAnnouncementEmail({
    learningTopic: String(study.learning_topic || study.title),
    description: study.description ? String(study.description) : null,
    seatLimit,
    hasBackgroundCheck: Boolean(study.has_background_check),
    isNativeCourse,
    certificateThresholdPct: pkg?.masteryThresholdPct ?? 80,
    postTestQuestionCount,
    hasOpenEndedPostTestItems,
    portalUrl,
    unsubscribeUrl: '[unique unsubscribe link]',
  })

  return {
    study,
    canAnnounce: ineligibleReason === null,
    ineligibleReason,
    seatLimit,
    remainingSeats,
    isNativeCourse,
    certificateThresholdPct: pkg?.masteryThresholdPct ?? 80,
    postTestQuestionCount,
    hasOpenEndedPostTestItems,
    portalUrl,
    activeSubscriberCount,
    previousBroadcastCount: prevBroadcasts.length,
    lastBroadcastAt: prevBroadcasts[0]?.created_at ? String(prevBroadcasts[0].created_at) : null,
    preview,
  }
}

export async function getStudyAnnouncementPreview(
  studyId: string
): Promise<StudyAnnouncementPreviewPayload> {
  return transaction(async db => {
    const ctx = await buildValidatedStudyAnnouncementContext(db, studyId)
    return {
      studyId,
      studyTitle: String(ctx.study.title),
      learningTopic: String(ctx.study.learning_topic || ctx.study.title),
      canAnnounce: ctx.canAnnounce,
      ineligibleReason: ctx.ineligibleReason,
      seatLimit: ctx.seatLimit,
      remainingSeats: ctx.remainingSeats,
      activeSubscriberCount: ctx.activeSubscriberCount,
      previousBroadcastCount: ctx.previousBroadcastCount,
      lastBroadcastAt: ctx.lastBroadcastAt,
      preview: ctx.preview,
    }
  })
}

export async function queueStudyLaunchAnnouncement(params: {
  studyId: string
  triggeredByUserId: string
  allowResend?: boolean
}): Promise<{
  broadcastId: string
  queuedCount: number
  subject: string
}> {
  return transaction(async db => {
    const ctx = await buildValidatedStudyAnnouncementContext(db, params.studyId)
    if (!ctx.canAnnounce) {
      throw new MailingListError(
        ctx.ineligibleReason ?? 'Study is not currently eligible for launch announcement.',
        409,
        'study_not_enrolling'
      )
    }
    if (ctx.previousBroadcastCount > 0 && !params.allowResend) {
      throw new MailingListError(
        'An announcement was already queued for this study. Confirm resend to notify current subscribers again.',
        409,
        'already_announced'
      )
    }

    const subscribers = await rows(
      db,
      `SELECT id, email_encrypted, unsubscribe_token_encrypted
       FROM course_mailing_list_subscribers
       WHERE status='subscribed'
         AND email_encrypted IS NOT NULL
         AND unsubscribe_token_encrypted IS NOT NULL
       ORDER BY subscribed_at ASC`
    )

    if (subscribers.length === 0) {
      throw new MailingListError(
        'There are currently 0 active subscribers on the mailing list.',
        409,
        'empty_list'
      )
    }

    const [clockRow] = await rows(db, 'SELECT UTC_TIMESTAMP(6) AS now')
    const nowIso = String(clockRow?.now ?? new Date().toISOString())
    const broadcastId = randomUUID()

    await insert(db, 'course_mailing_list_broadcasts', {
      id: broadcastId,
      study_id: params.studyId,
      triggered_by_user_id: params.triggeredByUserId,
      subject: ctx.preview.subject,
      body_snapshot: ctx.preview.text,
      queued_count: subscribers.length,
      created_at: nowIso,
    })

    for (const sub of subscribers) {
      const toEmail = unprotectMail(String(sub.email_encrypted))
      const unsubToken = unprotectMail(String(sub.unsubscribe_token_encrypted))
      const unsubscribeUrl = buildUnsubscribeUrl(unsubToken)
      const composed = composeCourseAnnouncementEmail({
        learningTopic: String(ctx.study.learning_topic || ctx.study.title),
        description: ctx.study.description ? String(ctx.study.description) : null,
        seatLimit: ctx.seatLimit,
        hasBackgroundCheck: Boolean(ctx.study.has_background_check),
        isNativeCourse: ctx.isNativeCourse,
        certificateThresholdPct: ctx.certificateThresholdPct,
        postTestQuestionCount: ctx.postTestQuestionCount,
        hasOpenEndedPostTestItems: ctx.hasOpenEndedPostTestItems,
        portalUrl: ctx.portalUrl,
        unsubscribeUrl,
      })

      await insert(db, 'course_mailing_list_outbox', {
        id: randomUUID(),
        broadcast_id: broadcastId,
        subscriber_id: String(sub.id),
        payload: protectMail(
          JSON.stringify({
            to: toEmail,
            subject: composed.subject,
            text: composed.text,
            html: composed.html,
            unsubscribeUrl,
          })
        ),
        message_key: createHash('sha256').update(randomBytes(32)).digest('hex'),
        attempts: 0,
        created_at: nowIso,
        available_at: nowIso,
        sent_at: null,
        canceled_at: null,
      })
    }

    return {
      broadcastId,
      queuedCount: subscribers.length,
      subject: ctx.preview.subject,
    }
  })
}
