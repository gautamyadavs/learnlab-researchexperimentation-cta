import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { createHash, scryptSync } from 'node:crypto'
import { hashPassword } from 'better-auth/crypto'
import { spawnSync } from 'node:child_process'
import { getPool, rows } from '../../lib/mysql/pool'
import { IRB_VERSION, CONSENT_REVISION } from '../../lib/irb'
import { googleEnabled } from '../../lib/auth-options'
import { packageId, version as courseVersion } from '../../lib/courses/theoretical-cta-v1.json'
import {
  packageId as dfaPackageId,
  version as dfaCourseVersion,
} from '../../lib/courses/dfa-ai01-v1.json'
import {
  packageId as loPackageId,
  version as loCourseVersion,
} from '../../lib/courses/writing-los-v1.json'
import {
  packageId as typoGridPackageId,
  version as typoGridCourseVersion,
} from '../../lib/courses/typo-grid-v1.json'

async function main() {
  assert.equal(new URL(process.env.MYSQL_URL || '').pathname, '/learnlab_research')
  assert.ok(
    ['localhost', '127.0.0.1'].includes(new URL(process.env.MYSQL_URL || '').hostname),
    'Database connection must stay on HCII.'
  )
  assert.equal(
    googleEnabled(),
    false,
    'Only approved HCII email/password authentication is enabled in production unless Google OAuth is separately configured.'
  )
  assert.equal(process.env.SMTP_HOST, 'relay.andrew.cmu.edu')
  assert.equal(process.env.SMTP_PORT, '25')

  const pool = getPool()
  const [identity] = await rows(pool, 'SELECT CURRENT_USER() identity, VERSION() version')
  assert.equal(String(identity.identity).split('@').at(-1), 'localhost')

  // Verify immutable & restricted tables remain denied to runtime app identity
  await assert.rejects(rows(pool, 'SELECT * FROM migration_source_records LIMIT 0'), /denied/)
  await assert.rejects(pool.query("UPDATE study_consents SET consent_text_snapshot='forbidden' WHERE 1=0"), /denied/)
  await assert.rejects(pool.query('DELETE FROM irb_consent_ledger WHERE 1=0'), /denied/)
  await assert.rejects(pool.query('DELETE FROM course_item_interactions WHERE 1=0'), /denied/)
  await assert.rejects(
    pool.query("UPDATE course_item_interactions SET feedback_shown_text='forbidden' WHERE 1=0"),
    /denied/
  )
  await assert.rejects(pool.query('DELETE FROM course_events WHERE 1=0'), /denied/)
  await assert.rejects(
    pool.query("UPDATE course_events SET event_type='forbidden' WHERE 1=0"),
    /denied/
  )
  await assert.rejects(pool.query('DELETE FROM course_ai_tutor_turns WHERE 1=0'), /denied/)
  await assert.rejects(
    pool.query("UPDATE course_ai_tutor_turns SET error_label='forbidden' WHERE 1=0"),
    /denied/
  )
  await assert.rejects(pool.query('DELETE FROM course_certificates WHERE 1=0'), /denied/)
  await assert.rejects(
    pool.query("UPDATE course_certificates SET recipient_name='forbidden' WHERE 1=0"),
    /denied/
  )
  await assert.rejects(pool.query('DELETE FROM course_mailing_list_broadcasts WHERE 1=0'), /denied/)
  await assert.rejects(
    pool.query("UPDATE course_mailing_list_broadcasts SET subject='forbidden' WHERE 1=0"),
    /denied/
  )
  await assert.rejects(pool.query('DELETE FROM course_manual_grade_reviews WHERE 1=0'), /denied/)
  await assert.rejects(
    pool.query("UPDATE course_manual_grade_reviews SET overall_feedback_text='forbidden' WHERE 1=0"),
    /denied/
  )

  // Check native-course, certificate, mailing-list & manual-grading tables and research views with the runtime identity without adding rows.
  await rows(pool, 'SELECT id, last_interaction_at, exit_button_clicked_at, video_watch_ms, video_coverage_pct FROM course_page_views LIMIT 0')
  await rows(pool, 'SELECT id, answer_timing_json, raw_score, max_score FROM course_quiz_attempts LIMIT 0')
  await rows(pool, 'SELECT id, answer_time_source, answer_sequence, evaluation_mode, grading_metadata_json FROM course_item_interactions LIMIT 0')
  await rows(pool, 'SELECT id FROM course_events LIMIT 0')
  await rows(pool, 'SELECT id, elapsed_active_ms, completed_scenario_ids_json FROM course_practice_timers LIMIT 0')
  await rows(pool, 'SELECT id, tutor_mode, missing_kc_codes_json, fallback_used FROM course_ai_tutor_turns LIMIT 0')
  await rows(pool, 'SELECT id, certificate_code, student_id, condition_id, qualifying_raw_score, qualifying_max_score, qualifying_score_pct, course_completed_at, post_survey_completed_at FROM course_certificates LIMIT 0')
  await rows(pool, 'SELECT id, status FROM course_mailing_list_subscribers LIMIT 0')
  await rows(pool, 'SELECT id, study_id, queued_count FROM course_mailing_list_broadcasts LIMIT 0')
  await rows(pool, 'SELECT id, broadcast_id, attempts FROM course_mailing_list_outbox LIMIT 0')
  await rows(pool, 'SELECT id, blind_graded, raw_score, max_score, score_pct, notification_queued FROM course_manual_grade_reviews LIMIT 0')
  await rows(pool, 'SELECT participant_id FROM datashop_anon_map LIMIT 0')
  await rows(pool, 'SELECT id, video_watch_ms FROM research_course_page_views LIMIT 0')
  await rows(pool, 'SELECT id, raw_score, max_score FROM research_course_quiz_attempts LIMIT 0')
  await rows(pool, 'SELECT id, answer_time_source, answer_sequence, evaluation_mode, grading_metadata_json FROM research_course_item_interactions LIMIT 0')
  await rows(pool, 'SELECT id FROM research_course_events LIMIT 0')
  await rows(pool, 'SELECT id FROM research_course_practice_timers LIMIT 0')
  await rows(pool, 'SELECT id FROM research_course_ai_tutor_turns LIMIT 0')
  await rows(pool, 'SELECT id, certificate_code, condition_id, qualifying_score_pct FROM research_course_certificates LIMIT 0')
  await rows(pool, 'SELECT id, blind_graded, raw_score, max_score, score_pct FROM research_course_manual_grade_reviews LIMIT 0')
  await pool.query(
    'INSERT INTO linkage_events (id,participant_id,actor_id,action,verification_reference,source_oli_account_id,source_email) SELECT NULL,NULL,NULL,NULL,NULL,NULL,NULL WHERE FALSE'
  )

  const [stalledAuth] = await rows(
    pool,
    'SELECT COUNT(*) AS n FROM auth_mail_outbox WHERE sent_at IS NULL AND attempts >= 8'
  )
  const [stalledAnnouncements] = await rows(
    pool,
    'SELECT COUNT(*) AS n FROM course_mailing_list_outbox WHERE sent_at IS NULL AND canceled_at IS NULL AND attempts >= 8'
  )

  const [passwords] = await rows(
    pool,
    "SELECT COUNT(*) credentials, SUM(CASE WHEN password REGEXP '^[0-9a-f]{32}:[0-9a-f]{128}$' THEN 1 ELSE 0 END) scrypt_encoding FROM auth_account WHERE providerId='credential'"
  )
  assert.equal(
    Number(passwords.credentials),
    Number(passwords.scrypt_encoding || 0),
    'Unexpected authentication hash format; inspect privately.'
  )
  const probe = 'Synthetic release hash self-test'
  const [salt, key] = (await hashPassword(probe)).split(':')
  assert.equal(
    scryptSync(probe.normalize('NFKC'), salt, 64, {
      N: 16384,
      r: 16,
      p: 1,
      maxmem: 128 * 16384 * 16 * 2,
    }).toString('hex'),
    key
  )

  const backupDir = process.env.BACKUP_DIR || '/var/backups/learnlab-mysql'
  assert.equal(Buffer.from(process.env.BACKUP_ENCRYPTION_KEY || '', 'base64').length, 32)
  assert.notEqual(process.env.BACKUP_ENCRYPTION_KEY, process.env.MAIL_ENCRYPTION_KEY)
  const files = readdirSync(backupDir)
    .filter(name => name.endsWith('.sql.gz.enc'))
    .map(name => ({ name, mtime: statSync(`${backupDir}/${name}`).mtimeMs }))
    .sort((a, b) => b.mtime - a.mtime)
  assert.ok(files[0] && Date.now() - files[0].mtime < 24 * 60 * 60 * 1000, 'A recent encrypted backup is required.')
  const backup = `${backupDir}/${files[0].name}`
  assert.equal(statSync(backup).mode & 0o077, 0, 'Backup must not be readable by other users.')
  const verified = spawnSync(process.execPath, ['scripts/backup-crypt.mjs', 'decrypt', backup], {
    env: process.env,
    stdio: ['ignore', 'ignore', 'pipe'],
    timeout: 120000,
  })
  assert.equal(verified.status, 0, 'Backup authentication failed; no contents are printed.')
  assert.equal(
    spawnSync('systemctl', ['is-active', '--quiet', 'learnlab-mysql-backup.timer']).status,
    0,
    'The daily backup timer must remain active.'
  )
  assert.equal(
    spawnSync('systemctl', ['is-active', '--quiet', 'learnlab-auth-mail.timer']).status,
    0,
    'The authentication & announcement mail timer must remain active.'
  )

  const manifest = JSON.parse(readFileSync('material-manifest.json', 'utf8'))
  const pdf = readFileSync('/opt/learnlab/current/public/irb/LearnLab_Online_Informed_Consent_v1.3.pdf')
  assert.equal(createHash('sha256').update(pdf).digest('hex'), manifest.pdf_sha256)

  for (const mediaRel of [
    'topic1.mp4',
    'topic1.en.vtt',
    'topic2.mp4',
    'topic2.en.vtt',
    'topic3.mp4',
    'topic3.en.vtt',
  ]) {
    const p = `/opt/learnlab/current/public/courses/theoretical-cta-v1/media/${mediaRel}`
    assert.ok(existsSync(p) && statSync(p).size > 0, `Missing native CTA media asset: ${mediaRel}`)
  }

  for (const visualRel of [
    'lo1/q1_a.svg',
    'lo4/q4_b.svg',
    'lo7/q7_c.svg',
  ]) {
    const vp = `/opt/learnlab/current/public/courses/typo-grid-v1/visuals/${visualRel}`
    assert.ok(existsSync(vp) && statSync(vp).size > 0, `Missing Study 4 visual SVG asset: ${visualRel}`)
  }

  console.log(
    JSON.stringify({
      verified: true,
      irbVersion: IRB_VERSION,
      consentRevision: CONSENT_REVISION,
      nativeCoursePackage: `${packageId}@${courseVersion}`,
      dfaAi01CoursePackage: `${dfaPackageId}@${dfaCourseVersion}`,
      writingLosCoursePackage: `${loPackageId}@${loCourseVersion}`,
      typoGridCoursePackage: `${typoGridPackageId}@${typoGridCourseVersion}`,
      geminiKeyConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      researchCollectionEnabled: process.env.LEARNLAB_RESEARCH_ENABLED === 'true',
      databaseVersion: identity.version,
      databaseConnection: 'HCII local connection and localhost runtime identity',
      runtimeRestrictionsVerified: true,
      nativeCourseGrantsVerified: true,
      aiTutorGrantsVerified: true,
      courseCertificatesGrantsVerified: true,
      courseMailingListGrantsVerified: true,
      manualWorksheetGrantsVerified: true,
      assessmentTimingColumnsVerified: true,
      credentialHashEncodingVerified: true,
      credentialCount: Number(passwords.credentials),
      stalledAuthMailCount: Number(stalledAuth?.n ?? 0),
      stalledAnnouncementMailCount: Number(stalledAnnouncements?.n ?? 0),
      dailyBackupTimerActive: true,
      authMailTimerActive: true,
      recentEncryptedBackupAuthenticated: true,
      backupAgeMinutes: Math.round((Date.now() - files[0].mtime) / 60000),
      consentPdfMatchesReviewedArtifact: true,
      ctaMediaAssetsVerified: true,
      typoGridVisualAssetsVerified: true,
    })
  )
}

main()
  .catch(err => {
    console.error(
      'HCII CTA release verification failed:',
      err instanceof Error ? err.message : 'Inspect server configuration privately.'
    )
    process.exitCode = 1
  })
  .finally(() => getPool().end())
