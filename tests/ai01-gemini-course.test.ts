import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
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
  sanitizeActivityForClient,
  type AiTutorActivitySpec,
  type McqActivitySpec,
} from '../lib/courses/registry'
import {
  evaluateWithGeminiTutor,
  scrubAccidentalPii,
  setGeminiFetchForTests,
} from '../lib/courses/gemini-tutor'
import { GET as getCourseSession } from '../app/api/course-session/route'
import { POST as postCourseTelemetry } from '../app/api/course-telemetry/route'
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
  process.env.BETTER_AUTH_URL = 'http://localhost:33310'
  process.env.BETTER_AUTH_SECRET = randomBytes(48).toString('base64')
  process.env.MAIL_ENCRYPTION_KEY = randomBytes(32).toString('base64')
  process.env.GOOGLE_CLIENT_ID = 'synthetic-test.apps.googleusercontent.com'
  process.env.GOOGLE_CLIENT_SECRET = 'synthetic-secret'
}

test.after(async () => {
  if (enabled) await getPool().end()
})

test('AI 01 DFA package structure, client sanitization, and zero-PII Gemini evaluator + fallback', async () => {
  const pkg = getCoursePackage('dfa_ai01_v1')
  assert.ok(pkg, 'dfa_ai01_v1 must be registered')
  assert.equal(pkg.preTestForm.formId, 'Form_A')
  assert.equal(pkg.preTestForm.activityIds.length, 10)
  assert.equal(pkg.quizForms.length, 3)

  const rawJson = JSON.stringify(pkg)
  assert.equal(rawJson.includes('\u2014'), false, 'No em-dashes allowed in AI 01 package')

  // Enforce Global KLI Fixed-Time KC Scope Law:
  // 1) At most 2 focal KCs in a 20:00 open-ended arena
  // 2) 100% of assessed KCs appear in Scenario 1 (P01)
  // 3) Zero new KCs introduced across Scenarios P02..P12 (pure isomorphic transfer)
  // 4) Every 10-item form tests 5 KC1 + 5 KC2
  const leafKcs = Object.values(pkg.objectives)
    .filter(o => o.parentId !== null)
    .map(o => o.id)
  assert.deepEqual(leafKcs, ['KC1', 'KC2'])
  for (let i = 1; i <= 12; i++) {
    const sid = `P${String(i).padStart(2, '0')}`
    const sc = pkg.activities[sid] as AiTutorActivitySpec
    assert.deepEqual(sc.objectiveIds, ['KC1', 'KC2'], `${sid} must practice both focal KCs`)
  }
  const allForms = [pkg.preTestForm, ...pkg.quizForms]
  for (const form of allForms) {
    let kc1Count = 0
    let kc2Count = 0
    for (const aid of form.activityIds) {
      const kc = pkg.activities[aid].objectiveIds[0]
      if (kc === 'KC1') kc1Count += 1
      if (kc === 'KC2') kc2Count += 1
    }
    assert.equal(kc1Count, 5, `${form.formId} must have 5 KC1 items`)
    assert.equal(kc2Count, 5, `${form.formId} must have 5 KC2 items`)
  }

  // Verify sanitizeActivityForClient strips rubricCriteria and workedRedesign
  const p01 = pkg.activities['P01'] as AiTutorActivitySpec
  assert.equal(p01.subtype, 'oli_ai_tutor')
  const safeP01 = sanitizeActivityForClient(p01) as unknown as Record<string, unknown>
  assert.equal(safeP01.rubricCriteria, undefined)
  assert.equal(safeP01.workedRedesign, undefined)
  assert.equal(safeP01.domainBadge, 'Algebra Problem Solving')

  // Verify PII scrubber strips accidental emails and phone numbers
  const scrubbed = scrubAccidentalPii(
    'Contact me at student@andrew.cmu.edu or 412-555-0199: Cell 11 added decimal numbers.'
  )
  assert.equal(scrubbed.includes('student@andrew.cmu.edu'), false)
  assert.equal(scrubbed.includes('412-555-0199'), false)
  assert.ok(scrubbed.includes('[redacted-email]'))

  // 1. Deterministic fallback when GEMINI_API_KEY is unset
  const prevKey = process.env.GEMINI_API_KEY
  delete process.env.GEMINI_API_KEY

  const fallbackSocraticTurn1 = await evaluateWithGeminiTutor({
    activity: p01,
    tutorMode: 'socratic',
    turnNumber: 1,
    learnerDiagnosis: 'Cell 11 switched to decimal numbers ($6.50, $66.40, $85.90) instead of whole numbers.',
    learnerRedesign: 'Keep whole numbers 6, 66, and 84 matched across all four cells.',
  })
  assert.equal(fallbackSocraticTurn1.fallbackUsed, true)
  assert.equal(fallbackSocraticTurn1.allCriteriaMet, false)
  assert.deepEqual(fallbackSocraticTurn1.satisfiedKcIds, ['KC1'])
  assert.deepEqual(fallbackSocraticTurn1.missingKcIds, ['KC2'])
  assert.equal(fallbackSocraticTurn1.workedSolutionShown, false)
  assert.equal(fallbackSocraticTurn1.scenarioResolved, false)
  assert.ok(fallbackSocraticTurn1.tutorMessage.includes('?'))

  // 2. Mocked live Gemini 2.5 Flash HTTP call verifying zero PII in outbound request body
  process.env.GEMINI_API_KEY = 'test-gemini-key-not-real-000000'
  let capturedBody = ''
  let capturedHeaders: Record<string, string> = {}

  setGeminiFetchForTests((async (_input, init) => {
    capturedBody = String(init?.body ?? '')
    capturedHeaders = (init?.headers ?? {}) as Record<string, string>
    return new Response(
      JSON.stringify({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    satisfiedKcIds: ['KC1'],
                    errorLabel: 'missing_kc2_error_table_interaction',
                    tutorMessage:
                      'You nailed the decimal confound in Cell 11. On Start-Unknown (54% Equation vs. 26% Story), which representation actually caused more errors?',
                  }),
                },
              ],
            },
          },
        ],
        usageMetadata: { promptTokenCount: 310, candidatesTokenCount: 34 },
      }),
      { status: 200, headers: { 'content-type': 'application/json' } }
    )
  }) as typeof fetch)

  try {
    const liveSocratic = await evaluateWithGeminiTutor({
      activity: p01,
      tutorMode: 'socratic',
      turnNumber: 1,
      learnerDiagnosis: 'My email is leak@andrew.cmu.edu and Cell 11 added decimal numbers.',
      learnerRedesign: 'Hold whole numbers 6, 66, and 84 constant across all four cells.',
    })
    assert.equal(capturedHeaders['x-goog-api-key'], 'test-gemini-key-not-real-000000')
    assert.equal(capturedBody.includes('leak@andrew.cmu.edu'), false, 'Outbound Gemini payload must never contain learner email')
    assert.equal(liveSocratic.fallbackUsed, false)
    assert.equal(liveSocratic.modelId, 'gemini-2.5-flash')
    assert.equal(liveSocratic.inputTokens, 310)
    assert.equal(liveSocratic.outputTokens, 34)
    assert.equal(liveSocratic.workedSolutionShown, false)
    assert.equal(liveSocratic.scenarioResolved, false)

    // Simulate HTTP 503 -> clean automatic fallback
    setGeminiFetchForTests((async () => new Response('Unavailable', { status: 503 })) as typeof fetch)
    const fallbackEarlyWorked = await evaluateWithGeminiTutor({
      activity: p01,
      tutorMode: 'early_worked',
      turnNumber: 1,
      learnerDiagnosis: 'Cell 11 added decimal numbers instead of whole numbers.',
      learnerRedesign: 'Keep whole numbers 6, 66, and 84 constant in Cell 11.',
    })
    assert.equal(fallbackEarlyWorked.fallbackUsed, true)
    assert.equal(fallbackEarlyWorked.workedSolutionShown, true)
    assert.equal(fallbackEarlyWorked.scenarioResolved, true)
  } finally {
    setGeminiFetchForTests(null)
    if (prevKey === undefined) delete process.env.GEMINI_API_KEY
    else process.env.GEMINI_API_KEY = prevKey
  }
})

const pass = 'Synthetic-AI01-Pass-123!'
const studyInfo = {
  course_domain: '05-823 E-Learning Design Principles and Methods',
  learning_topic: 'Quantitative Cognitive Task Analysis: Difficulty Factors Assessment',
  estimated_minutes: 60,
  session_count: 1,
  access_window: '1 month',
}

function cookieHeader(response: Response) {
  return response.headers
    .getSetCookie()
    .map(c => c.split(';')[0])
    .join('; ')
}

async function createAuthenticatedAccount(
  email: string,
  accountType: 'student' | 'researcher' = 'student'
) {
  const id = randomUUID()
  const now = new Date()
  await insert(getPool(), 'auth_user', {
    id,
    name: `Synthetic ${accountType}`,
    email,
    emailVerified: true,
    accountType,
    createdAt: now,
    updatedAt: now,
  })
  await insert(getPool(), 'auth_account', {
    id,
    userId: id,
    accountId: id,
    providerId: 'credential',
    password: await hashPassword(pass),
    createdAt: now,
    updatedAt: now,
  })
  if (accountType === 'student') {
    await getPool().query('UPDATE students SET full_name=? WHERE id=?', ['Synthetic AI01 Learner', id])
  }
  const signedIn = await getAuth().handler(
    new Request('http://localhost:33310/api/auth/sign-in/email', {
      method: 'POST',
      headers: {
        origin: 'http://localhost:33310',
        'content-type': 'application/json',
      },
      body: JSON.stringify({ email, password: pass }),
    })
  )
  assert.equal(signedIn.status, 200)
  return { id, email, cookie: cookieHeader(signedIn) }
}

function makeReq(urlPath: string, cookie: string, body?: unknown) {
  return new NextRequest(`http://localhost:33310${urlPath}`, {
    method: body ? 'POST' : 'GET',
    headers: {
      origin: 'http://localhost:33310',
      cookie,
      ...(body ? { 'content-type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
}

test(
  'Native Study AI 01 End-to-End (MariaDB): Silent Form_A Pre-Test, Early-Worked vs 3-Turn Socratic Gemini Arena, 20-Min Clock Expiry, Append-Only Triggers, CSV & DataShop XML v4',
  { skip: !enabled },
  async () => {
    await migrate()
    try {
      await getPool().query('DELETE FROM auth_rate_limit')
    } catch {}

    const researcher = await createAuthenticatedAccount(
      `res-ai01-${randomUUID()}@example.test`,
      'researcher'
    )
    await getPool().query(
      "UPDATE researchers SET approval_status='approved', protocol_personnel_name='Gautam Yadav', approved_at=UTC_TIMESTAMP(3), approved_by=? WHERE id=?",
      [researcher.id, researcher.id]
    )

    const study = await createStudy({
      p_researcher_id: researcher.id,
      p_study: {
        ...studyInfo,
        target_per_condition: 50,
        variation_ids: [1, 5, 8, 10],
        learning_features: ['feedback', 'practice', 'examples'],
        enrollment_opens_at: null,
        enrollment_closes_at: null,
      },
      p_conditions: [
        {
          label: 'Early Worked DFA Redesign',
          delivery_mode: 'native_course',
          course_package_id: 'dfa_ai01_v1',
          route_variant: 'early_worked',
          internal_notes: 'Arm A',
          max_enrollments: 50,
        },
        {
          label: 'Socratic Error Probing',
          delivery_mode: 'native_course',
          course_package_id: 'dfa_ai01_v1',
          route_variant: 'socratic',
          internal_notes: 'Arm B',
          max_enrollments: 50,
        },
      ],
    })

    const getPracticeSummary = async () => {
      const response = await getExportTelemetry(makeReq(
        `/api/export-course-telemetry?studyId=${study.id}&kind=analytics_summary`, researcher.cookie
      ))
      assert.equal(response.status, 200)
      return response.json()
    }
    const emptyProgress = { entered: 0, submitted: 0, resolvedOneOrMore: 0, resolvedTwoOrMore: 0 }
    for (const arm of (await getPracticeSummary()).conditions) {
      assert.deepEqual(arm.practiceProgress, emptyProgress)
    }
    const draftCsv = await getExportTelemetry(makeReq(
      `/api/export-course-telemetry?studyId=${study.id}&kind=ai_tutor_turns&format=csv`, researcher.cookie
    ))
    assert.match(await draftCsv.text(), /,tutor_message_text\n$/)

    const db = createServiceClient()
    await db.from('studies').update({ status: 'active' }).eq('id', study.id).select().single()
    const [screener] = await rows(
      getPool(),
      'SELECT id FROM background_check_questions WHERE study_id=?',
      [study.id]
    )

    // Enroll 2 students into balanced random assignment (1 early_worked, 1 socratic)
    const enrolledLearners: Array<{
      account: { id: string; email: string; cookie: string }
      participantId: string
      variant: string
    }> = []

    for (let i = 0; i < 2; i++) {
      const stu = await createAuthenticatedAccount(`stu-ai01-${i}-${randomUUID()}@example.test`)
      await captureConsent({
        study_id: study.id,
        student_id: stu.id,
        student_email: stu.email,
        consent_version: 13,
        affirmations: ['Yes', 'Yes', 'Yes'],
        pre_consent_snapshot: preConsentText(studyInfo),
        consent_text_snapshot: CONSENT_TEXT,
        irb_protocol_snapshot: 'STUDY2026_00000371',
      })
      const [enr] = await enrollStudent({
        p_study_id: study.id,
        p_student_auth_id: stu.id,
        p_email: stu.email,
        p_consent_version: 13,
        p_screener_answers: { [screener.id]: 'Yes' },
      })
      const [cond] = await rows(getPool(), 'SELECT route_variant FROM conditions WHERE id=?', [
        enr.condition_id,
      ])
      const [part] = await rows(
        getPool(),
        'SELECT id FROM participants WHERE study_id=? AND student_auth_id=?',
        [study.id, stu.id]
      )
      enrolledLearners.push({
        account: stu,
        participantId: String(part.id),
        variant: String(cond.route_variant),
      })
    }

    const earlyLearner = enrolledLearners.find(l => l.variant === 'early_worked')!
    const socraticLearner = enrolledLearners.find(l => l.variant === 'socratic')!
    assert.ok(earlyLearner && socraticLearner, 'Both arms must receive 1 randomized learner')

    const pkg = getCoursePackage('dfa_ai01_v1')!

    // 1. Silent Form_A Pre-Test for Early-Worked learner
    const startPreRes = await postCourseInteraction(
      makeReq('/api/course-interaction', earlyLearner.account.cookie, {
        participantId: earlyLearner.participantId,
        action: 'quiz_start',
        phase: 'pre_test',
      })
    )
    assert.equal(startPreRes.status, 200)
    const startPreJson = await startPreRes.json()
    const preAnswers: Record<string, string> = {}
    for (const qid of pkg.preTestForm.activityIds) {
      const act = pkg.activities[qid] as McqActivitySpec
      preAnswers[qid] = act.choices.find(c => c.isCorrect)!.id
    }
    const subPreRes = await postCourseInteraction(
      makeReq('/api/course-interaction', earlyLearner.account.cookie, {
        participantId: earlyLearner.participantId,
        action: 'quiz_submit',
        quizAttemptId: startPreJson.preTest.id,
        answers: preAnswers,
      })
    )
    assert.equal(subPreRes.status, 200)
    const subPreJson = await subPreRes.json()
    // Pre-Test must withhold rawScore, scorePct, and evaluatedItems from client
    assert.equal(subPreJson.preTest.rawScore, undefined)
    assert.equal(subPreJson.preTest.scorePct, undefined)
    assert.equal(subPreJson.preTest.evaluatedItems, undefined)

    // 2. Visit practice_arena and verify workedRedesign is hidden before submission
    const arenaSessionRes = await getCourseSession(
      makeReq(
        `/api/course-session?participantId=${earlyLearner.participantId}&pageSlug=practice_arena`,
        earlyLearner.account.cookie
      )
    )
    assert.equal(arenaSessionRes.status, 200)
    const arenaSession = await arenaSessionRes.json()
    assert.equal(arenaSession.aiArenaState.tutorMode, 'early_worked')
    assert.equal(arenaSession.aiArenaState.durationLimitMs, 1_200_000)
    assert.deepEqual(arenaSession.aiArenaState.resolvedRedesigns, {})

    await postCourseTelemetry(
      makeReq('/api/course-telemetry', earlyLearner.account.cookie, {
        participantId: earlyLearner.participantId,
        sessionKey: 'sess_early',
        pageSlug: 'practice_arena',
        event: 'page_enter',
      })
    )

    const arenaOnly = (await getPracticeSummary()).conditions.find(
      (arm: { routeVariant: string }) => arm.routeVariant === 'early_worked'
    )
    assert.deepEqual(arenaOnly.practiceProgress, { ...emptyProgress, entered: 1 })

    // Mock Gemini 2.5 Flash for deterministic multi-arm test
    process.env.GEMINI_API_KEY = 'test-gemini-live-mock-key-123456'
    setGeminiFetchForTests((async (_url, init) => {
      const bodyStr = String(init?.body ?? '')
      const submissionSlice = bodyStr.split('CURRENT SUBMISSION')[1] ?? ''
      const bothFixed =
        submissionSlice.includes('inductive support') && submissionSlice.includes('whole numbers')
      return new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      satisfiedKcIds: bothFixed ? ['KC1', 'KC2'] : ['KC1'],
                      errorLabel: bothFixed ? 'complete_diagnosis_and_redesign' : 'missing_kc2',
                      tutorMessage: bothFixed
                        ? 'Check the "error table", then compare.\nThe redesign holds both factors constant.'
                        : 'You caught the decimal confound in Cell 11. On Start-Unknown (54% vs. 26%), is Story really harder than Equation?',
                    }),
                  },
                ],
              },
            },
          ],
          usageMetadata: { promptTokenCount: 280, candidatesTokenCount: 28 },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      )
    }) as typeof fetch)

    try {
      // Early-Worked Arm: 1 incomplete turn immediately resolves P01 and reveals workedRedesign!
      const ewTurnRes = await postCourseInteraction(
        makeReq('/api/course-interaction', earlyLearner.account.cookie, {
          participantId: earlyLearner.participantId,
          action: 'ai_tutor_turn',
          pageSlug: 'practice_arena',
          activityId: 'P01',
          learnerDiagnosis: 'Cell 11 introduced decimal numbers ($6.50, $85.90) instead of whole numbers.',
          learnerRedesign: 'Keep whole numbers 6, 66, and 84 matched across all four cells.',
          elapsedActiveMs: 45_000,
        })
      )
      assert.equal(ewTurnRes.status, 200)
      const ewTurnJson = await ewTurnRes.json()
      assert.equal(ewTurnJson.turn.turnNumber, 1)
      assert.equal(ewTurnJson.turn.scenarioResolved, true)
      assert.equal(ewTurnJson.turn.workedSolutionShown, true)
      assert.ok(ewTurnJson.workedRedesign?.summaryTitle.includes('Scenario 1'))

      // Socratic Arm: Turn 1 (partial) stays unresolved with workedRedesign === null; Turn 2 (complete) resolves!
      await postCourseTelemetry(
        makeReq('/api/course-telemetry', socraticLearner.account.cookie, {
          participantId: socraticLearner.participantId,
          sessionKey: 'sess_soc',
          pageSlug: 'practice_arena',
          event: 'page_enter',
        })
      )
      const socTurn1Res = await postCourseInteraction(
        makeReq('/api/course-interaction', socraticLearner.account.cookie, {
          participantId: socraticLearner.participantId,
          action: 'ai_tutor_turn',
          pageSlug: 'practice_arena',
          activityId: 'P01',
          learnerDiagnosis: 'Cell 11 switched from whole numbers to decimals.',
          learnerRedesign: 'Hold whole numbers 6, 66, and 84 constant in Cell 11.',
          elapsedActiveMs: 50_000,
        })
      )
      assert.equal(socTurn1Res.status, 200)
      const socTurn1Json = await socTurn1Res.json()
      assert.equal(socTurn1Json.turn.turnNumber, 1)
      assert.equal(socTurn1Json.turn.scenarioResolved, false)
      assert.equal(socTurn1Json.workedRedesign, null)
      const unresolved = (await getPracticeSummary()).conditions.find(
        (arm: { routeVariant: string }) => arm.routeVariant === 'socratic'
      )
      assert.deepEqual(unresolved.practiceProgress, { ...emptyProgress, entered: 1, submitted: 1 })

      const socTurn2Res = await postCourseInteraction(
        makeReq('/api/course-interaction', socraticLearner.account.cookie, {
          participantId: socraticLearner.participantId,
          action: 'ai_tutor_turn',
          pageSlug: 'practice_arena',
          activityId: 'P01',
          learnerDiagnosis:
            'Cell 11 added decimals. Story reduces errors overall: A = -13. Start-unknown increases errors: B = +29. Interaction = -30. Start-unknown equations are hardest.',
          learnerRedesign:
            'Keep whole numbers 6, 66, and 84 matched in Cell 11, and use inductive support bridging story solutions to formal equations.',
          elapsedActiveMs: 95_000,
        })
      )
      assert.equal(socTurn2Res.status, 200)
      const socTurn2Json = await socTurn2Res.json()
      assert.equal(socTurn2Json.turn.turnNumber, 2)
      assert.equal(socTurn2Json.turn.allCriteriaMet, true)
      assert.equal(socTurn2Json.turn.scenarioResolved, true)
      assert.ok(socTurn2Json.workedRedesign?.cleanDesignProtocol)

      const secondScenario = await postCourseInteraction(makeReq(
        '/api/course-interaction', earlyLearner.account.cookie, {
          participantId: earlyLearner.participantId,
          action: 'ai_tutor_turn',
          pageSlug: 'practice_arena',
          activityId: 'P02',
          learnerDiagnosis: 'Cell 11 changed the value to a dollar amount.',
          learnerRedesign: 'Keep the same symbolic variable in every cell.',
          elapsedActiveMs: 110_000,
        }
      ))
      assert.equal(secondScenario.status, 200)
      assert.equal((await secondScenario.json()).turn.scenarioResolved, true)

      // Verify 20-minute timer expiry blocks further AI submissions on Early-Worked learner
      const expSyncRes = await postCourseInteraction(
        makeReq('/api/course-interaction', earlyLearner.account.cookie, {
          participantId: earlyLearner.participantId,
          action: 'practice_timer_sync',
          pageSlug: 'practice_arena',
          elapsedActiveMs: 1_200_000,
          markExpired: true,
        })
      )
      assert.equal(expSyncRes.status, 200)
      const blockedAfterExpiry = await postCourseInteraction(
        makeReq('/api/course-interaction', earlyLearner.account.cookie, {
          participantId: earlyLearner.participantId,
          action: 'ai_tutor_turn',
          pageSlug: 'practice_arena',
          activityId: 'P02',
          learnerDiagnosis: 'Cell 11 replaced variable m with $12.',
          learnerRedesign: 'Keep variable m and practice symbolic substitution.',
          elapsedActiveMs: 1_200_000,
        })
      )
      assert.equal(blockedAfterExpiry.status, 409)
    } finally {
      setGeminiFetchForTests(null)
      delete process.env.GEMINI_API_KEY
    }

    // 3. Verify append-only triggers on course_ai_tutor_turns
    await assert.rejects(
      () => getPool().query("UPDATE course_ai_tutor_turns SET error_label='tampered'"),
      /append-only/i
    )
    await assert.rejects(
      () => getPool().query('DELETE FROM course_ai_tutor_turns'),
      /cannot be deleted/i
    )

    // 4. Complete Post-Quiz Attempt 1 (Form_B) for Early-Worked learner
    const startPostRes = await postCourseInteraction(
      makeReq('/api/course-interaction', earlyLearner.account.cookie, {
        participantId: earlyLearner.participantId,
        action: 'quiz_start',
        phase: 'post_test',
      })
    )
    const startPostJson = await startPostRes.json()
    assert.equal(startPostJson.attempt.formId, 'Form_B')
    const postAnswers: Record<string, string> = {}
    for (const qid of pkg.quizForms[0].activityIds) {
      const act = pkg.activities[qid] as McqActivitySpec
      postAnswers[qid] = act.choices.find(c => c.isCorrect)!.id
    }
    const subPostRes = await postCourseInteraction(
      makeReq('/api/course-interaction', earlyLearner.account.cookie, {
        participantId: earlyLearner.participantId,
        action: 'quiz_submit',
        quizAttemptId: startPostJson.attempt.id,
        answers: postAnswers,
      })
    )
    assert.equal(subPostRes.status, 200)
    const subPostJson = await subPostRes.json()
    assert.equal(subPostJson.attempt.scorePct, 100)

    // 5. Verify Researcher Exports: ai_tutor_turns CSV, analytics_summary JSON, and DataShop XML v4
    const aiCsvRes = await getExportTelemetry(
      makeReq(
        `/api/export-course-telemetry?studyId=${study.id}&kind=ai_tutor_turns&format=csv`,
        researcher.cookie
      )
    )
    assert.equal(aiCsvRes.status, 200)
    const aiCsvText = await aiCsvRes.text()
    assert.ok(aiCsvText.includes('turn_id,student_id,anon_student_id'))
    assert.ok(aiCsvText.includes('early_worked'))
    assert.ok(aiCsvText.includes('socratic'))
    assert.equal(aiCsvText.includes(earlyLearner.account.email), false)
    const csvReplies = JSON.parse(execFileSync('python3', ['-c',
      "import csv, json, sys; print(json.dumps({r['turn_id']: r['tutor_message_text'] for r in csv.DictReader(sys.stdin)}))",
    ], { input: aiCsvText, encoding: 'utf8' }))
    const storedReplies = await rows(getPool(),
      'SELECT id, tutor_message_text FROM course_ai_tutor_turns WHERE study_id = ?', [study.id])
    assert.equal(storedReplies.length, 4)
    assert.ok(storedReplies.some(r => r.tutor_message_text.includes('"error table", then compare.')))
    assert.deepEqual(csvReplies, Object.fromEntries(storedReplies.map(r => [r.id, r.tutor_message_text])))

    const summaryRes = await getExportTelemetry(
      makeReq(
        `/api/export-course-telemetry?studyId=${study.id}&kind=analytics_summary`,
        researcher.cookie
      )
    )
    assert.equal(summaryRes.status, 200)
    const summaryJson = await summaryRes.json()
    assert.equal(summaryJson.packageId, 'dfa_ai01_v1')
    assert.equal(summaryJson.totalAiTutorTurns, 4)
    for (const arm of summaryJson.conditions) {
      assert.deepEqual(arm.practiceProgress, {
        entered: 1, submitted: 1, resolvedOneOrMore: 1,
        resolvedTwoOrMore: arm.routeVariant === 'early_worked' ? 1 : 0,
      })
      assert.equal(arm.topic1VisitedCount, 0)
      assert.equal(arm.topic3VisitedCount, 0)
    }

    const dsRes = await getExportDataShop(
      makeReq(`/api/export-datashop?studyId=${study.id}&customFields=true`, researcher.cookie)
    )
    assert.equal(dsRes.status, 200)
    const dsXml = await dsRes.text()
    assert.ok(dsXml.includes('<action>AI tutor response submission</action>'))
    assert.ok(dsXml.includes('<tutor_advice>'))
    assert.ok(dsXml.includes('quantitative_cta_dfa_ai01_v1'))
    assert.equal(dsXml.includes(earlyLearner.account.email), false)
    assert.equal(dsXml.includes(socraticLearner.account.email), false)

    // Validate well-formed XML via xmllint
    execFileSync('xmllint', ['--noout', '-'], { input: dsXml })
  }
)
