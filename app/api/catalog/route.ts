import { CONSENT_REVISION } from '@/lib/irb'
import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/database'
import { getUserFromRequest } from '@/lib/server-auth'
import {
  canStudentViewStudy,
  getStudyAvailability,
  normalizeEmail,
} from '@/lib/enrollment'
import { disqualifiedStudyIds } from '@/lib/study-disqualification'
import { CatalogStudy, StudyDifficulty, StudyStatus } from '@/lib/types'

type StudyRow = {
  id: string
  title: string
  description: string | null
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
  eligibility_rules: unknown
  consent_version: number
  created_at: string
}

type ConditionSeatRow = {
  id: string
  study_id: string
  max_enrollments: number | null
}

type ParticipantSeatRow = {
  study_id: string
  condition_id: string | null
}

export async function GET(req: NextRequest) {
  const db = createServiceClient()
  const { user } = await getUserFromRequest(req, db)
  const userEmail = user?.email ? normalizeEmail(user.email) : ''
  const userId = user?.id ?? ''

  const enrolledIds = new Set<string>()
  const [{ data: enrolledByAuth, error: enrolledByAuthError }, { data: enrolledByEmail, error: enrolledByEmailError }] =
    await Promise.all([
      userId ? db.from('participants').select('study_id').eq('student_auth_id', userId) : Promise.resolve({ data: [], error: null }),
      userEmail ? db.from('participants').select('study_id').eq('email', userEmail) : Promise.resolve({ data: [], error: null }),
    ])

  if (enrolledByAuthError || enrolledByEmailError) {
    return NextResponse.json(
      { error: enrolledByAuthError?.message ?? enrolledByEmailError?.message ?? 'Could not load enrollments.' },
      { status: 500 }
    )
  }

  enrolledByAuth?.forEach(row => enrolledIds.add(row.study_id as string))
  enrolledByEmail?.forEach(row => enrolledIds.add(row.study_id as string))

  const { data: studiesData, error: studiesError } = await db
    .from('studies')
    .select(`
      id, title, description, status, target_per_condition, has_background_check,
      course_domain, course_topics, difficulty, estimated_minutes, format,
      prerequisites, learning_outcomes, incentive_summary,
      enrollment_opens_at, enrollment_closes_at, eligibility_rules, consent_version, created_at
    `)
    .order('created_at', { ascending: false })

  if (studiesError) {
    return NextResponse.json({ error: studiesError.message }, { status: 500 })
  }

  const studies = ((studiesData ?? []) as StudyRow[])
    .filter(study => canStudentViewStudy(study.status, enrolledIds.has(study.id)) && (study.consent_version === CONSENT_REVISION || enrolledIds.has(study.id)))
  const studyIds = studies.map(study => study.id)

  const { data: conditionsData } = studyIds.length
    ? await db.from('conditions').select('id, study_id, max_enrollments').in('study_id', studyIds)
    : { data: [] }
  const conditions = (conditionsData ?? []) as ConditionSeatRow[]

  const { data: participantsData } = studyIds.length
    ? await db.from('participants').select('study_id, condition_id').in('study_id', studyIds)
    : { data: [] }
  const participants = (participantsData ?? []) as ParticipantSeatRow[]
  const { data: ledger, error: capacityError } = studyIds.length
    ? await db.from('irb_consent_ledger').select('study_id').in('study_id',studyIds)
    : { data: [], error: null }
  if (capacityError) return NextResponse.json({ error: 'Could not verify study capacity.' }, { status: 503 })
  const consentCounts = new Map<string,number>()
  for (const row of ledger ?? []) consentCounts.set(row.study_id,(consentCounts.get(row.study_id) ?? 0)+1)

  let disqualifiedIds = new Set<string>()
  try { disqualifiedIds = await disqualifiedStudyIds(db, userId, userEmail) }
  catch { return NextResponse.json({ error: 'Could not verify your saved study decisions. Please try again later.' }, { status: 503 }) }

  const conditionCounts = new Map<string, number>()
  const studyCounts = new Map<string, number>()
  participants.forEach(participant => {
    if (participant.condition_id) {
      conditionCounts.set(participant.condition_id, (conditionCounts.get(participant.condition_id) ?? 0) + 1)
    }
    studyCounts.set(participant.study_id, (studyCounts.get(participant.study_id) ?? 0) + 1)
  })

  const evaluated = studies.map(study => {
    const studyConditions = conditions.filter(condition => condition.study_id === study.id)
    const target = study.target_per_condition ?? 50
    const seatCount = studyConditions.length
      ? studyConditions.reduce((sum, condition) => sum + (condition.max_enrollments ?? target), 0)
      : target
    const isFull = (consentCounts.get(study.id) ?? 0) >= seatCount || studyConditions.length === 0 || studyConditions.every(condition => {
      const limit = condition.max_enrollments ?? target
      return (conditionCounts.get(condition.id) ?? 0) >= limit
    })
    const availability = getStudyAvailability(
      {
        status: study.status,
        enrollment_opens_at: study.enrollment_opens_at,
        enrollment_closes_at: study.enrollment_closes_at,
      },
      isFull
    )
    const topics = study.course_topics ?? []
    let badge = availability.badge
    let reason = availability.reason

    if (availability.canEnroll) {
      if (disqualifiedIds.has(study.id)) {
        badge = 'Closed'
        reason = 'You are not matched for this study, but other courses may fit.'
      } else if (study.has_background_check) {
        badge = 'Needs screener'
        reason = 'Pre-study questions follow informed consent.'
      } else {
        badge = 'Eligible'
        reason = 'Open for enrollment.'
      }
    }

    return {
      id: study.id,
      title: study.title,
      description: study.description ?? '',
      course_domain: study.course_domain ?? 'General',
      course_topics: topics,
      difficulty: study.difficulty ?? 'beginner',
      estimated_minutes: study.estimated_minutes,
      format: study.format ?? 'Self-paced',
      prerequisites: study.prerequisites ?? '',
      learning_outcomes: study.learning_outcomes ?? [],
      incentive_summary: study.incentive_summary ?? 'Voluntary research · No compensation',
      enrollment_opens_at: study.enrollment_opens_at,
      enrollment_closes_at: study.enrollment_closes_at,
      has_background_check: !!study.has_background_check,
      badge,
      availability_reason: reason,
      enrolled_count: consentCounts.get(study.id) ?? 0,
      seat_count: seatCount,
      is_enrolled: enrolledIds.has(study.id),
      is_disqualified: disqualifiedIds.has(study.id),
      universal_eligible: true,
    }
  })

  const catalog: CatalogStudy[] = evaluated
    .filter(course => course.is_enrolled || (course.universal_eligible && !course.is_disqualified))
    .map(({ universal_eligible: universalEligible, ...course }) => {
      void universalEligible
      return course
    })

  return NextResponse.json({ courses: catalog, requiresAccountDetails: false })
}
