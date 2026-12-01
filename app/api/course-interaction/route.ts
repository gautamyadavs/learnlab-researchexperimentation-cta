import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/database'
import { getUserFromRequest } from '@/lib/server-auth'
import { applyRateLimit } from '@/lib/rate-limit'
import {
  savePostQuizDraft,
  startOrResumePostQuizAttempt,
  submitPostQuizAttempt,
  submitTutorInteraction,
} from '@/lib/courses/engine'
import { StudyError } from '@/lib/mysql/operations'

export async function POST(req: NextRequest) {
  const limited = await applyRateLimit(req, { name: 'course:interaction', limit: 240, windowMs: 60 * 1000 })
  if (limited) return limited

  const db = createServiceClient()
  const { user, error: authError } = await getUserFromRequest(req, db)
  if (!user?.email) {
    return NextResponse.json({ error: authError }, { status: 401 })
  }

  const body = (await req.json()) as {
    participantId?: string
    action?: 'tutor_attempt' | 'quiz_start' | 'quiz_draft' | 'quiz_submit'
    phase?: 'pre_test' | 'post_test'
    pageSlug?: string
    pageViewId?: string | null
    activityId?: string
    selectedChoiceIds?: string[]
    quizAttemptId?: string
    selection?: { id: string; at: string }
    requireSavedAnswers?: boolean
    answers?: Record<string, string>
  }

  if (!body.participantId || !body.action) {
    return NextResponse.json({ error: 'Missing participantId or action.' }, { status: 400 })
  }

  try {
    if (body.action === 'tutor_attempt') {
      if (!body.pageSlug || !body.activityId || !Array.isArray(body.selectedChoiceIds)) {
        return NextResponse.json({ error: 'Missing activity submission fields.' }, { status: 400 })
      }
      const result = await submitTutorInteraction({
        participantId: body.participantId,
        userId: user.id,
        userEmail: user.email,
        pageSlug: body.pageSlug,
        pageViewId: body.pageViewId ?? null,
        activityId: body.activityId,
        selectedChoiceIds: body.selectedChoiceIds,
      })
      return NextResponse.json(result)
    }

    if (body.action === 'quiz_start') {
      const result = await startOrResumePostQuizAttempt({
        participantId: body.participantId,
        userId: user.id,
        userEmail: user.email,
        phase: body.phase === 'pre_test' ? 'pre_test' : 'post_test',
        pageViewId: body.pageViewId ?? null,
      })
      return NextResponse.json({ ...result, serverTime: Date.now() })
    }

    if (body.action === 'quiz_draft') {
      if (!body.quizAttemptId || !body.answers || typeof body.answers !== 'object') {
        return NextResponse.json({ error: 'Missing quizAttemptId or draft answers.' }, { status: 400 })
      }
      const result = await savePostQuizDraft({
        participantId: body.participantId,
        userId: user.id,
        userEmail: user.email,
        quizAttemptId: body.quizAttemptId,
        pageViewId: body.pageViewId ?? null,
        draftAnswers: body.answers,
        selection: body.selection,
      })
      return NextResponse.json(result)
    }

    if (body.action === 'quiz_submit') {
      if (!body.quizAttemptId || !body.answers || typeof body.answers !== 'object') {
        return NextResponse.json({ error: 'Missing quizAttemptId or answers.' }, { status: 400 })
      }
      const result = await submitPostQuizAttempt({
        participantId: body.participantId,
        userId: user.id,
        userEmail: user.email,
        quizAttemptId: body.quizAttemptId,
        pageViewId: body.pageViewId ?? null,
        answers: body.answers,
        requireSavedAnswers: body.requireSavedAnswers === true,
      })
      return NextResponse.json(result)
    }

    return NextResponse.json({ error: 'Unsupported interaction action.' }, { status: 400 })
  } catch (err) {
    const status = err instanceof StudyError ? (err.message === 'Forbidden.' ? 403 : 409) : 500
    const message = err instanceof StudyError ? err.message : 'Could not process course interaction.'
    return NextResponse.json({ error: message }, { status })
  }
}
