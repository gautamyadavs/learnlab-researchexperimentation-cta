import { NextRequest, NextResponse } from 'next/server'
import { getUserFromRequest, isApprovedStudyResearcher } from '@/lib/server-auth'
import { createServiceClient } from '@/lib/database'
import { withdraw } from '@/lib/mysql/operations'
import { rows,getPool } from '@/lib/mysql/pool'
export async function POST(req:NextRequest){
  const db=createServiceClient(),{user}=await getUserFromRequest(req,db)
  if(!user)return NextResponse.json({error:'Unauthorized'},{status:401})
  const body=await req.json()
  if(typeof body.studyId!=='string')return NextResponse.json({error:'Study is required.'},{status:400})
  const studentId=body.studentId??user.id
  if(studentId!==user.id && !(await isApprovedStudyResearcher(db,body.studyId,user)).allowed)return NextResponse.json({error:'Forbidden'},{status:403})
  const [consent]=await rows(getPool(),'SELECT id FROM study_consents WHERE study_id=? AND student_id=?',[body.studyId,studentId])
  if(!consent)return NextResponse.json({error:'Consent not found.'},{status:404})
  return NextResponse.json(await withdraw(body.studyId,studentId,user.id))
}
