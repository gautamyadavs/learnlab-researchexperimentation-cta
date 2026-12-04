import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { validateStagingEnvironment } from '../scripts/verify-staging-env.mjs'

const migrationSql = () => fs.readdirSync('supabase/migrations')
  .filter(file => file.endsWith('.sql'))
  .sort()
  .map(file => fs.readFileSync(`supabase/migrations/${file}`, 'utf8'))
  .join('\n')

const validStaging = {
  NEXT_PUBLIC_APP_ENV: 'staging',
  NEXT_PUBLIC_APP_URL: 'https://learnlab.org/researchexperimentation',
  NEXT_PUBLIC_BASE_PATH: '/researchexperimentation',
  MYSQL_URL:'mysql://app:synthetic@127.0.0.1/learnlab_staging',
  BETTER_AUTH_URL:'https://studies.learnlab.org',BETTER_AUTH_SECRET:'synthetic-test-secret-with-32-or-more-characters',
  MAIL_ENCRYPTION_KEY:Buffer.alloc(32,1).toString('base64'),SMTP_HOST:'smtp.example.test',SMTP_FROM:'test@example.test',APP_HOSTING:'cmu',
}

test('accepts a CMU MySQL staging environment', () => {
  assert.deepEqual(validateStagingEnvironment(validStaging), [])
})

test('rejects a non-staging or insecure staging environment', () => {
  const errors = validateStagingEnvironment({
    ...validStaging,
    NEXT_PUBLIC_APP_ENV: 'production',
    BETTER_AUTH_URL: 'http://localhost:3000',
  })
  assert.ok(errors.some(error => error.includes('must be staging')))
  assert.ok(errors.some(error => error.includes('must use HTTPS')))
})

test('public deployment has no staging banner and allows indexing', () => {
  const config = fs.readFileSync('next.config.ts', 'utf8')
  const robots = fs.readFileSync('app/robots.ts', 'utf8')
  const layout = fs.readFileSync('app/layout.tsx', 'utf8')
  const wrapper = fs.readFileSync('deploy/researchexperimentation/index.php', 'utf8')
  assert.doesNotMatch(config, /X-Robots-Tag|noindex/)
  assert.match(robots, /allow: '\/'/)
  assert.doesNotMatch(layout, /StagingBanner|synthetic test data/)
  assert.doesNotMatch(wrapper, /X-Robots-Tag|noindex/)
})

test('signup and recovery routes use same-origin auth redirects', () => {
  const researcherSignup = fs.readFileSync('app/auth/signup/page.tsx', 'utf8')
  const studentSignup = fs.readFileSync('app/student/signup/page.tsx', 'utf8')
  const forgot = fs.readFileSync('app/auth/forgot-password/page.tsx', 'utf8')
  assert.match(researcherSignup, /withBasePath\('\/auth\/confirm(?:\?role=researcher)?'\)/)
  assert.match(studentSignup, /withBasePath\('\/auth\/confirm(?:\?role=researcher)?'\)/)
  assert.match(forgot, /withBasePath\('\/auth\/reset-password'\)/)
})

test('browser API calls are scoped to the configured base path', () => {
  const files = [
    'app/courses/page.tsx',
    'app/dashboard/page.tsx',
    'app/admin/researchers/page.tsx',
    'app/dashboard/layout.tsx',
    'app/dashboard/account/page.tsx',
    'app/student/(protected)/portal/page.tsx',
    'app/student/(protected)/account/page.tsx',
    'app/student/(protected)/courses/[studyId]/page.tsx',
    'app/dashboard/studies/[id]/background-check/page.tsx',
    'app/dashboard/studies/[id]/conditions/page.tsx',
    'app/dashboard/studies/[id]/surveys/page.tsx',
    'components/course/TimedAiPracticeArena.tsx',
    'components/CourseMailingListSignup.tsx',
    'components/CourseMailingListUnsubscribeCard.tsx',
  ]

  for (const file of files) {
    const source = fs.readFileSync(file, 'utf8')
    assert.doesNotMatch(source, /fetch\((?:'|`|\")\/api\//, `${file} contains a root-relative API call`)
  }

  const config = fs.readFileSync('next.config.ts', 'utf8')
  assert.match(config, /basePath,/)
})

test('Apache proxy is limited to the LearnLab experimentation path', () => {
  const proxy = fs.readFileSync('deploy/apache/researchexperimentation-vhost.inc', 'utf8')
  assert.match(proxy, /ProxyPass "\/researchexperimentation"/)
  assert.match(proxy, /learnlab-studies-staging\.vercel\.app\/researchexperimentation"/)
  assert.doesNotMatch(proxy, /ProxyPass "\/"/)
})

test('retired cloud seed fails closed', () => {
  const seed=fs.readFileSync('scripts/seed-staging.mjs','utf8')
  assert.match(seed,/throw new Error/)
  assert.doesNotMatch(seed,/createClient/)
})

test('baseline includes a service-only distributed rate limiter', () => {
  const migration = migrationSql()
  assert.match(migration, /create table public\.api_rate_limits/)
  assert.match(migration, /alter table public\.api_rate_limits set schema private/)
  assert.match(migration, /create or replace function public\.take_api_rate_limit/)
  assert.match(migration, /revoke all on function public\.take_api_rate_limit[^;]+from public, anon, authenticated;/)
  assert.match(migration, /grant execute on function public\.take_api_rate_limit[^;]+to service_role;/)
})
