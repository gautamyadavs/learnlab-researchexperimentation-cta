import test from 'node:test'
import assert from 'node:assert/strict'
import { databaseMock, irb, loadTs, route } from './helpers.mjs'
const { disqualifiedStudyIds } = loadTs('lib/study-disqualification.ts')
const copy = loadTs('lib/learner-study-copy.ts')
const info = {course_domain:irb.APPROVED_COURSES[0],learning_topic:'Cognitive task analysis',estimated_minutes:30,session_count:1,access_window:'3 weeks'}
const study = {...irb.canonicalStudy(info),id:'s1',status:'active',target_per_condition:3,has_background_check:true}
const req = (url,body) => {
  const r = new Request(url,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:undefined)
  r.nextUrl = new URL(r.url); return r
}

test('saved rejection matches account ID after an email change and also normalized email', async () => {
  for (const result of [[{data:[{study_id:'s1'}]},{data:[]}],[{data:[]},{data:[{study_id:'s1'}]}]]) {
    const db=databaseMock(result)
    const ids=await disqualifiedStudyIds(db,'student-1','  Learner@Example.Test ','s1')
    assert.equal(ids.has('s1'),true)
    assert.ok(db.calls[0].methods.some(m=>m[0]==='eq'&&m[1]==='student_id'&&m[2]==='student-1'))
    assert.ok(db.calls[1].methods.some(m=>m[0]==='eq'&&m[1]==='student_email'&&m[2]==='learner@example.test'))
  }
  await assert.rejects(disqualifiedStudyIds(databaseMock([{error:{message:'offline'}},{data:[]}]),'student-1','learner@example.test','s1'),/saved study decision/)
})

test('changed-answer retry is denied before questions, consent, or allocation are reached', async () => {
  const db=databaseMock([{data:null},{data:study},{data:[{study_id:'s1'}]},{data:[]}])
  db.rpc=()=>{throw Error('Allocation must never run')}
  const res=await route('app/api/student-enroll/route.ts',db).POST(req('http://localhost/api/student-enroll',{studyId:'s1',consentVersion:irb.CONSENT_REVISION,screenerAnswers:[{questionId:'english',responseValue:'Yes'}]}))
  assert.equal(res.status,403)
  assert.equal((await res.json()).error,copy.STUDY_NOT_AVAILABLE_MESSAGE)
  assert.ok(!db.calls.some(c=>['background_check_questions','study_consents','screening_attempts','participants'].includes(c.table)))
})

test('course response withholds pre-study questions and material after a rejected decision', async () => {
  const db=databaseMock([{data:study},{data:null},{data:null},{data:{consent_version:12,consented_at:'2026-10-19T00:00:00Z'}},{data:[{study_id:'s1'}]},{data:[]},{data:[{id:'c1',max_enrollments:3},{id:'c2',max_enrollments:3}]},{data:[]}])
  const res=await route('app/api/student-course/route.ts',db).GET(req('http://localhost/api/student-course?studyId=s1'))
  const body=await res.json()
  assert.equal(res.status,200)
  assert.equal(body.disqualified,true)
  assert.equal(body.availability.canEnroll,false)
  assert.equal(body.condition,null)
  assert.deepEqual(body.screenerQuestions,[])
  assert.deepEqual(body.surveyQuestions,[])
  assert.ok(!db.calls.some(c=>c.table==='background_check_questions'))
})

test('a decision lookup failure cannot reveal questions or allow another enrollment', async () => {
  const db=databaseMock([{data:null},{data:study},{error:{message:'offline'}},{data:[]}])
  db.rpc=()=>{throw Error('Allocation must never run')}
  const res=await route('app/api/student-enroll/route.ts',db).POST(req('http://localhost/api/student-enroll',{studyId:'s1',consentVersion:irb.CONSENT_REVISION,screenerAnswers:[]}))
  assert.equal(res.status,503)
  assert.ok(!db.calls.some(c=>c.table==='background_check_questions'))
})

test('catalog excludes a rejected study even when only account ID matches', async () => {
  const db=databaseMock([{data:[]},{data:[]},{data:[study]},{data:[{id:'c1',study_id:'s1',max_enrollments:3}]},{data:[]},{data:[]},{data:[{study_id:'s1'}]},{data:[]}])
  db.auth={getUser:async()=>({data:{user:{id:'student-1',email:'changed@example.test'}}})}
  const api=loadTs('app/api/catalog/route.ts',{
    '@/lib/database':{createServiceClient:()=>db},
    '@/lib/server-auth':{getUserFromRequest:async()=>({user:{id:'student-1',email:'changed@example.test'}})},
    '@/lib/irb':irb,
    '@/lib/enrollment':loadTs('lib/enrollment.ts',{'@/lib/irb':irb}),
    '@/lib/study-disqualification':{disqualifiedStudyIds},
  })
  const res=await api.GET(req('http://localhost/api/catalog'))
  assert.equal(res.status,200)
  assert.deepEqual((await res.json()).courses,[])
})
