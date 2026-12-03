import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/database'
import { getUserFromRequest } from '@/lib/server-auth'
import { applyRateLimit } from '@/lib/rate-limit'
import {
  savePostQuizDraft,
  startOrResumePostQuizAttempt,
  submitAiTutorTurn,
  submitPostQuizAttempt,
  submitTutorInteraction,
  syncPracticeArenaTimer,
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
    action?:
      | 'tutor_attempt'
      | 'ai_tutor_turn'
      | 'practice_timer_sync'
      | 'quiz_start'
      | 'quiz_draft'
      | 'quiz_submit'
    phase?: 'pre_test' | 'post_test'
    pageSlug?: string
    pageViewId?: string | null
    activityId?: string
    selectedChoiceIds?: string[]
    learnerResponseText?: string
    compositionMeta?: Record<string, unknown> | null
    compositionMetaByActivity?: Record<string, Record<string, unknown>> | null
    learnerDiagnosis?: string
    learnerRedesign?: string
    elapsedActiveMs?: number
    currentScenarioIndex?: number
    markExpired?: boolean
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
      if (
        !body.pageSlug ||
        !body.activityId ||
        (!Array.isArray(body.selectedChoiceIds) && typeof body.learnerResponseText !== 'string')
      ) {
        return NextResponse.json({ error: 'Missing activity submission fields.' }, { status: 400 })
      }
      const result = await submitTutorInteraction({
        participantId: body.participantId,
        userId: user.id,
        userEmail: user.email,
        pageSlug: body.pageSlug,
        pageViewId: body.pageViewId ?? null,
        activityId: body.activityId,
        selectedChoiceIds: Array.isArray(body.selectedChoiceIds) ? body.selectedChoiceIds : [],
        learnerResponseText: body.learnerResponseText,
        compositionMeta: body.compositionMeta ?? null,
      })
      return NextResponse.json(result)
    }

    if (body.action === 'ai_tutor_turn') {
      const aiLimited = await applyRateLimit(req, {
        name: 'course:ai-tutor',
        limit: 40,
        windowMs: 60 * 1000,
      })
      if (aiLimited) return aiLimited

      if (
        !body.pageSlug ||
        !body.activityId ||
        typeof body.learnerDiagnosis !== 'string' ||
        typeof body.learnerRedesign !== 'string'
      ) {
        return NextResponse.json({ error: 'Missing AI tutor submission fields.' }, { status: 400 })
      }
      const result = await submitAiTutorTurn({
        participantId: body.participantId,
        userId: user.id,
        userEmail: user.email,
        pageSlug: body.pageSlug,
        pageViewId: body.pageViewId ?? null,
        activityId: body.activityId,
        learnerDiagnosis: body.learnerDiagnosis,
        learnerRedesign: body.learnerRedesign,
        clientElapsedActiveMs: body.elapsedActiveMs,
        compositionMeta: body.compositionMeta ?? null,
      })
      return NextResponse.json(result)
    }

    if (body.action === 'practice_timer_sync') {
      if (!body.pageSlug || typeof body.elapsedActiveMs !== 'number') {
        return NextResponse.json({ error: 'Missing practice timer sync fields.' }, { status: 400 })
      }
      const result = await syncPracticeArenaTimer({
        participantId: body.participantId,
        userId: user.id,
        userEmail: user.email,
        pageSlug: body.pageSlug,
        pageViewId: body.pageViewId ?? null,
        elapsedActiveMs: body.elapsedActiveMs,
        currentScenarioIndex: body.currentScenarioIndex,
        markExpired: body.markExpired,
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
        compositionMetaByActivity: body.compositionMetaByActivity ?? null,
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
