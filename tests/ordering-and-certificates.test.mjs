import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { loadTs } from './helpers.mjs'

const pkg = JSON.parse(fs.readFileSync('lib/courses/theoretical-cta-v1.json', 'utf8'))
const { diagnoseOrderingSubmission } = loadTs('lib/courses/ordering-feedback.ts')
const {
  CERTIFICATE_SCORE_THRESHOLD_PCT,
  CERTIFICATE_TEMPLATE_VERSION,
  renderCertificateSvg,
  renderPrintableCertificateHtml,
} = loadTs('lib/certificate-template.ts')
const {
  buildDeterministicCertificateCode,
  buildCertificateVerificationId,
  isValidCertificateVerificationToken,
} = loadTs('lib/certificates.ts', {
  '@/lib/mysql/pool': {},
  '@/lib/courses/registry': { getCoursePackage: () => pkg },
  './certificate-template': loadTs('lib/certificate-template.ts'),
})

function stripFirstTryAnswerReveal(feedbackText) {
  const normalized = feedbackText.replace(/\s*\u2014\s*/g, ': ')
  const cut = normalized.search(/\bThe correct answer is\b/i)
  const trimmed = (cut >= 0 ? normalized.slice(0, cut) : normalized).trim()
  if (!trimmed || /^(Incorrect\.?|Not quite\.?)$/i.test(trimmed)) {
    return 'Not quite yet. Re-check the task goal and cues in the prompt, then try another option.'
  }
  return `${trimmed} Try another option.`
}

test('T04 ordering diagnostics give specific causal step guidance across all 5,039 wrong permutations', () => {
  const t04 = pkg.activities.T04
  assert.equal(t04.subtype, 'oli_ordering')
  const canonical = t04.correctOrderIds
  assert.equal(canonical.length, 7)

  // Pinpoint single adjacent swap (#4 <-> #5: Choose vs Generate)
  const swappedChooseGenerate = [...canonical]
  ;[swappedChooseGenerate[3], swappedChooseGenerate[4]] = [
    swappedChooseGenerate[4],
    swappedChooseGenerate[3],
  ]
  const diagSwap = diagnoseOrderingSubmission(t04, swappedChooseGenerate, {
    isFirstTutorAttempt: true,
  })
  assert.match(diagSwap, /5 of 7 steps are in their exact positions \(Steps #1, #2, #3, #6, #7\)/)
  assert.match(
    diagSwap,
    /Move "Select an appropriate analysis" \(#5\) before "Conduct the analysis" \(#4\)/
  )
  assert.doesNotMatch(diagSwap, /The proposed flow is/i)

  // Exhaustively verify all 7! - 1 = 5,039 non-identity permutations
  const perms = []
  function permute(arr, start = 0) {
    if (start === arr.length - 1) {
      perms.push([...arr])
      return
    }
    for (let i = start; i < arr.length; i++) {
      ;[arr[start], arr[i]] = [arr[i], arr[start]]
      permute(arr, start + 1)
      ;[arr[start], arr[i]] = [arr[i], arr[start]]
    }
  }
  permute([...canonical])
  assert.equal(perms.length, 5040)

  let wrongChecked = 0
  for (const seq of perms) {
    if (seq.every((id, idx) => id === canonical[idx])) continue
    wrongChecked++
    const try1 = diagnoseOrderingSubmission(t04, seq, { isFirstTutorAttempt: true })
    assert.match(try1, /^Not quite yet:/, `Missing header for permutation #${wrongChecked}`)
    assert.match(
      try1,
      /- (Start at #1|Move "|Finish at #7)/,
      `Expected at least one specific causal bullet for permutation ${seq.join(',')}`
    )
    assert.doesNotMatch(try1, /The proposed flow is/i)
    assert.equal(try1.includes('\u2014'), false)
  }
  assert.equal(wrongChecked, 5039)

  // Try 2+ includes the full proposed flow summary
  const try2 = diagnoseOrderingSubmission(t04, [...canonical].reverse(), {
    isFirstTutorAttempt: false,
  })
  assert.match(try2, /The proposed flow is:/i)
})

test('v1.4.0 formative inline MCQ feedback coaches on Try 1 without answer giveaway and teaches conceptual takeaways', () => {
  assert.equal(pkg.version, '1.4.0')

  for (const welcomeSlug of ['welcome_passive', 'welcome_active']) {
    const welcomeList = pkg.pages[welcomeSlug].blocks.find(b => b.kind === 'ordered_list')
    assert.ok(welcomeList, `${welcomeSlug} must include ordered_list block`)
    assert.ok(
      welcomeList.items.some(item => /80% or higher/i.test(item) && /Certificate/i.test(item)),
      `${welcomeSlug} must state 80%+ post-quiz + post-survey certificate requirement`
    )
  }

  const tutorIds = Object.keys(pkg.activities).filter(id => /^T\d+/.test(id))
  assert.equal(tutorIds.length, 46)

  for (const id of tutorIds) {
    const act = pkg.activities[id]
    if (act.subtype !== 'oli_multiple_choice') continue
    for (const c of act.choices) {
      assert.equal(c.feedback.includes('\u2014'), false, `Em-dash found in ${id}/${c.id}`)
      if (c.isCorrect) {
        assert.ok(
          c.feedback.length >= 90,
          `Correct feedback on ${id} should be a self-contained conceptual takeaway`
        )
      } else {
        const try1Shown = stripFirstTryAnswerReveal(c.feedback)
        assert.doesNotMatch(try1Shown, /The correct answer is/i)
        assert.ok(
          try1Shown.length >= 90,
          `Try-1 incorrect feedback on ${id}/${c.id} must provide substantive coaching`
        )
      }
    }
  }
})

test('Shared cross-study certificate template and Migration 012 enforce 80% threshold, escaping, and immutability', () => {
  assert.equal(CERTIFICATE_SCORE_THRESHOLD_PCT, 80)

  const code = buildDeterministicCertificateCode('part-123', 'study-abc', 2026)
  assert.match(code, /^LL-CERT-2026-[0-9A-F]{8}$/)
  assert.equal(code, buildDeterministicCertificateCode('part-123', 'study-abc', 2026))

  const sampleCert = {
    id: 'cert-1',
    certificateCode: code,
    studyId: 'study-abc',
    participantId: 'part-123',
    recipientName: 'Ada <Lovelace> & Co.',
    recipientEmail: 'ada@example.edu',
    courseTitle:
      'Quantitative Cognitive Task Analysis: Difficulty Factors Assessment & Instructional Redesign',
    courseDomain: '05-823 E-Learning Design Principles and Methods',
    learningTopic: 'Quantitative Cognitive Task Analysis',
    coursePackageId: 'dfa_ai01_v1',
    qualifyingScorePct: 85,
    thresholdScorePct: 80,
    postSurveyCompletedAt: '2026-12-02T20:00:00.000Z',
    issuedAt: '2026-12-02T20:00:05.000Z',
    templateVersion: 'v2',
  }

  assert.equal(CERTIFICATE_TEMPLATE_VERSION, 'v2')
  const svg = renderCertificateSvg(sampleCert)
  assert.match(svg, /Certificate of Completion/)
  assert.match(svg, /This certificate is presented to/)
  assert.match(svg, /Ada &lt;Lovelace&gt; &amp; Co\./)
  assert.doesNotMatch(svg, /Ada <Lovelace>/)
  assert.match(svg, /Gautam Yadav/)
  assert.match(svg, /Assistant Director, Learning Sciences/)
  assert.match(svg, /Ken Koedinger/)
  assert.match(svg, /Director, LearnLab/)
  assert.match(svg, /#9A9A00/)
  assert.match(svg, /This certificate is valid if only viewed on LearnLab\.org or a Carnegie Mellon University website\./)
  assert.match(svg, new RegExp(code))

  const verifyId = buildCertificateVerificationId({
    id: sampleCert.id,
    participantId: sampleCert.participantId,
    certificateCode: code,
  })
  assert.ok(verifyId.startsWith(`${code}.`))
  assert.equal(
    isValidCertificateVerificationToken(verifyId, {
      id: sampleCert.id,
      participantId: sampleCert.participantId,
      certificateCode: code,
    }),
    true
  )
  assert.equal(
    isValidCertificateVerificationToken(code, {
      id: sampleCert.id,
      participantId: sampleCert.participantId,
      certificateCode: code,
    }),
    false
  )
  assert.equal(
    isValidCertificateVerificationToken(`${verifyId.slice(0, -1)}X`, {
      id: sampleCert.id,
      participantId: sampleCert.participantId,
      certificateCode: code,
    }),
    false
  )

  const html = renderPrintableCertificateHtml(sampleCert)
  assert.match(html, /Print or Save as PDF/)
  assert.ok(html.includes(svg))

  const migrationSql = fs.readFileSync('mysql/migrations/012_course_certificates.sql', 'utf8')
  assert.match(migrationSql, /post_survey_completed_at datetime\(6\) NOT NULL/)
  assert.match(migrationSql, /course_completed_at datetime\(6\) NOT NULL/)
  assert.doesNotMatch(
    migrationSql,
    /\bcompleted_post_survey_at\b|\bcompleted_course_at\b/,
    'Must not start timestamp column with completed_ due to pool.ts boolean coercion'
  )
  assert.match(migrationSql, /FOREIGN KEY \(student_id\) REFERENCES students\(id\)/)
  assert.match(migrationSql, /FOREIGN KEY \(condition_id, study_id\) REFERENCES conditions\(id, study_id\)/)
  assert.match(migrationSql, /UNIQUE KEY uq_cert_study_student \(study_id, student_id\)/)
  assert.match(migrationSql, /CREATE OR REPLACE VIEW research_course_certificates/)
  assert.match(migrationSql, /qualifying_score_pct >= threshold_score_pct/)
  assert.match(migrationSql, /CREATE TRIGGER course_certificates_no_delete/)
  assert.match(migrationSql, /CREATE TRIGGER course_certificates_no_update/)
})
