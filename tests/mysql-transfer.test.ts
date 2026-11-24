import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID,randomBytes } from 'node:crypto'
import { importSnapshot,reconcileSnapshot,type Snapshot,digest } from '../lib/mysql/transfer'
import { getPool,rows } from '../lib/mysql/pool'
import { migrate } from '../scripts/mysql-migrate'
import { getAuth } from '../lib/auth'
import { unprotectMail } from '../lib/mysql/mail'
import { canonicalStudy,CONSENT_TEXT,preConsentText } from '../lib/irb'
const enabled=!!process.env.MYSQL_TRANSFER_TEST_URL
if(enabled){const url=new URL(process.env.MYSQL_TRANSFER_TEST_URL!);assert.ok(url.hostname==='127.0.0.1' && url.pathname==='/learnlab_test_restore');process.env.MYSQL_URL=url.toString();process.env.BETTER_AUTH_URL='http://localhost:33308';process.env.BETTER_AUTH_SECRET=randomBytes(48).toString('base64');process.env.MAIL_ENCRYPTION_KEY=randomBytes(32).toString('base64')}
test('lossless migration, reconciliation and rollback on conflicts',{skip:!enabled},async()=>{
  await migrate()
  const user=randomUUID(),study=randomUUID(),condition=randomUUID(),consent=randomUUID(),participant=randomUUID()
  const time='2026-09-01T12:34:56.123456Z'
  const info={course_domain:'Learnvia Calculus I',learning_topic:'Historical synthetic text',estimated_minutes:30,session_count:1,access_window:'3 weeks'}
  const snapshot:Snapshot={format:'learnlab-supabase-v1',exportedAt:time,tables:{
    'auth.users':[{id:user,email:'SYNTHETIC@example.test',email_confirmed_at:time,raw_user_meta_data:{full_name:'Synthetic historical account'},encrypted_password:'historical-hash',created_at:time,updated_at:time}],
    'public.students':[{id:user,email:'synthetic@example.test',full_name:'Synthetic historical account',created_at:time}],
    'public.studies':[{...canonicalStudy(info),id:study,status:'active',target_per_condition:100,has_background_check:true,variation_ids:[1],learning_features:[],materials_locked_at:time,created_at:time,updated_at:time}],
    'public.conditions':[{id:condition,study_id:study,label:'Original condition',course_url:'https://oli.cmu.edu/synthetic',internal_notes:'Historical variations',max_enrollments:100,display_order:0,created_at:time}],
    'public.study_consents':[{id:consent,study_id:study,student_id:user,student_email:'synthetic@example.test',consent_version:11,affirmations:['Yes','Yes','Yes'],consent_text_snapshot:CONSENT_TEXT+'\nHistorical unicode: ℵ — café\n',pre_consent_snapshot:preConsentText(info),irb_protocol_snapshot:'STUDY2026_00000371',consented_at:time,withdrawn_at:'2026-10-01T12:00:00.654321Z'}],
    'public.participants':[{id:participant,study_id:study,condition_id:condition,student_auth_id:user,student_id:randomUUID(),email:'synthetic@example.test',consent_given_at:time,consent_version:11,completed_pre_survey:false,completed_course:false,completed_post_survey:false,created_at:time,access_expires_at:'2026-11-01T12:00:00.123456Z',withdrawn_at:'2026-10-01T12:00:00.654321Z'}],
    'public.student_profiles':[{id:user,birth_year:1980,current_education_stage:'legacy fixture',never_enroll:true}],
    'private.irb_consent_ledger':[{study_id:study,student_id:user,first_consented_at:time}],
  }}
  try{
    const invalid=structuredClone(snapshot)
    invalid.tables['public.participants'][0].condition_id=randomUUID()
    await assert.rejects(importSnapshot(invalid))
    assert.equal((await rows(getPool(),'SELECT COUNT(*) n FROM auth_user'))[0].n,0,'Failed import rolls back every account and study write.')
    const imported=await importSnapshot(snapshot)
    assert.equal(imported.accounts,1)
    assert.equal((await reconcileSnapshot(getPool(),snapshot)).verified,true)
    const [saved]=await rows(getPool(),'SELECT * FROM study_consents WHERE id=?',[consent])
    assert.equal(saved.consented_at,time)
    assert.equal(saved.consent_text_snapshot,snapshot.tables['public.study_consents'][0].consent_text_snapshot)
    const [archive]=await rows(getPool(),"SELECT record_json,sha256 FROM migration_source_records WHERE source_table='public.student_profiles'")
    assert.equal(archive.sha256,digest(snapshot.tables['public.student_profiles'][0]))
    assert.equal(archive.record_json.never_enroll,true)
    const [credentials]=await rows(getPool(),'SELECT password FROM auth_account WHERE userId=?',[user])
    assert.equal(credentials.password,null)
    assert.equal((await rows(getPool(),'SELECT COUNT(*) n FROM auth_session'))[0].n,0)
    const authCall=(path:string,body:unknown)=>getAuth().handler(new Request(`http://localhost:33308/api/auth/${path}`,{method:'POST',headers:{origin:'http://localhost:33308','content-type':'application/json'},body:JSON.stringify(body)}))
    assert.equal((await authCall('request-password-reset',{email:'synthetic@example.test',redirectTo:'http://localhost:33308/auth/reset-password'})).status,200)
    const [queued]=await rows(getPool(),'SELECT payload FROM auth_mail_outbox ORDER BY created_at DESC LIMIT 1')
    const token=new URL(JSON.parse(unprotectMail(queued.payload)).url).pathname.split('/').at(-1)
    const reset=await authCall('reset-password',{token,newPassword:'Imported-recovery-password-123!'})
    assert.equal(reset.status,200)
    assert.equal((await authCall('sign-in/email',{email:'synthetic@example.test',password:'Imported-recovery-password-123!'})).status,200)
    const altered=structuredClone(snapshot)
    altered.tables['public.study_consents'][0].consent_text_snapshot='corrupted'
    await assert.rejects(reconcileSnapshot(getPool(),altered),/checksum mismatch/)
    await assert.rejects(importSnapshot(snapshot),/empty migrated target/)
  }finally{await getPool().end()}
})
