import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { randomBytes, randomUUID } from 'node:crypto'
import { NextRequest } from 'next/server'
import { hashPassword } from 'better-auth/crypto'
import { getPool, insert, rows } from '../lib/mysql/pool'
import { unprotectMail } from '../lib/mysql/mail'
import { getAuth } from '../lib/auth'
import { migrate } from '../scripts/mysql-migrate'
import {
  captureConsent,
  createStudy,
  enrollStudent,
  recordProgress,
} from '../lib/mysql/operations'
import { createServiceClient } from '../lib/database'
import { CONSENT_TEXT, preConsentText } from '../lib/irb'
import { deliverPendingMail } from '../scripts/send-auth-mail'
import {
  collectPageActivityIds,
  getCoursePackage,
  packageHasPreTest,
  resolvePageForVariant,
  sanitizeActivityForClient,
  type McqActivitySpec,
} from '../lib/courses/registry'
import { GET as getCourseSession } from '../app/api/course-session/route'
import { POST as postCourseInteraction } from '../app/api/course-interaction/route'
import { GET as getManualGrading, POST as postManualGrading } from '../app/api/manual-grading/route'
import { GET as getCertificates } from '../app/api/certificates/route'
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
  process.env.BETTER_AUTH_URL = 'http://localhost:33312/researchexperimentation'
  process.env.NEXT_PUBLIC_BASE_PATH = '/researchexperimentation'
  process.env.BETTER_AUTH_SECRET = randomBytes(48).toString('base64')
  process.env.MAIL_ENCRYPTION_KEY = randomBytes(32).toString('base64')
  process.env.GOOGLE_CLIENT_ID = 'synthetic-test.apps.googleusercontent.com'
  process.env.GOOGLE_CLIENT_SECRET = 'synthetic-secret'
}

test.after(async () => {
  if (enabled) await getPool().end()
})

test('Study 4 (typo_grid_v1) package integrity: 7 LOs x 7 3-option MCQs/arm, 147 valid SVGs, client sanitization, and 16-cell worksheet spec', () => {
  const loadedPkg = getCoursePackage('typo_grid_v1')
  assert.ok(loadedPkg, 'Expected typo_grid_v1 to be registered')
  const pkg = loadedPkg
  assert.equal(packageHasPreTest(pkg), false)
  assert.equal(pkg.requireAllPageActivitiesCompleted, true)
  assert.equal(pkg.postQuizMode, 'manual_worksheet')
  assert.equal(pkg.masteryThresholdPct, 80)
  const childObjectives = Object.values(pkg.objectives).filter(o => o.parentId !== null)
  assert.equal(childObjectives.length, 7)
  assert.equal(pkg.worksheetSpec?.criteria.length, 8)
  assert.equal(pkg.worksheetSpec?.cells.length, 16)
  assert.equal(pkg.quizForms[0]?.activityIds.length, 16)

  const welcomeVerbal = resolvePageForVariant(pkg, 'verbal_description', 'welcome')
  const welcomeVisual = resolvePageForVariant(pkg, 'visual_application', 'welcome')
  assert.equal(welcomeVerbal.primaryAction?.targetSlug, 'v_lo1_typographic_systems')
  assert.equal(welcomeVisual.primaryAction?.targetSlug, 'g_lo1_typographic_systems')

  let checkedSvgFiles = 0
  for (const variant of ['verbal_description', 'visual_application'] as const) {
    const routeSpec = pkg.routes[variant]
    const topicSlugs: string[] = routeSpec.primarySequence.filter(
      (s: string) => pkg.pages[s]?.routeKind === 'primary_topic'
    )
    assert.equal(topicSlugs.length, 7, `Expected 7 LO pages for ${variant}`)

    for (const slug of topicSlugs) {
      const { primaryIds } = collectPageActivityIds(pkg.pages[slug])
      assert.equal(primaryIds.size, 7, `Expected 7 required assessments on ${slug}`)
      for (const aid of primaryIds) {
        const act = pkg.activities[aid] as McqActivitySpec
        assert.equal(act.subtype, 'oli_multiple_choice')
        assert.equal(act.choices.length, 3)
        assert.equal(act.choices.filter(c => c.isCorrect).length, 1)

        const safe = sanitizeActivityForClient(act)
        for (const sc of safe.choices) {
          assert.equal('isCorrect' in sc, false)
          assert.equal('feedback' in sc, false)
          if (variant === 'visual_application') {
            assert.ok(sc.imagePath, `Expected imagePath on ${aid}`)
            assert.ok(sc.imageAlt && sc.imageAlt.length > 10, `Expected imageAlt on ${aid}`)
            const diskPath = path.join('public', sc.imagePath.replace(/^\//, ''))
            assert.equal(fs.existsSync(diskPath), true, `Missing SVG on disk: ${diskPath}`)
            const svgRaw = fs.readFileSync(diskPath, 'utf8')
            assert.match(svgRaw, /<svg[^>]+viewBox="0 0 360 270"/)
            checkedSvgFiles += 1
          }
        }
      }
    }
  }
  assert.equal(checkedSvgFiles, 147, 'Expected 147 verified visual choice SVG files (49 x 3)')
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
  'Study 4 (typo_grid_v1) end-to-end MariaDB flow: sequential 7x7 LO gating, URL-gated worksheet submission, Post-Survey hold, blind manual grading (<80% email + retake -> >=80% email + Post-Survey + Certificate), DataShop XML, and sendmail delivery',
  { skip: !enabled },
  async () => {
    await migrate()
    await getPool().query('DELETE FROM auth_mail_outbox WHERE sent_at IS NULL')
    const pkg = getCoursePackage('typo_grid_v1')!

    const researcherEmail = `tg-res-${randomUUID().slice(0, 8)}@example.test`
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
      course_domain: '05-660 Interaction Design Fundamentals',
      learning_topic: 'Typography, Hierarchy, and Grid Systems for Mobile Readability',
      estimated_minutes: 60,
      session_count: 1,
      access_window: '1 month',
    }

    const study = await createStudy({
      p_researcher_id: researcherAuth.userId,
      p_study: {
        ...studyInfo,
        target_per_condition: 100,
        variation_ids: [1, 7, 13, 14],
        learning_features: ['feedback', 'practice', 'examples'],
        enrollment_opens_at: null,
        enrollment_closes_at: null,
      },
      p_conditions: [
        {
          label: 'Arm A Verbal',
          delivery_mode: 'native_course',
          course_package_id: 'typo_grid_v1',
          route_variant: 'verbal_description',
          internal_notes: 'Arm A: 49 verbal-description MCQs across 7 LOs + 16-pt manual worksheet.',
          max_enrollments: 100,
        },
        {
          label: 'Arm B Visual',
          delivery_mode: 'native_course',
          course_package_id: 'typo_grid_v1',
          route_variant: 'visual_application',
          internal_notes: 'Arm B: 49 3-SVG visual-application MCQs across 7 LOs + 16-pt manual worksheet.',
          max_enrollments: 100,
        },
      ],
    })

    const db = createServiceClient()
    const conditions = await rows(getPool(), 'SELECT * FROM conditions WHERE study_id=?', [
      study.id,
    ])
    const postQuestionIdByCondition = new Map<string, string>()
    for (const cond of conditions) {
      const { data: sq } = await db
        .from('survey_questions')
        .insert({
          condition_id: cond.id,
          survey_type: 'post',
          bank_id: 11,
          question_text: '',
          question_type: 'short_text',
          order_index: 0,
        })
        .select()
        .single()
      assert.ok(sq)
      postQuestionIdByCondition.set(String(cond.id), String(sq.id))
    }
    await db.from('studies').update({ status: 'active' }).eq('id', study.id).select().single()

    const [screener] = await rows(
      getPool(),
      'SELECT id FROM background_check_questions WHERE study_id=?',
      [study.id]
    )

    // Enroll 2 learners so we get 1 in Arm A and 1 in Arm B via 1:1 block randomization
    const enrolled: Array<{
      participantId: string
      conditionId: string
      variant: 'verbal_description' | 'visual_application'
      email: string
      userId: string
      cookieHeader: string
    }> = []

    for (let i = 0; i < 2; i++) {
      const email = `tg-learner-${i}-${randomUUID().slice(0, 8)}@example.test`
      const auth = await createAuthSessionHeaders(email, `Typo Learner ${i + 1}`, 'student')
      await captureConsent({
        study_id: study.id,
        student_id: auth.userId,
        student_email: email,
        consent_version: 13,
        affirmations: ['Yes', 'Yes', 'Yes'],
        pre_consent_snapshot: preConsentText(studyInfo),
        consent_text_snapshot: CONSENT_TEXT,
        irb_protocol_snapshot: 'STUDY2026_00000371',
      })
      const [enr] = await enrollStudent({
        p_study_id: study.id,
        p_student_auth_id: auth.userId,
        p_email: email,
        p_consent_version: 13,
        p_screener_answers: { [screener.id]: 'Yes' },
      })
      const cond = conditions.find(c => String(c.id) === String(enr.condition_id))!
      const [pRow] = await rows(
        getPool(),
        'SELECT id FROM participants WHERE study_id=? AND student_auth_id=?',
        [study.id, auth.userId]
      )
      enrolled.push({
        participantId: String(pRow.id),
        conditionId: String(cond.id),
        variant: cond.route_variant as 'verbal_description' | 'visual_application',
        email,
        userId: auth.userId,
        cookieHeader: auth.cookieHeader,
      })
    }

    const visualLearner = enrolled.find(e => e.variant === 'visual_application')!
    const verbalLearner = enrolled.find(e => e.variant === 'verbal_description')!
    assert.ok(visualLearner && verbalLearner, 'Expected 1 verbal and 1 visual learner')

    // 1. Pre-test start must be rejected on no-pretest courses
    const preRejectRes = await postCourseInteraction(
      new NextRequest('http://localhost:33312/api/course-interaction', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          cookie: visualLearner.cookieHeader,
        },
        body: JSON.stringify({
          participantId: visualLearner.participantId,
          action: 'quiz_start',
          phase: 'pre_test',
        }),
      })
    )
    assert.equal(preRejectRes.status, 409)

    // 2. Jumping ahead to LO 4 or post_quiz before completing LO 1 clamps to LO 1
    const clampedRes = await getCourseSession(
      new NextRequest(
        `http://localhost:33312/api/course-session?participantId=${visualLearner.participantId}&pageSlug=post_quiz`,
        { headers: { cookie: visualLearner.cookieHeader } }
      )
    )
    assert.equal(clampedRes.status, 200)
    const clampedData = (await clampedRes.json()) as {
      activePage: { slug: string }
      hasPreTest: boolean
      preTestCompleted: boolean
      postQuizMode: string
    }
    assert.equal(clampedData.hasPreTest, false)
    assert.equal(clampedData.preTestCompleted, true)
    assert.equal(clampedData.postQuizMode, 'manual_worksheet')
    assert.equal(clampedData.activePage.slug, 'g_lo1_typographic_systems')

    // Attempting post_test start before completing all 49 assessments is blocked
    const earlyQuizRes = await postCourseInteraction(
      new NextRequest('http://localhost:33312/api/course-interaction', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          cookie: visualLearner.cookieHeader,
        },
        body: JSON.stringify({
          participantId: visualLearner.participantId,
          action: 'quiz_start',
          phase: 'post_test',
        }),
      })
    )
    assert.equal(earlyQuizRes.status, 409)

    // Out-of-order tutor submission on LO 2 before LO 1 is completed is blocked
    const outOfOrderTutorRes = await postCourseInteraction(
      new NextRequest('http://localhost:33312/api/course-interaction', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          cookie: visualLearner.cookieHeader,
        },
        body: JSON.stringify({
          participantId: visualLearner.participantId,
          action: 'tutor_attempt',
          pageSlug: 'g_lo2_width_alignment',
          activityId: 'TG-L2-G01',
          selectedChoiceIds: ['a'],
        }),
      })
    )
    assert.equal(outOfOrderTutorRes.status, 409)

    // 3. Complete all 7 assessments sequentially on all 7 LO pages (49 total)
    const visualTopicSlugs = pkg.routes.visual_application.primarySequence.filter(
      s => pkg.pages[s]?.routeKind === 'primary_topic'
    )
    for (const slug of visualTopicSlugs) {
      const { primaryIds } = collectPageActivityIds(pkg.pages[slug])
      for (const aid of primaryIds) {
        const act = pkg.activities[aid] as McqActivitySpec
        const correctChoice = act.choices.find(c => c.isCorrect)!
        const subRes = await postCourseInteraction(
          new NextRequest('http://localhost:33312/api/course-interaction', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              cookie: visualLearner.cookieHeader,
            },
            body: JSON.stringify({
              participantId: visualLearner.participantId,
              action: 'tutor_attempt',
              pageSlug: slug,
              activityId: aid,
              selectedChoiceIds: [correctChoice.id],
            }),
          })
        )
        assert.equal(subRes.status, 200)
        const subData = (await subRes.json()) as { isCorrect: boolean }
        assert.equal(subData.isCorrect, true)
      }
    }

    // Now post_quiz is unlocked!
    const unlockedSessionRes = await getCourseSession(
      new NextRequest(
        `http://localhost:33312/api/course-session?participantId=${visualLearner.participantId}&pageSlug=post_quiz`,
        { headers: { cookie: visualLearner.cookieHeader } }
      )
    )
    const unlockedSession = (await unlockedSessionRes.json()) as {
      activePage: { slug: string }
      completedTopicSlugs: string[]
    }
    assert.equal(unlockedSession.activePage.slug, 'post_quiz')
    assert.equal(unlockedSession.completedTopicSlugs.length, 7)

    // 4. Start Worksheet Attempt 1 and test screenshot link + cell validation
    const startWsRes = await postCourseInteraction(
      new NextRequest('http://localhost:33312/api/course-interaction', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          cookie: visualLearner.cookieHeader,
        },
        body: JSON.stringify({
          participantId: visualLearner.participantId,
          action: 'quiz_start',
          phase: 'post_test',
        }),
      })
    )
    assert.equal(startWsRes.status, 200)
    const startWsData = (await startWsRes.json()) as {
      attempt: { id: string; attemptNumber: number; maxScore: number }
    }
    assert.equal(startWsData.attempt.attemptNumber, 1)
    assert.equal(startWsData.attempt.maxScore, 16)
    const attempt1Id = startWsData.attempt.id

    const validCells: Record<string, string> = {}
    for (const cell of pkg.worksheetSpec!.cells) {
      validCells[cell.activityId] =
        `Detailed mobile readability critique for ${cell.criterionTitle} on Design #${cell.designNumber} referencing consistent typographic hierarchy and 4-column grid alignment.`
    }

    // Missing screenshot share links must block submission
    const badUrlRes = await postCourseInteraction(
      new NextRequest('http://localhost:33312/api/course-interaction', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          cookie: visualLearner.cookieHeader,
        },
        body: JSON.stringify({
          participantId: visualLearner.participantId,
          action: 'quiz_submit',
          quizAttemptId: attempt1Id,
          answers: {
            __app1_name: 'Spotify Mobile',
            __app1_screenshot_url: 'http://insecure-not-https.example.com/img1.png',
            __app2_name: 'NYT Cooking',
            __app2_screenshot_url: 'https://drive.google.com/file/d/app2-screen/view',
            __genai_used: 'no',
            ...validCells,
          },
        }),
      })
    )
    assert.equal(badUrlRes.status, 409)

    // Valid 2 distinct https:// cloud screenshot links + 16 cells -> status = 'pending_review'
    const submit1Res = await postCourseInteraction(
      new NextRequest('http://localhost:33312/api/course-interaction', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          cookie: visualLearner.cookieHeader,
        },
        body: JSON.stringify({
          participantId: visualLearner.participantId,
          action: 'quiz_submit',
          quizAttemptId: attempt1Id,
          answers: {
            __app1_name: 'Spotify Mobile',
            __app1_screenshot_url: 'https://drive.google.com/file/d/1SpotifyScreenAbc/view?usp=sharing',
            __app2_name: 'NYT Cooking',
            __app2_screenshot_url: 'https://drive.google.com/file/d/2NytCookingXyz/view?usp=sharing',
            __genai_used: 'no',
            __genai_mla_citation: '',
            ...validCells,
          },
        }),
      })
    )
    assert.equal(submit1Res.status, 200)
    const submit1Data = (await submit1Res.json()) as {
      attempt: { status: string; rawScore: number | null; maxScore: number }
    }
    assert.equal(submit1Data.attempt.status, 'pending_review')
    assert.equal(submit1Data.attempt.rawScore, null)
    assert.equal(submit1Data.attempt.maxScore, 16)

    // 5. Verify Post-Survey & course_complete are HELD while status === 'pending_review'
    await assert.rejects(
      recordProgress({
        p_participant_id: visualLearner.participantId,
        p_student_auth_id: visualLearner.userId,
        p_email: visualLearner.email,
        p_action: 'course_complete',
        p_responses: {},
      }),
      /Submit your first completed Quiz attempt/
    )

    // 6. Blind Manual Grading Queue hides condition & learner email by default
    const queueRes = await getManualGrading(
      new NextRequest(
        `http://localhost:33312/api/manual-grading?studyId=${study.id}&blind=true`,
        { headers: { cookie: researcherAuth.cookieHeader } }
      )
    )
    assert.equal(queueRes.status, 200)
    const queueData = (await queueRes.json()) as {
      enabled: boolean
      blind: boolean
      queue: Array<{
        quizAttemptId: string
        conditionLabel: string | null
        routeVariant: string | null
        learnerEmail: string | null
        status: string
        app1ScreenshotUrl: string
        app2ScreenshotUrl: string
      }>
    }
    assert.equal(queueData.enabled, true)
    assert.equal(queueData.blind, true)
    assert.equal(queueData.queue.length, 1)
    assert.equal(queueData.queue[0].conditionLabel, null)
    assert.equal(queueData.queue[0].routeVariant, null)
    assert.equal(queueData.queue[0].learnerEmail, null)
    assert.match(queueData.queue[0].app1ScreenshotUrl, /^https:\/\/drive\.google\.com/)

    // 7. Researcher grades Attempt 1 below 80% (11.5 / 16.0 = 71.88%) -> queues retake email!
    const lowScores: Record<string, number> = {}
    pkg.worksheetSpec!.cells.forEach((cell, idx) => {
      // 7 cells * 1.0 + 9 cells * 0.5 = 11.5 / 16.0 (71.88%)
      lowScores[cell.activityId] = idx < 7 ? 1.0 : 0.5
    })

    const grade1Res = await postManualGrading(
      new NextRequest('http://localhost:33312/api/manual-grading', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          cookie: researcherAuth.cookieHeader,
        },
        body: JSON.stringify({
          studyId: study.id,
          quizAttemptId: attempt1Id,
          blindGraded: true,
          cellScores: lowScores,
          cellFeedback: {
            'TG-WS-D2-C6': 'Identify the specific column count and gutter behavior.',
          },
          overallFeedbackText:
            'Good start on typography; revise grid structure & flowline alignment to reach 80%.',
          sendEmailNotification: true,
        }),
      })
    )
    assert.equal(grade1Res.status, 200)
    const grade1Data = (await grade1Res.json()) as {
      rawScore: number
      maxScore: number
      scorePct: number
      qualifiesForCertificate: boolean
      notificationQueued: boolean
    }
    assert.equal(grade1Data.rawScore, 11.5)
    assert.equal(grade1Data.maxScore, 16)
    assert.equal(grade1Data.scorePct, 71.88)
    assert.equal(grade1Data.qualifiesForCertificate, false)
    assert.equal(grade1Data.notificationQueued, true)

    // Verify immutable triggers on course_manual_grade_reviews
    await assert.rejects(
      getPool().query(
        "UPDATE course_manual_grade_reviews SET overall_feedback_text='tamper' WHERE quiz_attempt_id=?",
        [attempt1Id]
      ),
      /append-only/
    )
    await assert.rejects(
      getPool().query('DELETE FROM course_manual_grade_reviews WHERE quiz_attempt_id=?', [
        attempt1Id,
      ]),
      /cannot be deleted/
    )

    // Inspect queued email #1 (retake notification)
    const outboxAfter1 = await rows(
      getPool(),
      'SELECT * FROM auth_mail_outbox WHERE sent_at IS NULL ORDER BY created_at DESC LIMIT 1'
    )
    assert.equal(outboxAfter1.length, 1)
    const msg1 = JSON.parse(unprotectMail(String(outboxAfter1[0].payload))) as {
      kind: string
      to: string
      subject: string
      text: string
      url: string
    }
    assert.equal(msg1.kind, 'manual_grade_notification')
    assert.equal(msg1.to, visualLearner.email)
    assert.match(msg1.subject, /71\.88%/)
    assert.match(msg1.text, /retake the Mobile App Readability Evaluation/i)
    assert.match(msg1.url, new RegExp(`/researchexperimentation/student/courses/${study.id}$`))

    // 8. Learner starts Attempt 2 (pre-populated with Attempt 1 answers!), revises, and earns 14.5 / 16 (90.63% >= 80%)
    const startWs2Res = await postCourseInteraction(
      new NextRequest('http://localhost:33312/api/course-interaction', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          cookie: visualLearner.cookieHeader,
        },
        body: JSON.stringify({
          participantId: visualLearner.participantId,
          action: 'quiz_start',
          phase: 'post_test',
        }),
      })
    )
    assert.equal(startWs2Res.status, 200)
    const startWs2Data = (await startWs2Res.json()) as {
      attempt: { id: string; attemptNumber: number; draftAnswers: Record<string, string> }
    }
    assert.equal(startWs2Data.attempt.attemptNumber, 2)
    assert.equal(startWs2Data.attempt.draftAnswers.__app1_name, 'Spotify Mobile')
    const attempt2Id = startWs2Data.attempt.id

    const submit2Res = await postCourseInteraction(
      new NextRequest('http://localhost:33312/api/course-interaction', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          cookie: visualLearner.cookieHeader,
        },
        body: JSON.stringify({
          participantId: visualLearner.participantId,
          action: 'quiz_submit',
          quizAttemptId: attempt2Id,
          answers: startWs2Data.attempt.draftAnswers,
        }),
      })
    )
    assert.equal(submit2Res.status, 200)

    const highScores: Record<string, number> = {}
    pkg.worksheetSpec!.cells.forEach((cell, idx) => {
      // 13 cells * 1.0 + 3 cells * 0.5 = 14.5 / 16.0 (90.63%)
      highScores[cell.activityId] = idx < 13 ? 1.0 : 0.5
    })

    const grade2Res = await postManualGrading(
      new NextRequest('http://localhost:33312/api/manual-grading', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          cookie: researcherAuth.cookieHeader,
        },
        body: JSON.stringify({
          studyId: study.id,
          quizAttemptId: attempt2Id,
          blindGraded: true,
          cellScores: highScores,
          overallFeedbackText:
            'Excellent revision! Precise analysis of 4-column mobile grid spans and baseline flowlines.',
          sendEmailNotification: true,
        }),
      })
    )
    assert.equal(grade2Res.status, 200)
    const grade2Data = (await grade2Res.json()) as {
      rawScore: number
      scorePct: number
      qualifiesForCertificate: boolean
      notificationQueued: boolean
    }
    assert.equal(grade2Data.rawScore, 14.5)
    assert.equal(grade2Data.scorePct, 90.63)
    assert.equal(grade2Data.qualifiesForCertificate, true)
    assert.equal(grade2Data.notificationQueued, true)

    // 9. Complete held course_complete + post_survey -> automatic Certificate issuance (>= 80%)
    await recordProgress({
      p_participant_id: visualLearner.participantId,
      p_student_auth_id: visualLearner.userId,
      p_email: visualLearner.email,
      p_action: 'course_complete',
      p_responses: {},
    })
    const postQId = postQuestionIdByCondition.get(visualLearner.conditionId)!
    await recordProgress({
      p_participant_id: visualLearner.participantId,
      p_student_auth_id: visualLearner.userId,
      p_email: visualLearner.email,
      p_action: 'post_survey',
      p_responses: { [postQId]: 'Strongly agree' },
    })

    const certHttpRes = await getCertificates(
      new NextRequest(`http://localhost:33312/api/certificates?studyId=${study.id}`, {
        headers: { cookie: visualLearner.cookieHeader },
      })
    )
    assert.equal(certHttpRes.status, 200)
    const certPayload = (await certHttpRes.json()) as {
      status: {
        earned: boolean
        certificate: {
          certificateCode: string
          qualifyingRawScore: number
          qualifyingMaxScore: number
          qualifyingScorePct: number
        }
      }
    }
    assert.equal(certPayload.status.earned, true)
    assert.match(certPayload.status.certificate.certificateCode, /^LL-CERT-\d{4}-[0-9A-F]{8}$/)
    assert.equal(certPayload.status.certificate.qualifyingRawScore, 14.5)
    assert.equal(certPayload.status.certificate.qualifyingMaxScore, 16)
    assert.equal(certPayload.status.certificate.qualifyingScorePct, 90.63)

    // 10. Verify DataShop v4 XML & Manual Grade Reviews CSV Exports
    const dsRes = await getExportDataShop(
      new NextRequest(
        `http://localhost:33312/api/export-datashop?studyId=${study.id}&customFields=true`,
        { headers: { cookie: researcherAuth.cookieHeader } }
      )
    )
    assert.equal(dsRes.status, 200)
    const dsXml = await dsRes.text()
    assert.match(dsXml, /<dataset><name>ixdf_typo_grid_study4_v1<\/name>/)
    assert.match(dsXml, /<name>evaluation_mode<\/name>\s*<value>manual_rubric<\/value>/)
    assert.match(dsXml, /TG-L1-G01/)
    assert.match(dsXml, /TG-WS-D1-C1/)

    const mgrCsvRes = await getExportTelemetry(
      new NextRequest(
        `http://localhost:33312/api/export-course-telemetry?studyId=${study.id}&kind=manual_grade_reviews&format=csv`,
        { headers: { cookie: researcherAuth.cookieHeader } }
      )
    )
    assert.equal(mgrCsvRes.status, 200)
    const mgrCsv = await mgrCsvRes.text()
    assert.match(mgrCsv, /review_id,quiz_attempt_id,student_id,anon_student_id/)
    assert.match(mgrCsv, /71\.88/)
    assert.match(mgrCsv, /90\.63/)
    assert.match(mgrCsv, /Spotify Mobile/)

    // 11. Verify deliverPendingMail() drains encrypted manual_grade_notification messages cleanly
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'll-sendmail-'))
    const mailCaptureFile = path.join(tmpDir, 'delivered.mbox')
    const sendmailShim = path.join(tmpDir, 'sendmail-shim.sh')
    fs.writeFileSync(
      sendmailShim,
      `#!/usr/bin/env bash\ncat >> "${mailCaptureFile}"\necho "---END---" >> "${mailCaptureFile}"\n`,
      { mode: 0o755 }
    )
    const prevSmtpFrom = process.env.SMTP_FROM
    const prevTransport = process.env.SMTP_TRANSPORT
    const prevSendmailPath = process.env.SENDMAIL_PATH
    try {
      process.env.SMTP_FROM = 'LearnLab <noreply@learnlab.org>'
      process.env.SMTP_TRANSPORT = 'sendmail'
      process.env.SENDMAIL_PATH = sendmailShim
      await deliverPendingMail()

      const deliveredRaw = fs.readFileSync(mailCaptureFile, 'utf8')
      assert.match(deliveredRaw, /Score: 11\.5 \/ 16 \(71\.88%\)/)
      assert.match(deliveredRaw, /Score: 14\.5 \/ 16 \(90\.63%\)/)
      assert.match(deliveredRaw, /download your Course Completion Certificate/)
    } finally {
      if (prevSmtpFrom === undefined) delete process.env.SMTP_FROM
      else process.env.SMTP_FROM = prevSmtpFrom
      if (prevTransport === undefined) delete process.env.SMTP_TRANSPORT
      else process.env.SMTP_TRANSPORT = prevTransport
      if (prevSendmailPath === undefined) delete process.env.SENDMAIL_PATH
      else process.env.SENDMAIL_PATH = prevSendmailPath
      fs.rmSync(tmpDir, { recursive: true, force: true })
    }
  }
)
