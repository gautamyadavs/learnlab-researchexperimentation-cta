import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {irb,loadTs,databaseMock,route} from './helpers.mjs'
const root='docs/irb/approved/2026-11-04/'
const source=key=>JSON.parse(fs.readFileSync(root+key+'.json','utf8')).tabs.flatMap(t=>t.paragraphs)
const info={course_domain:irb.APPROVED_COURSES[0],learning_topic:'Theoretical Cognitive Task Analysis',estimated_minutes:60,session_count:2,access_window:'1 month'}

test('all approved common and registration text is exact and excludes review notes from study information',()=>{
  assert.equal(irb.CONSENT_TEXT,source('consent').map(p=>p.text).join('').trimEnd())
  const canonical=JSON.parse(fs.readFileSync('lib/irb-data.json','utf8'))
  assert.equal(canonical.accountPrivacyNotice,source('pre-consent').find(p=>p.text.startsWith('Carnegie Mellon University stores your name')).text.trimEnd())
  assert.ok(canonical.accountPrivacyNotice.length > 800)
  for (const expected of ['CMU mail relay','Creating an account lets you browse studies','Each study asks for separate consent','privacy@andrew.cmu.edu']) assert.ok(canonical.accountPrivacyNotice.includes(expected.replace('CMU mail relay',"CMU's mail relay")))
  assert.equal(canonical.consentBlocks.map(p=>p.text).join('\n').trimEnd(),irb.CONSENT_TEXT)
  assert.match(irb.CONSENT_TEXT,/GDPR-info@andrew.cmu.edu/)
  assert.match(irb.CONSENT_TEXT,/Consent\. By selecting "Yes" to agree to participate below/)
  assert.match(irb.preConsentText(info),/LearnLab and OLI have separate sign-ins/)
  assert.doesNotMatch(irb.preConsentText(info),/PART [AB]|IRB REVIEW|\[|\]/)
})

test('every question text is traced to the complete approved stand-alone source, with its response options',()=>{
  const questions=key=>source(key).map(p=>p.text.trimEnd()).filter(s=>/^\d+\. /.test(s)).map(s=>s.replace(/^\d+\. /,''))
  const screen=questions('screening'),pre=questions('background'),post=questions('feedback')
  for(const q of irb.QUESTION_BANK){
    assert.equal(q.text,q.id<=7?screen[q.id-1]:q.id<=10?pre[q.id-4]:post[q.id-11])
    const texts=source(q.id<=7?'screening':q.id<=10?'background':'feedback').map(p=>p.text.trimEnd())
    for(const option of q.choices)assert.ok(texts.includes('- '+option),`Bank ${q.id} option ${option} must appear in its approved source`)
  }
})

test('approved survey phases reject background screening, early feedback, late background and comparison without multiple versions',async()=>{
  for(const id of [8,9,10,11,29,37])assert.throws(()=>irb.canonicalQuestion(id,true))
  for(const id of [2,3,11,33,41])assert.throws(()=>irb.canonicalQuestion(id,false,'pre'))
  for(const id of [2,3,4,8,10,29,30,31,32])assert.throws(()=>irb.canonicalQuestion(id,false,'post'))
  for(const [phase,id] of [['pre',11],['post',4]]){
    const db=databaseMock([{data:{study_id:'s'}}])
    const r=await route('app/api/survey-questions/route.ts',db).POST(new Request('https://example.test/api/survey-questions',{method:'POST',body:JSON.stringify({conditionId:'c',surveyType:phase,bankId:id})}))
    assert.equal(r.status,400)
    assert.equal(db.calls.some(c=>c.methods.some(m=>m[0]==='insert')),false)
  }
  assert.equal(irb.isCanonicalQuestion({...irb.canonicalQuestion(11),options_json:{choices:['Injected']}},'post'),false)
})

test('study design cannot add a course, unlisted variation or excess capacity',()=>{
  assert.equal(irb.validStudyDesign({variation_ids:[1,15],learning_features:['practice']}),true)
  for(const variation_ids of [[],[16],[1,1],['1']])assert.equal(irb.validStudyDesign({variation_ids,learning_features:[]}),false)
  assert.equal(irb.studySeatLimit([{max_enrollments:5},{max_enrollments:7}],50),12)
  for(const caps of [[1],[0,1],[50000,50001],[1.5,2]])assert.throws(()=>irb.studySeatLimit(caps.map(max_enrollments=>({max_enrollments})),50))
})

test('recruitment uses only approved text and actual values with a fixed matching capacity',()=>{
  const {recruitmentEmail}=loadTs('lib/recruitment.ts',{'./irb':irb})
  const text=recruitmentEmail(info,1000,100000)
  assert.match(text,/Subject: New LearnLab learning study: Theoretical Cognitive Task Analysis - 1,000 seats available/)
  assert.match(text,/Up to 1,000 adults may enroll/)
  assert.match(text,/does not enroll you as a Carnegie Mellon University student or award CMU academic credit/)
  assert.match(text,/After consent, you answer eligibility questions/)
  assert.doesNotMatch(text,/\[|SUBSTITUTION|IRB APPROVAL|Completed Recruitment/)
  assert.throws(()=>recruitmentEmail(info,1000,999))
})
