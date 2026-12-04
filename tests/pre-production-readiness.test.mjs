import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { validateEnvironment } from '../scripts/verify-production-env.mjs'
import { databaseMock, irb, loadTs } from './helpers.mjs'

const baseValidEnv = {
  MYSQL_URL: 'mysql://app:synthetic@127.0.0.1/learnlab',
  BETTER_AUTH_URL: 'https://studies.learnlab.org',
  BETTER_AUTH_SECRET: 'synthetic-test-secret-with-32-or-more-characters',
  MAIL_ENCRYPTION_KEY: Buffer.alloc(32, 1).toString('base64'),
  SMTP_HOST: 'smtp.example.test',
  SMTP_FROM: 'test@example.test',
  APP_HOSTING: 'cmu',
}

test('verify-production-env validates CERTIFICATE_VERIFY_SECRET strength, privacy, and subpath alignment', () => {
  assert.ok(
    validateEnvironment({
      ...baseValidEnv,
      CERTIFICATE_VERIFY_SECRET: 'too-short-secret',
    }).some(e => e.includes('CERTIFICATE_VERIFY_SECRET must be at least 32'))
  )
  assert.deepEqual(
    validateEnvironment({
      ...baseValidEnv,
      CERTIFICATE_VERIFY_SECRET: 'strong-certificate-verify-secret-with-32-plus-chars',
    }),
    []
  )
  assert.ok(
    validateEnvironment({
      ...baseValidEnv,
      NEXT_PUBLIC_CERTIFICATE_VERIFY_SECRET: 'strong-certificate-verify-secret-with-32-plus-chars',
    }).some(e => e.includes('must not expose server configuration'))
  )
  assert.ok(
    validateEnvironment({
      ...baseValidEnv,
      BETTER_AUTH_URL: 'https://learnlab.org/researchexperimentation',
    }).some(e => e.includes('NEXT_PUBLIC_BASE_PATH'))
  )
  assert.deepEqual(
    validateEnvironment({
      ...baseValidEnv,
      BETTER_AUTH_URL: 'https://learnlab.org/researchexperimentation',
      NEXT_PUBLIC_BASE_PATH: '/researchexperimentation',
    }),
    []
  )
})

test('mysql-maintenance strictly prunes only ephemeral scratchpad and 90d+ null-payload outbox receipts', async () => {
  const maint = loadTs('scripts/mysql-maintenance.ts', {
    '../lib/mysql/pool': { getPool: () => ({}) },
    '@/lib/mysql/pool': { getPool: () => ({}) },
  })
  const allowed = Array.from(maint.EPHEMERAL_MAINTENANCE_TABLES)
  assert.deepEqual(allowed, [
    'api_rate_limits',
    'auth_rate_limit',
    'auth_session',
    'auth_verification',
    'auth_mail_outbox',
    'course_mailing_list_outbox',
  ])

  const executedCalls = []
  const fakeDb = {
    async query(sql, params = []) {
      executedCalls.push([String(sql).trim(), params])
      return [{ affectedRows: 2 }, []]
    },
  }
  const summary = await maint.pruneEphemeralScratchpad(fakeDb)
  assert.equal(summary.ok, true)
  assert.equal(summary.outboxRetentionDays, 90)
  assert.equal(summary.pruned.apiRateLimits, 2)
  assert.equal(summary.pruned.expiredSessions, 2)
  assert.equal(summary.pruned.deliveredAnnouncementMailReceipts, 2)
  assert.equal(executedCalls.length, 6)

  for (const [sql] of executedCalls) {
    assert.match(
      sql,
      /^DELETE FROM (api_rate_limits|auth_rate_limit|auth_session|auth_verification|auth_mail_outbox|course_mailing_list_outbox)\b/
    )
    assert.doesNotMatch(
      sql,
      /\b(studies|conditions|participants|students|researchers|study_consents|irb_consent_ledger|survey_responses|course_certificates|course_mailing_list_subscribers|course_mailing_list_broadcasts|course_page_views|course_quiz_attempts|course_item_interactions|course_events|course_ai_tutor_turns)\b/
    )
  }
  const authOutboxCall = executedCalls.find(([s]) => s.includes('auth_mail_outbox'))
  const courseOutboxCall = executedCalls.find(([s]) => s.includes('course_mailing_list_outbox'))
  assert.match(authOutboxCall[0], /payload IS NULL[\s\S]*INTERVAL \? DAY/)
  assert.equal(authOutboxCall[1][0], 90)
  assert.match(courseOutboxCall[0], /payload IS NULL[\s\S]*INTERVAL \? DAY/)
  assert.equal(courseOutboxCall[1][0], 90)
})

test('researcher accounts are blocked from live consent and enrollment before any student or seat writes', async () => {
  const researcherMocks = {
    '@/lib/database': { createServiceClient: () => db },
    '@/lib/mysql/pool': {},
    '@/lib/server-auth': {
      getUserFromRequest: async () => ({
        user: {
          id: 'res-1',
          email: 'researcher@andrew.cmu.edu',
          user_metadata: { full_name: 'Dr. Researcher', account_type: 'researcher' },
        },
        error: null,
      }),
    },
    '@/lib/rate-limit': { applyRateLimit: async () => null },
    '@/lib/irb': irb,
    '@/lib/oli-course': loadTs('lib/oli-course.ts'),
    '@/lib/study-disqualification': loadTs('lib/study-disqualification.ts'),
    '@/lib/learner-study-copy': loadTs('lib/learner-study-copy.ts'),
    '@/lib/enrollment': {
      normalizeEmail: v => v.toLowerCase().trim(),
      canStudentViewStudy: () => true,
      getStudyAvailability: () => ({ canEnroll: true }),
    },
  }

  const db = databaseMock()
  const consentRoute = loadTs('app/api/student-consent/route.ts', researcherMocks)
  const enrollRoute = loadTs('app/api/student-enroll/route.ts', researcherMocks)

  const consentRes = await consentRoute.POST(
    new Request('http://localhost/api/student-consent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        studyId: 'study-1',
        consentVersion: 13,
        affirmations: ['Yes', 'Yes', 'Yes'],
        preConsentSnapshot: 'snapshot',
      }),
    })
  )
  assert.equal(consentRes.status, 403)
  assert.equal((await consentRes.json()).code, 'researcher_preview_only')
  assert.equal(db.calls.length, 0)

  const enrollRes = await enrollRoute.POST(
    new Request('http://localhost/api/student-enroll', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studyId: 'study-1', consentVersion: 13, screenerAnswers: [] }),
    })
  )
  assert.equal(enrollRes.status, 403)
  assert.equal((await enrollRes.json()).code, 'researcher_preview_only')
  assert.equal(db.calls.length, 0)
})

test('PATCH /api/account updates learner name before certificate issuance and locks (409) once a certificate exists', async () => {
  let currentSessionUser = null
  let certCount = 0
  const executedWrites = []

  const accountRoute = loadTs('app/api/account/route.ts', {
    '@/lib/auth': { sessionUser: async () => currentSessionUser },
    '@/lib/rate-limit': { applyRateLimit: async () => null },
    '@/lib/mysql/pool': {
      rows: async (_conn, sql) => {
        if (String(sql).includes('FROM course_certificates')) return [{ n: certCount }]
        return [{ id: currentSessionUser?.id }]
      },
      transaction: async work =>
        work({
          execute: async (sql, params) => {
            executedWrites.push([sql, params])
            return [{ affectedRows: 1 }]
          },
        }),
    },
  })

  const makePatch = body =>
    new Request('http://localhost/api/account', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

  // 1. Unauthenticated -> 401
  assert.equal((await accountRoute.PATCH(makePatch({ fullName: 'Ada Lovelace' }))).status, 401)

  // 2. Researcher -> 403
  currentSessionUser = {
    id: 'res-1',
    email: 'res@andrew.cmu.edu',
    user_metadata: { full_name: 'Gautam Yadav', account_type: 'researcher' },
  }
  assert.equal((await accountRoute.PATCH(makePatch({ fullName: 'Edited Name' }))).status, 403)
  assert.equal(executedWrites.length, 0)

  // 3. Learner with 0 certificates -> 200 & updates auth_user + students
  currentSessionUser = {
    id: 'stu-1',
    email: 'learner@example.test',
    user_metadata: { full_name: 'Typo Learner', account_type: 'student' },
  }
  assert.equal((await accountRoute.PATCH(makePatch({ fullName: '   ' }))).status, 400)

  const okRes = await accountRoute.PATCH(makePatch({ fullName: '  Corrected   Learner  ' }))
  assert.equal(okRes.status, 200)
  const okBody = await okRes.json()
  assert.equal(okBody.user.user_metadata.full_name, 'Corrected Learner')
  assert.equal(executedWrites.length, 2)
  assert.match(executedWrites[0][0], /^UPDATE auth_user SET name = \?/)
  assert.equal(executedWrites[0][1][0], 'Corrected Learner')
  assert.match(executedWrites[1][0], /^INSERT INTO students/)
  assert.equal(executedWrites[1][1][2], 'Corrected Learner')

  // 4. Learner with >= 1 certificate -> 409 Conflict & zero writes
  executedWrites.length = 0
  certCount = 1
  const lockedRes = await accountRoute.PATCH(makePatch({ fullName: 'Post Cert Edit' }))
  assert.equal(lockedRes.status, 409)
  assert.equal((await lockedRes.json()).code, 'certificate_issued_name_locked')
  assert.equal(executedWrites.length, 0)
})

test('HCII deployment scripts include 014 mailing-list grants, GFS monthly backup retention, and expanded proxy matcher', () => {
  const grants014 = fs.readFileSync('deploy/mysql-grants-014-mailing-list.sql', 'utf8')
  assert.match(grants014, /GRANT SELECT,INSERT,UPDATE ON learnlab_research\.course_mailing_list_subscribers TO 'learnlab_app'@'localhost'/)
  assert.match(grants014, /GRANT SELECT,INSERT ON learnlab_research\.course_mailing_list_broadcasts TO 'learnlab_app'@'localhost'/)
  assert.match(grants014, /GRANT SELECT ON learnlab_research\.course_mailing_list_subscribers TO 'learnlab_mail'@'localhost'/)
  assert.match(grants014, /GRANT SELECT,UPDATE ON learnlab_research\.course_mailing_list_outbox TO 'learnlab_mail'@'localhost'/)
  assert.doesNotMatch(grants014, /DELETE/)

  const updater = fs.readFileSync('deploy/scripts/update-hcii-cta-native-course.sh', 'utf8')
  assert.match(updater, /014_course_mailing_list\.sql/)
  assert.match(updater, /mysql-grants-014-mailing-list\.sql/)
  assert.match(updater, /learnlab-db-maintenance\.timer/)
  assert.match(updater, /learnlab-auth-mail\.timer/)

  const backupScript = fs.readFileSync('deploy/scripts/backup-mysql.sh', 'utf8')
  assert.match(backupScript, /BACKUP_RETENTION_DAYS/)
  assert.match(backupScript, /learnlab-\[0-9\]\{6\}01T/)

  const proxySource = fs.readFileSync('proxy.ts', 'utf8')
  assert.match(proxySource, /'\/courses\/:path\*'/)
  assert.match(proxySource, /'\/mailing-list\/:path\*'/)
  assert.match(proxySource, /'\/verify-certificate'/)
})
