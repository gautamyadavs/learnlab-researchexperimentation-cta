import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/database'
import { getUserFromRequest, isApprovedStudyResearcher } from '@/lib/server-auth'
import { applyRateLimit } from '@/lib/rate-limit'
import { exportStudyCourseTelemetry, type CourseTelemetryExportKind } from '@/lib/courses/engine'
import { exportStudyCertificatesTelemetry } from '@/lib/certificates'

const ALLOWED_KINDS = new Set<CourseTelemetryExportKind>([
  'page_views',
  'page_time_summary',
  'course_events',
  'quiz_attempts',
  'item_interactions',
  'ai_tutor_turns',
  'manual_grade_reviews',
  'analytics_summary',
])

export async function GET(req: NextRequest) {
  const limited = await applyRateLimit(req, { name: 'exports:course-telemetry', limit: 60, windowMs: 60 * 1000 })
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

  const requestedKind = req.nextUrl.searchParams.get('kind') ?? 'page_views'
  const safeName = String(study.title).replace(/[^a-z0-9]/gi, '_').toLowerCase()

  if (requestedKind === 'certificates') {
    const certFormat = req.nextUrl.searchParams.get('format') === 'json' ? 'json' : 'csv'
    try {
      const out = await exportStudyCertificatesTelemetry(String(study.id))
      return new NextResponse(
        certFormat === 'json' ? JSON.stringify(out.records, null, 2) : out.csv,
        {
          headers: {
            'Content-Type':
              certFormat === 'json' ? 'application/json' : 'text/csv; charset=utf-8',
            'Content-Disposition': `attachment; filename="${safeName}_course_certificates.${certFormat}"`,
            'Cache-Control': 'private, no-store',
          },
        }
      )
    } catch {
      return NextResponse.json(
        { error: 'Could not export course certificates. No partial output was produced.' },
        { status: 500 }
      )
    }
  }

  const rawKind = requestedKind as CourseTelemetryExportKind
  const kind: CourseTelemetryExportKind = ALLOWED_KINDS.has(rawKind) ? rawKind : 'page_views'
  const format =
    kind === 'analytics_summary' || req.nextUrl.searchParams.get('format') === 'json'
      ? 'json'
      : 'csv'

  try {
    const out = await exportStudyCourseTelemetry({
      studyId: String(study.id),
      kind,
    })
    if (kind === 'analytics_summary') {
      return NextResponse.json(out.records, {
        headers: { 'Cache-Control': 'private, no-store' },
      })
    }
    return new NextResponse(
      format === 'json' ? JSON.stringify(out.records, null, 2) : out.csv,
      {
        headers: {
          'Content-Type': format === 'json' ? 'application/json' : 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${safeName}_${kind}.${format}"`,
          'Cache-Control': 'private, no-store',
        },
      }
    )
  } catch {
    return NextResponse.json(
      { error: 'Could not export course telemetry. No partial output was produced.' },
      { status: 500 }
    )
  }
}
