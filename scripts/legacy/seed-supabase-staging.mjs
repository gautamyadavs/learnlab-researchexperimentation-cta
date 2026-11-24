import { createClient } from '@supabase/supabase-js'

const required = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'SUPABASE_SERVICE_ROLE_KEY',
  'STAGING_FIXTURE_PASSWORD',
]

if (process.env.NEXT_PUBLIC_APP_ENV !== 'staging') {
  throw new Error('Refusing to seed: NEXT_PUBLIC_APP_ENV must be staging.')
}

for (const key of required) {
  if (!process.env[key]) throw new Error(`Refusing to seed: ${key} is required.`)
}

if (process.env.STAGING_FIXTURE_PASSWORD.length < 12) {
  throw new Error('Refusing to seed: STAGING_FIXTURE_PASSWORD must be at least 12 characters.')
}

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { autoRefreshToken: false, persistSession: false } }
)

if (new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname === 'iihvcmlpcnfpmzdvinvo.supabase.co') {
  throw new Error('Refusing to seed the live LearnLab IRB project. Use the isolated PostgreSQL tests instead.')
}

const fixtureAccounts = [
  {
    email: 'fixture-researcher@learnlab-staging.invalid',
    fullName: 'Staging Researcher',
    accountType: 'researcher',
  },
  {
    email: 'fixture-matched-student@learnlab-staging.invalid',
    fullName: 'Matched Staging Student',
    accountType: 'student',
  },
  {
    email: 'fixture-unmatched-student@learnlab-staging.invalid',
    fullName: 'Unmatched Staging Student',
    accountType: 'student',
  },
]

const ids = {
  catalogStudy: '00000000-0000-4000-8000-000000000101',
  capacityStudy: '00000000-0000-4000-8000-000000000102',
  catalogControl: '00000000-0000-4000-8000-000000000201',
  catalogPractice: '00000000-0000-4000-8000-000000000202',
  capacityCondition: '00000000-0000-4000-8000-000000000203',
  screenerQuestion: '00000000-0000-4000-8000-000000000301',
  preQuestion: '00000000-0000-4000-8000-000000000401',
  postQuestion: '00000000-0000-4000-8000-000000000402',
  practicePreQuestion: '00000000-0000-4000-8000-000000000403',
  practicePostQuestion: '00000000-0000-4000-8000-000000000404',
}

async function must(resultPromise, label) {
  const result = await resultPromise
  if (result.error) throw new Error(`${label}: ${result.error.message}`)
  return result.data
}

async function findAuthUser(email) {
  for (let page = 1; page <= 10; page += 1) {
    const data = await must(
      supabase.auth.admin.listUsers({ page, perPage: 1000 }),
      `List users for ${email}`
    )
    const user = data.users.find(candidate => candidate.email?.toLowerCase() === email)
    if (user) return user
    if (data.users.length < 1000) return null
  }
  throw new Error(`Unable to locate fixture account ${email}; staging has too many users.`)
}

async function ensureAuthUser(account) {
  const existing = await findAuthUser(account.email)
  if (existing) {
    const data = await must(
      supabase.auth.admin.updateUserById(existing.id, {
        password: process.env.STAGING_FIXTURE_PASSWORD,
        user_metadata: {
          full_name: account.fullName,
          account_type: account.accountType,
        },
      }),
      `Update fixture account ${account.email}`
    )
    return data.user
  }

  const data = await must(
    supabase.auth.admin.createUser({
      email: account.email,
      password: process.env.STAGING_FIXTURE_PASSWORD,
      email_confirm: true,
      user_metadata: {
        full_name: account.fullName,
        account_type: account.accountType,
      },
    }),
    `Create fixture account ${account.email}`
  )
  return data.user
}

const users = new Map()
for (const account of fixtureAccounts) {
  users.set(account.email, await ensureAuthUser(account))
}

const researcher = users.get(fixtureAccounts[0].email)
const matchedStudent = users.get(fixtureAccounts[1].email)
const unmatchedStudent = users.get(fixtureAccounts[2].email)
const now = new Date()
const currentYear = now.getUTCFullYear()
const closesAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString()
const opensAt = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString()

await must(
  supabase.from('researchers').upsert({
    id: researcher.id,
    email: researcher.email,
    full_name: fixtureAccounts[0].fullName,
    approval_status: 'approved',
    approved_at: now.toISOString(),
  }, { onConflict: 'id' }),
  'Approve fixture researcher'
)

for (const [account, user] of [
  [fixtureAccounts[1], matchedStudent],
  [fixtureAccounts[2], unmatchedStudent],
]) {
  await must(
    supabase.from('students').upsert({
      id: user.id,
      email: user.email,
      full_name: account.fullName,
    }, { onConflict: 'id' }),
    `Upsert ${account.email}`
  )
}

await must(
  supabase.from('student_profiles').upsert([
    {
      id: matchedStudent.id,
      email: matchedStudent.email,
      birth_month: 1,
      birth_year: currentYear - 24,
      current_education_stage: 'undergraduate',
      highest_education_level: 'high_school',
    },
    {
      id: unmatchedStudent.id,
      email: unmatchedStudent.email,
      birth_month: 1,
      birth_year: currentYear - 45,
      current_education_stage: 'not_enrolled',
      highest_education_level: 'masters',
    },
  ], { onConflict: 'id' }),
  'Upsert fixture student profiles'
)

await must(
  supabase.from('studies').upsert([
    {
      id: ids.catalogStudy,
      title: 'STAGING: Introduction to Learning Science',
      description: 'Synthetic course-study fixture for complete student and researcher workflow testing.',
      consent_text: 'STAGING ONLY: I understand that this is synthetic test data and not a real research study.',
      status: 'active',
      target_per_condition: 5,
      has_background_check: true,
      course_domain: 'Learning Science',
      course_topics: ['Study Skills', 'Metacognition'],
      difficulty: 'beginner',
      estimated_minutes: 45,
      format: 'Self-paced',
      prerequisites: 'No prior course required.',
      learning_outcomes: ['Identify effective study strategies', 'Reflect on learning habits'],
      incentive_summary: 'Free access to a synthetic staging course',
      enrollment_opens_at: opensAt,
      enrollment_closes_at: closesAt,
      irb_protocol: 'STAGING-NOT-FOR-RESEARCH',
      consent_version: 1,
      eligibility_rules: {
        min_age: 18,
        max_age: 30,
        current_education_stages: ['undergraduate'],
      },
    },
    {
      id: ids.capacityStudy,
      title: 'STAGING: Enrollment Capacity Lock',
      description: 'Synthetic one-seat study used only for enrollment concurrency testing.',
      consent_text: 'STAGING ONLY: This fixture validates atomic condition capacity.',
      status: 'active',
      target_per_condition: 1,
      has_background_check: false,
      course_domain: 'Platform Testing',
      course_topics: ['Concurrency'],
      difficulty: 'beginner',
      estimated_minutes: 5,
      format: 'Self-paced',
      prerequisites: '',
      learning_outcomes: ['Validate that the final seat cannot be overfilled'],
      incentive_summary: 'Synthetic staging access only',
      enrollment_opens_at: opensAt,
      enrollment_closes_at: closesAt,
      irb_protocol: 'STAGING-NOT-FOR-RESEARCH',
      consent_version: 1,
      eligibility_rules: {},
    },
  ], { onConflict: 'id' }),
  'Upsert fixture studies'
)

await must(
  supabase.from('study_researchers').upsert([
    { study_id: ids.catalogStudy, researcher_id: researcher.id, role: 'owner' },
    { study_id: ids.capacityStudy, researcher_id: researcher.id, role: 'owner' },
  ], { onConflict: 'study_id,researcher_id' }),
  'Assign fixture study owner'
)

await must(
  supabase.from('conditions').upsert([
    {
      id: ids.catalogControl,
      study_id: ids.catalogStudy,
      label: 'Guided examples',
      course_url: 'https://example.com/learnlab-staging/guided-examples',
      internal_notes: 'Synthetic condition URL.',
      max_enrollments: 5,
      display_order: 0,
    },
    {
      id: ids.catalogPractice,
      study_id: ids.catalogStudy,
      label: 'Independent practice',
      course_url: 'https://example.com/learnlab-staging/independent-practice',
      internal_notes: 'Synthetic condition URL.',
      max_enrollments: 5,
      display_order: 1,
    },
    {
      id: ids.capacityCondition,
      study_id: ids.capacityStudy,
      label: 'Single seat',
      course_url: 'https://example.com/learnlab-staging/capacity-lock',
      internal_notes: 'One-seat synthetic condition.',
      max_enrollments: 1,
      display_order: 0,
    },
  ], { onConflict: 'id' }),
  'Upsert fixture conditions'
)

await must(
  supabase.from('background_check_questions').upsert({
    id: ids.screenerQuestion,
    study_id: ids.catalogStudy,
    question_text: 'Can you complete a 45-minute self-paced course in English?',
    question_type: 'multiple_choice',
    options_json: { choices: ['Yes', 'No'] },
    correct_answer: 'Yes',
    order_index: 0,
  }, { onConflict: 'id' }),
  'Upsert fixture eligibility screener'
)

await must(
  supabase.from('survey_questions').upsert([
    {
      id: ids.preQuestion,
      condition_id: ids.catalogControl,
      survey_type: 'pre',
      question_text: 'How confident are you in your current study strategy?',
      question_type: 'likert',
      options_json: { scale: 5, low_label: 'Not confident', high_label: 'Very confident' },
      is_required: true,
      order_index: 0,
    },
    {
      id: ids.postQuestion,
      condition_id: ids.catalogControl,
      survey_type: 'post',
      question_text: 'How useful was the synthetic course experience?',
      question_type: 'likert',
      options_json: { scale: 5, low_label: 'Not useful', high_label: 'Very useful' },
      is_required: true,
      order_index: 0,
    },
    {
      id: ids.practicePreQuestion,
      condition_id: ids.catalogPractice,
      survey_type: 'pre',
      question_text: 'How confident are you in your current study strategy?',
      question_type: 'likert',
      options_json: { scale: 5, low_label: 'Not confident', high_label: 'Very confident' },
      is_required: true,
      order_index: 0,
    },
    {
      id: ids.practicePostQuestion,
      condition_id: ids.catalogPractice,
      survey_type: 'post',
      question_text: 'How useful was the synthetic course experience?',
      question_type: 'likert',
      options_json: { scale: 5, low_label: 'Not useful', high_label: 'Very useful' },
      is_required: true,
      order_index: 0,
    },
  ], { onConflict: 'id' }),
  'Upsert fixture survey questions'
)

console.log('Staging fixtures are ready.')
console.log('Fixture accounts:')
for (const account of fixtureAccounts) console.log(`- ${account.email}`)
console.log('Use the password supplied through STAGING_FIXTURE_PASSWORD.')
