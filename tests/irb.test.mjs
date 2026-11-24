import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { irb, databaseMock, route } from './helpers.mjs'
const info = { course_domain: irb.APPROVED_COURSES[0], learning_topic: 'Theoretical cognitive task analysis', estimated_minutes: 60, session_count: 2, access_window: '1 month' }
const post = body => new Request('http://localhost/api/test', { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } })

test('only submitted pre-consent choices produce participant information', () => {
  assert.equal(irb.APPROVED_COURSES.length, 6)
  for (const minutes of [30, 60, 90, 120]) for (const sessions of [1, 2, 3]) for (const window of irb.ACCESS_WINDOWS) {
    const value = { ...info, estimated_minutes: minutes, session_count: sessions, access_window: window }
    assert.equal(irb.validateStudyInfo(value), true)
    const text = irb.preConsentText(value)
    assert.ok(text.includes(`Expected active study time: ${minutes} minutes`))
    assert.doesNotMatch(text, /\[|\]|PART B|IRB REVIEW NOTES/)
  }
  for (const patch of [{ course_domain: 'Other course' }, { estimated_minutes: 45 }, { session_count: 4 }, { access_window: 'indefinite' }, { learning_topic: '[pick a topic]' }]) assert.equal(irb.validateStudyInfo({ ...info, ...patch }), false)
  const canonical = irb.canonicalStudy({ ...info, title: 'Injected', status: 'active', consent_text: 'Injected' })
  assert.equal(canonical.title, 'LearnLab Learning Study: Theoretical cognitive task analysis')
  assert.equal(canonical.status, undefined)
  assert.equal(canonical.consent_text, irb.CONSENT_TEXT)
})

test('all 41 submitted items are present with exact scales and conditional use', () => {
  assert.equal(irb.QUESTION_BANK.length, 41)
  assert.equal(irb.canonicalQuestion(4).question_text, 'Before today, how familiar were you with the topic covered in this learning activity?')
  assert.deepEqual(Array.from(irb.canonicalQuestion(11).options_json.choices), ['Strongly disagree', 'Disagree', 'Neither agree nor disagree', 'Agree', 'Strongly agree'])
  for (const id of [0, 1, 42, '4', 29, 30, 31, 32]) assert.throws(() => irb.canonicalQuestion(id))
  assert.throws(() => irb.canonicalQuestion(11, true))
  assert.equal(irb.questionApplies(34, { 33: 'No' }), false)
  assert.equal(irb.questionApplies(34, { 33: 'Yes' }), true)
  assert.equal(irb.validBankResponse(4, 'Expert'), false)
  assert.equal(irb.validBankResponse(4, 'Extremely familiar'), true)
})

test('material access uses calendar months, ends exactly at expiry and fails closed', () => {
  assert.equal(irb.accessExpiresAt('2026-01-31T12:00:00Z', '1 month'), '2026-02-28T12:00:00.000Z')
  assert.equal(irb.accessExpiresAt('2028-01-31T12:00:00Z', '1 month'), '2028-02-29T12:00:00.000Z')
  assert.equal(irb.accessExpiresAt('2026-10-18T00:00:00Z', '3 weeks'), '2026-11-08T00:00:00.000Z')
  assert.equal(irb.hasMaterialAccess('2026-11-08T00:00:00Z', new Date('2026-11-08T00:00:00Z')), false)
  assert.equal(irb.hasMaterialAccess(null), false)
})

test('survey API rejects arbitrary text/options and derives canonical rows from IDs', async () => {
  const db = databaseMock([{ data: { study_id: 'study-1' } }])
  const api = route('app/api/survey-questions/route.ts', db)
  const rejected = await api.POST(post({ conditionId: 'c1', surveyType: 'pre', bankId: 4, questionText: 'Injected' }))
  assert.equal(rejected.status, 400)
  assert.equal(db.calls.some(c => c.methods.some(m => m[0] === 'insert')), false)
  const db2 = databaseMock([{ data: { study_id: 'study-1' } }, { data: { id: 'q1' }, error: null }])
  const res = await route('app/api/survey-questions/route.ts', db2).POST(post({ conditionId: 'c1', surveyType: 'pre', bankId: 4 }))
  assert.equal(res.status, 200)
  const inserted = db2.calls.find(c => c.table === 'survey_questions').methods.find(m => m[0] === 'insert')[1]
  assert.equal(inserted.question_text, irb.QUESTION_BANK[3].text)
  assert.equal(inserted.bank_id, 4)
})

test('screener API rejects unsubmitted items and unapproved rule responses', async () => {
  for (const input of [{ bankId: 37 }, { bankId: 4, correctAnswer: 'Expert' }, { bankId: 2, correctAnswer: 'No' }]) {
    const db = databaseMock()
    const res = await route('app/api/screener-questions/route.ts', db).POST(post({ studyId: 'study-1', ...input }))
    assert.equal(res.status, 400)
    assert.equal(db.calls.length, 0)
  }
})

test('study creation rejects a single condition and researcher-written consent', async () => {
  for (const body of [
    { study: { ...info, variation_ids: [1] }, conditions: [{ label: 'Only', course_url: 'https://example.test/a', internal_notes: 'Feedback' }] },
    { study: { ...info, variation_ids: [1], consent_text: 'Custom' }, conditions: [] },
  ]) {
    const db = databaseMock()
    assert.equal((await route('app/api/studies/route.ts', db).POST(post(body))).status, 400)
    assert.equal(db.calls.length, 0)
  }
})

test('consent requires three affirmations and the exact preceding study snapshot', async () => {
  const study = { ...irb.canonicalStudy(info), id: 'study-1', status: 'active' }
  const db = databaseMock([{ data: null }, { data: study }])
  const mismatch = await route('app/api/student-consent/route.ts', db).POST(post({ studyId: 'study-1', consentVersion: 13, affirmations: ['Yes', 'Yes', 'Yes'], preConsentSnapshot: 'Old info' }))
  assert.equal(mismatch.status, 409)
  assert.equal(db.calls.some(c => c.table === 'study_consents'), false)
  const incomplete = await route('app/api/student-consent/route.ts', databaseMock()).POST(post({ studyId: 'study-1', consentVersion: 13, affirmations: ['Yes', 'Yes', ''] }))
  assert.equal(incomplete.status, 400)
  const declines = databaseMock([{ data: null }, { data: study }, { error: null }])
  const declined = await route('app/api/student-consent/route.ts', declines).POST(post({ studyId: 'study-1', consentVersion: 13, affirmations: ['No', '', ''], preConsentSnapshot: irb.preConsentText(info) }))
  assert.equal(declined.status, 200)
  assert.equal((await declined.json()).declined, true)
  assert.equal(declines.calls.some(c => c.table === 'study_consents' || c.table === 'background_check_questions'), false)
})

test('signup and participant APIs do not collect or require demographics', () => {
  for (const file of ['app/student/signup/page.tsx', 'app/api/student-consent/route.ts', 'app/api/student-enroll/route.ts', 'app/api/student-course/route.ts', 'app/api/catalog/route.ts']) {
    assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /birth_month|birth_year|current_education_stage|highest_education_level|evaluateDemographics|student_profiles/)
  }
  assert.doesNotMatch(fs.readFileSync('app/student/(protected)/layout.tsx', 'utf8'), /api\/student-profile|profile.isComplete/)
})

test('expired enrollments retain history while omitting material URLs and research questions', async () => {
  const study = { ...irb.canonicalStudy(info), id: 'study-1', status: 'closed' }
  const participant = { id: 'participant-1', condition_id: 'condition-1', access_expires_at: '2020-01-01T00:00:00Z', consent_given_at: '2019-12-01T00:00:00Z' }
  const db = databaseMock([{ data: study }, { data: participant }, { data: null }, { data: [] }, { data: [] }])
  const req = new Request('http://localhost/api/student-course?studyId=study-1')
  req.nextUrl = new URL(req.url)
  const res = await route('app/api/student-course/route.ts', db).GET(req)
  const body = await res.json()
  assert.equal(res.status, 200)
  assert.equal(body.accessExpired, true)
  assert.equal(body.participant.id, participant.id)
  assert.equal(body.condition, null)
  assert.deepEqual(body.surveyQuestions, [])
  assert.deepEqual(body.screenerQuestions, [])
  assert.equal(db.calls.some(c => c.table === 'survey_questions' || c.table === 'background_check_questions'), false)
})

test('withdrawn and expired participants cannot submit additional research activity', async () => {
  for (const row of [
    { access_expires_at: '2020-01-01T00:00:00Z', withdrawn_at: null },
    { access_expires_at: '2099-01-01T00:00:00Z', withdrawn_at: '2026-10-18T00:00:00Z' },
  ]) {
    const db = databaseMock([{ data: { id: 'p1', email: 'learner@example.test', student_auth_id: 'student-1', ...row } }])
    const res = await route('app/api/student-progress/route.ts', db).POST(post({ participantId: 'p1', action: 'course_complete' }))
    assert.equal(res.status, 409)
    assert.equal(db.calls.some(c => c.methods.some(m => m[0] === 'insert' || m[0] === 'update')), false)
  }
})

test('MySQL draft migration carries approved v1.3 text while historical v1.1 configuration stays frozen', () => {
  const sql = fs.readFileSync('mysql/migrations/007_approved_irb_v1_3.sql', 'utf8')
  const encoded = sql.match(/s.consent_text=CONVERT\(0x([a-f0-9]+)/)[1]
  assert.equal(Buffer.from(encoded,'hex').toString('utf8'), fs.readFileSync('docs/irb/approved/2026-11-04/consent.txt','utf8').trimEnd())
  assert.equal(irb.CONSENT_REVISION, 13)
  const legacy = fs.readFileSync('supabase/migrations/20261019053339_enforce_irb_v1_1.sql', 'utf8')
  const embedded = JSON.parse(legacy.match(/\$irb\$(.*?)\$irb\$::jsonb/s)[1])
  assert.equal(embedded.version, '1.1')
  assert.notEqual(embedded.consentText, irb.CONSENT_TEXT)
})

test('admin approval requires explicit verification of a named protocol person', async () => {
  for (const body of [
    { researcherId: 'r1', status: 'approved', protocolPerson: 'Outside Researcher', personnelVerified: true },
    { researcherId: 'r1', status: 'approved', protocolPerson: 'Gautam Yadav', personnelVerified: false },
  ]) {
    const db = databaseMock()
    const req = new Request('http://localhost/api/admin/researchers', { method: 'PATCH', body: JSON.stringify(body) })
    const res = await route('app/api/admin/researchers/route.ts', db).PATCH(req)
    assert.equal(res.status, 400)
    assert.equal(db.calls.length, 0)
  }
})
