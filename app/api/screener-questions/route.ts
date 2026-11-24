import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/database'
import { getUserFromRequest, isApprovedStudyResearcher } from '@/lib/server-auth'
import { canonicalQuestion } from '@/lib/irb'
import { applyRateLimit } from '@/lib/rate-limit'


type ScreenerQuestionInput = {
  studyId?: string
  bankId?: number
  administrationPurpose?: string
  correctAnswer?: string
  orderIndex?: number
}

export async function POST(req: NextRequest) {
  const limited = await applyRateLimit(req, { name: 'screener-questions:create', limit: 120, windowMs: 60 * 60 * 1000 })
  if (limited) return limited

  const db = createServiceClient()
  const { user, error: authError } = await getUserFromRequest(req, db)
  if (!user) return NextResponse.json({ error: authError }, { status: 401 })

  const body = await req.json() as ScreenerQuestionInput
  if (!body.studyId) return NextResponse.json({ error: 'Study is required.' }, { status: 400 })

  const access = await isApprovedStudyResearcher(db, body.studyId, user)
  if (!access.allowed) {
    const code = access.status === 'approved' ? 'forbidden' : 'researcher_not_approved'
    return NextResponse.json({ code, status: access.status, error: 'Forbidden' }, { status: 403 })
  }

  let canonical
  try {
    if (['questionText', 'questionType', 'optionsJson', 'question_text', 'question_type', 'options_json'].some(key => key in body)) {
      throw new Error('Question wording and options are fixed by the submitted bank.')
    }
    canonical = canonicalQuestion(body.bankId, true)
    if (body.bankId === 3 && !['enrollment_administration', 'compliance'].includes(body.administrationPurpose ?? '')) throw new Error('Country or jurisdiction is permitted only for enrollment administration or compliance.')
    const choices = canonical.options_json?.choices ?? []
    const accepted = (body.correctAnswer ?? '').split('||').filter(Boolean)
    if (accepted.some(value => !choices.includes(value))) throw new Error('Eligibility rules must use exact bank response options.')
    if (body.bankId === 2 && body.correctAnswer !== 'Yes') throw new Error('English comprehension requires Yes.')
    if (typeof body.bankId === 'number' && body.bankId >= 4 && body.bankId <= 7 && !accepted.length) throw new Error('Prior-knowledge screening requires predefined entry criteria; otherwise use the background survey.')
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 })
  }

  const { data: question, error } = await db
    .from('background_check_questions')
    .insert({
      study_id: body.studyId,
      ...canonical,
      administration_purpose: body.bankId === 3 ? body.administrationPurpose : null,
      correct_answer: body.correctAnswer?.trim() ?? '',
      order_index: Math.max(0, Number(body.orderIndex ?? 0)),
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 409 })

  await db.from('studies').update({ has_background_check: true }).eq('id', body.studyId)
  return NextResponse.json({ question })
}

export async function DELETE(req: NextRequest) {
  const limited = await applyRateLimit(req, { name: 'screener-questions:delete', limit: 120, windowMs: 60 * 60 * 1000 })
  if (limited) return limited

  const db = createServiceClient()
  const { user, error: authError } = await getUserFromRequest(req, db)
  if (!user) return NextResponse.json({ error: authError }, { status: 401 })

  const questionId = req.nextUrl.searchParams.get('id')
  if (!questionId) return NextResponse.json({ error: 'Missing id' }, { status: 400 })

  const { data: question } = await db
    .from('background_check_questions')
    .select('study_id')
    .eq('id', questionId)
    .maybeSingle()
  if (!question) return NextResponse.json({ error: 'Question not found' }, { status: 404 })

  const access = await isApprovedStudyResearcher(db, question.study_id, user)
  if (!access.allowed) {
    const code = access.status === 'approved' ? 'forbidden' : 'researcher_not_approved'
    return NextResponse.json({ code, status: access.status, error: 'Forbidden' }, { status: 403 })
  }

  const { error } = await db.from('background_check_questions').delete().eq('id', questionId)
  if (error) return NextResponse.json({ error: error.message }, { status: 409 })
  return NextResponse.json({ ok: true })
}
