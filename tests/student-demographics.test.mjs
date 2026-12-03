import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

test('active and enrolled studies retain discoverability without demographic gating', () => {
  const catalog = fs.readFileSync('app/api/catalog/route.ts', 'utf8')
  assert.match(catalog, /canStudentViewStudy\(study.status, enrolledIds.has\(study.id\)\)/)
  assert.doesNotMatch(catalog, /evaluateDemographics|student_profiles|requiresAccountDetails: true/)
  assert.match(catalog, /course.is_enrolled/)
})
test('homepage describes voluntary research, free course completion certificate criteria, and zero demographic prompts', () => {
  const pageEntry = fs.readFileSync('app/page.tsx', 'utf8')
  assert.match(pageEntry, /HomeLandingContent/)
  const homepage = fs.readFileSync('components/HomeLandingContent.tsx', 'utf8')
  assert.match(homepage, /No direct benefit is guaranteed/)
  assert.match(homepage, /earn a free Course Completion Certificate/i)
  assert.match(homepage, /80% or higher/i)
  assert.doesNotMatch(homepage, /Tell us your birth month and year/i)
  assert.doesNotMatch(homepage, /bg-emerald-/i)
  assert.doesNotMatch(homepage, /STUDY2026_00000371/)
  assert.ok(
    homepage.indexOf('<CourseMailingListSignup />') < homepage.indexOf('id="how-it-works"'),
    'Mailing list should appear above How it works on the homepage'
  )
})
test('profile writes are disabled and legacy records are retained', () => {
  const profile = fs.readFileSync('app/api/student-profile/route.ts', 'utf8')
  assert.match(profile, /status: 410/)
  const migration = fs.readFileSync('supabase/migrations/20261019053339_enforce_irb_v1_1.sql', 'utf8')
  assert.doesNotMatch(migration, /drop table|delete from public.student_profiles|drop column/i)
})

test('portal completion includes every configured survey and ignores absent phases', async () => {
  const { route, databaseMock } = await import('./helpers.mjs')
  for (const [surveyTypes, expectedPre, expectedPost] of [[['pre','post'],true,false],[[],true,true]]) {
    const db = databaseMock([{data:[{id:'p',study_id:'s',condition_id:'c',completed_pre_survey:true,completed_course:true,completed_post_survey:false,conditions:{survey_questions:surveyTypes.map(survey_type=>({survey_type}))},studies:{id:'s',title:'Synthetic'},access_expires_at:'2099-01-01T00:00:00Z'}]}])
    const res = await route('app/api/student/route.ts',db).GET(new Request('http://localhost/api/student'))
    const [course] = (await res.json()).courses
    assert.equal(course.completedPreSurvey,expectedPre)
    assert.equal(course.completedPostSurvey,expectedPost)
    assert.equal(course.conditionLabel,undefined)
  }
  const page = fs.readFileSync('app/student/(protected)/portal/page.tsx','utf8')
  assert.match(page,/course\.completedCourse && course\.completedPreSurvey && course\.completedPostSurvey/)
})
