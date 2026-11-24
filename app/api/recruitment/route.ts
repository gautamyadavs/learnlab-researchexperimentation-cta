import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/database'
import { getUserFromRequest, isApprovedStudyResearcher } from '@/lib/server-auth'
import { getPool, rows } from '@/lib/mysql/pool'
import { CONSENT_REVISION, CONSENT_TEXT, PARTICIPANT_LIMIT, studySeatLimit, type IrbStudyInfo } from '@/lib/irb'
import { recruitmentEmail } from '@/lib/recruitment'

export async function GET(req: NextRequest) {
  const studyId=req.nextUrl.searchParams.get('studyId')
  const db=createServiceClient(),{user}=await getUserFromRequest(req,db)
  if (!user) return NextResponse.json({error:'Unauthorized'},{status:401})
  if (!studyId || !(await isApprovedStudyResearcher(db,studyId,user)).allowed) return NextResponse.json({error:'Forbidden'},{status:403})
  const [study]=await rows(getPool(),'SELECT * FROM studies WHERE id=?',[studyId])
  if (!study || study.consent_version!==CONSENT_REVISION || study.consent_text!==CONSENT_TEXT) return NextResponse.json({error:'Current approved materials are required.'},{status:409})
  const [count]=await rows(getPool(),'SELECT COUNT(*) n FROM irb_consent_ledger WHERE study_id=?',[studyId])
  if (Number(count.n)>0) return NextResponse.json({error:'Prepare the new-study announcement before enrollment begins. Recruitment after enrollment starts needs a current seat review.'},{status:409})
  try {
    const conditions=await rows(getPool(),'SELECT max_enrollments FROM conditions WHERE study_id=?',[studyId])
    const [capacity]=await rows(getPool(),'SELECT consented_count FROM protocol_capacity WHERE id=1')
    const text=recruitmentEmail(study as IrbStudyInfo,studySeatLimit(conditions,study.target_per_condition),PARTICIPANT_LIMIT-Number(capacity.consented_count))
    return new NextResponse(text,{headers:{'Content-Type':'text/plain; charset=utf-8','Content-Disposition':'attachment; filename="learnlab-recruitment-email.txt"','Cache-Control':'private, no-store'}})
  } catch {
    return NextResponse.json({error:'Study values or seat capacity require review before recruitment.'},{status:409})
  }
}
