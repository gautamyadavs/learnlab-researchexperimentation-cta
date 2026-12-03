import { CONSENT_TEXT, CONSENT_REVISION, hasMaterialAccess, validateStudyInfo } from '@/lib/irb'
import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/database'
import { getUserFromRequest } from '@/lib/server-auth'
import {
  canStudentViewStudy,
  getStudyAvailability,
  normalizeEmail,
} from '@/lib/enrollment'
import { disqualifiedStudyIds } from '@/lib/study-disqualification'
import { STUDY_NOT_AVAILABLE_MESSAGE } from '@/lib/learner-study-copy'
import { Condition, StudyDifficulty, StudyStatus, SurveyQuestion } from '@/lib/types'

type StudyCourseRow = {
  id: string
  title: string
  description: string | null
  learning_topic: string
  session_count: number
  access_window: string
  consent_text: string
  status: StudyStatus
  target_per_condition: number | null
  has_background_check: boolean | null
  course_domain: string | null
  course_topics: string[] | null
  difficulty: StudyDifficulty | null
  estimated_minutes: number | null
  format: string | null
  prerequisites: string | null
  learning_outcomes: string[] | null
  incentive_summary: string | null
  enrollment_opens_at: string | null
  enrollment_closes_at: string | null
  irb_protocol: string | null
  consent_version: number | null
  eligibility_rules: unknown
}

type ParticipantCourseRow = {
  id: string
  access_expires_at: string | null
  withdrawn_at: string | null
  condition_id: string | null
  consent_given_at: string | null
  completed_pre_survey: boolean
  completed_course: boolean
  completed_post_survey: boolean
}

type StudyConsentRow = {
  consent_version: number
  consented_at: string
}

type ConditionSeatRow = {
  id: string
  max_enrollments: number | null
}

type ParticipantSeatRow = {
  condition_id: string | null
}

export async function GET(req: NextRequest) {
  const studyId = req.nextUrl.searchParams.get('studyId')
  if (!studyId) return NextResponse.json({ error: 'Missing studyId' }, { status: 400 })

  const db = createServiceClient()
  const { user, error: authError } = await getUserFromRequest(req, db)
  if (!user?.email) return NextResponse.json({ error: authError }, { status: 401 })

  const email = normalizeEmail(user.email)

  const { data: studyData, error: studyError } = await db
    .from('studies')
    .select(`
      id, title, description, consent_text, status, target_per_condition,
      has_background_check, course_domain, course_topics, difficulty,
      estimated_minutes, format, prerequisites, learning_outcomes,
      incentive_summary, enrollment_opens_at, enrollment_closes_at,
      irb_protocol, consent_version, eligibility_rules, learning_topic, session_count, access_window
    `)
    .eq('id', studyId)
    .maybeSingle()

  if (studyError) return NextResponse.json({ error: studyError.message }, { status: 500 })
  if (!studyData) return NextResponse.json({ error: 'Study not found' }, { status: 404 })

  const study = studyData as StudyCourseRow

  const { data: participantByAuth } = await db
    .from('participants')
    .select('id, condition_id, access_expires_at, withdrawn_at, consent_given_at, completed_pre_survey, completed_course, completed_post_survey')
    .eq('study_id', studyId)
    .eq('student_auth_id', user.id)
    .maybeSingle()
  let participant = participantByAuth as ParticipantCourseRow | null

  if (!participant) {
    const { data: participantByEmail } = await db
      .from('participants')
      .select('id, condition_id, access_expires_at, withdrawn_at, consent_given_at, completed_pre_survey, completed_course, completed_post_survey')
      .eq('study_id', studyId)
      .eq('email', email)
      .maybeSingle()
    participant = participantByEmail as ParticipantCourseRow | null
  }

  if (!canStudentViewStudy(study.status, !!participant)) {
    return NextResponse.json({ error: 'Study not found' }, { status: 404 })
  }

  let studyConsent: StudyConsentRow | null = null
  let consentWithdrawn = false
  if (!participant) {
    const { data: studyConsentData } = await db
      .from('study_consents')
      .select('consent_version, consented_at, withdrawn_at')
      .eq('study_id', studyId)
      .eq('student_id', user.id)
      .eq('consent_version', study.consent_version ?? 1)
      .maybeSingle()
    const rawConsent = studyConsentData as (StudyConsentRow & { withdrawn_at?: string | null }) | null
    if (rawConsent?.withdrawn_at) {
      consentWithdrawn = true
    } else if (rawConsent) {
      studyConsent = {
        consent_version: rawConsent.consent_version,
        consented_at: rawConsent.consented_at,
      }
    }
  }

  const accessExpired = !!participant && !hasMaterialAccess(participant.access_expires_at)
  if (!participant && (!validateStudyInfo(study) || study.consent_version !== CONSENT_REVISION || study.consent_text !== CONSENT_TEXT)) {
    return NextResponse.json({ error: 'This study requires review by the research team.' }, { status: 409 })
  }
  let condition: Condition | null = null
  let surveyQuestions: SurveyQuestion[] = []

  if (participant?.condition_id && !accessExpired) {
    const { data: conditionData } = await db
      .from('conditions')
      .select('*')
      .eq('id', participant.condition_id)
      .maybeSingle()
    condition = (conditionData ?? null) as Condition | null

    const { data: surveyData } = await db
      .from('survey_questions')
      .select('*')
      .eq('condition_id', participant.condition_id)
      .order('order_index')
    surveyQuestions = participant.withdrawn_at ? [] : (surveyData ?? []) as SurveyQuestion[]
  }

  let isDisqualified = false
  try {
    isDisqualified = (await disqualifiedStudyIds(db, user.id, email, studyId)).has(studyId)
  } catch {
    return NextResponse.json({ error: 'Could not verify your saved study decision. Please try again later.' }, { status: 503 })
  }

  const { data: conditionsData } = await db
    .from('conditions')
    .select('id, max_enrollments')
    .eq('study_id', studyId)
  const conditions = (conditionsData ?? []) as ConditionSeatRow[]

  const { data: participantSeatData } = await db
    .from('participants')
    .select('condition_id')
    .eq('study_id', studyId)
  const participantSeats = (participantSeatData ?? []) as ParticipantSeatRow[]
  const { count: consentedCount, error: capacityError } = await db.from('irb_consent_ledger').select('study_id',{count:'exact',head:true}).eq('study_id',studyId)
  if (capacityError) return NextResponse.json({ error: 'Could not verify study capacity.' }, { status: 503 })

  const counts = new Map<string, number>()
  participantSeats.forEach(row => {
    if (row.condition_id) counts.set(row.condition_id, (counts.get(row.condition_id) ?? 0) + 1)
  })
  const target = study.target_per_condition ?? 50
  const seatCount = conditions.reduce((sum,c) => sum+(c.max_enrollments ?? target),0)
  const isFull = Number(consentedCount ?? 0) >= seatCount || conditions.length === 0 || conditions.every(conditionRow => {
    const limit = conditionRow.max_enrollments ?? target
    return (counts.get(conditionRow.id) ?? 0) >= limit
  })
  const availability = isDisqualified && !participant
    ? { badge: 'Closed', reason: STUDY_NOT_AVAILABLE_MESSAGE, canEnroll: false }
    : getStudyAvailability(
    {
      status: study.status,
      enrollment_opens_at: study.enrollment_opens_at,
      enrollment_closes_at: study.enrollment_closes_at,
    },
    isFull
  )

  // An existing consent already reserved capacity, including the last seat.
  if (studyConsent && !isDisqualified && study.status === 'active') {
    const reserved = getStudyAvailability({status:study.status,enrollment_opens_at:study.enrollment_opens_at,enrollment_closes_at:study.enrollment_closes_at},false)
    Object.assign(availability,reserved)
  }
  const shouldLoadScreener = !participant && !!studyConsent && !isDisqualified && availability.canEnroll
  const { data: screenerData } = shouldLoadScreener
    ? await db
        .from('background_check_questions')
        .select('id, bank_id, study_id, question_text, question_type, options_json, order_index, created_at')
        .eq('study_id', studyId)
        .order('order_index')
    : { data: [] }

  return NextResponse.json({
    study: {
      ...study,
      eligibility_rules: undefined,
      description: study.description ?? '',
      course_domain: study.course_domain ?? 'General',
      course_topics: study.course_topics ?? [],
      difficulty: study.difficulty ?? 'beginner',
      format: study.format ?? 'Self-paced',
      prerequisites: study.prerequisites ?? '',
      learning_outcomes: study.learning_outcomes ?? [],
      incentive_summary: study.incentive_summary ?? 'Voluntary research · No compensation',
      has_background_check: !!study.has_background_check,
      irb_protocol: study.irb_protocol ?? '',
      consent_version: study.consent_version ?? 1,
    },
    accountEmail: user.email,
    accessExpired,
    participant,
    studyConsent,
    consentWithdrawn,
    condition: condition && (participant?.withdrawn_at || participant?.completed_pre_survey || !surveyQuestions.some(q => q.survey_type === 'pre'))
      ? {
          id: condition.id,
          course_url: condition.course_url,
          delivery_mode: condition.delivery_mode ?? 'oli_external',
          course_package_id: condition.course_package_id ?? null,
        }
      : null,
    surveyQuestions,
    screenerQuestions: screenerData ?? [],
    disqualified: !participant && isDisqualified,
    availability,
  })
}
