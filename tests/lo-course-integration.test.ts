import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { NextRequest } from 'next/server'
import { hashPassword } from 'better-auth/crypto'
import { getPool, insert, rows } from '../lib/mysql/pool'
import { getAuth } from '../lib/auth'
import { migrate } from '../scripts/mysql-migrate'
import { captureConsent, createStudy, enrollStudent } from '../lib/mysql/operations'
import { createServiceClient } from '../lib/database'
import { CONSENT_TEXT, preConsentText } from '../lib/irb'
import {
  getCoursePackage,
  type McqActivitySpec,
  type ShortAnswerActivitySpec,
} from '../lib/courses/registry'
import { GET as getCourseSession } from '../app/api/course-session/route'
import { POST as postCourseInteraction } from '../app/api/course-interaction/route'
import { GET as getExportDataShop } from '../app/api/export-datashop/route'
import { GET as getExportTelemetry } from '../app/api/export-course-telemetry/route'

const enabled = !!process.env.MYSQL_TEST_URL
if (enabled) {
  const url = new URL(process.env.MYSQL_TEST_URL!)
  assert.ok(
    ['127.0.0.1', 'localhost'].includes(url.hostname) && url.pathname === '/learnlab_test',
    'Tests require local synthetic learnlab_test database.'
  )
  process.env.MYSQL_URL = url.toString()
  process.env.BETTER_AUTH_URL = 'http://localhost:33311'
  process.env.BETTER_AUTH_SECRET = randomBytes(48).toString('base64')
  process.env.MAIL_ENCRYPTION_KEY = randomBytes(32).toString('base64')
  process.env.GOOGLE_CLIENT_ID = 'synthetic-test.apps.googleusercontent.com'
  process.env.GOOGLE_CLIENT_SECRET = 'synthetic-secret'
}

test.after(async () => {
  if (enabled) await getPool().end()
})

async function createAuthSessionHeaders(
  email: string,
  name: string,
  accountType: 'student' | 'researcher'
) {
  const password = 'TestPassword-2026-Strong!'
  const id = randomUUID()
  const now = new Date()
  await insert(getPool(), 'auth_user', {
    id,
    name,
    email,
    emailVerified: true,
    accountType,
    createdAt: now,
    updatedAt: now,
  })
  await insert(getPool(), 'auth_account', {
    id: randomUUID(),
    userId: id,
    accountId: id,
    providerId: 'credential',
    password: await hashPassword(password),
    createdAt: now,
    updatedAt: now,
  })
  if (accountType === 'student') {
    await getPool().execute('UPDATE students SET email=?, full_name=? WHERE id=?', [
      email,
      name,
      id,
    ])
  }
  const signInRes = await getAuth().api.signInEmail({
    body: { email, password },
    asResponse: true,
  })
  assert.equal(signInRes.status, 200)
  const rawCookie = signInRes.headers.get('set-cookie') || ''
  const cookieHeader = rawCookie
    .split(/,(?=\s*[A-Za-z0-9_.-]+=)/)
    .map(c => c.split(';')[0].trim())
    .join('; ')
  return { userId: id, cookieHeader }
}

test(
  'Study 3 (writing_los_v1) end-to-end MariaDB flow: silent mixed Pre-Test -> AI Arena -> 75% Attempt 1 partial credit -> 90% Attempt 2 + Certificate + DataShop/CSV exports',
  { skip: !enabled },
  async () => {
    delete process.env.GEMINI_API_KEY
    await migrate()

    const researcherEmail = `lo-res-${randomUUID().slice(0, 8)}@example.test`
    const researcherAuth = await createAuthSessionHeaders(
      researcherEmail,
      'Gautam Yadav',
      'researcher'
    )
    await getPool().execute(
      `UPDATE researchers
          SET email=?, full_name='Gautam Yadav', approval_status='approved',
              protocol_personnel_name='Gautam Yadav', approved_at=UTC_TIMESTAMP(3), approved_by=?
        WHERE id=?`,
      [researcherEmail, researcherAuth.userId, researcherAuth.userId]
    )

    const studyInfo = {
      course_domain: '05-823 E-Learning Design Principles and Methods',
      learning_topic: "Writing Measurable Learning Objectives: KLI, Bloom's Taxonomy, and ABCD",
      estimated_minutes: 60,
      session_count: 1,
      access_window: '1 month',
    }

    const study = await createStudy({
      p_researcher_id: researcherAuth.userId,
      p_study: {
        ...studyInfo,
        target_per_condition: 100,
        variation_ids: [1, 5, 8, 10],
        learning_features: ['feedback', 'practice', 'examples'],
        enrollment_opens_at: null,
        enrollment_closes_at: null,
      },
      p_conditions: [
        {
          label: 'LO Early Worked',
          delivery_mode: 'native_course',
          course_package_id: 'writing_los_v1',
          route_variant: 'early_worked',
          internal_notes: 'Arm A: 1-turn personalized diagnosis + Worked Objective Rewrite.',
          max_enrollments: 100,
        },
        {
          label: 'LO Socratic',
          delivery_mode: 'native_course',
          course_package_id: 'writing_los_v1',
          route_variant: 'socratic',
          internal_notes: 'Arm B: Up to 3 single-question Socratic error-probing turns.',
          max_enrollments: 100,
        },
      ],
    })

    // Verify empty draft Study 3 already includes tutor_message_text in ai_tutor_turns CSV header
    const emptyAiCsvRes = await getExportTelemetry(
      new NextRequest(
        `http://localhost:33311/api/export-course-telemetry?studyId=${study.id}&kind=ai_tutor_turns`,
        { headers: { cookie: researcherAuth.cookieHeader } }
      )
    )
    assert.equal(emptyAiCsvRes.status, 200)
    const emptyAiCsv = await emptyAiCsvRes.text()
    assert.ok(emptyAiCsv.split('\n')[0].includes('tutor_message_text'))

    const db = createServiceClient()
    const conditions = await rows(getPool(), 'SELECT * FROM conditions WHERE study_id=?', [study.id])
    for (const cond of conditions) {
      await db.from('survey_questions').insert({
        condition_id: cond.id,
        survey_type: 'post',
        bank_id: 11,
        question_text: '',
        question_type: 'short_text',
        order_index: 0,
      })
    }
    await db.from('studies').update({ status: 'active' }).eq('id', study.id).select().single()

    const [screener] = await rows(
      getPool(),
      'SELECT id FROM background_check_questions WHERE study_id=?',
      [study.id]
    )

    const learnerEmail = `lo-learner-${randomUUID().slice(0, 8)}@example.test`
    const learnerAuth = await createAuthSessionHeaders(
      learnerEmail,
      'Jordan Rivera',
      'student'
    )
    await captureConsent({
      study_id: study.id,
      student_id: learnerAuth.userId,
      student_email: learnerEmail,
      consent_version: 13,
      affirmations: ['Yes', 'Yes', 'Yes'],
      pre_consent_snapshot: preConsentText(studyInfo),
      consent_text_snapshot: CONSENT_TEXT,
      irb_protocol_snapshot: 'STUDY2026_00000371',
    })
    const [enrollRow] = await enrollStudent({
      p_study_id: study.id,
      p_student_auth_id: learnerAuth.userId,
      p_email: learnerEmail,
      p_consent_version: 13,
      p_screener_answers: { [screener.id]: 'Yes' },
    })
    const participantId = String(enrollRow.participant_id)

    // Complete pre-survey so course unlocks
    const [preQ] = await rows(
      getPool(),
      "SELECT id FROM survey_questions WHERE condition_id=? AND survey_type='pre' LIMIT 1",
      [enrollRow.condition_id]
    )
    if (preQ) {
      await insert(getPool(), 'survey_responses', {
        id: randomUUID(),
        participant_id: participantId,
        question_id: preQ.id,
        survey_type: 'pre',
        response_text: 'Beginner',
      })
    }

    const pkg = getCoursePackage('writing_los_v1')!

    // 1. Start and submit Silent Pre-Test (Form_A: 6 MCQ + 4 Open-Ended)
    const preStartRes = await postCourseInteraction(
      new NextRequest('http://localhost:33311/api/course-interaction', {
        method: 'POST',
        headers: {
          cookie: learnerAuth.cookieHeader,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          participantId,
          action: 'quiz_start',
          phase: 'pre_test',
        }),
      })
    )
    assert.equal(preStartRes.status, 200)
    const preStartJson = await preStartRes.json()
    const preAttemptId = preStartJson.preTest.id

    const preAnswers: Record<string, string> = {}
    for (const aid of pkg.preTestForm.activityIds) {
      const act = pkg.activities[aid]
      if (act.subtype === 'oli_multiple_choice') {
        preAnswers[aid] = act.choices[0].id
      } else {
        preAnswers[aid] = 'Students will understand the key concepts taught in this unit.'
      }
    }

    const preSubmitRes = await postCourseInteraction(
      new NextRequest('http://localhost:33311/api/course-interaction', {
        method: 'POST',
        headers: {
          cookie: learnerAuth.cookieHeader,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          participantId,
          action: 'quiz_submit',
          quizAttemptId: preAttemptId,
          answers: preAnswers,
        }),
      })
    )
    assert.equal(preSubmitRes.status, 200)
    const preSubmitJson = await preSubmitRes.json()
    // Pre-Test client payload must withhold score and item feedback
    assert.equal(preSubmitJson.preTest.status, 'evaluated')
    assert.equal('rawScore' in preSubmitJson.preTest, false)
    assert.equal('evaluatedItems' in preSubmitJson.preTest, false)

    // Verify DB recorded silent 0.5 / 0.0 scores with empty feedback_shown_text on pre_test
    const preInteractions = await rows(
      getPool(),
      'SELECT activity_id, activity_subtype, score, feedback_shown_text FROM course_item_interactions WHERE quiz_attempt_id=?',
      [preAttemptId]
    )
    assert.equal(preInteractions.length, 10)
    for (const row of preInteractions) {
      assert.equal(String(row.feedback_shown_text), '')
    }

    // 2. Navigate to practice_arena and submit an AI Tutor turn on LO-P01, then expire timer
    const arenaBootRes = await getCourseSession(
      new NextRequest(
        `http://localhost:33311/api/course-session?participantId=${participantId}&pageSlug=practice_arena`,
        { headers: { cookie: learnerAuth.cookieHeader } }
      )
    )
    assert.equal(arenaBootRes.status, 200)
    const arenaBootJson = await arenaBootRes.json()
    assert.equal(
      arenaBootJson.activePage.blocks[1].arenaConfig.checklistButtonLabel,
      '2-Rule Objective Checklist'
    )

    const aiTurnRes = await postCourseInteraction(
      new NextRequest('http://localhost:33311/api/course-interaction', {
        method: 'POST',
        headers: {
          cookie: learnerAuth.cookieHeader,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          participantId,
          action: 'ai_tutor_turn',
          pageSlug: 'practice_arena',
          activityId: 'LO-P01',
          learnerDiagnosis:
            'Teach is instructor-centered, understand is unobservable, and After Lecture 3 is prior instruction.',
          learnerRedesign:
            'Given two planetary mass-and-distance scenarios without course notes, students will explain how changing mass or distance changes gravitational force.',
          elapsedActiveMs: 45_000,
        }),
      })
    )
    assert.equal(aiTurnRes.status, 200)
    const aiTurnJson = await aiTurnRes.json()
    assert.equal(aiTurnJson.turn.allCriteriaMet, true)
    assert.equal(aiTurnJson.turn.scenarioResolved, true)
    assert.ok(aiTurnJson.workedRedesign)

    await postCourseInteraction(
      new NextRequest('http://localhost:33311/api/course-interaction', {
        method: 'POST',
        headers: {
          cookie: learnerAuth.cookieHeader,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          participantId,
          action: 'practice_timer_sync',
          pageSlug: 'practice_arena',
          elapsedActiveMs: 1_200_000,
          currentScenarioIndex: 0,
          markExpired: true,
        }),
      })
    )

    // 3. Post-Quiz Attempt 1 (Form_B): Engineer an exact 7.5 / 10.0 score (6/6 MCQs = 6.0 + 1.5/4.0 OE = 7.5 < 80%)
    const post1StartRes = await postCourseInteraction(
      new NextRequest('http://localhost:33311/api/course-interaction', {
        method: 'POST',
        headers: {
          cookie: learnerAuth.cookieHeader,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          participantId,
          action: 'quiz_start',
          phase: 'post_test',
        }),
      })
    )
    assert.equal(post1StartRes.status, 200)
    const post1Start = await post1StartRes.json()
    assert.equal(post1Start.attempt.formId, 'Form_B')

    const formBIds = pkg.quizForms[0].activityIds
    const attempt1Answers: Record<string, string> = {}
    for (const aid of formBIds) {
      const act = pkg.activities[aid]
      if (act.subtype === 'oli_multiple_choice') {
        attempt1Answers[aid] = (act as McqActivitySpec).choices.find(c => c.isCorrect)!.id
      }
    }
    // LO-Q07B: Full credit (1.0), LO-Q08B: Partial credit (0.5), LO-Q09B: Zero (0.0), LO-Q10B: Zero (0.0) => 6 + 1.5 = 7.5 (75%)
    attempt1Answers['LO-Q07B'] =
      (pkg.activities['LO-Q07B'] as ShortAnswerActivitySpec).modelAnswer
    attempt1Answers['LO-Q08B'] =
      'Students will interpret the regression slope as the predicted housing price change per extra square foot.'
    attempt1Answers['LO-Q09B'] =
      'Introduce trainees to DevOps culture, cloud architecture, and release pipelines.'
    attempt1Answers['LO-Q10B'] =
      'After Library Session 1, students will memorize APA rules and score 90% on the quiz.'

    const post1SubmitRes = await postCourseInteraction(
      new NextRequest('http://localhost:33311/api/course-interaction', {
        method: 'POST',
        headers: {
          cookie: learnerAuth.cookieHeader,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          participantId,
          action: 'quiz_submit',
          quizAttemptId: post1Start.attempt.id,
          answers: attempt1Answers,
        }),
      })
    )
    assert.equal(post1SubmitRes.status, 200)
    const post1Done = await post1SubmitRes.json()
    assert.equal(post1Done.attempt.rawScore, 7.5)
    assert.equal(post1Done.attempt.maxScore, 10)
    assert.equal(post1Done.attempt.scorePct, 75)
    assert.equal(post1Done.attempt.nextRetryFormLabel, 'Form C')

    // 4. Post-Quiz Attempt 2 (Form_C): Score 9.5 / 10.0 (95% >= 80%) -> unlocks Certificate upon Post-Survey!
    const post2StartRes = await postCourseInteraction(
      new NextRequest('http://localhost:33311/api/course-interaction', {
        method: 'POST',
        headers: {
          cookie: learnerAuth.cookieHeader,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          participantId,
          action: 'quiz_start',
          phase: 'post_test',
        }),
      })
    )
    const post2Start = await post2StartRes.json()
    assert.equal(post2Start.attempt.formId, 'Form_C')

    const formCIds = pkg.quizForms[1].activityIds
    const attempt2Answers: Record<string, string> = {}
    for (const aid of formCIds) {
      const act = pkg.activities[aid]
      if (act.subtype === 'oli_multiple_choice') {
        attempt2Answers[aid] = (act as McqActivitySpec).choices.find(c => c.isCorrect)!.id
      } else {
        attempt2Answers[aid] = (act as ShortAnswerActivitySpec).modelAnswer
      }
    }
    // Make LO-Q08C partial (0.5) so we verify 9.5 / 10.0 (95%) partial-credit certificate issuance!
    attempt2Answers['LO-Q08C'] =
      'Students will explain how allele frequencies change across generations under selective pressure.'

    const post2SubmitRes = await postCourseInteraction(
      new NextRequest('http://localhost:33311/api/course-interaction', {
        method: 'POST',
        headers: {
          cookie: learnerAuth.cookieHeader,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          participantId,
          action: 'quiz_submit',
          quizAttemptId: post2Start.attempt.id,
          answers: attempt2Answers,
        }),
      })
    )
    assert.equal(post2SubmitRes.status, 200)
    const post2Done = await post2SubmitRes.json()
    assert.equal(post2Done.attempt.rawScore, 9.5)
    assert.equal(post2Done.attempt.scorePct, 95)

    // Complete course + Post-Survey via recordProgress and verify automatic Certificate issuance at 95% >= 80%
    const { recordProgress } = await import('../lib/mysql/operations')
    const { GET: getCertificates } = await import('../app/api/certificates/route')

    await recordProgress({
      p_participant_id: participantId,
      p_student_auth_id: learnerAuth.userId,
      p_email: learnerEmail,
      p_action: 'course_complete',
      p_responses: {},
    })

    const [postSurveyQ] = await rows(
      getPool(),
      "SELECT id FROM survey_questions WHERE condition_id=? AND survey_type='post' LIMIT 1",
      [enrollRow.condition_id]
    )
    await recordProgress({
      p_participant_id: participantId,
      p_student_auth_id: learnerAuth.userId,
      p_email: learnerEmail,
      p_action: 'post_survey',
      p_responses: { [String(postSurveyQ.id)]: 'Strongly agree' },
    })

    const certHttpRes = await getCertificates(
      new NextRequest(`http://localhost:33311/api/certificates?studyId=${study.id}`, {
        headers: { cookie: learnerAuth.cookieHeader },
      })
    )
    assert.equal(certHttpRes.status, 200)
    const certPayload = await certHttpRes.json()
    assert.equal(certPayload.status.earned, true, 'Expected automatic certificate issuance at 95% >= 80%')
    assert.equal(certPayload.status.certificate.qualifyingScorePct, 95)
    assert.match(certPayload.status.certificate.certificateCode, /^LL-CERT-\d{4}-[0-9A-F]{8}$/)

    // 5. Verify DataShop XML v4 export contains KC_LO_4_1A & KC_LO_4_1B transactions
    const xmlRes = await getExportDataShop(
      new NextRequest(`http://localhost:33311/api/export-datashop?studyId=${study.id}`, {
        headers: { cookie: researcherAuth.cookieHeader },
      })
    )
    assert.equal(xmlRes.status, 200)
    const xmlText = await xmlRes.text()
    assert.ok(xmlText.includes('writing_learning_objectives_ai01_v1'))
    assert.ok(xmlText.includes('4.1a: Formulate learner-centered'))
    assert.ok(xmlText.includes('4.1b: Align action verbs'))
  }
)
