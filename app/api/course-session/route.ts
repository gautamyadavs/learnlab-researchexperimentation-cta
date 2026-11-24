import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/database'
import { getUserFromRequest } from '@/lib/server-auth'
import { applyRateLimit } from '@/lib/rate-limit'
import { loadNativeCourseSession } from '@/lib/courses/engine'
import { StudyError } from '@/lib/mysql/operations'

export async function GET(req: NextRequest) {
  const limited = await applyRateLimit(req, { name: 'course:session', limit: 240, windowMs: 60 * 1000 })
  if (limited) return limited

  const participantId = req.nextUrl.searchParams.get('participantId')
  const pageSlug = req.nextUrl.searchParams.get('pageSlug')
  if (!participantId) {
    return NextResponse.json({ error: 'Missing participantId' }, { status: 400 })
  }

  const db = createServiceClient()
  const { user, error: authError } = await getUserFromRequest(req, db)
  if (!user?.email) {
    return NextResponse.json({ error: authError }, { status: 401 })
  }

  try {
    const sessionData = await loadNativeCourseSession({
      participantId,
      userId: user.id,
      userEmail: user.email,
      requestedSlug: pageSlug,
    })
    return NextResponse.json(sessionData, {
      headers: { 'Cache-Control': 'private, no-store' },
    })
  } catch (err) {
    const status = err instanceof StudyError ? (err.message === 'Forbidden.' ? 403 : 409) : 500
    const message = err instanceof StudyError ? err.message : 'Could not load course session.'
    return NextResponse.json({ error: message }, { status })
  }
}
