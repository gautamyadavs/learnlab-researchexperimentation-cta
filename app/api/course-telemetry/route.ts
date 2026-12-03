import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/database'
import { getUserFromRequest } from '@/lib/server-auth'
import { applyRateLimit } from '@/lib/rate-limit'
import { recordPageTelemetry, type CourseTelemetryEvent } from '@/lib/courses/engine'
import { StudyError } from '@/lib/mysql/operations'

const ALLOWED_EVENTS = new Set<CourseTelemetryEvent>([
  'page_enter',
  'page_heartbeat',
  'page_exit',
  'nav_continue_click',
  'nav_previous_click',
  'course_finish_click',
  'optional_open',
  'optional_close',
  'carousel_nav_click',
  'ordering_reorder',
  'quiz_attempt_review_switch',
  'copy_blocked',
  'paste_blocked',
  'print_blocked',
  'assessment_focus_lost',
  'transcript_toggle',
  'video_play',
  'video_pause',
  'video_seek',
  'video_progress',
  'video_ended',
])

export async function POST(req: NextRequest) {
  const limited = await applyRateLimit(req, { name: 'course:telemetry', limit: 900, windowMs: 60 * 1000 })
  if (limited) return limited

  const db = createServiceClient()
  const { user, error: authError } = await getUserFromRequest(req, db)
  if (!user?.email) {
    return NextResponse.json({ error: authError }, { status: 401 })
  }

  const body = (await req.json()) as {
    participantId?: string
    event?: CourseTelemetryEvent
    pageViewId?: string | null
    sessionKey?: string
    pageSlug?: string
    navigationFromSlug?: string | null
    navigationTrigger?: string
    targetSlug?: string | null
    activeVisibleMs?: number
    quizAttemptId?: string | null
    activityId?: string | null
    mediaPositionS?: number | null
    videoDurationS?: number | null
    videoWatchMs?: number | null
    watchedRanges?: [number, number][] | null
    metadata?: Record<string, unknown> | null
  }

  if (
    !body.participantId ||
    !body.pageSlug ||
    !body.event ||
    !ALLOWED_EVENTS.has(body.event)
  ) {
    return NextResponse.json({ error: 'Invalid page telemetry request.' }, { status: 400 })
  }

  try {
    const result = await recordPageTelemetry({
      participantId: body.participantId,
      userId: user.id,
      userEmail: user.email,
      event: body.event,
      pageViewId: body.pageViewId ?? null,
      sessionKey: body.sessionKey ?? 'default',
      pageSlug: body.pageSlug,
      navigationFromSlug: body.navigationFromSlug ?? null,
      navigationTrigger: body.navigationTrigger ?? 'initial_entry',
      targetSlug: body.targetSlug ?? null,
      activeVisibleMs: body.activeVisibleMs ?? 0,
      quizAttemptId: body.quizAttemptId ?? null,
      activityId: body.activityId ?? null,
      mediaPositionS: body.mediaPositionS ?? null,
      videoDurationS: body.videoDurationS ?? null,
      videoWatchMs: body.videoWatchMs ?? null,
      watchedRanges: Array.isArray(body.watchedRanges) ? body.watchedRanges : null,
      metadata: body.metadata && typeof body.metadata === 'object' ? body.metadata : null,
    })
    return NextResponse.json(result)
  } catch (err) {
    const status = err instanceof StudyError ? (err.message === 'Forbidden.' ? 403 : 409) : 500
    const message = err instanceof StudyError ? err.message : 'Could not record page telemetry.'
    return NextResponse.json({ error: message }, { status })
  }
}
