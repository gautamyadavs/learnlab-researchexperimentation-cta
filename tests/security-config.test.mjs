import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { parseEnv, validateEnvironment } from '../scripts/verify-production-env.mjs'

const migrationSql = () => fs.readdirSync('supabase/migrations')
  .filter(file => file.endsWith('.sql'))
  .sort()
  .map(file => fs.readFileSync(`supabase/migrations/${file}`, 'utf8'))
  .join('\n')

const valid = {
  MYSQL_URL:'mysql://app:synthetic@127.0.0.1/learnlab',
  BETTER_AUTH_URL:'https://studies.learnlab.org',
  BETTER_AUTH_SECRET:'synthetic-test-secret-with-32-or-more-characters',
  MAIL_ENCRYPTION_KEY:Buffer.alloc(32,1).toString('base64'),
  SMTP_HOST:'smtp.example.test',SMTP_FROM:'test@example.test',APP_HOSTING:'cmu',
}

test('accepts the CMU MySQL deployment environment', () => assert.deepEqual(validateEnvironment(valid), []))
test('remote database connections require a trusted TLS CA', () => assert.ok(validateEnvironment({...valid,MYSQL_URL:'mysql://app:synthetic@hcii.example.test/learnlab'}).some(e=>e.includes('MYSQL_SSL_CA_FILE'))))
test('production authentication requires HTTPS', () => assert.ok(validateEnvironment({...valid,BETTER_AUTH_URL:'http://example.test'}).some(e=>e.includes('must use HTTPS'))))
test('rejects obsolete Supabase configuration and public database secrets', () => {
  assert.ok(validateEnvironment({...valid,NEXT_PUBLIC_MYSQL_URL:valid.MYSQL_URL}).some(e=>e.includes('must not expose')))
  assert.ok(validateEnvironment({...valid,SUPABASE_SERVICE_ROLE_KEY:'legacy'}).some(e=>e.includes('obsolete')))
})

test('parses quoted environment values without exposing comments', () => {
  assert.deepEqual(parseEnv('A="one"\n# hidden\nB=two\n'), { A: 'one', B: 'two' })
})

test('production schema keeps enrollment service-only and capacity-locked', () => {
  const migration = migrationSql()
  assert.match(migration, /where id = p_study_id\s+for update;/)
  assert.match(migration, /revoke all on function public\.enroll_student[^;]+from public, anon, authenticated;/)
  assert.match(migration, /grant execute on function public\.enroll_student[^;]+to service_role;/)
  assert.doesNotMatch(migration, /conditions_public_read|screener_questions_public_read/)
})

test('production schema keeps API rate-limit buckets service-only', () => {
  const migration = migrationSql()
  assert.match(migration, /alter table public\.api_rate_limits enable row level security;/)
  assert.match(migration, /alter table public\.api_rate_limits set schema private;/)
  assert.match(migration, /revoke all on table private\.api_rate_limits from public, anon, authenticated;/)
  assert.match(migration, /grant execute on function public\.take_api_rate_limit[^;]+to service_role;/)
})

test('production schema requires approved study membership', () => {
  const migration = migrationSql()
  assert.match(migration, /approval_status = 'approved'/)
  assert.match(migration, /conditions_researcher_manage[\s\S]+private\.is_approved_study_researcher\(study_id\)/)
  assert.match(migration, /participants_read[\s\S]+private\.is_approved_study_researcher\(study_id\)/)
})

test('production schema keeps internal security-definer helpers off the public API', () => {
  const migration = migrationSql()
  assert.match(migration, /create or replace function private\.handle_new_auth_user\(\)/)
  assert.match(migration, /create or replace function private\.is_app_admin\(\)/)
  assert.match(migration, /create or replace function private\.is_approved_study_researcher\(p_study_id uuid\)/)
  assert.match(migration, /drop function if exists public\.handle_new_auth_user\(\);/)
  assert.match(migration, /drop function if exists public\.is_app_admin\(\);/)
  assert.match(migration, /revoke all on function private\.handle_new_auth_user\(\) from public, anon, authenticated;/)
  assert.match(migration, /revoke all on function public\.enroll_student[^;]+from public, anon, authenticated;/)
})

test('student-facing policies never expose condition or screener-question rows', () => {
  const migration = migrationSql()
  assert.doesNotMatch(migration, /conditions_(public|student)_read/)
  assert.doesNotMatch(migration, /screener_questions_(public|student)_read/)
  assert.match(migration, /conditions_researcher_manage[\s\S]+for all to authenticated/)
  assert.match(migration, /screener_questions_researcher_manage[\s\S]+for all to authenticated/)
})

test('deployment binds application ports locally and hides the gateway root', () => {
  const compose = fs.readFileSync('deploy/compose.app.yml', 'utf8')
  const nginx = fs.readFileSync('deploy/nginx/learnlab-studies.conf', 'utf8')
  const dockerfile = fs.readFileSync('Dockerfile', 'utf8')
  assert.match(compose, /127\.0\.0\.1:3000:3000/)
  assert.match(nginx, /server_name studies-api\.learnlab\.org;[\s\S]+location \/ \{\s+return 404;/)
  assert.match(dockerfile, /RUN node scripts\/verify-self-hosted-build\.mjs/)
})

test('bundle checker ignores SDK wildcards but detects concrete cloud projects', () => {
  const source = fs.readFileSync('scripts/check-production-bundle.mjs', 'utf8')
  assert.match(source, /\(\?<!\\\*\)/)
  assert.match(source, /a-z0-9-.*supabase/)
})

test('bundle scanner detects embedded service credentials without an environment file', async () => {
  const os = await import('node:os')
  const path = await import('node:path')
  const { spawnSync } = await import('node:child_process')
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'learnlab-secret-scan-'))
  try {
    fs.mkdirSync(path.join(root, 'static'))
    const token = `${Buffer.from('{"alg":"HS256"}').toString('base64url')}.${Buffer.from('{"role":"service_role"}').toString('base64url')}.synthetic-signature`
    fs.writeFileSync(path.join(root, 'static', 'test.js'), `const key='${token}'`)
    const rejected = spawnSync(process.execPath, ['scripts/check-production-bundle.mjs', root, path.join(root, 'no-env')], { encoding: 'utf8' })
    assert.equal(rejected.status, 1)
    assert.match(rejected.stderr, /contains a server credential/)
    assert.ok(!rejected.stderr.includes(token))
    fs.writeFileSync(path.join(root, 'static', 'test.js'), 'https://example-project.supabase.co')
    const allowed = spawnSync(process.execPath, ['scripts/check-production-bundle.mjs', root, path.join(root, 'no-env')], { encoding: 'utf8' })
    assert.equal(allowed.status, 1)
  } finally { fs.rmSync(root, { recursive: true, force: true }) }
})
