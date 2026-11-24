import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/database'
import { getUserFromRequest, isApprovedStudyResearcher } from '@/lib/server-auth'
import { applyRateLimit } from '@/lib/rate-limit'
import { exportStudyDataShopXml } from '@/lib/courses/engine'

export async function GET(req: NextRequest) {
  const limited = await applyRateLimit(req, { name: 'exports:datashop', limit: 20, windowMs: 60 * 1000 })
  if (limited) return limited

  const studyId = req.nextUrl.searchParams.get('studyId')
  if (!studyId) {
    return NextResponse.json({ error: 'Missing studyId' }, { status: 400 })
  }

  const db = createServiceClient()
  const { user, error: authError } = await getUserFromRequest(req, db)
  if (!user) return NextResponse.json({ error: authError }, { status: 401 })

  const access = await isApprovedStudyResearcher(db, studyId, user)
  if (!access.allowed) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { data: study, error } = await db
    .from('studies')
    .select('id, title')
    .eq('id', studyId)
    .maybeSingle()
  if (error) return NextResponse.json({ error: 'Could not load study.' }, { status: 500 })
  if (!study) return NextResponse.json({ error: 'Study not found' }, { status: 404 })

  const mode = req.nextUrl.searchParams.get('mode') === 'restricted_research'
    ? 'restricted_research'
    : 'datashop_anon'
  const includeCustomFields = req.nextUrl.searchParams.get('customFields') === 'true'

  try {
    const xml = await exportStudyDataShopXml({
      studyId: String(study.id),
      mode,
      includeCustomFields,
    })
    const safeName = String(study.title).replace(/[^a-z0-9]/gi, '_').toLowerCase()
    const suffix = mode === 'restricted_research' ? 'restricted_research' : 'datashop_v4'
    return new NextResponse(xml, {
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Content-Disposition': `attachment; filename="${safeName}_${suffix}.xml"`,
        'Cache-Control': 'private, no-store',
      },
    })
  } catch {
    return NextResponse.json(
      { error: 'Could not generate DataShop XML export. No partial output was produced.' },
      { status: 500 }
    )
  }
}
