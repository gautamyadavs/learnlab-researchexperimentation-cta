import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/database'
import { getUserFromRequest, getResearcherAccess, isAppAdmin, isApprovedStudyResearcher } from '@/lib/server-auth'
import { getPool, rows } from '@/lib/mysql/pool'
export const runtime='nodejs'
export async function GET(req:NextRequest){
  const db=createServiceClient(), {user}=await getUserFromRequest(req,db)
  if(!user)return NextResponse.json({error:'Unauthorized'},{status:401})
  if(!(await getResearcherAccess(db,user)).isApproved)return NextResponse.json({error:'Researcher approval is required.'},{status:403})
  const studyId=req.nextUrl.searchParams.get('studyId')
  if(studyId){
    if(!(await isApprovedStudyResearcher(db,studyId,user)).allowed)return NextResponse.json({error:'Forbidden'},{status:403})
    const [study]=await rows(getPool(),'SELECT * FROM studies WHERE id=?',[studyId])
    if(!study)return NextResponse.json({error:'Study not found'},{status:404})
    const [conditions,screeners,surveys]=await Promise.all([
      rows(getPool(),'SELECT * FROM conditions WHERE study_id=? ORDER BY display_order',[studyId]),
      rows(getPool(),'SELECT * FROM background_check_questions WHERE study_id=? ORDER BY order_index',[studyId]),
      rows(getPool(),'SELECT q.* FROM survey_questions q JOIN conditions c ON c.id=q.condition_id WHERE c.study_id=? ORDER BY q.order_index',[studyId]),
    ])
    return NextResponse.json({study,conditions,screeners,surveys},{headers:{'Cache-Control':'private, no-store'}})
  }
  const admin=await isAppAdmin(db,user.id)
  const studies=admin
    ? await rows(getPool(),`SELECT s.*,(SELECT COUNT(*) FROM participants p WHERE p.study_id=s.id) AS participant_count,
        (SELECT COUNT(*) FROM irb_consent_ledger l WHERE l.study_id=s.id) AS consented_count,
        (SELECT SUM(COALESCE(c.max_enrollments,s.target_per_condition)) FROM conditions c WHERE c.study_id=s.id) AS seat_count
        FROM studies s ORDER BY s.created_at DESC`)
    : await rows(getPool(),`SELECT s.*,(SELECT COUNT(*) FROM participants p WHERE p.study_id=s.id) AS participant_count,
        (SELECT COUNT(*) FROM irb_consent_ledger l WHERE l.study_id=s.id) AS consented_count,
        (SELECT SUM(COALESCE(c.max_enrollments,s.target_per_condition)) FROM conditions c WHERE c.study_id=s.id) AS seat_count
        FROM studies s JOIN study_researchers sr ON sr.study_id=s.id WHERE sr.researcher_id=? ORDER BY s.created_at DESC`,[user.id])
  return NextResponse.json({studies},{headers:{'Cache-Control':'private, no-store'}})
}
