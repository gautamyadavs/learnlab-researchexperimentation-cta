import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/database'
import { getUserFromRequest } from '@/lib/server-auth'
import {
  normalizeEmail,
  ScreenerAnswer,
} from '@/lib/enrollment'
import { BackgroundCheckQuestion, StudyStatus } from '@/lib/types'
import { disqualifiedStudyIds } from '@/lib/study-disqualification'
import { STUDY_NOT_AVAILABLE_MESSAGE } from '@/lib/learner-study-copy'
import { validBankResponse } from '@/lib/irb'
import { applyRateLimit } from '@/lib/rate-limit'

type EnrollBody = {
  studyId?: string
  screenerAnswers?: unknown
  consentVersion?: number
}

type StudyEnrollmentRow = {
  id: string
  status: StudyStatus
  has_background_check: boolean | null
  consent_version: number | null
  eligibility_rules: unknown
}

type EnrollRpcRow = {
  participant_id: string | null
  condition_id: string | null
  already_enrolled: boolean
  reason: string
}

function normalizeAnswers(value: unknown): ScreenerAnswer[] {
  if (Array.isArray(value)) {
    return value
      .map(item => {
        if (!item || typeof item !== 'object') return null
        const record = item as Record<string, unknown>
        if (typeof record.questionId !== 'string') return null
        return {
          questionId: record.questionId,
          responseValue: typeof record.responseValue === 'string' ? record.responseValue : '',
        }
      })
      .filter((item): item is ScreenerAnswer => item !== null)
  }

  if (value && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>).map(([questionId, responseValue]) => ({
      questionId,
      responseValue: typeof responseValue === 'string' ? responseValue : '',
    }))
  }

  return []
}

function answersJson(answers: ScreenerAnswer[]) {
  return Object.fromEntries(answers.map(answer => [answer.questionId, answer.responseValue]))
}

// POST /api/student-enroll
// Body: { studyId, screenerAnswers: [{questionId, responseValue}], consentVersion }
// Auth: Bearer token (student JWT)
// Requires current informed consent, checks bank-only screening, then calls the DB enrollment RPC.
export async function POST(req: NextRequest) {
  const limited = await applyRateLimit(req, { name: 'student:enroll', limit: 8, windowMs: 60 * 1000 })
  if (limited) return limited

  const db = createServiceClient()
  const { user, error: authError } = await getUserFromRequest(req, db)
  if (!user?.email) return NextResponse.json({ error: authError }, { status: 401 })

  if (user.user_metadata?.account_type === 'researcher') {
    return NextResponse.json(
      {
        code: 'researcher_preview_only',
        error:
          'Researcher accounts can preview study listings but cannot submit live learner consent or enrollment. Use a separate learner account to test enrollment.',
      },
      { status: 403 }
    )
  }

  const email = normalizeEmail(user.email)

  // Ensure student row exists
  await db.from('students').upsert(
    { id: user.id, email, full_name: user.user_metadata?.full_name ?? '' },
    { onConflict: 'id' }
  )

  const body = (await req.json()) as EnrollBody
  const { studyId } = body
  if (!studyId) return NextResponse.json({ error: 'Missing studyId' }, { status: 400 })
  const screenerAnswers = normalizeAnswers(body.screenerAnswers)

  const { data: study } = await db
    .from('studies')
    .select('id, status, has_background_check, consent_version, eligibility_rules')
    .eq('id', studyId)
    .maybeSingle()

  if (!study) return NextResponse.json({ error: 'Study not found' }, { status: 404 })
  const studyRow = study as StudyEnrollmentRow

  if ((body.consentVersion ?? 1) !== (studyRow.consent_version ?? 1)) {
    return NextResponse.json(
      { code: 'consent_version_mismatch', error: 'Consent changed. Please review it again.' },
      { status: 409 }
    )
  }

  // Use both stable account identity and normalized email for saved decisions.
  try {
    if ((await disqualifiedStudyIds(db, user.id, email, studyId)).has(studyId)) {
      return NextResponse.json({ code: 'ineligible', error: STUDY_NOT_AVAILABLE_MESSAGE }, { status: 403 })
    }
  } catch {
    return NextResponse.json({ error: 'Could not verify your saved study decision. Please try again later.' }, { status: 503 })
  }

  const [byAuth, byEmail] = await Promise.all([
    db.from('participants').select('id,condition_id').eq('study_id', studyId).eq('student_auth_id', user.id).maybeSingle(),
    db.from('participants').select('id,condition_id').eq('study_id', studyId).eq('email', email).maybeSingle(),
  ])
  if (byAuth.error || byEmail.error) return NextResponse.json({ error: 'Could not verify your saved enrollment.' }, { status: 503 })
  const existing = byAuth.data ?? byEmail.data
  if (existing) return NextResponse.json({ participantId: existing.id, conditionId: existing.condition_id, nextStep: 'resume', alreadyEnrolled: true })

  const { data: consentRecord, error: consentError } = await db
    .from('study_consents')
    .select('id, consented_at')
    .eq('study_id', studyId)
    .eq('student_id', user.id)
    .eq('consent_version', studyRow.consent_version ?? 1)
    .is('withdrawn_at', null)
    .maybeSingle()

  if (consentError) return NextResponse.json({ error: consentError.message }, { status: 500 })
  if (!consentRecord) {
    return NextResponse.json(
      { code: 'consent_required', error: 'Review and agree to the informed consent before pre-study questions.' },
      { status: 409 }
    )
  }

  const { data: questionsData, error: questionsError } = await db
    .from('background_check_questions')
    .select('*')
    .eq('study_id', studyId)
    .order('order_index')
  if (questionsError) return NextResponse.json({ error: 'Could not load pre-study questions.' }, { status: 500 })
  const questions = (questionsData ?? []) as BackgroundCheckQuestion[]
  if (screenerAnswers.some(answer => {
    const q = questions.find(q => q.id === answer.questionId)
    return !q || !validBankResponse(q.bank_id, answer.responseValue)
  })) return NextResponse.json({ error: 'Invalid pre-study response.' }, { status: 400 })
  if (questions.some(q => !screenerAnswers.find(a => a.questionId === q.id)?.responseValue.trim())) {
    return NextResponse.json({ error: 'Please answer every pre-study question.' }, { status: 400 })
  }

  const { data: rpcData, error: rpcError } = await db.operation('enroll_student', {
    p_study_id: studyId,
    p_student_auth_id: user.id,
    p_email: email,
    p_consent_version: studyRow.consent_version ?? 1,
    p_screener_answers: answersJson(screenerAnswers),
  })

  if (rpcError) {
    return NextResponse.json({ error: rpcError.message }, { status: 500 })
  }

  const enrollResult = Array.isArray(rpcData)
    ? (rpcData[0] as EnrollRpcRow | undefined)
    : (rpcData as EnrollRpcRow | null)

  if (!enrollResult?.participant_id || !enrollResult.condition_id) {
    const code = enrollResult?.reason ?? 'enrollment_unavailable'
    if (code === 'ineligible') {
      return NextResponse.json(
        { code, error: STUDY_NOT_AVAILABLE_MESSAGE },
        { status: 403 }
      )
    }
    await db.from('screening_attempts').insert({
      study_id: studyId,
      student_id: user.id,
      student_email: email,
      study_consent_id: consentRecord.id,
      outcome: code === 'full' ? 'full' : 'closed',
      reason: code,
      answers_json: answersJson(screenerAnswers),
    })
    return NextResponse.json({ code, error: 'This course is not available for enrollment.' }, { status: 409 })
  }

  return NextResponse.json({
    participantId: enrollResult.participant_id,
    conditionId: enrollResult.condition_id,
    nextStep: 'course',
    alreadyEnrolled: enrollResult.already_enrolled
  })
}
