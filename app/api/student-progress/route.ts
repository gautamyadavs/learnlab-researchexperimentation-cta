import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/database'
import { getUserFromRequest } from '@/lib/server-auth'
import { ScreenerAnswer } from '@/lib/enrollment'
import { hasMaterialAccess, questionApplies, validBankResponse } from '@/lib/irb'
import { applyRateLimit } from '@/lib/rate-limit'

type ProgressAction = 'pre_survey' | 'course_complete' | 'post_survey'

type ProgressBody = {
  participantId?: string
  action?: ProgressAction
  responses?: unknown
}

type ParticipantRow = {
  id: string
  email: string
  student_auth_id: string | null
  access_expires_at: string | null
  withdrawn_at: string | null
  completed_pre_survey: boolean
  completed_course: boolean
  condition_id: string | null
}

type SurveyQuestionRow = {
  id: string
  bank_id: number
  is_required: boolean | null
}

function normalizeResponses(value: unknown): ScreenerAnswer[] {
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

export async function POST(req: NextRequest) {
  const limited = await applyRateLimit(req, { name: 'student:progress', limit: 40, windowMs: 60 * 1000 })
  if (limited) return limited

  const db = createServiceClient()
  const { user, error: authError } = await getUserFromRequest(req, db)
  if (!user?.email) return NextResponse.json({ error: authError }, { status: 401 })

  const body = (await req.json()) as ProgressBody
  if (!body.participantId || !['pre_survey', 'course_complete', 'post_survey'].includes(body.action ?? '')) {
    return NextResponse.json({ error: 'Missing participantId or action' }, { status: 400 })
  }

  const { data: participantData } = await db
    .from('participants')
    .select('id, email, student_auth_id, condition_id, access_expires_at, withdrawn_at, completed_pre_survey, completed_course')
    .eq('id', body.participantId)
    .maybeSingle()

  if (!participantData) return NextResponse.json({ error: 'Participant not found' }, { status: 404 })
  const participant = participantData as ParticipantRow
  const ownsParticipant =
    (participant.student_auth_id === user.id || (!participant.student_auth_id && participant.email === user.email))
  if (!ownsParticipant) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  if (!hasMaterialAccess(participant.access_expires_at) || participant.withdrawn_at) {
    return NextResponse.json({ error: 'Research activity is no longer available for this enrollment.' }, { status: 409 })
  }
  if (body.action === 'post_survey' && !participant.completed_course) {
    return NextResponse.json({ error: 'Complete the learning activity before the post-survey.' }, { status: 409 })
  }

  if (!participant.condition_id) {
    return NextResponse.json({ error: 'No condition assigned' }, { status: 409 })
  }

  if (body.action === 'course_complete') {
    const { error } = await db.operation('record_student_progress', {
      p_participant_id: participant.id, p_student_auth_id: user.id,
      p_email: user.email, p_action: body.action, p_responses: {},
    })
    if (error) return NextResponse.json({ error: error.message }, { status: error.code === 'P0001' ? 409 : 500 })
    return NextResponse.json({ ok: true })
  }

  const surveyType = body.action === 'pre_survey' ? 'pre' : 'post'
  const { data: questionsData, error: questionsError } = await db
    .from('survey_questions')
    .select('id, bank_id, is_required')
    .eq('condition_id', participant.condition_id)
    .eq('survey_type', surveyType)
  if (questionsError) return NextResponse.json({ error: 'Could not load survey questions.' }, { status: 500 })
  const questions = (questionsData ?? []) as SurveyQuestionRow[]
  const responses = normalizeResponses(body.responses)
  const responseMap = new Map(responses.map(response => [response.questionId, response.responseValue]))

  const bankAnswers = Object.fromEntries(questions.map(q => [q.bank_id, responseMap.get(q.id) ?? '']))
  if (responses.some(response => {
    const q = questions.find(q => q.id === response.questionId)
    return !q || !validBankResponse(q.bank_id, response.responseValue)
  })) return NextResponse.json({ error: 'Invalid survey response.' }, { status: 400 })
  const applicable = questions.filter(q => questionApplies(q.bank_id, bankAnswers))
  const missing = applicable.filter(question => question.is_required && !responseMap.get(question.id)?.trim())
  if (missing.length > 0) {
    return NextResponse.json({ error: 'Please answer every required question.' }, { status: 400 })
  }

  const { error } = await db.operation('record_student_progress', {
    p_participant_id: participant.id,
    p_student_auth_id: user.id,
    p_email: user.email,
    p_action: body.action,
    p_responses: Object.fromEntries(responses.filter(r => applicable.some(q => q.id === r.questionId)).map(r => [r.questionId, r.responseValue])),
  })
  if (error) return NextResponse.json({ error: error.message }, { status: error.code === 'P0001' ? 400 : 500 })
  return NextResponse.json({ ok: true })
}
