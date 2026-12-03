import { Buffer } from 'node:buffer'
import { createHash, createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto'
import { insert, rows, transaction, type Connection, type Row } from '@/lib/mysql/pool'
import { getCoursePackage } from '@/lib/courses/registry'
import {
  CERTIFICATE_SCORE_THRESHOLD_PCT,
  CERTIFICATE_TEMPLATE_VERSION,
  type CourseCertificateView,
  type StudyCertificateEligibilityStatus,
} from './certificate-template'

function certNotFoundError(message: string): Error {
  const err = new Error(message) as Error & { code?: string }
  err.code = 'P0001'
  return err
}

function getCertificateVerifySecret(): string {
  const configured =
    process.env.CERTIFICATE_VERIFY_SECRET?.trim() || process.env.BETTER_AUTH_SECRET?.trim() || ''
  if (configured) return configured
  if (process.env.NODE_ENV === 'production') {
    throw new Error('BETTER_AUTH_SECRET or CERTIFICATE_VERIFY_SECRET is required in production.')
  }
  return 'learnlab-dev-certificate-verify-secret'
}

export function buildCertificateVerificationId(params: {
  id: string
  participantId: string
  certificateCode: string
}): string {
  const sig = createHmac('sha256', getCertificateVerifySecret())
    .update(`learnlab-cert-verify-v1:${params.id}:${params.participantId}:${params.certificateCode}`)
    .digest('base64url')
    .slice(0, 22)
  return `${params.certificateCode}.${sig}`
}

export function isValidCertificateVerificationToken(
  token: string,
  expected: { id: string; participantId: string; certificateCode: string }
): boolean {
  const trimmed = token.trim()
  const dotIdx = trimmed.indexOf('.')
  if (dotIdx <= 0) return false
  const codePart = trimmed.slice(0, dotIdx)
  if (codePart !== expected.certificateCode) return false
  const expectedFull = buildCertificateVerificationId(expected)
  const a = Buffer.from(trimmed, 'utf8')
  const b = Buffer.from(expectedFull, 'utf8')
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}

function deriveRecipientName(fullName: unknown, authName: unknown, email: string): string {
  const cleanedFull = typeof fullName === 'string' ? fullName.trim() : ''
  if (cleanedFull && !cleanedFull.toLowerCase().startsWith('synthetic ')) return cleanedFull
  if (cleanedFull) return cleanedFull
  const cleanedAuth = typeof authName === 'string' ? authName.trim() : ''
  if (cleanedAuth) return cleanedAuth
  const local = email.split('@')[0]?.replace(/[._-]+/g, ' ').trim() ?? 'Learner'
  return local.replace(/\b\w/g, ch => ch.toUpperCase())
}

export function buildDeterministicCertificateCode(
  participantId: string,
  studyId: string,
  issuedYear: number
): string {
  const digest = createHash('sha256')
    .update(`learnlab-cert:${studyId}:${participantId}`)
    .digest('hex')
    .slice(0, 8)
    .toUpperCase()
  return `LL-CERT-${issuedYear}-${digest}`
}

function mapCertificateRow(r: Row): CourseCertificateView {
  const id = String(r.id)
  const certificateCode = String(r.certificate_code)
  const participantId = String(r.participant_id)
  return {
    id,
    certificateCode,
    verificationId: buildCertificateVerificationId({ id, participantId, certificateCode }),
    studyId: String(r.study_id),
    conditionId: r.condition_id ? String(r.condition_id) : undefined,
    participantId,
    recipientName: String(r.recipient_name),
    recipientEmail: String(r.recipient_email),
    courseTitle: String(r.course_title),
    courseDomain: String(r.course_domain),
    learningTopic: String(r.learning_topic),
    coursePackageId: r.course_package_id ? String(r.course_package_id) : null,
    coursePackageVersion: r.course_package_version ? String(r.course_package_version) : undefined,
    routeVariant: r.route_variant ? String(r.route_variant) : null,
    qualifyingQuizAttemptId: r.qualifying_quiz_attempt_id
      ? String(r.qualifying_quiz_attempt_id)
      : undefined,
    qualifyingQuizFormId: r.qualifying_quiz_form_id ? String(r.qualifying_quiz_form_id) : undefined,
    qualifyingRawScore: r.qualifying_raw_score != null ? Number(r.qualifying_raw_score) : undefined,
    qualifyingMaxScore: r.qualifying_max_score != null ? Number(r.qualifying_max_score) : undefined,
    qualifyingScorePct: Number(r.qualifying_score_pct),
    thresholdScorePct: Number(r.threshold_score_pct),
    courseCompletedAt: r.course_completed_at ? String(r.course_completed_at) : undefined,
    postSurveyCompletedAt: String(r.post_survey_completed_at),
    issuedAt: String(r.issued_at),
    templateVersion: String(r.template_version ?? CERTIFICATE_TEMPLATE_VERSION),
  }
}

/**
 * Evaluates whether a non-withdrawn participant in ANY study has met all requirements:
 *   1. Completed the course + completed the post-survey (or condition has 0 post-survey questions)
 *   2. Achieved >= threshold (default 80%, or pkg.masteryThresholdPct) on at least one evaluated post-test quiz attempt
 * If met, idempotently inserts and returns their permanent row in `course_certificates`.
 */
export async function ensureParticipantCertificateInTx(
  db: Connection,
  participantId: string
): Promise<StudyCertificateEligibilityStatus> {
  const [participant] = await rows(db, 'SELECT * FROM participants WHERE id=?', [participantId])
  if (!participant) {
    throw certNotFoundError('Participant enrollment not found.')
  }

  const [condition] = participant.condition_id
    ? await rows(db, 'SELECT * FROM conditions WHERE id=? AND study_id=?', [
        participant.condition_id,
        participant.study_id,
      ])
    : [null]
  const pkg = condition?.course_package_id
    ? getCoursePackage(String(condition.course_package_id))
    : null
  const thresholdPct = pkg?.masteryThresholdPct ?? CERTIFICATE_SCORE_THRESHOLD_PCT

  const [existingCert] = await rows(
    db,
    'SELECT * FROM course_certificates WHERE participant_id=?',
    [participantId]
  )

  const [bestQuizRow] = await rows(
    db,
    `SELECT id, form_id, raw_score, max_score, score_pct, submitted_at
     FROM course_quiz_attempts
     WHERE participant_id=? AND assessment_phase='post_test' AND status='evaluated'
     ORDER BY score_pct DESC, submitted_at ASC
     LIMIT 1`,
    [participantId]
  )
  const bestPostQuizScorePct =
    bestQuizRow && bestQuizRow.score_pct != null ? Number(bestQuizRow.score_pct) : null

  const postSurveyRows = participant.condition_id
    ? await rows(
        db,
        "SELECT id FROM survey_questions WHERE condition_id=? AND survey_type='post' LIMIT 1",
        [participant.condition_id]
      )
    : []
  const hasPostSurvey = postSurveyRows.length > 0
  const completedCourse = Boolean(participant.completed_course)
  const completedPostSurvey = Boolean(participant.completed_post_survey) || !hasPostSurvey

  if (existingCert) {
    if (participant.withdrawn_at && String(existingCert.issued_at) >= String(participant.withdrawn_at)) {
      return {
        earned: false,
        certificate: null,
        thresholdScorePct: thresholdPct,
        bestPostQuizScorePct,
        completedCourse,
        completedPostSurvey,
      }
    }
    const view = mapCertificateRow(existingCert)
    return {
      earned: true,
      certificate: view,
      thresholdScorePct: view.thresholdScorePct,
      bestPostQuizScorePct: bestPostQuizScorePct ?? view.qualifyingScorePct,
      completedCourse,
      completedPostSurvey,
    }
  }

  const isEligibleAccount =
    !participant.withdrawn_at &&
    Boolean(participant.student_auth_id) &&
    Boolean(participant.condition_id)
  const qualifiesByScore =
    bestPostQuizScorePct !== null && bestPostQuizScorePct >= thresholdPct && Boolean(bestQuizRow)

  if (!isEligibleAccount || !completedCourse || !completedPostSurvey || !qualifiesByScore) {
    return {
      earned: false,
      certificate: null,
      thresholdScorePct: thresholdPct,
      bestPostQuizScorePct,
      completedCourse,
      completedPostSurvey,
    }
  }

  const [study] = await rows(db, 'SELECT * FROM studies WHERE id=?', [participant.study_id])

  const studentId = String(participant.student_auth_id)
  const [stu] = await rows(db, 'SELECT full_name FROM students WHERE id=?', [studentId])
  const [au] = await rows(db, 'SELECT name FROM auth_user WHERE id=?', [studentId])
  const fullName = stu?.full_name ? String(stu.full_name) : null
  const authName = au?.name ? String(au.name) : null

  const learningTopic = String(study?.learning_topic || study?.title || 'LearnLab Course Module')
  const courseTitle = pkg?.title || learningTopic
  const courseDomain = String(study?.course_domain || 'Carnegie Mellon University LearnLab')
  const recipientEmail = String(participant.email || '').toLowerCase().trim()
  const recipientName = deriveRecipientName(fullName, authName, recipientEmail)

  const [clockRow] = await rows(db, 'SELECT UTC_TIMESTAMP(6) AS now')
  const dbNowIso = String(clockRow?.now ?? new Date().toISOString())

  const [courseEvent] = await rows(
    db,
    "SELECT created_at FROM research_progress_events WHERE participant_id=? AND action='course_complete' ORDER BY created_at DESC LIMIT 1",
    [participantId]
  )
  const [postEvent] = await rows(
    db,
    "SELECT created_at FROM research_progress_events WHERE participant_id=? AND action='post_survey' ORDER BY created_at DESC LIMIT 1",
    [participantId]
  )
  const courseCompletedAt = courseEvent?.created_at
    ? String(courseEvent.created_at)
    : bestQuizRow?.submitted_at
      ? String(bestQuizRow.submitted_at)
      : dbNowIso
  const postSurveyCompletedAt = postEvent?.created_at ? String(postEvent.created_at) : dbNowIso
  const issuedYear = new Date(dbNowIso).getUTCFullYear()
  const certificateCode = buildDeterministicCertificateCode(
    participantId,
    String(participant.study_id),
    issuedYear
  )

  const qualifyingMaxScore =
    bestQuizRow?.max_score != null ? Number(bestQuizRow.max_score) : 10
  const qualifyingRawScore =
    bestQuizRow?.raw_score != null
      ? Number(bestQuizRow.raw_score)
      : Math.round((bestPostQuizScorePct! / 100) * qualifyingMaxScore * 100) / 100

  try {
    await insert(db, 'course_certificates', {
      id: randomUUID(),
      certificate_code: certificateCode,
      student_id: studentId,
      study_id: String(participant.study_id),
      condition_id: String(participant.condition_id),
      participant_id: participantId,
      recipient_name: recipientName,
      recipient_email: recipientEmail,
      course_title: courseTitle,
      course_domain: courseDomain,
      learning_topic: learningTopic,
      course_package_id: condition?.course_package_id
        ? String(condition.course_package_id)
        : 'oli_external',
      course_package_version: pkg?.version ?? '1.0.0',
      route_variant: condition?.route_variant ? String(condition.route_variant) : null,
      qualifying_quiz_attempt_id: String(bestQuizRow!.id),
      qualifying_quiz_form_id: String(bestQuizRow!.form_id ?? 'Form_B'),
      qualifying_raw_score: qualifyingRawScore,
      qualifying_max_score: qualifyingMaxScore,
      qualifying_score_pct: bestPostQuizScorePct!,
      threshold_score_pct: thresholdPct,
      course_completed_at: courseCompletedAt,
      post_survey_completed_at: postSurveyCompletedAt,
      issued_at: dbNowIso,
      template_version: CERTIFICATE_TEMPLATE_VERSION,
    })
  } catch (err) {
    if ((err as { code?: string }).code !== 'ER_DUP_ENTRY') throw err
  }

  const [saved] = await rows(
    db,
    'SELECT * FROM course_certificates WHERE participant_id=? OR (study_id=? AND student_id=?) LIMIT 1',
    [participantId, participant.study_id, studentId]
  )
  const view = mapCertificateRow(saved)
  return {
    earned: true,
    certificate: view,
    thresholdScorePct: view.thresholdScorePct,
    bestPostQuizScorePct,
    completedCourse,
    completedPostSurvey,
  }
}

export async function getStudyCertificateStatusForStudent(params: {
  studyId: string
  userId: string
  userEmail: string
}): Promise<StudyCertificateEligibilityStatus | null> {
  return transaction(async db => {
    const email = params.userEmail.toLowerCase().trim()
    const [participant] = await rows(
      db,
      'SELECT id FROM participants WHERE study_id=? AND (student_auth_id=? OR email=?) LIMIT 1',
      [params.studyId, params.userId, email]
    )
    if (!participant) return null
    return ensureParticipantCertificateInTx(db, String(participant.id))
  })
}

export async function listStudentCertificates(params: {
  userId: string
  userEmail: string
}): Promise<CourseCertificateView[]> {
  return transaction(async db => {
    const email = params.userEmail.toLowerCase().trim()
    const enrollments = await rows(
      db,
      'SELECT id FROM participants WHERE (student_auth_id=? OR email=?) AND completed_course=TRUE AND withdrawn_at IS NULL',
      [params.userId, email]
    )
    for (const p of enrollments) {
      await ensureParticipantCertificateInTx(db, String(p.id))
    }
    const certRows = await rows(
      db,
      `SELECT cc.*
       FROM course_certificates cc
       JOIN participants p ON p.id = cc.participant_id
       WHERE (cc.student_id=? OR cc.recipient_email=?)
         AND (p.withdrawn_at IS NULL OR cc.issued_at < p.withdrawn_at)
       ORDER BY cc.issued_at DESC`,
      [params.userId, email]
    )
    return certRows.map(mapCertificateRow)
  })
}

export async function getStudentCertificateByCode(params: {
  certificateCode: string
  userId: string
  userEmail: string
}): Promise<CourseCertificateView | null> {
  return transaction(async db => {
    const email = params.userEmail.toLowerCase().trim()
    const [row] = await rows(
      db,
      `SELECT cc.*
       FROM course_certificates cc
       JOIN participants p ON p.id = cc.participant_id
       WHERE cc.certificate_code=?
         AND (cc.student_id=? OR cc.recipient_email=?)
         AND (p.withdrawn_at IS NULL OR cc.issued_at < p.withdrawn_at)
       LIMIT 1`,
      [params.certificateCode, params.userId, email]
    )
    return row ? mapCertificateRow(row) : null
  })
}

export async function verifyCertificateByPublicToken(
  certificateIdToken: string
): Promise<CourseCertificateView | null> {
  const trimmed = certificateIdToken.trim()
  const dotIdx = trimmed.indexOf('.')
  if (dotIdx <= 0 || trimmed.length > 96) return null
  const codePart = trimmed.slice(0, dotIdx)
  if (!/^LL-CERT-\d{4}-[0-9A-F]{8}$/.test(codePart)) return null

  return transaction(async db => {
    const [row] = await rows(
      db,
      `SELECT cc.*
       FROM course_certificates cc
       JOIN participants p ON p.id = cc.participant_id
       WHERE cc.certificate_code=?
         AND p.withdrawn_at IS NULL
       LIMIT 1`,
      [codePart]
    )
    if (!row) return null
    const valid = isValidCertificateVerificationToken(trimmed, {
      id: String(row.id),
      participantId: String(row.participant_id),
      certificateCode: String(row.certificate_code),
    })
    if (!valid) return null
    const view = mapCertificateRow(row)
    return {
      ...view,
      recipientEmail: '',
    }
  })
}

function csvCell(val: unknown): string {
  const s = val == null ? '' : String(val)
  const guarded = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s
  if (/[",\n\r]/.test(guarded)) {
    return `"${guarded.replace(/"/g, '""')}"`
  }
  return guarded
}

async function getOrCreateCertAnonMap(
  db: Connection,
  participantIds: string[]
): Promise<Map<string, string>> {
  const map = new Map<string, string>()
  if (participantIds.length === 0) return map
  const placeholders = participantIds.map(() => '?').join(',')
  const existing = await rows(
    db,
    `SELECT participant_id, anon_student_id FROM datashop_anon_map WHERE participant_id IN (${placeholders})`,
    participantIds
  )
  for (const r of existing) {
    map.set(String(r.participant_id), String(r.anon_student_id))
  }
  for (const pid of participantIds) {
    if (!map.has(pid)) {
      const anonId = `Stu_${randomBytes(5).toString('hex')}`
      await db.query(
        'INSERT IGNORE INTO datashop_anon_map (participant_id, anon_student_id, created_at) VALUES (?, ?, UTC_TIMESTAMP(6))',
        [pid, anonId]
      )
      const [saved] = await rows(
        db,
        'SELECT anon_student_id FROM datashop_anon_map WHERE participant_id=?',
        [pid]
      )
      map.set(pid, String(saved.anon_student_id))
    }
  }
  return map
}

/**
 * De-identified research telemetry export of earned certificates via `research_course_certificates`.
 * Strictly omits `recipient_name` and `recipient_email` so research telemetry exports stay 100% de-identified.
 */
export async function exportStudyCertificatesTelemetry(studyId: string): Promise<{
  records: Record<string, unknown>[]
  csv: string
}> {
  return transaction(async db => {
    const completed = await rows(
      db,
      'SELECT id FROM participants WHERE study_id=? AND completed_course=TRUE AND withdrawn_at IS NULL',
      [studyId]
    )
    for (const p of completed) {
      await ensureParticipantCertificateInTx(db, String(p.id))
    }

    const certs = await rows(
      db,
      `SELECT rc.*, p.student_id AS research_student_code, c.label AS condition_label
       FROM research_course_certificates rc
       JOIN participants p ON p.id = rc.participant_id
       JOIN conditions c ON c.id = rc.condition_id
       WHERE rc.study_id = ?
       ORDER BY rc.issued_at ASC`,
      [studyId]
    )

    const participantIds = [...new Set(certs.map(c => String(c.participant_id)))]
    const anonMap = await getOrCreateCertAnonMap(db, participantIds)

    const records = certs.map(c => ({
      certificate_code: String(c.certificate_code),
      study_id: String(c.study_id),
      student_id: String(c.research_student_code),
      anon_student_id: anonMap.get(String(c.participant_id)) ?? '',
      condition_label: String(c.condition_label),
      route_variant: c.route_variant ? String(c.route_variant) : '',
      course_package_id: String(c.course_package_id),
      course_package_version: String(c.course_package_version),
      qualifying_quiz_form_id: String(c.qualifying_quiz_form_id),
      qualifying_raw_score: Number(c.qualifying_raw_score),
      qualifying_max_score: Number(c.qualifying_max_score),
      qualifying_score_pct: Number(c.qualifying_score_pct),
      threshold_score_pct: Number(c.threshold_score_pct),
      course_completed_at: String(c.course_completed_at),
      post_survey_completed_at: String(c.post_survey_completed_at),
      issued_at: String(c.issued_at),
      template_version: String(c.template_version),
    }))

    const headers = [
      'certificate_code',
      'study_id',
      'student_id',
      'anon_student_id',
      'condition_label',
      'route_variant',
      'course_package_id',
      'course_package_version',
      'qualifying_quiz_form_id',
      'qualifying_raw_score',
      'qualifying_max_score',
      'qualifying_score_pct',
      'threshold_score_pct',
      'course_completed_at',
      'post_survey_completed_at',
      'issued_at',
      'template_version',
    ] as const

    const out = [
      headers.join(','),
      ...records.map(r => headers.map(h => csvCell(r[h])).join(',')),
    ]
    return { records, csv: out.join('\n') + '\n' }
  })
}

export async function exportStudyCertificatesCsv(studyId: string): Promise<string> {
  const { csv } = await exportStudyCertificatesTelemetry(studyId)
  return csv
}
