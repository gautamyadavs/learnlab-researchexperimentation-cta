import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/database'
import {
  getResearcherAccess,
  getUserFromRequest,
  isAppAdmin,
  isApprovedStudyResearcher,
} from '@/lib/server-auth'
import { applyRateLimit } from '@/lib/rate-limit'
import { getPool, rows } from '@/lib/mysql/pool'
import {
  MailingListError,
  getMailingListDashboardSummary,
  getStudyAnnouncementPreview,
  queueStudyLaunchAnnouncement,
} from '@/lib/mailing-list'

export async function GET(req: NextRequest) {
  const db = createServiceClient()
  const { user } = await getUserFromRequest(req, db)
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const studyId = req.nextUrl.searchParams.get('studyId')?.trim()

  try {
    if (studyId) {
      const check = await isApprovedStudyResearcher(db, studyId, user)
      if (!check.allowed) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
      }
      const preview = await getStudyAnnouncementPreview(studyId)
      return NextResponse.json(preview, { headers: { 'Cache-Control': 'private, no-store' } })
    }

    const access = await getResearcherAccess(db, user)
    if (!access.isApproved) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const admin = await isAppAdmin(db, user.id)
    const allowedRows = admin
      ? await rows(getPool(), 'SELECT id FROM studies')
      : await rows(
          getPool(),
          'SELECT study_id AS id FROM study_researchers WHERE researcher_id=?',
          [user.id]
        )
    const summary = await getMailingListDashboardSummary(allowedRows.map(r => String(r.id)))
    return NextResponse.json(summary, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (err) {
    if (err instanceof MailingListError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status })
    }
    return NextResponse.json(
      { error: 'Unable to load mailing list announcement status.' },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  const limited = await applyRateLimit(req, {
    name: 'researcher:mailing-list-announce',
    limit: 10,
    windowMs: 10 * 60 * 1000,
  })
  if (limited) return limited

  const db = createServiceClient()
  const { user } = await getUserFromRequest(req, db)
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = (await req.json()) as { studyId?: unknown; allowResend?: unknown }
    const studyId = typeof body?.studyId === 'string' ? body.studyId.trim() : ''
    if (!studyId) {
      return NextResponse.json({ error: 'studyId is required.' }, { status: 400 })
    }

    const check = await isApprovedStudyResearcher(db, studyId, user)
    if (!check.allowed) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const result = await queueStudyLaunchAnnouncement({
      studyId,
      triggeredByUserId: user.id,
      allowResend: Boolean(body?.allowResend),
    })
    return NextResponse.json(result, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (err) {
    if (err instanceof MailingListError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: err.status })
    }
    return NextResponse.json(
      { error: 'Unable to queue mailing list announcement.' },
      { status: 500 }
    )
  }
}
