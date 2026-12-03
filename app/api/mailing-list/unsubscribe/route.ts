import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/database'
import { getResearcherAccess, getUserFromRequest } from '@/lib/server-auth'
import { applyRateLimit } from '@/lib/rate-limit'
import {
  MailingListError,
  unsubscribeByCapabilityToken,
  unsubscribeByEmailManual,
} from '@/lib/mailing-list'

export async function POST(req: NextRequest) {
  const limited = await applyRateLimit(req, {
    name: 'public:mailing-list-unsubscribe',
    limit: 30,
    windowMs: 10 * 60 * 1000,
  })
  if (limited) return limited

  try {
    const body = (await req.json()) as { token?: unknown; email?: unknown }

    // Capability-token unsubscribe from a subscriber's personal announcement link
    if (typeof body?.token === 'string' && body.token.trim()) {
      const result = await unsubscribeByCapabilityToken(body.token)
      return NextResponse.json(result, { headers: { 'Cache-Control': 'private, no-store' } })
    }

    // Manual email unsubscribe by an approved study researcher (honoring emailed Unsubscribe requests)
    if (typeof body?.email === 'string' && body.email.trim()) {
      const db = createServiceClient()
      const { user } = await getUserFromRequest(req, db)
      if (!user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
      }
      const access = await getResearcherAccess(db, user)
      if (!access.isApproved) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
      }
      const result = await unsubscribeByEmailManual(body.email)
      return NextResponse.json(result, { headers: { 'Cache-Control': 'private, no-store' } })
    }

    return NextResponse.json({ error: 'Unsubscribe token or email is required.' }, { status: 400 })
  } catch (err) {
    if (err instanceof MailingListError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status })
    }
    return NextResponse.json(
      { error: 'Unable to process unsubscribe request right now.' },
      { status: 500 }
    )
  }
}
