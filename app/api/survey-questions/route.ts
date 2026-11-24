import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/database'
import { getUserFromRequest, isApprovedStudyResearcher } from '@/lib/server-auth'
import { canonicalQuestion, QUESTION_BANK } from '@/lib/irb'
import { applyRateLimit } from '@/lib/rate-limit'
import { SurveyType } from '@/lib/types'

type SurveyQuestionInput = {
  conditionId?: string
  surveyType?: SurveyType
  bankId?: number
  administrationPurpose?: string
  isRequired?: boolean
  orderIndex?: number
}

export async function POST(req: NextRequest) {
  const limited = await applyRateLimit(req, { name: 'survey-questions:create', limit: 120, windowMs: 60 * 60 * 1000 })
  if (limited) return limited

  const db = createServiceClient()
  const { user, error: authError } = await getUserFromRequest(req, db)
  if (!user) return NextResponse.json({ error: authError }, { status: 401 })

  const body = await req.json() as SurveyQuestionInput
  if (!body.conditionId || !['pre', 'post'].includes(body.surveyType ?? '')) {
    return NextResponse.json({ error: 'A condition and valid survey type are required.' }, { status: 400 })
  }

  const { data: condition } = await db
    .from('conditions')
    .select('study_id')
    .eq('id', body.conditionId)
    .maybeSingle()
  if (!condition) return NextResponse.json({ error: 'Condition not found' }, { status: 404 })

  const access = await isApprovedStudyResearcher(db, condition.study_id, user)
  if (!access.allowed) {
    const code = access.status === 'approved' ? 'forbidden' : 'researcher_not_approved'
    return NextResponse.json({ code, status: access.status, error: 'Forbidden' }, { status: 403 })
  }

  let canonical
  try {
    if (['questionText', 'questionType', 'optionsJson', 'question_text', 'question_type', 'options_json'].some(key => key in body)) {
      throw new Error('Question wording and options are fixed by the submitted bank.')
    }
    canonical = canonicalQuestion(body.bankId, false, body.surveyType)
    if (body.bankId === 3 && !['enrollment_administration', 'compliance'].includes(body.administrationPurpose ?? '')) throw new Error('Country or jurisdiction is permitted only for enrollment administration or compliance.')
    const entry = QUESTION_BANK.find(q => q.id === body.bankId)!
    if (entry.parentId) {
      const { data: parent } = await db.from('survey_questions').select('id')
        .eq('condition_id', body.conditionId!).eq('survey_type', body.surveyType!).eq('bank_id', entry.parentId).maybeSingle()
      if (!parent) throw new Error('Add the parent question to this survey first.')
    }
    if (entry.feature) {
      const { data: study } = await db.from('studies').select('learning_features').eq('id', condition.study_id).single()
      if (!study?.learning_features?.includes(entry.feature)) throw new Error('This item requires the corresponding learning activity feature.')
    }
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 })
  }

  const { data: question, error } = await db
    .from('survey_questions')
    .insert({
      condition_id: body.conditionId,
      survey_type: body.surveyType,
      ...canonical,
      administration_purpose: body.bankId === 3 ? body.administrationPurpose : null,
      is_required: body.isRequired ?? true,
      order_index: Math.max(0, Number(body.orderIndex ?? 0)),
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 409 })
  return NextResponse.json({ question })
}

export async function DELETE(req: NextRequest) {
  const limited = await applyRateLimit(req, { name: 'survey-questions:delete', limit: 120, windowMs: 60 * 60 * 1000 })
  if (limited) return limited

  const db = createServiceClient()
  const { user, error: authError } = await getUserFromRequest(req, db)
  if (!user) return NextResponse.json({ error: authError }, { status: 401 })

  const questionId = req.nextUrl.searchParams.get('id')
  if (!questionId) return NextResponse.json({ error: 'Missing id' }, { status: 400 })

  const { data: question } = await db
    .from('survey_questions')
    .select('condition_id, conditions!inner(study_id)')
    .eq('id', questionId)
    .maybeSingle()
  const relation = question?.conditions as unknown as { study_id: string } | { study_id: string }[] | null
  const studyId = Array.isArray(relation) ? relation[0]?.study_id : relation?.study_id
  if (!studyId) return NextResponse.json({ error: 'Question not found' }, { status: 404 })

  const access = await isApprovedStudyResearcher(db, studyId, user)
  if (!access.allowed) {
    const code = access.status === 'approved' ? 'forbidden' : 'researcher_not_approved'
    return NextResponse.json({ code, status: access.status, error: 'Forbidden' }, { status: 403 })
  }

  const { error } = await db.from('survey_questions').delete().eq('id', questionId)
  if (error) return NextResponse.json({ error: error.message }, { status: 409 })
  return NextResponse.json({ ok: true })
}
