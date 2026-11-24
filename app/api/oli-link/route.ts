import { NextRequest,NextResponse } from 'next/server'
import { getUserFromRequest } from '@/lib/server-auth'
import { createServiceClient } from '@/lib/database'
import { rows,transaction } from '@/lib/mysql/pool'
import { STUDY_PERSONNEL } from '@/lib/irb'
import { randomUUID } from 'node:crypto'
export async function POST(req:NextRequest){
  const {user}=await getUserFromRequest(req,createServiceClient())
  if(!user)return NextResponse.json({error:'Unauthorized'},{status:401})
  const body=await req.json()
  if(typeof body.participantId!=='string'||typeof body.oliAccountId!=='string'||body.oliAccountId.length>255||!body.oliAccountId.trim()||typeof body.email!=='string'||typeof body.sourceRecordReference!=='string'||!body.sourceRecordReference.trim()||body.sourceRecordReference.length>1000)return NextResponse.json({error:'Participant, OLI account, matching email and an authorized source-record reference are required.'},{status:400})
  const result=await transaction(async db=>{
    const [participant]=await rows(db,'SELECT * FROM participants WHERE id=?',[body.participantId])
    if(!participant)return null
    const [permission]=await rows(db,`SELECT sr.researcher_id FROM study_researchers sr JOIN researchers r ON r.id=sr.researcher_id
      JOIN linkage_access l ON l.user_id=r.id WHERE sr.study_id=? AND sr.researcher_id=? AND r.approval_status='approved'
      AND r.protocol_personnel_name IN (?,?,?,?) LOCK IN SHARE MODE`,[participant.study_id,user.id,...STUDY_PERSONNEL])
    if(!permission)return null
    // Serialize linkage within a study without acquiring another pooled
    // connection while this transaction holds its authorization locks.
    await rows(db,'SELECT id FROM studies WHERE id=? FOR UPDATE',[participant.study_id])
    await rows(db,'SELECT id FROM participants WHERE id=? FOR UPDATE',[participant.id])
    if(body.email.trim().toLowerCase()!==participant.email)throw new Error('email_mismatch')
    // OLI ownership is verified by an authorized researcher against OLI source records.
    // Self-reported learner IDs never establish a verified linkage.
    const [existing]=await rows(db,'SELECT * FROM oli_linkage WHERE participant_id=?',[participant.id])
    const [duplicate]=await rows(db,`SELECT l.participant_id FROM oli_linkage l JOIN participants p ON p.id=l.participant_id
      WHERE p.study_id=? AND l.oli_account_id=? AND l.participant_id<>?`,[participant.study_id,body.oliAccountId,participant.id])
    if(duplicate)throw new Error('linkage_conflict')
    if(existing && existing.oli_account_id!==body.oliAccountId)throw new Error('linkage_conflict')
    if(!existing)await db.query('INSERT INTO oli_linkage(participant_id,matching_email,oli_account_id,linked_by) VALUES (?,?,?,?)',[participant.id,participant.email,body.oliAccountId,user.id])
    await db.query('INSERT INTO linkage_events(id,participant_id,actor_id,action,verification_reference,source_oli_account_id,source_email) VALUES (?,?,?,?,?,?,?)',[randomUUID(),participant.id,user.id,'verify',body.sourceRecordReference.trim(),body.oliAccountId,participant.email])
    return {linked:true}
  }).catch(()=>({error:'OLI linkage must match the LearnLab email and existing verified account.'}))
  if(!result)return NextResponse.json({error:'Forbidden'},{status:403})
  return NextResponse.json(result,{status:'error' in result?409:200})
}
