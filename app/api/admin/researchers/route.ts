import { STUDY_PERSONNEL } from '@/lib/irb'
import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/database'
import { getUserFromRequest, isAppAdmin } from '@/lib/server-auth'
import { applyRateLimit } from '@/lib/rate-limit'
import { ResearcherApprovalStatus } from '@/lib/types'
import { transaction, rows, insert } from '@/lib/mysql/pool'
import { randomUUID } from 'node:crypto'

const statuses: ResearcherApprovalStatus[] = ['pending', 'approved', 'suspended']

async function requireAdmin(req: NextRequest) {
  const db = createServiceClient()
  const { user, error } = await getUserFromRequest(req, db)
  if (!user) return { db, user: null, response: NextResponse.json({ error }, { status: 401 }) }
  if (!(await isAppAdmin(db, user.id))) {
    return { db, user: null, response: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) }
  }
  return { db, user, response: null }
}

export async function GET(req: NextRequest) {
  const limited = await applyRateLimit(req, { name: 'admin:researchers:list', limit: 120, windowMs: 60 * 1000 })
  if (limited) return limited

  const { db, response } = await requireAdmin(req)
  if (response) return response

  const { data, error } = await db
    .from('researchers')
    .select('id, email, full_name, approval_status, protocol_personnel_name, approved_at, approved_by, created_at')
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ researchers: data ?? [] })
}

export async function PATCH(req: NextRequest) {
  const limited = await applyRateLimit(req, { name: 'admin:researchers:update', limit: 60, windowMs: 60 * 60 * 1000 })
  if (limited) return limited

  const { user, response } = await requireAdmin(req)
  if (response || !user) return response

  const body = await req.json() as { researcherId?: string; status?: ResearcherApprovalStatus; note?: string; protocolPerson?: string; personnelVerified?: boolean }
  if (!body.researcherId || !body.status || !statuses.includes(body.status)) {
    return NextResponse.json({ error: 'A valid researcherId and status are required.' }, { status: 400 })
  }

  const approved = body.status === 'approved'
  if (approved && (!STUDY_PERSONNEL.some(name => name === body.protocolPerson) || body.personnelVerified !== true)) {
    return NextResponse.json({ error: 'Verify this account belongs to one of the four named CMU study personnel.' }, { status: 400 })
  }
  try {
    const researcher = await transaction(async connection => {
      const [existing] = await rows(connection, 'SELECT id FROM researchers WHERE id=? FOR UPDATE', [body.researcherId])
      if (!existing) return null
      await connection.execute(`UPDATE researchers SET approval_status=?,
        protocol_personnel_name=COALESCE(?,protocol_personnel_name),approved_at=?,approved_by=? WHERE id=?`,
        [body.status!,approved ? body.protocolPerson! : null,approved ? new Date() : null,approved ? user.id : null,body.researcherId!])
      await insert(connection, 'researcher_approval_events', {
        id:randomUUID(), researcher_id:body.researcherId, changed_by:user.id, status:body.status,
        note:approved ? `Verified named protocol personnel: ${body.protocolPerson}` : body.note?.trim() || null,
      })
      return (await rows(connection, 'SELECT id,email,full_name,approval_status,protocol_personnel_name,approved_at,approved_by,created_at FROM researchers WHERE id=?', [body.researcherId]))[0]
    })
    return researcher ? NextResponse.json({ researcher }) : NextResponse.json({ error:'Researcher not found' }, { status:404 })
  } catch {
    return NextResponse.json({ error:'Researcher access could not be updated.' }, { status:503 })
  }
}
