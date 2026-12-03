import { createHash, randomUUID } from 'node:crypto'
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

function deriveRecipientName(fullName: unknown, authName: unknown, email: string): string {
  const cleanedFull = typeof fullName === 'string' ? fullName.trim() : ''
  if (cleanedFull && !cleanedFull.toLowerCase().startsWith('synthetic ')) return cleanedFull
  if (cleanedFull) return cleanedFull
  const cleanedAuth = typeof authName === 'string' ? authName.trim() : ''
  if (cleanedAuth) return cleanedAuth
  const local = email.split('@')[0]?.replace(/[._-]+/g, ' ').trim() ?? 'Learner'
  return local.replace(/\b\w/g, ch => ch.toUpperCase())
}

export function buildDeterministicCertificateCode(participantId: string, studyId: string, issuedYear: number): string {
  const digest = createHash('sha256')
    .update(`learnlab-cert:${studyId}:${participantId}`)
    .digest('hex')
    .slice(0, 8)
    .toUpperCase()
  return `LL-CERT-${issuedYear}-${digest}`
}

function mapCertificateRow(r: Row): CourseCertificateView {
  return {
    id: String(r.id),
    certificateCode: String(r.certificate_code),
    studyId: String(r.study_id),
    participantId: String(r.participant_id),
    recipientName: String(r.recipient_name),
    recipientEmail: String(r.recipient_email),
    courseTitle: String(r.course_title),
    courseDomain: String(r.course_domain),
    learningTopic: String(r.learning_topic),
    coursePackageId: r.course_package_id ? String(r.course_package_id) : null,
    qualifyingScorePct: Number(r.qualifying_score_pct),
    thresholdScorePct: Number(r.threshold_score_pct),
    postSurveyCompletedAt: String(r.post_survey_completed_at),
    issuedAt: String(r.issued_at),
    templateVersion: String(r.template_version ?? CERTIFICATE_TEMPLATE_VERSION),
  }
}

/**
 * Evaluates whether a participant in ANY study has met both requirements:
 *   1. Completed the course + completed the post-survey (or condition has 0 post-survey questions)
 *   2. Achieved >= 80% on at least one evaluated post-test quiz attempt
 * If met, idempotently inserts and returns their permanent row in `course_certificates`.
 */
export async function ensureParticipantCertificateInTx(
  db: Connection,
  participantId: string
): Promise<StudyCertificateEligibilityStatus> {
  const [participant] = await rows(
    db,
    'SELECT * FROM participants WHERE id=?',
    [participantId]
  )
  if (!participant) {
    throw certNotFoundError('Participant enrollment not found.')
  }

  const [existingCert] = await rows(
    db,
    'SELECT * FROM course_certificates WHERE participant_id=?',
    [participantId]
  )

  const [bestQuizRow] = await rows(
    db,
    `SELECT id, score_pct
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

  const qualifiesByScore =
    bestPostQuizScorePct !== null && bestPostQuizScorePct >= CERTIFICATE_SCORE_THRESHOLD_PCT

  if (!completedCourse || !completedPostSurvey || !qualifiesByScore) {
    return {
      earned: false,
      certificate: null,
      thresholdScorePct: CERTIFICATE_SCORE_THRESHOLD_PCT,
      bestPostQuizScorePct,
      completedCourse,
      completedPostSurvey,
    }
  }

  const [study] = await rows(db, 'SELECT * FROM studies WHERE id=?', [participant.study_id])
  const [condition] = participant.condition_id
    ? await rows(db, 'SELECT * FROM conditions WHERE id=?', [participant.condition_id])
    : [null]

  let fullName: string | null = null
  let authName: string | null = null
  if (participant.student_auth_id) {
    const [stu] = await rows(db, 'SELECT full_name FROM students WHERE id=?', [
      participant.student_auth_id,
    ])
    const [au] = await rows(db, 'SELECT name FROM auth_user WHERE id=?', [
      participant.student_auth_id,
    ])
    fullName = stu?.full_name ? String(stu.full_name) : null
    authName = au?.name ? String(au.name) : null
  }

  const pkg = condition?.course_package_id
    ? getCoursePackage(String(condition.course_package_id))
    : null
  const learningTopic = String(study?.learning_topic || study?.title || 'LearnLab Course Module')
  const courseTitle = pkg?.title || learningTopic
  const courseDomain = String(study?.course_domain || 'Carnegie Mellon University LearnLab')
  const recipientEmail = String(participant.email || '').toLowerCase().trim()
  const recipientName = deriveRecipientName(fullName, authName, recipientEmail)

  const [postEvent] = await rows(
    db,
    "SELECT created_at FROM research_progress_events WHERE participant_id=? AND action='post_survey' ORDER BY created_at DESC LIMIT 1",
    [participantId]
  )
  const nowIso = new Date().toISOString()
  const postSurveyCompletedAt = postEvent?.created_at ? String(postEvent.created_at) : nowIso
  const issuedYear = new Date(nowIso).getUTCFullYear()
  const certificateCode = buildDeterministicCertificateCode(
    participantId,
    String(participant.study_id),
    issuedYear
  )

  try {
    await insert(db, 'course_certificates', {
      id: randomUUID(),
      certificate_code: certificateCode,
      study_id: String(participant.study_id),
      participant_id: participantId,
      student_auth_id: participant.student_auth_id ? String(participant.student_auth_id) : null,
      recipient_name: recipientName,
      recipient_email: recipientEmail,
      course_title: courseTitle,
      course_domain: courseDomain,
      learning_topic: learningTopic,
      course_package_id: condition?.course_package_id ? String(condition.course_package_id) : null,
      qualifying_quiz_attempt_id: bestQuizRow?.id ? String(bestQuizRow.id) : null,
      qualifying_score_pct: bestPostQuizScorePct!,
      threshold_score_pct: CERTIFICATE_SCORE_THRESHOLD_PCT,
      post_survey_completed_at: postSurveyCompletedAt,
      issued_at: nowIso,
      template_version: CERTIFICATE_TEMPLATE_VERSION,
    })
  } catch (err) {
    if ((err as { code?: string }).code !== 'ER_DUP_ENTRY') throw err
  }

  const [saved] = await rows(
    db,
    'SELECT * FROM course_certificates WHERE participant_id=?',
    [participantId]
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
      'SELECT id FROM participants WHERE (student_auth_id=? OR email=?) AND completed_course=TRUE',
      [params.userId, email]
    )
    for (const p of enrollments) {
      await ensureParticipantCertificateInTx(db, String(p.id))
    }
    const certRows = await rows(
      db,
      'SELECT * FROM course_certificates WHERE student_auth_id=? OR recipient_email=? ORDER BY issued_at DESC',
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
      'SELECT * FROM course_certificates WHERE certificate_code=? AND (student_auth_id=? OR recipient_email=?) LIMIT 1',
      [params.certificateCode, params.userId, email]
    )
    return row ? mapCertificateRow(row) : null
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

export async function exportStudyCertificatesCsv(studyId: string): Promise<string> {
  return transaction(async db => {
    // Reconcile any completed participants in this study before exporting
    const completed = await rows(
      db,
      'SELECT id FROM participants WHERE study_id=? AND completed_course=TRUE',
      [studyId]
    )
    for (const p of completed) {
      await ensureParticipantCertificateInTx(db, String(p.id))
    }

    const certs = await rows(
      db,
      `SELECT cc.*, p.student_id AS research_student_code
       FROM course_certificates cc
       JOIN participants p ON p.id = cc.participant_id
       WHERE cc.study_id = ?
       ORDER BY cc.issued_at ASC`,
      [studyId]
    )

    const headers = [
      'certificate_code',
      'study_id',
      'participant_id',
      'student_id',
      'recipient_name',
      'recipient_email',
      'course_title',
      'course_domain',
      'learning_topic',
      'course_package_id',
      'qualifying_score_pct',
      'threshold_score_pct',
      'post_survey_completed_at',
      'issued_at',
      'template_version',
    ]
    const out = [headers.join(',')]
    for (const c of certs) {
      out.push(
        [
          c.certificate_code,
          c.study_id,
          c.participant_id,
          c.research_student_code,
          c.recipient_name,
          c.recipient_email,
          c.course_title,
          c.course_domain,
          c.learning_topic,
          c.course_package_id ?? '',
          c.qualifying_score_pct,
          c.threshold_score_pct,
          c.post_survey_completed_at,
          c.issued_at,
          c.template_version,
        ]
          .map(csvCell)
          .join(',')
      )
    }
    return out.join('\n')
  })
}
