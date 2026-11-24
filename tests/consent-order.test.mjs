import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const consentMigration = fs.readFileSync(
  'supabase/migrations/20260902142945_record_consent_before_screening.sql',
  'utf8'
)

test('consent is auditable and cannot be written directly by students', () => {
  assert.match(consentMigration, /create table if not exists public\.study_consents/)
  assert.match(consentMigration, /consent_text_snapshot text not null/)
  assert.match(consentMigration, /irb_protocol_snapshot text not null/)
  assert.match(consentMigration, /alter table public\.study_consents enable row level security/)
  assert.match(consentMigration, /revoke all on table public\.study_consents from public, anon, authenticated/)
  assert.match(consentMigration, /study_consent_id uuid references public\.study_consents/)
})

test('enrollment rejects screening before a current consent record exists', () => {
  const enrollment = fs.readFileSync('app/api/student-enroll/route.ts', 'utf8')
  const consentLookup = enrollment.indexOf(".from('study_consents')")
  const screenerLookup = enrollment.indexOf(".from('background_check_questions')")

  assert.ok(consentLookup >= 0)
  assert.ok(screenerLookup > consentLookup)
  assert.match(enrollment, /code: 'consent_required'/)
  assert.match(enrollment, /study_consent_id: consentRecord\.id/)
})

test('screener questions are returned only after consent and displayed after consent', () => {
  const courseApi = fs.readFileSync('app/api/student-course/route.ts', 'utf8')
  const coursePage = fs.readFileSync('app/student/(protected)/courses/[studyId]/page.tsx', 'utf8')

  assert.match(courseApi, /const shouldLoadScreener = !participant && !!studyConsent/)
  assert.match(courseApi, /screenerData } = shouldLoadScreener/)
  assert.ok(coursePage.indexOf("steps.push('Consent')") < coursePage.indexOf("steps.push(PRE_STUDY_LABEL)"))
  assert.match(coursePage, /await submitEnrollment\(\)/)
  assert.match(coursePage, /withBasePath\('\/api\/student-consent'\)/)
})
