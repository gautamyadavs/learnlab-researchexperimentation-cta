import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/database'
import { getResearcherAccess, getUserFromRequest, isAppAdmin } from '@/lib/server-auth'

export async function GET(req: NextRequest) {
  const db = createServiceClient()
  const { user, error } = await getUserFromRequest(req, db)
  if (!user) return NextResponse.json({ error }, { status: 401 })

  const [access, admin] = await Promise.all([
    getResearcherAccess(db, user),
    isAppAdmin(db, user.id),
  ])

  return NextResponse.json({
    status: access.status,
    isApproved: access.isApproved,
    isAdmin: admin,
    accountType: user.user_metadata?.account_type ?? 'student',
    protocolPersonnelName: access.protocolPersonnelName ?? null,
  })
}
