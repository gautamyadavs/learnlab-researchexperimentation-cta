import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { irb, loadTs, databaseMock, route } from './helpers.mjs'

test('current consent and downloadable PDF match the verified approved v1.3 artifact', () => {
  const evidence=JSON.parse(fs.readFileSync('docs/testing/approved-2026-11-04/pdf-verification.json','utf8'))
  const hash=value=>createHash('sha256').update(value).digest('hex')
  assert.equal(hash(irb.CONSENT_TEXT),evidence.consent_text_sha256)
  assert.equal(hash(fs.readFileSync(`public${irb.CONSENT_PDF_PATH}`)),evidence.pdf_sha256)
  assert.equal(irb.IRB_VERSION,'1.3')
  assert.equal(irb.CONSENT_REVISION,13)
  assert.match(irb.CONSENT_TEXT,/Version 1.3 - November 2, 2026/)
  assert.match(irb.CONSENT_TEXT,/Additional information for participants residing in countries that follow GDPR/)
  assert.doesNotMatch(irb.CONSENT_TEXT,/412-608-8018/)
  assert.equal(fs.existsSync('public/irb/02_LearnLab_Online_Informed_Consent_v1.1.pdf'),false)
})

test('obsolete consent aliases fail closed rather than serving old or mislabeled content',async()=>{
  const {GET}=loadTs('app/irb/[document]/route.ts')
  for(const document of ['02_LearnLab_Online_Informed_Consent_v1.1.pdf','LearnLab_Online_Informed_Consent_v1.1.pdf','LearnLab_Online_Informed_Consent_v1.2.pdf']) {
    const response=await GET(new Request('https://example.test/irb/'+document),{params:Promise.resolve({document})})
    assert.equal(response.status,410)
    assert.equal(response.headers.get('cache-control'),'no-store, max-age=0')
    assert.match(await response.text(),/retired/)
  }
})

test('country wording and pre-consent OLI notice retain conditional use without exclusion',()=>{
  assert.equal(irb.canonicalQuestion(3,true).question_text,'In what country are you currently living?')
  assert.equal(irb.canonicalQuestion(3,true).options_json.choices.length,irb.COUNTRY_OPTIONS.length)
  const text=irb.preConsentText({course_domain:irb.APPROVED_COURSES[0],learning_topic:'Synthetic topic',estimated_minutes:30,session_count:1,access_window:'3 weeks'})
  assert.match(text,/If you consent and are eligible, a course link/)
  assert.match(text,/using the same email address/)
  assert.doesNotMatch(text,/PART B|\[|account privacy notice/i)
})

test('old consent version cannot be accepted with otherwise current study information',async()=>{
  const info={course_domain:irb.APPROVED_COURSES[0],learning_topic:'Synthetic topic',estimated_minutes:30,session_count:1,access_window:'3 weeks'}
  const db=databaseMock([{data:null},{data:{...irb.canonicalStudy(info),id:'s',status:'active'}}])
  const response=await route('app/api/student-consent/route.ts',db).POST(new Request('https://example.test/api/student-consent',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({studyId:'s',consentVersion:12,affirmations:['Yes','Yes','Yes'],preConsentSnapshot:irb.preConsentText(info)})}))
  assert.equal(response.status,409)
  assert.equal(db.calls.some(c=>c.table==='study_consents'),false)
})

test('OLI course destinations reject unrelated providers and deceptive hostnames',()=>{
  const {isOliCourseUrl}=loadTs('lib/oli-course.ts')
  for(const value of ['https://oli.cmu.edu/dummy-section','https://proton.oli.cmu.edu/sections/dummy'])assert.equal(isOliCourseUrl(value),true)
  for(const value of ['http://oli.cmu.edu/','https://oli.cmu.edu.evil.test/','https://example.test/oli','https://user:secret@oli.cmu.edu/','https://oli.cmu.edu:8443/','javascript:alert(1)'])assert.equal(isOliCourseUrl(value),false)
})
