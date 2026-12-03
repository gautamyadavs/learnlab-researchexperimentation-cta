import { isValidCourseCondition, normalizeCourseConditionFields } from '@/lib/oli-course'
import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/database'
import { getResearcherAccess, getUserFromRequest, isApprovedStudyResearcher } from '@/lib/server-auth'
import { canonicalStudy, validateStudyInfo, VARIATIONS, CONSENT_TEXT, CONSENT_REVISION } from '@/lib/irb'

import { applyRateLimit } from '@/lib/rate-limit'

interface ConditionInput {
  label: string
  course_url?: string
  delivery_mode?: 'oli_external' | 'native_course'
  course_package_id?: string | null
  route_variant?: string | null
  internal_notes?: string
  description?: string
  max_enrollments?: number | null
}

type StudyInput = {
  course_domain: string
  learning_topic: string
  estimated_minutes: number
  session_count: number
  access_window: string
  variation_ids: number[]
  learning_features: string[]
  target_per_condition: number
  enrollment_opens_at: string | null
  enrollment_closes_at: string | null
}

// POST /api/studies
// Body: approved study-information fields, Appendix B variation IDs, and documented conditions.
// Requires researcher auth via bearer token
export async function POST(req: NextRequest) {
  const limited = await applyRateLimit(req, { name: 'studies:create', limit: 20, windowMs: 60 * 60 * 1000 })
  if (limited) return limited

  const db = createServiceClient()
  const { user, error: authError } = await getUserFromRequest(req, db)
  if (!user?.email) return NextResponse.json({ error: authError }, { status: 401 })

  const access = await getResearcherAccess(db, user)
  if (!access.isApproved) {
    return NextResponse.json(
      { code: 'researcher_not_approved', status: access.status, error: 'Researcher approval is required.' },
      { status: 403 }
    )
  }

  const body = await req.json()
  const studyInput = (body.study ?? {}) as StudyInput
  const conditionsInput = (body.conditions ?? []) as ConditionInput[]
  if (!validateStudyInfo(studyInput) || !Array.isArray(studyInput.variation_ids) ||
    studyInput.variation_ids.length === 0 || studyInput.variation_ids.some(id => !VARIATIONS.some(v => v.id === id))) {
    return NextResponse.json({ error: 'Select an approved course, topic, time, session count, access window, and Appendix B variations.' }, { status: 400 })
  }
  if (['consent_text', 'title', 'description', 'incentive_summary', 'eligibility_rules', 'consent_version', 'irb_protocol', 'prerequisites', 'learning_outcomes'].some(key => key in studyInput) || body.backgroundCheckQuestions?.length) {
    return NextResponse.json({ error: 'Participant-facing information uses the fixed IRB templates. Select bank questions after creating the study.' }, { status: 400 })
  }
  const targetPerCondition = Number(studyInput.target_per_condition ?? 50)
  if (!Number.isInteger(targetPerCondition) || targetPerCondition < 1 || targetPerCondition > 100000 ||
    !Array.isArray(conditionsInput) || conditionsInput.length < 2 || conditionsInput.some(c =>
      !c.label?.trim() || !c.internal_notes?.trim() || !isValidCourseCondition(c) ||
      (c.max_enrollments != null && (!Number.isInteger(c.max_enrollments) || c.max_enrollments < 1)))) {
    return NextResponse.json({ error: 'Provide at least two conditions, each with a valid CMU OLI course URL or native LearnLab course package, documented variations, and a positive seat cap.' }, { status: 400 })
  }
  const normalizedConditions = conditionsInput.map(c => ({ ...c, ...normalizeCourseConditionFields(c) }))
  const features = studyInput.learning_features ?? []
  if (!Array.isArray(features) || features.some(v => !['feedback', 'practice', 'examples'].includes(v))) {
    return NextResponse.json({ error: 'Invalid learning activity features.' }, { status: 400 })
  }
  const opens = studyInput.enrollment_opens_at
  const closes = studyInput.enrollment_closes_at
  if ((opens && !Number.isFinite(Date.parse(opens))) || (closes && !Number.isFinite(Date.parse(closes))) ||
    (opens && closes && Date.parse(opens) >= Date.parse(closes))) {
    return NextResponse.json({ error: 'Enter a valid enrollment window.' }, { status: 400 })
  }

  const { data: study, error } = await db.operation('create_irb_study', {
    p_researcher_id: user.id,
    p_study: { ...canonicalStudy(studyInput), target_per_condition: targetPerCondition, variation_ids: studyInput.variation_ids, learning_features: features, enrollment_opens_at: opens || null, enrollment_closes_at: closes || null },
    p_conditions: normalizedConditions,
  })
  if (error) return NextResponse.json({ error: error.message }, { status: 409 })

  return NextResponse.json({ study })
}

export async function PATCH(req: NextRequest) {
  const limited = await applyRateLimit(req, { name: 'studies:update', limit: 60, windowMs: 60 * 60 * 1000 })
  if (limited) return limited

  const db = createServiceClient()
  const { user, error: authError } = await getUserFromRequest(req, db)
  if (!user) return NextResponse.json({ error: authError }, { status: 401 })

  const access = await getResearcherAccess(db, user)
  if (!access.isApproved) {
    return NextResponse.json(
      { code: 'researcher_not_approved', status: access.status, error: 'Researcher approval is required.' },
      { status: 403 }
    )
  }

  const body = await req.json() as { studyId?: string; status?: string }
  if (!body.studyId || !['draft', 'active', 'paused', 'closed'].includes(body.status ?? '')) {
    return NextResponse.json({ error: 'A valid studyId and status are required.' }, { status: 400 })
  }

  if (!(await isApprovedStudyResearcher(db, body.studyId, user)).allowed) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  if (body.status === 'active') {
    const [{ data: study }, { count: conditionCount }] = await Promise.all([
      db.from('studies').select('*').eq('id', body.studyId).maybeSingle(),
      db.from('conditions').select('id', { count: 'exact', head: true }).eq('study_id', body.studyId),
    ])

    if (!study || study.consent_text !== CONSENT_TEXT || study.consent_version !== CONSENT_REVISION || !validateStudyInfo(study) || (conditionCount ?? 0) < 2) {
      return NextResponse.json(
        { code: 'study_not_launchable', error: 'The current approved consent, study information, and at least two documented conditions are required.' },
        { status: 409 }
      )
    }
  }

  const { data: study, error } = await db
    .from('studies')
    .update({ status: body.status })
    .eq('id', body.studyId)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: error.code === 'P0001' ? 409 : 500 })
  return NextResponse.json({ study })
}
