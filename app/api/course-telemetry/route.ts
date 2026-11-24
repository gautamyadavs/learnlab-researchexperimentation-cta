import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/database'
import { getUserFromRequest } from '@/lib/server-auth'
import { applyRateLimit } from '@/lib/rate-limit'
import { recordPageTelemetry } from '@/lib/courses/engine'
import { StudyError } from '@/lib/mysql/operations'

const ALLOWED_EVENTS = new Set([
  'page_enter',
  'page_heartbeat',
  'page_exit',
  'optional_open',
  'video_play',
])

export async function POST(req: NextRequest) {
  const limited = await applyRateLimit(req, { name: 'course:telemetry', limit: 600, windowMs: 60 * 1000 })
  if (limited) return limited

  const db = createServiceClient()
  const { user, error: authError } = await getUserFromRequest(req, db)
  if (!user?.email) {
    return NextResponse.json({ error: authError }, { status: 401 })
  }

  const body = (await req.json()) as {
    participantId?: string
    event?: 'page_enter' | 'page_heartbeat' | 'page_exit' | 'optional_open' | 'video_play'
    pageViewId?: string | null
    sessionKey?: string
    pageSlug?: string
    navigationFromSlug?: string | null
    navigationTrigger?: string
    activeVisibleMs?: number
    quizAttemptId?: string | null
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
      activeVisibleMs: body.activeVisibleMs ?? 0,
      quizAttemptId: body.quizAttemptId ?? null,
    })
    return NextResponse.json(result)
  } catch (err) {
    const status = err instanceof StudyError ? (err.message === 'Forbidden.' ? 403 : 409) : 500
    const message = err instanceof StudyError ? err.message : 'Could not record page telemetry.'
    return NextResponse.json({ error: message }, { status })
  }
}
