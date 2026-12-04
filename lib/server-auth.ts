import { NextRequest } from 'next/server'
import type { DatabaseClient } from '@/lib/database'
import { sessionUser, type AppUser as User } from '@/lib/auth'
import { STUDY_PERSONNEL } from '@/lib/irb'
import { ResearcherApprovalStatus } from '@/lib/types'

export type ResearcherAccess = {
  status: ResearcherApprovalStatus
  isApproved: boolean
  protocolPersonnelName?: string | null
}

export async function getUserFromRequest(req: NextRequest, _db?: DatabaseClient) {
  void _db
  const user = await sessionUser(req.headers)
  return { user, error: user ? null : 'Unauthorized' }
}

export async function isStudyResearcher(db: DatabaseClient, studyId: string, researcherId: string) {
  const { data } = await db
    .from('study_researchers')
    .select('role')
    .eq('study_id', studyId)
    .eq('researcher_id', researcherId)
    .maybeSingle()

  return !!data
}

export async function getResearcherAccess(
  db: DatabaseClient,
  user: Pick<User, 'id' | 'email' | 'user_metadata'>
): Promise<ResearcherAccess> {
  const { data } = await db
    .from('researchers')
    .select('approval_status, protocol_personnel_name')
    .eq('id', user.id)
    .maybeSingle()

  if (!data && user.email && user.user_metadata?.account_type === 'researcher') {
    const { data: created } = await db
      .from('researchers')
      .upsert(
        {
          id: user.id,
          email: user.email.toLowerCase(),
          full_name: user.user_metadata?.full_name ?? '',
          approval_status: 'pending',
        },
        { onConflict: 'id' }
      )
      .select('approval_status, protocol_personnel_name')
      .single()

    const status = (created?.approval_status ?? 'pending') as ResearcherApprovalStatus
    const personnelName =
      typeof created?.protocol_personnel_name === 'string' ? created.protocol_personnel_name : null
    return {
      status,
      isApproved: status === 'approved' && STUDY_PERSONNEL.some(name => name === personnelName),
      protocolPersonnelName: personnelName,
    }
  }

  const status = (data?.approval_status ?? 'pending') as ResearcherApprovalStatus
  const personnelName =
    typeof data?.protocol_personnel_name === 'string' ? data.protocol_personnel_name : null
  return {
    status,
    isApproved: status === 'approved' && STUDY_PERSONNEL.some(name => name === personnelName),
    protocolPersonnelName: personnelName,
  }
}

export async function isAppAdmin(db: DatabaseClient, userId: string) {
  const { data } = await db
    .from('app_admins')
    .select('user_id')
    .eq('user_id', userId)
    .maybeSingle()

  return !!data
}

export async function isApprovedStudyResearcher(
  db: DatabaseClient,
  studyId: string,
  user: Pick<User, 'id' | 'email' | 'user_metadata'>
) {
  const access = await getResearcherAccess(db, user)
  if (!access.isApproved) return { allowed: false, status: access.status }

  const [isMember, isAdmin] = await Promise.all([
    isStudyResearcher(db, studyId, user.id),
    isAppAdmin(db, user.id),
  ])
  return { allowed: isMember || isAdmin, status: access.status }
}
