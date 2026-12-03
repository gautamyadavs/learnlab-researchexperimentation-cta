import { NextRequest, NextResponse } from 'next/server'
import { applyRateLimit } from '@/lib/rate-limit'
import { MailingListError, subscribeToCourseMailingList } from '@/lib/mailing-list'

export async function POST(req: NextRequest) {
  const limited = await applyRateLimit(req, {
    name: 'public:mailing-list-subscribe',
    limit: 12,
    windowMs: 10 * 60 * 1000,
  })
  if (limited) return limited

  try {
    const body = (await req.json()) as { email?: unknown }
    const result = await subscribeToCourseMailingList(body?.email)
    return NextResponse.json(result, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (err) {
    if (err instanceof MailingListError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status })
    }
    return NextResponse.json(
      { error: 'Unable to save mailing list subscription right now.' },
      { status: 500 }
    )
  }
}
