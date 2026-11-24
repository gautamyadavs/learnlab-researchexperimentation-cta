import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID, randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { getPool,rows,insert } from '../lib/mysql/pool'
import { getAuth,sessionUser } from '../lib/auth'
import { unprotectMail } from '../lib/mysql/mail'
import { migrate } from '../scripts/mysql-migrate'
import { createStudy,captureConsent,enrollStudent,recordProgress,withdraw } from '../lib/mysql/operations'
import { createServiceClient } from '../lib/database'
import { canonicalStudy,canonicalQuestion,CONSENT_TEXT,preConsentText } from '../lib/irb'
import { getResearcherAccess,isApprovedStudyResearcher } from '../lib/server-auth'
import { NextRequest } from 'next/server'
import { GET as exportRecords } from '../app/api/export/route'
import { GET as ownCourses } from '../app/api/student/route'
import { GET as courseDetails } from '../app/api/student-course/route'
import { GET as researcherData } from '../app/api/research-data/route'
import { POST as linkOli } from '../app/api/oli-link/route'
import { proxy } from '../proxy'
import { PATCH as approveResearcher } from '../app/api/admin/researchers/route'
import { hashPassword } from 'better-auth/crypto'
import { loadStudyRecords } from '../lib/study-records'

// Explicitly enabled, synthetic-only integration suite; never reads .env.local.
const enabled=!!process.env.MYSQL_TEST_URL
if(enabled){
  const url=new URL(process.env.MYSQL_TEST_URL!)
  assert.ok(['127.0.0.1','localhost'].includes(url.hostname) && (url.pathname==='/learnlab_test' || (process.env.HCII_STAGE_TEST==='true' && url.pathname==='/learnlab_research_stage')),'Tests require an explicitly selected synthetic test database.')
  process.env.MYSQL_URL=url.toString()
  process.env.BETTER_AUTH_URL='http://localhost:33308'
  process.env.BETTER_AUTH_SECRET=randomBytes(48).toString('base64')
  process.env.MAIL_ENCRYPTION_KEY=randomBytes(32).toString('base64')
  process.env.GOOGLE_CLIENT_ID='synthetic-test.apps.googleusercontent.com'
  process.env.GOOGLE_CLIENT_SECRET='synthetic-google-client-secret-not-a-real-credential'
}
const info={course_domain:'Learnvia Calculus I',learning_topic:'Synthetic limits',estimated_minutes:30,session_count:1,access_window:'3 weeks'}
const runId=randomUUID().slice(0,8)
const learnerEmail=`irb12-${runId}-learner@example.test`,researcherEmail=`irb12-${runId}-researcher@example.test`,ineligibleEmail=`irb12-${runId}-ineligible@example.test`
const pass='Synthetic-passphrase-123!'
let initialConsentCount=0
let cookie='',studentId='',studyId='',participantId='',conditionId='',researcherId=''
function cookieHeader(response:Response){return response.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ')}
async function authCall(path:string,body?:unknown,session=''){
  return getAuth().handler(new Request(`http://localhost:33308/api/auth/${path}`,{method:body?'POST':'GET',headers:{origin:'http://localhost:33308',...(body?{'content-type':'application/json'}:{}),...(session?{cookie:session}:{})},...(body?{body:JSON.stringify(body)}:{})}))
}
async function mail(subject:string){
  const all=await rows(getPool(),'SELECT payload FROM auth_mail_outbox WHERE payload IS NOT NULL ORDER BY created_at DESC')
  return all.flatMap(r=>{try{return [JSON.parse(unprotectMail(r.payload))]}catch{return []}}).find(m=>m.subject===subject)
}
async function account(email:string,accountType='student'){
  const id=randomUUID()
  await insert(getPool(),'auth_user',{id,name:'Synthetic account',email,emailVerified:true,accountType,createdAt:new Date(),updatedAt:new Date()})
  return id
}
async function consent(userId=studentId,email=learnerEmail){
  return captureConsent({study_id:studyId,student_id:userId,student_email:email,consent_version:13,affirmations:['Yes','Yes','Yes'],pre_consent_snapshot:preConsentText(info),consent_text_snapshot:CONSENT_TEXT,irb_protocol_snapshot:'STUDY2026_00000371'})
}
async function enrollment(userId=studentId,email=learnerEmail){
  const [q]=await rows(getPool(),'SELECT id FROM background_check_questions WHERE study_id=?',[studyId])
  return enrollStudent({p_study_id:studyId,p_student_auth_id:userId,p_email:email,p_consent_version:13,p_screener_answers:{[q.id]:'Yes'}})
}

test('HCII MySQL integration', {skip:!enabled},async t=>{
  await migrate()
  initialConsentCount=Number((await rows(getPool(),'SELECT consented_count n FROM protocol_capacity WHERE id=1'))[0].n)
  try{
    await t.test('all pooled sessions use UTC and strict data validation',async()=>{
      const [session]=await rows(getPool(),'SELECT @@session.time_zone timezone,@@session.sql_mode sql_mode')
      assert.equal(session.timezone,'+00:00')
      assert.ok(session.sql_mode.includes('STRICT_TRANS_TABLES'))
    })
    await t.test('public registration, verification, password hashing and cookie sessions',async()=>{
      const response=await authCall('sign-up/email',{name:'Synthetic learner',email:learnerEmail.toUpperCase(),password:pass,accountType:'student',callbackURL:'http://localhost:33308/auth/confirm'})
      assert.equal(response.status,200,await response.text())
      const [user]=await rows(getPool(),'SELECT * FROM auth_user WHERE email=?',[learnerEmail])
      studentId=user.id
      const [credentials]=await rows(getPool(),'SELECT password FROM auth_account WHERE userId=?',[studentId])
      assert.ok(credentials.password && credentials.password!==pass && credentials.password.length>100)
      const unverified=await authCall('sign-in/email',{email:learnerEmail,password:pass})
      assert.equal(unverified.status,403)
      const message=await mail('Verify your LearnLab email')
      assert.ok(message?.url)
      assert.equal((await getAuth().handler(new Request(message.url))).status,302)
      const signedIn=await authCall('sign-in/email',{email:learnerEmail,password:pass})
      assert.equal(signedIn.status,200,await signedIn.text())
      cookie=cookieHeader(signedIn)
      assert.match(cookie,/session_token=/)
      assert.match(signedIn.headers.getSetCookie().join(' '),/HttpOnly/)
      assert.equal((await sessionUser(new Headers({cookie})))?.id,studentId)
      assert.equal(await sessionUser(new Headers({authorization:'Bearer retired-supabase-token'})),null)
    })
    await t.test('Google sign-in uses the correct callback, basic scopes and protected OAuth state',async()=>{
      const response=await authCall('sign-in/social',{provider:'google',callbackURL:'http://localhost:33308/student/portal'})
      assert.equal(response.status,200,await response.clone().text())
      const body=await response.json(),url=new URL(body.url)
      assert.equal(url.hostname,'accounts.google.com')
      assert.equal(url.searchParams.get('redirect_uri'),'http://localhost:33308/api/auth/callback/google')
      assert.deepEqual([...new Set(url.searchParams.get('scope')!.split(' '))].sort(),['email','openid','profile'])
      assert.equal(url.searchParams.get('access_type'),'online')
      assert.ok(url.searchParams.get('state'))
      assert.equal(url.searchParams.get('hd'),null,'Public Google accounts must not be restricted to CMU.')
      assert.ok(!body.url.includes(process.env.GOOGLE_CLIENT_SECRET!))
      const escalated=await authCall('sign-in/social',{provider:'google',scopes:['https://www.googleapis.com/auth/drive']})
      assert.equal(escalated.status,400)
      const callback=await getAuth().handler(new Request('http://localhost:33308/api/auth/callback/google?state=untrusted&code=invalid'))
      assert.notEqual(callback.status,200)
      assert.equal((await rows(getPool(),"SELECT COUNT(*) n FROM auth_account WHERE providerId='google'"))[0].n,0)
    })
    await t.test('server roles require named approval and study membership',async()=>{
      researcherId=await account(researcherEmail,'researcher')
      const user={id:researcherId,email:researcherEmail,user_metadata:{account_type:'researcher',full_name:'Synthetic'}}
      assert.equal((await getResearcherAccess(createServiceClient(),user)).isApproved,false)
      await getPool().query("UPDATE researchers SET approval_status='approved',protocol_personnel_name='Gautam Yadav' WHERE id=?",[researcherId])
      const s=await createStudy({p_researcher_id:researcherId,p_study:{...canonicalStudy(info),variation_ids:[1],learning_features:[],target_per_condition:10000,enrollment_opens_at:null,enrollment_closes_at:null},p_conditions:[{label:'A',course_url:'https://oli.cmu.edu/test-a',internal_notes:'Synthetic A'},{label:'B',course_url:'https://oli.cmu.edu/test-b',internal_notes:'Synthetic B'}]})
      studyId=s.id
      assert.equal((await isApprovedStudyResearcher(createServiceClient(),studyId,user)).allowed,true)
      assert.equal((await isApprovedStudyResearcher(createServiceClient(),studyId,{id:studentId,email:learnerEmail,user_metadata:{account_type:'researcher',full_name:'Forged'}})).allowed,false)
      const db=createServiceClient()
      for (const bank_id of [8,9,10]) assert.ok((await db.from('background_check_questions').insert({study_id:studyId,bank_id,correct_answer:''})).error)
      const prior=await db.from('background_check_questions').insert({study_id:studyId,bank_id:4,correct_answer:'Not at all familiar'}).select().single()
      assert.equal(prior.error,null)
      const repeated=await db.from('survey_questions').insert({condition_id:(await rows(getPool(),'SELECT id FROM conditions WHERE study_id=?',[studyId]))[0].id,survey_type:'pre',bank_id:4,is_required:true})
      assert.match(repeated.error!.message,/cannot also be asked/)
      const countryExclusion=await db.from('background_check_questions').insert({study_id:studyId,bank_id:3,administration_purpose:'compliance',correct_answer:'United States'})
      assert.ok(countryExclusion.error,'No country exclusion can be introduced through configuration.')
      await db.from('background_check_questions').delete().eq('id',prior.data!.id)
      const launch=await createServiceClient().from('studies').update({status:'active'}).eq('id',studyId)
      assert.equal(launch.error,null)
    })
    await t.test('declined and stale consent cannot expose OLI or create enrollment',async()=>{
      const email=`irb12-${runId}-decline@example.test`,id=await account(email)
      const input={study_id:studyId,student_id:id,student_email:email,consent_version:13,affirmations:['Yes','Yes','Yes'],pre_consent_snapshot:preConsentText(info),consent_text_snapshot:CONSENT_TEXT,irb_protocol_snapshot:'STUDY2026_00000371'}
      await assert.rejects(captureConsent({...input,consent_version:11}),/changed/)
      await assert.rejects(captureConsent({...input,pre_consent_snapshot:'Stale study information'}),/changed/)
      await assert.rejects(captureConsent({...input,consent_text_snapshot:'Obsolete common consent'}),/changed/)
      const declined=await captureConsent({...input,affirmations:['No','','']},true)
      assert.equal(declined.consent_text_snapshot,CONSENT_TEXT)
      assert.equal(declined.pre_consent_snapshot,preConsentText(info))
      const [q]=await rows(getPool(),'SELECT id FROM background_check_questions WHERE study_id=?',[studyId])
      assert.equal((await enrollStudent({p_study_id:studyId,p_student_auth_id:id,p_email:email,p_consent_version:13,p_screener_answers:{[q.id]:'Yes'}}))[0].reason,'consent_required')
      assert.equal((await rows(getPool(),'SELECT COUNT(*) n FROM participants WHERE student_auth_id=?',[id]))[0].n,0)
      assert.equal((await rows(getPool(),'SELECT COUNT(*) n FROM screening_attempts WHERE student_id=?',[id]))[0].n,0)
      assert.equal((await rows(getPool(),'SELECT consented_count n FROM protocol_capacity WHERE id=1'))[0].n,initialConsentCount)
    })
    await t.test('consent precedes eligibility, keeps exact snapshots and is idempotent',async()=>{
      assert.equal((await enrollment())[0].reason,'consent_required')
      const displayed=await courseDetails(new NextRequest(`http://localhost:33308/api/student-course?studyId=${studyId}`,{headers:{cookie}}))
      const display=await displayed.json()
      assert.equal(display.condition,null)
      assert.deepEqual(display.screenerQuestions,[])
      assert.equal(display.study.consent_text,CONSENT_TEXT)
      assert.equal(display.study.description,preConsentText(info))
      const consents=await Promise.all(Array.from({length:20},()=>consent()))
      assert.equal(new Set(consents.map(c=>c.id)).size,1)
      assert.equal(consents[0].consent_text_snapshot,CONSENT_TEXT)
      const [saved]=await rows(getPool(),'SELECT * FROM study_consents WHERE id=?',[consents[0].id])
      assert.equal(saved.pre_consent_snapshot,preConsentText(info))
      assert.deepEqual(saved.affirmations,['Yes','Yes','Yes'])
      await assert.rejects(getPool().query("UPDATE study_consents SET consent_text_snapshot='altered' WHERE id=?",[saved.id]),/immutable/)
      await assert.rejects(getPool().query('DELETE FROM study_consents WHERE id=?',[saved.id]),/cannot be deleted/)
      assert.equal((await rows(getPool(),'SELECT consented_count FROM protocol_capacity'))[0].consented_count,initialConsentCount+1)
    })
    await t.test('concurrent enrollment commits one assignment, screening response and audit',async()=>{
      const results=await Promise.all(Array.from({length:32},()=>enrollment()))
      assert.equal(new Set(results.map(r=>r[0].participant_id)).size,1)
      participantId=results[0][0].participant_id
      conditionId=results[0][0].condition_id
      assert.equal((await rows(getPool(),'SELECT * FROM background_check_responses WHERE participant_id=?',[participantId])).length,1)
      assert.equal((await rows(getPool(),'SELECT * FROM screening_attempts WHERE participant_id=?',[participantId])).length,1)
      const [p]=await rows(getPool(),'SELECT * FROM participants WHERE id=?',[participantId])
      assert.equal(Date.parse(p.access_expires_at)-Date.parse(p.created_at),21*86400000)
      const locked=await createServiceClient().from('conditions').delete().eq('id',conditionId)
      assert.ok(locked.error)
    })
    await t.test('surveys validate, finalize once and withdrawal keeps content access',async()=>{
      // Insert a bank question with the separate migration/test operator to model a previously configured survey.
      const id=randomUUID()
      await insert(getPool(),'survey_questions',{id,condition_id:conditionId,survey_type:'pre',...canonicalQuestion(4),is_required:true})
      await assert.rejects(recordProgress({p_participant_id:participantId,p_student_auth_id:randomUUID(),p_action:'pre_survey',p_responses:{[id]:'Not at all familiar'}}),/Enrollment not found/)
      await assert.rejects(recordProgress({p_participant_id:participantId,p_student_auth_id:studentId,p_action:'course_complete'}),/pre-survey/)
      await Promise.all(Array.from({length:12},()=>recordProgress({p_participant_id:participantId,p_student_auth_id:studentId,p_action:'pre_survey',p_responses:{[id]:'Not at all familiar'}})))
      assert.equal((await rows(getPool(),'SELECT * FROM survey_responses WHERE participant_id=?',[participantId])).length,1)
      const before=(await rows(getPool(),'SELECT * FROM participants WHERE id=?',[participantId]))[0]
      await recordProgress({p_participant_id:participantId,p_student_auth_id:studentId,p_action:'course_complete'})
      assert.equal((await rows(getPool(),'SELECT completed_course FROM participants WHERE id=?',[participantId]))[0].completed_course,true)
      assert.equal((await rows(getPool(),'SELECT COUNT(*) n FROM oli_linkage WHERE participant_id=?',[participantId]))[0].n,0,'Self-reported completion is independent of OLI scores or matching.')
      const postIds=[randomUUID(),randomUUID()]
      for(const [index,bank] of [33,34].entries())await insert(getPool(),'survey_questions',{id:postIds[index],condition_id:conditionId,survey_type:'post',...canonicalQuestion(bank),is_required:true})
      await assert.rejects(recordProgress({p_participant_id:participantId,p_student_auth_id:studentId,p_action:'post_survey',p_responses:{[postIds[0]]:'Yes'}}),/missing survey/)
      await recordProgress({p_participant_id:participantId,p_student_auth_id:studentId,p_action:'post_survey',p_responses:{[postIds[0]]:'No',[postIds[1]]:'Hidden synthetic text must not be saved'}})
      assert.equal((await rows(getPool(),'SELECT COUNT(*) n FROM survey_responses WHERE participant_id=? AND question_id=?',[participantId,postIds[1]]))[0].n,0)
      await withdraw(studyId,studentId,studentId)
      const after=(await rows(getPool(),'SELECT * FROM participants WHERE id=?',[participantId]))[0]
      assert.equal(after.access_expires_at,before.access_expires_at)
      assert.ok(Date.parse(after.access_expires_at)>Date.now())
      await assert.rejects(recordProgress({p_participant_id:participantId,p_student_auth_id:studentId,p_action:'course_complete'}),/no longer available/)
      await assert.rejects(consent(),/withdrawn/)
      // Simulate a late external write: export views must still exclude it.
      await insert(getPool(),'research_progress_events',{id:randomUUID(),participant_id:participantId,action:'late_external',created_at:new Date(Date.now()+1000)})
      assert.equal((await rows(getPool(),"SELECT * FROM research_activity WHERE action='late_external'")).length,0)
      const records=await loadStudyRecords(createServiceClient(),{id:studyId,title:'Synthetic',status:'active'})
      assert.equal(records.consents.length,1)
      assert.equal(records.surveyResponses.length,2)
    })
    await t.test('screen-out is permanent and consumes protocol capacity',async()=>{
      const id=await account(ineligibleEmail)
      await consent(id,ineligibleEmail)
      const [q]=await rows(getPool(),'SELECT id FROM background_check_questions WHERE study_id=?',[studyId])
      const p={p_study_id:studyId,p_student_auth_id:id,p_email:ineligibleEmail,p_consent_version:13,p_screener_answers:{[q.id]:'No'}}
      assert.equal((await enrollStudent(p))[0].reason,'ineligible')
      assert.equal((await enrollStudent({...p,p_screener_answers:{[q.id]:'Yes'}}))[0].reason,'ineligible')
      assert.equal((await rows(getPool(),'SELECT * FROM participants WHERE student_auth_id=?',[id])).length,0)
      assert.equal((await rows(getPool(),'SELECT consented_count FROM protocol_capacity'))[0].consented_count,initialConsentCount+2)
    })
    await t.test('study seats are atomically reserved at consent and retained for ineligible and withdrawn accounts',async()=>{
      const small=await createStudy({p_researcher_id:researcherId,p_study:{...canonicalStudy(info),variation_ids:[1],learning_features:[],target_per_condition:1},p_conditions:[{label:'A',course_url:'https://oli.cmu.edu/synthetic-seat-a',internal_notes:'Synthetic feedback condition A'},{label:'B',course_url:'https://oli.cmu.edu/synthetic-seat-b',internal_notes:'Synthetic feedback condition B'}]})
      assert.equal((await createServiceClient().from('studies').update({status:'active'}).eq('id',small.id)).error,null)
      const accounts=[]
      for(let i=0;i<6;i++){const email=`irb13-${runId}-capacity-${i}@example.test`;accounts.push({id:await account(email),email})}
      const input=(a:{id:string;email:string})=>({study_id:small.id,student_id:a.id,student_email:a.email,consent_version:13,affirmations:['Yes','Yes','Yes'],pre_consent_snapshot:preConsentText(info),consent_text_snapshot:CONSENT_TEXT,irb_protocol_snapshot:'STUDY2026_00000371'})
      const results=await Promise.allSettled(accounts.map(a=>captureConsent(input(a))))
      assert.equal(results.filter(r=>r.status==='fulfilled').length,2)
      const winners=accounts.filter((_,i)=>results[i].status==='fulfilled')
      const [q]=await rows(getPool(),'SELECT id FROM background_check_questions WHERE study_id=?',[small.id])
      const [first,second]=winners
      await insert(getPool(),'auth_account',{id:randomUUID(),userId:first.id,accountId:first.id,providerId:'credential',password:await hashPassword(pass),createdAt:new Date(),updatedAt:new Date()})
      const signed=await authCall('sign-in/email',{email:first.email,password:pass})
      const reserved=await courseDetails(new NextRequest(`http://localhost:33308/api/student-course?studyId=${small.id}`,{headers:{cookie:cookieHeader(signed)}}))
      const view=await reserved.json()
      assert.equal(view.availability.canEnroll,true,'The last reserved seat can still finish screening.')
      assert.equal(view.screenerQuestions.length,1)
      assert.equal((await enrollStudent({p_study_id:small.id,p_student_auth_id:first.id,p_email:first.email,p_consent_version:13,p_screener_answers:{[q.id]:'No'}}))[0].reason,'ineligible')
      await withdraw(small.id,second.id,second.id)
      const loser=accounts.find(a=>!winners.includes(a))!
      await assert.rejects(captureConsent(input(loser)),/seat limit/)
      assert.equal((await rows(getPool(),'SELECT COUNT(*) n FROM irb_consent_ledger WHERE study_id=?',[small.id]))[0].n,2)
      assert.equal((await rows(getPool(),'SELECT COUNT(*) n FROM participants WHERE study_id=?',[small.id]))[0].n,0)
      assert.equal((await rows(getPool(),'SELECT COUNT(*) n FROM study_consents WHERE study_id=?',[small.id]))[0].n,2)
    })
    await t.test('additive approval migration updates unused drafts and preserves full historical consent',async()=>{
      const make=()=>createStudy({p_researcher_id:researcherId,p_study:{...canonicalStudy(info),variation_ids:[1],learning_features:[],target_per_condition:1},p_conditions:[{label:'A',course_url:'https://oli.cmu.edu/synthetic-migration-a',internal_notes:'Synthetic A'},{label:'B',course_url:'https://oli.cmu.edu/synthetic-migration-b',internal_notes:'Synthetic B'}]})
      const historical=await make(),unused=await make()
      const oldSql=readFileSync('mysql/migrations/004_submitted_irb_v1_2.sql','utf8')
      const oldText=Buffer.from(oldSql.match(/s.consent_text=CONVERT\(0x([a-f0-9]+)/)![1],'hex').toString('utf8')
      for(const study of [historical,unused])await getPool().query('UPDATE studies SET consent_version=12,consent_text=?,description=? WHERE id=?',[oldText,'Historical information snapshot',study.id])
      const id=randomUUID(),at=new Date().toISOString()
      await insert(getPool(),'study_consents',{id,study_id:historical.id,student_id:studentId,student_email:learnerEmail,consent_version:12,consent_text_snapshot:oldText,pre_consent_snapshot:'Historical information snapshot',affirmations:['Yes','Yes','Yes'],irb_protocol_snapshot:'STUDY2026_00000371',consented_at:at})
      await insert(getPool(),'irb_consent_ledger',{study_id:historical.id,student_id:studentId,first_consented_at:at})
      await getPool().query('UPDATE protocol_capacity SET consented_count=consented_count+1 WHERE id=1')
      const before=await rows(getPool(),'SELECT * FROM study_consents WHERE id=?',[id])
      await getPool().query(readFileSync('mysql/migrations/007_approved_irb_v1_3.sql','utf8'))
      assert.deepEqual(await rows(getPool(),'SELECT * FROM study_consents WHERE id=?',[id]),before)
      assert.equal((await rows(getPool(),'SELECT consent_version FROM studies WHERE id=?',[historical.id]))[0].consent_version,12)
      const [updated]=await rows(getPool(),'SELECT consent_version,consent_text,description FROM studies WHERE id=?',[unused.id])
      assert.equal(updated.consent_version,13);assert.equal(updated.consent_text,CONSENT_TEXT);assert.equal(updated.description,preConsentText(info))
    })
    await t.test('protocol ceiling rejects new consent before any record is added',async()=>{
      const email=`irb13-${runId}-global-limit@example.test`,id=await account(email)
      const [before]=await rows(getPool(),'SELECT consented_count FROM protocol_capacity WHERE id=1')
      // Isolated test-operator fault injection only; restore the counter in finally.
      await getPool().query('UPDATE protocol_capacity SET consented_count=100000 WHERE id=1')
      try {
        await assert.rejects(consent(id,email),/protocol-wide/)
        assert.equal((await rows(getPool(),'SELECT COUNT(*) n FROM study_consents WHERE student_id=?',[id]))[0].n,0)
        assert.equal((await rows(getPool(),'SELECT COUNT(*) n FROM irb_consent_ledger WHERE student_id=?',[id]))[0].n,0)
      } finally { await getPool().query('UPDATE protocol_capacity SET consented_count=? WHERE id=1',[before.consented_count]) }
    })
    await t.test('HTTP permission boundaries, withdrawal access, CSRF and restricted OLI linkage',async()=>{
      const request=(path:string,body?:unknown,session=cookie)=>new NextRequest(`http://localhost:33308${path}`,{method:body?'POST':'GET',headers:{cookie:session,origin:'http://localhost:33308',...(body?{'content-type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})})
      assert.equal((await exportRecords(request(`/api/export?studyId=${studyId}&format=json`,undefined,''))).status,401)
      assert.equal((await exportRecords(request(`/api/export?studyId=${studyId}&format=json`))).status,403)
      assert.equal((await researcherData(request(`/api/research-data?studyId=${studyId}`))).status,403)
      const courses=await ownCourses(request('/api/student'))
      assert.equal(courses.status,200)
      assert.equal((await courses.json()).courses.length,1)
      const details=await courseDetails(request(`/api/student-course?studyId=${studyId}`))
      assert.equal(details.status,200)
      const payload=await details.json()
      assert.ok(payload.participant.withdrawn_at)
      assert.equal(payload.accessExpired,false)
      assert.deepEqual(payload.surveyQuestions,[])
      assert.ok(payload.condition.course_url.startsWith('https://oli.cmu.edu/'))
      assert.equal((await linkOli(request('/api/oli-link',{participantId,oliAccountId:'synthetic-oli',sourceRecordReference:'synthetic-authorized-oli-roster',email:learnerEmail}))).status,403)
      const badOrigin=new NextRequest('http://localhost:33308/api/student-consent',{method:'POST',headers:{origin:'https://untrusted.example.test','content-type':'application/json'},body:'{}'})
      assert.equal(proxy(badOrigin).status,403)
      const credId=randomUUID()
      await insert(getPool(),'auth_account',{id:credId,userId:researcherId,accountId:researcherId,providerId:'credential',password:await hashPassword(pass),createdAt:new Date(),updatedAt:new Date()})
      const signed=await authCall('sign-in/email',{email:researcherEmail,password:pass})
      assert.equal(signed.status,200)
      const researcherCookie=cookieHeader(signed)
      assert.equal((await exportRecords(request(`/api/export?studyId=${studyId}&format=json`,undefined,researcherCookie))).status,200)
      assert.equal((await exportRecords(request(`/api/export?studyId=${randomUUID()}&format=json`,undefined,researcherCookie))).status,403)
      assert.equal((await linkOli(request('/api/oli-link',{participantId,oliAccountId:'synthetic-oli',sourceRecordReference:'synthetic-authorized-oli-roster',email:learnerEmail},researcherCookie))).status,403,'Study membership alone does not grant linkage permission.')
      const outsiderId=await account(`irb12-${runId}-outside@example.test`,'researcher')
      await getPool().query("UPDATE researchers SET approval_status='approved',protocol_personnel_name='Yue Wang' WHERE id=?",[outsiderId])
      assert.equal((await isApprovedStudyResearcher(createServiceClient(),studyId,{id:outsiderId,email:`irb12-${runId}-outside@example.test`,user_metadata:{account_type:'researcher',full_name:'Synthetic outsider'}})).allowed,false)
      await insert(getPool(),'linkage_access',{user_id:researcherId})
      assert.equal((await linkOli(request('/api/oli-link',{participantId,oliAccountId:'synthetic-oli',sourceRecordReference:'synthetic-authorized-oli-roster',email:'wrong@example.test'},researcherCookie))).status,409)
      assert.equal((await linkOli(request('/api/oli-link',{participantId,oliAccountId:'synthetic-oli',sourceRecordReference:'synthetic-authorized-oli-roster',email:learnerEmail},researcherCookie))).status,200)
      const verified=(await rows(getPool(),'SELECT verification_reference,created_at FROM linkage_events WHERE participant_id=? AND verification_reference IS NOT NULL ORDER BY created_at DESC LIMIT 1',[participantId]))[0]
      assert.equal(verified.verification_reference,'synthetic-authorized-oli-roster')
      assert.ok(verified.created_at)
      const exported=await exportRecords(request(`/api/export?studyId=${studyId}&format=json`,undefined,researcherCookie))
      assert.ok(!(await exported.text()).includes('synthetic-oli'))
      const forged=await authCall('update-user',{accountType:'researcher'},cookie)
      assert.notEqual(forged.status,200)
      await insert(getPool(),'app_admins',{user_id:researcherId})
      const change=new NextRequest('http://localhost:33308/api/admin/researchers',{method:'PATCH',headers:{cookie:researcherCookie,origin:'http://localhost:33308','content-type':'application/json'},body:JSON.stringify({researcherId,status:'suspended',note:'Synthetic access review'})})
      assert.equal((await approveResearcher(change)).status,200)
      assert.equal((await rows(getPool(),'SELECT * FROM researcher_approval_events WHERE researcher_id=?',[researcherId])).length,1)
      assert.equal((await researcherData(request(`/api/research-data?studyId=${studyId}`,undefined,researcherCookie))).status,403)

    })
    await t.test('logout and recovery revoke sessions and reject spent tokens',async()=>{
      assert.equal((await authCall('sign-out',{},cookie)).status,200)
      assert.equal(await sessionUser(new Headers({cookie})),null)
      const signIn=await authCall('sign-in/email',{email:learnerEmail,password:pass})
      const oldCookie=cookieHeader(signIn)
      const request=await authCall('request-password-reset',{email:learnerEmail,redirectTo:'http://localhost:33308/auth/reset-password'})
      assert.equal(request.status,200,await request.text())
      const message=await mail('Reset your LearnLab password')
      const token=new URL(message.url).pathname.split('/').at(-1)
      const reset=await authCall('reset-password',{token,newPassword:'Replacement-password-123!'})
      assert.equal(reset.status,200,await reset.text())
      assert.equal(await sessionUser(new Headers({cookie:oldCookie})),null)
      assert.notEqual((await authCall('reset-password',{token,newPassword:'Another-password-123!'})).status,200)
      assert.notEqual((await authCall('sign-in/email',{email:learnerEmail,password:pass})).status,200)
    })
  }finally{await getPool().end()}
})
