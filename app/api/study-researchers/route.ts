import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/database'
import { getUserFromRequest, isApprovedStudyResearcher } from '@/lib/server-auth'
import { applyRateLimit } from '@/lib/rate-limit'
import { STUDY_PERSONNEL } from '@/lib/irb'
import { getPool, rows } from '@/lib/mysql/pool'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  const studyId = req.nextUrl.searchParams.get('studyId')
  if (!studyId) return NextResponse.json({ error: 'Missing studyId' }, { status: 400 })

  const db = createServiceClient()
  const { user, error: authError } = await getUserFromRequest(req, db)
  if (!user) return NextResponse.json({ error: authError }, { status: 401 })

  const access = await isApprovedStudyResearcher(db, studyId, user)
  if (!access.allowed) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const [members, approvedResearchers] = await Promise.all([
    rows(
      getPool(),
      `SELECT sr.researcher_id, sr.role, r.full_name, r.email, r.protocol_personnel_name
       FROM study_researchers sr
       JOIN researchers r ON r.id = sr.researcher_id
       WHERE sr.study_id = ?
       ORDER BY sr.role DESC, r.email ASC`,
      [studyId]
    ),
    rows(
      getPool(),
      `SELECT id, full_name, email, protocol_personnel_name
       FROM researchers
       WHERE approval_status = 'approved' AND protocol_personnel_name IS NOT NULL
       ORDER BY email ASC`
    ),
  ])

  const eligibleToAdd = approvedResearchers.filter(
    r =>
      STUDY_PERSONNEL.some(name => name === r.protocol_personnel_name) &&
      !members.some(m => m.researcher_id === r.id)
  )

  return NextResponse.json(
    { members, eligibleToAdd },
    { headers: { 'Cache-Control': 'private, no-store' } }
  )
}

export async function POST(req: NextRequest) {
  const limited = await applyRateLimit(req, {
    name: 'study-researchers:add',
    limit: 20,
    windowMs: 60 * 60 * 1000,
  })
  if (limited) return limited

  const db = createServiceClient()
  const { user, error: authError } = await getUserFromRequest(req, db)
  if (!user) return NextResponse.json({ error: authError }, { status: 401 })

  const body = (await req.json()) as { studyId?: string; researcherId?: string }
  if (!body.studyId || !body.researcherId) {
    return NextResponse.json({ error: 'Missing studyId or researcherId' }, { status: 400 })
  }

  const access = await isApprovedStudyResearcher(db, body.studyId, user)
  if (!access.allowed) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const [target] = await rows(
    getPool(),
    `SELECT id, approval_status, protocol_personnel_name
     FROM researchers
     WHERE id = ?`,
    [body.researcherId]
  )
  if (
    !target ||
    target.approval_status !== 'approved' ||
    !STUDY_PERSONNEL.some(name => name === target.protocol_personnel_name)
  ) {
    return NextResponse.json(
      { error: 'Only approved protocol researchers on STUDY2026_00000371 can be added.' },
      { status: 400 }
    )
  }

  await getPool().query(
    'INSERT IGNORE INTO study_researchers (study_id, researcher_id, role) VALUES (?, ?, ?)',
    [body.studyId, body.researcherId, 'member']
  )

  return NextResponse.json({ ok: true })
}
