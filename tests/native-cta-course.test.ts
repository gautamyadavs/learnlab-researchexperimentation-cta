import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { randomBytes, randomUUID } from 'node:crypto'
import { NextRequest } from 'next/server'
import { hashPassword } from 'better-auth/crypto'
import { getPool, insert, rows } from '../lib/mysql/pool'
import { getAuth } from '../lib/auth'
import { migrate } from '../scripts/mysql-migrate'
import {
  captureConsent,
  createStudy,
  enrollStudent,
  recordProgress,
  withdraw,
} from '../lib/mysql/operations'
import { createServiceClient } from '../lib/database'
import { CONSENT_TEXT, canonicalQuestion, preConsentText } from '../lib/irb'
import { getCoursePackage } from '../lib/courses/registry'
import { GET as getCourseSession } from '../app/api/course-session/route'
import { POST as postCourseTelemetry } from '../app/api/course-telemetry/route'
import { POST as postCourseInteraction } from '../app/api/course-interaction/route'
import { GET as getExportDataShop } from '../app/api/export-datashop/route'
import { GET as getExportTelemetry } from '../app/api/export-course-telemetry/route'
import { GET as getRestrictedExport } from '../app/api/export/route'
import { GET as getCertificates } from '../app/api/certificates/route'
import { verifyCertificateByPublicToken } from '../lib/certificates'
import { POST as postMailingList } from '../app/api/mailing-list/route'
import { POST as postMailingListUnsubscribe } from '../app/api/mailing-list/unsubscribe/route'
import {
  GET as getMailingListAnnounce,
  POST as postMailingListAnnounce,
} from '../app/api/mailing-list/announce/route'
import { unprotectMail } from '../lib/mysql/mail'

const enabled = !!process.env.MYSQL_TEST_URL
if (enabled) {
  const url = new URL(process.env.MYSQL_TEST_URL!)
  assert.ok(
    ['127.0.0.1', 'localhost'].includes(url.hostname) &&
      url.pathname === '/learnlab_test',
    'Tests require local synthetic learnlab_test database.'
  )
  process.env.MYSQL_URL = url.toString()
  process.env.BETTER_AUTH_URL = 'http://localhost:33309'
  process.env.BETTER_AUTH_SECRET = randomBytes(48).toString('base64')
  process.env.MAIL_ENCRYPTION_KEY = randomBytes(32).toString('base64')
  process.env.GOOGLE_CLIENT_ID = 'synthetic-test.apps.googleusercontent.com'
  process.env.GOOGLE_CLIENT_SECRET = 'synthetic-secret'
}

const pass = 'Synthetic-CTA-Pass-123!'
const studyInfo = {
  course_domain: '05-823 E-Learning Design Principles and Methods',
  learning_topic: 'Theoretical Cognitive Task Analysis',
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
    await getPool().query('UPDATE students SET full_name=? WHERE id=?', ['Synthetic Learner', id])
  }
  const signedIn = await getAuth().handler(
    new Request('http://localhost:33309/api/auth/sign-in/email', {
      method: 'POST',
      headers: {
        origin: 'http://localhost:33309',
        'content-type': 'application/json',
      },
      body: JSON.stringify({ email, password: pass }),
    })
  )
  assert.equal(signedIn.status, 200)
  return { id, email, cookie: cookieHeader(signedIn) }
}

function makeReq(urlPath: string, cookie: string, body?: unknown) {
  return new NextRequest(`http://localhost:33309${urlPath}`, {
    method: body ? 'POST' : 'GET',
    headers: {
      origin: 'http://localhost:33309',
      cookie,
      ...(body ? { 'content-type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
}

test(
  'Native Theoretical CTA v1.1: Pre-Test (Form_A), What is CTA?, Option 2B Carousels, Try-1 Answer-Reveal Stripping, 5-Form Post-Test (Forms B-F), >1 Attempt Nudge & DataShop XML',
  { skip: !enabled },
  async t => {
    await migrate()
    try {
      await getPool().query('DELETE FROM auth_rate_limit')
      const pkg = getCoursePackage('theoretical_cta_v1')!
      const runTag = randomUUID().slice(0, 8)

      const researcher = await createAuthenticatedAccount(
        `cta-res-${runTag}@andrew.cmu.edu`,
        'researcher'
      )
      await getPool().query(
        "UPDATE researchers SET full_name='Gautam Yadav', approval_status='approved', protocol_personnel_name='Gautam Yadav', approved_at=UTC_TIMESTAMP(6), approved_by=? WHERE id=?",
        [researcher.id, researcher.id]
      )

      const study = await createStudy({
        p_researcher_id: researcher.id,
        p_study: {
          ...studyInfo,
          target_per_condition: 10,
          variation_ids: [1, 2],
          learning_features: ['feedback', 'practice', 'examples'],
          enrollment_opens_at: null,
          enrollment_closes_at: null,
        },
        p_conditions: [
          {
            label: 'Passive Emphasis',
            delivery_mode: 'native_course',
            course_package_id: 'theoretical_cta_v1',
            route_variant: 'passive_emphasis',
            internal_notes: 'Video-first route (P1-P3) with Option 2B optional practice carousel.',
            max_enrollments: 10,
          },
          {
            label: 'Active Emphasis',
            delivery_mode: 'native_course',
            course_package_id: 'theoretical_cta_v1',
            route_variant: 'active_emphasis',
            internal_notes: 'Practice-first carousel route (A1-A3) with Option 2B optional video review.',
            max_enrollments: 10,
          },
        ],
      })

      const db = createServiceClient()
      const activated = await db
        .from('studies')
        .update({ status: 'active' })
        .eq('id', study.id)
        .select()
        .single()
      assert.equal(activated.error, null)

      const studyConditions = await rows(
        getPool(),
        'SELECT * FROM conditions WHERE study_id=? ORDER BY display_order ASC',
        [study.id]
      )
      const passiveCond = studyConditions.find(c => c.route_variant === 'passive_emphasis')!
      const activeCond = studyConditions.find(c => c.route_variant === 'active_emphasis')!
      const [screenerQ] = await rows(
        getPool(),
        'SELECT id FROM background_check_questions WHERE study_id=?',
        [study.id]
      )
      const postSurveyQId = randomUUID()
      await insert(getPool(), 'survey_questions', {
        id: postSurveyQId,
        condition_id: passiveCond.id,
        survey_type: 'post',
        ...canonicalQuestion(33),
        is_required: true,
      })

      function validateXmlWithXsd(xmlString: string) {
        const xsdPath = '/tmp/cta_research/tutor_message_v4.xsd'
        if (!fs.existsSync(xsdPath)) return
        const tmpFile = path.join(
          os.tmpdir(),
          `cta-datashop-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}.xml`
        )
        fs.writeFileSync(tmpFile, xmlString, 'utf8')
        try {
          execFileSync('xmllint', ['--noout', '--schema', xsdPath, tmpFile], { stdio: 'pipe' })
        } finally {
          fs.rmSync(tmpFile, { force: true })
        }
      }

      // Empty study (0 participants / 0 interactions) DataShop XML must pass XSD validation
      const emptyStudyXmlRes = await getExportDataShop(
        makeReq(`/api/export-datashop?studyId=${study.id}&customFields=true`, researcher.cookie)
      )
      assert.equal(emptyStudyXmlRes.status, 200)
      const emptyStudyXml = await emptyStudyXmlRes.text()
      validateXmlWithXsd(emptyStudyXml)

      async function enrollSyntheticLearner(tag: string) {
        const acct = await createAuthenticatedAccount(
          `cta-${tag}-${runTag}@example.test`,
          'student'
        )
        await captureConsent({
          study_id: study.id,
          student_id: acct.id,
          student_email: acct.email,
          consent_version: 13,
          affirmations: ['Yes', 'Yes', 'Yes'],
          pre_consent_snapshot: preConsentText(studyInfo),
          consent_text_snapshot: CONSENT_TEXT,
          irb_protocol_snapshot: 'STUDY2026_00000371',
        })
        const [res] = await enrollStudent({
          p_study_id: study.id,
          p_student_auth_id: acct.id,
          p_email: acct.email,
          p_consent_version: 13,
          p_screener_answers: { [screenerQ.id]: 'Yes' },
        })
        assert.ok(res.participant_id)
        return {
          ...acct,
          participantId: String(res.participant_id),
          conditionId: String(res.condition_id),
        }
      }

      const enrolled = [
        await enrollSyntheticLearner('l1'),
        await enrollSyntheticLearner('l2'),
        await enrollSyntheticLearner('l3'),
        await enrollSyntheticLearner('l4'),
      ]
      const passiveLearners = enrolled.filter(l => l.conditionId === passiveCond.id)
      const activeLearners = enrolled.filter(l => l.conditionId === activeCond.id)
      assert.equal(passiveLearners.length, 2)
      assert.equal(activeLearners.length, 2)

      const [learnerP1, learnerP2] = passiveLearners
      const [learnerA1, learnerA2Withdrawn] = activeLearners

      function buildFormAnswers(formId: string, desiredCorrectCount: number): Record<string, string> {
        const allForms = [pkg.preTestForm, ...pkg.quizForms]
        const formSpec = allForms.find(f => f.formId === formId)!
        const answers: Record<string, string> = {}
        formSpec.activityIds.forEach((aid, idx) => {
          const act = pkg.activities[aid]
          if (act.subtype !== 'oli_multiple_choice') return
          const chosen =
            idx < desiredCorrectCount
              ? act.choices.find(c => c.isCorrect)!
              : act.choices.find(c => !c.isCorrect)!
          answers[aid] = chosen.id
        })
        return answers
      }

      let learnerP1FormBQuestions: unknown = null

      await t.test(
        'Client payload strips answer keys, enforces v1.4.0 minimal topic prose, resolves dynamic what_is_cta target, and blocks cross-route access',
        async () => {
          assert.equal(pkg.version, '1.4.0')
          for (const slug of ['p1', 'p2', 'p3', 'a1', 'a2', 'a3']) {
            assert.equal(
              pkg.pages[slug].blocks.some(b => b.kind === 'callout'),
              false,
              `Expected zero callout/takeaway blocks on ${slug}`
            )
          }
          assert.deepEqual(
            pkg.pages.p2.blocks.map(b => b.kind),
            ['video']
          )
          assert.deepEqual(
            pkg.pages.p3.blocks.map(b => b.kind),
            ['video']
          )
          for (const slug of ['a1', 'a2', 'a3']) {
            assert.deepEqual(
              pkg.pages[slug].optionalDrawer?.blocks.map(b => b.kind),
              ['video']
            )
          }

          const resP = await getCourseSession(
            makeReq(
              `/api/course-session?participantId=${learnerP1.participantId}&pageSlug=p1`,
              learnerP1.cookie
            )
          )
          assert.equal(resP.status, 200)
          const bodyP = await resP.json()
          // Optional practice activities on p1 must be present without answer keys
          const t01OptClient = bodyP.pageActivities.T01_opt
          assert.ok(t01OptClient)
          for (const c of t01OptClient.choices) {
            assert.equal('isCorrect' in c, false)
            assert.equal('feedback' in c, false)
          }

          // what_is_cta routes to p1 in Passive and a1 in Active
          const ctaP = await (
            await getCourseSession(
              makeReq(
                `/api/course-session?participantId=${learnerP1.participantId}&pageSlug=what_is_cta`,
                learnerP1.cookie
              )
            )
          ).json()
          assert.equal(ctaP.activePage.primaryAction.targetSlug, 'p1')

          const ctaA = await (
            await getCourseSession(
              makeReq(
                `/api/course-session?participantId=${learnerA1.participantId}&pageSlug=what_is_cta`,
                learnerA1.cookie
              )
            )
          ).json()
          assert.equal(ctaA.activePage.primaryAction.targetSlug, 'a1')

          // Passive learner cannot access Active-only page a1
          const blocked = await postCourseTelemetry(
            makeReq('/api/course-telemetry', learnerP1.cookie, {
              participantId: learnerP1.participantId,
              event: 'page_enter',
              sessionKey: 'sess_p1',
              pageSlug: 'a1',
              navigationTrigger: 'default_next',
            })
          )
          assert.equal(blocked.status, 409)
        }
      )

      await t.test(
        'Learner P1: Pre-Test (Form_A) withholds scores/feedback and does NOT unlock course_complete; Post-Test Attempt 1 >80% still nudges Attempt 2; Attempt 2 >80% unlocks equal_emphasis',
        async () => {
          // 1. Start and submit Pre-Test (Form_A)
          const preStart = await (
            await postCourseInteraction(
              makeReq('/api/course-interaction', learnerP1.cookie, {
                participantId: learnerP1.participantId,
                action: 'quiz_start',
                phase: 'pre_test',
              })
            )
          ).json()
          assert.equal(preStart.preTest.phase, 'pre_test')
          assert.equal(preStart.preTest.questions.length, 10)
          assert.equal(preStart.preTest.questions[0].activityId, 'CTA-Q01A')

          const preSubmit = await (
            await postCourseInteraction(
              makeReq('/api/course-interaction', learnerP1.cookie, {
                participantId: learnerP1.participantId,
                action: 'quiz_submit',
                quizAttemptId: preStart.preTest.id,
                answers: buildFormAnswers('Form_A', 4),
              })
            )
          ).json()
          assert.equal(preSubmit.preTest.status, 'evaluated')
          assert.equal('rawScore' in preSubmit.preTest, false, 'Pre-Test must never leak rawScore to learner')
          assert.equal('evaluatedItems' in preSubmit.preTest, false, 'Pre-Test must never leak item feedback to learner')

          // Completing ONLY Pre-Test must NOT satisfy course_complete!
          await assert.rejects(
            () =>
              recordProgress({
                p_participant_id: learnerP1.participantId,
                p_student_auth_id: learnerP1.id,
                p_email: learnerP1.email,
                p_action: 'course_complete',
                p_responses: {},
              }),
            /Quiz/
          )

          // Walk linear Passive path: welcome_passive -> pre_test -> what_is_cta -> p1 -> p2 -> p3 -> post_quiz
          const passiveSeq = ['welcome_passive', 'pre_test', 'what_is_cta', 'p1', 'p2', 'p3', 'post_quiz']
          for (const [idx, slug] of passiveSeq.entries()) {
            const enter = await (
              await postCourseTelemetry(
                makeReq('/api/course-telemetry', learnerP1.cookie, {
                  participantId: learnerP1.participantId,
                  event: 'page_enter',
                  sessionKey: 'sess_p1',
                  pageSlug: slug,
                  navigationFromSlug: idx > 0 ? passiveSeq[idx - 1] : null,
                  navigationTrigger: idx === 0 ? 'initial_entry' : 'default_next',
                })
              )
            ).json()
            assert.ok(enter.pageViewId)

            if (slug === 'p1') {
              await postCourseTelemetry(
                makeReq('/api/course-telemetry', learnerP1.cookie, {
                  participantId: learnerP1.participantId,
                  event: 'video_play',
                  pageViewId: enter.pageViewId,
                  sessionKey: 'sess_p1',
                  pageSlug: 'p1',
                })
              )
            }

            await postCourseTelemetry(
              makeReq('/api/course-telemetry', learnerP1.cookie, {
                participantId: learnerP1.participantId,
                event: 'page_exit',
                pageViewId: enter.pageViewId,
                sessionKey: 'sess_p1',
                pageSlug: slug,
                activeVisibleMs: 12000 + idx * 1000,
              })
            )
          }

          // Post-Test Attempt 1 -> must be Form_B (unseen, disjoint from Pre-Test Form_A!)
          const start1 = await (
            await postCourseInteraction(
              makeReq('/api/course-interaction', learnerP1.cookie, {
                participantId: learnerP1.participantId,
                action: 'quiz_start',
                phase: 'post_test',
              })
            )
          ).json()
          assert.equal(start1.attempt.attemptNumber, 1)
          assert.equal(start1.attempt.formId, 'Form_B')
          learnerP1FormBQuestions = start1.attempt.questions

          // Even when scoring 9/10 (90% > 80%) on Attempt 1, nudgeMode MUST be 'encourage_retry' to encourage >1 attempt!
          const submit1 = await (
            await postCourseInteraction(
              makeReq('/api/course-interaction', learnerP1.cookie, {
                participantId: learnerP1.participantId,
                action: 'quiz_submit',
                quizAttemptId: start1.attempt.id,
                answers: buildFormAnswers('Form_B', 9),
              })
            )
          ).json()
          assert.equal(submit1.attempt.scorePct, 90)
          assert.equal(
            submit1.attempt.nudgeMode,
            'encourage_retry',
            'Attempt 1 >80% must still encourage taking Attempt 2'
          )

          // Post-Test Attempt 2 (Form_C) with 9/10 (90% > 80%) -> now switches to 'equal_emphasis'!
          const start2 = await (
            await postCourseInteraction(
              makeReq('/api/course-interaction', learnerP1.cookie, {
                participantId: learnerP1.participantId,
                action: 'quiz_start',
                phase: 'post_test',
              })
            )
          ).json()
          assert.equal(start2.attempt.attemptNumber, 2)
          assert.equal(start2.attempt.formId, 'Form_C')

          const submit2 = await (
            await postCourseInteraction(
              makeReq('/api/course-interaction', learnerP1.cookie, {
                participantId: learnerP1.participantId,
                action: 'quiz_submit',
                quizAttemptId: start2.attempt.id,
                answers: buildFormAnswers('Form_C', 9),
              })
            )
          ).json()
          assert.equal(submit2.attempt.scorePct, 90)
          assert.equal(submit2.attempt.nudgeMode, 'equal_emphasis')

          await recordProgress({
            p_participant_id: learnerP1.participantId,
            p_student_auth_id: learnerP1.id,
            p_email: learnerP1.email,
            p_action: 'course_complete',
            p_responses: {},
          })
        }
      )

      await t.test(
        'Learner P2: Option 2B optional_open telemetry + Try-1 answer-reveal stripping + tab-reopen draft resume',
        async () => {
          const enterP1 = await (
            await postCourseTelemetry(
              makeReq('/api/course-telemetry', learnerP2.cookie, {
                participantId: learnerP2.participantId,
                event: 'page_enter',
                sessionKey: 'sess_p2',
                pageSlug: 'p1',
                navigationTrigger: 'default_next',
              })
            )
          ).json()

          // Learner opens Option 2B Optional Practice drawer on p1
          const optOpen = await postCourseTelemetry(
            makeReq('/api/course-telemetry', learnerP2.cookie, {
              participantId: learnerP2.participantId,
              event: 'optional_open',
              pageViewId: enterP1.pageViewId,
              sessionKey: 'sess_p2',
              pageSlug: 'p1',
            })
          )
          assert.equal(optOpen.status, 200)

          // Practice T01_opt on p1: Try 1 wrong must NOT reveal "The correct answer is"; Try 2 wrong DOES reveal full feedback
          const t01Opt = pkg.activities.T01_opt
          assert.equal(t01Opt.subtype, 'oli_multiple_choice')
          const wrongChoices = t01Opt.choices.filter(c => !c.isCorrect)
          const try1 = await (
            await postCourseInteraction(
              makeReq('/api/course-interaction', learnerP2.cookie, {
                participantId: learnerP2.participantId,
                action: 'tutor_attempt',
                pageSlug: 'p1',
                pageViewId: enterP1.pageViewId,
                activityId: 'T01_opt',
                selectedChoiceIds: [wrongChoices[0].id],
              })
            )
          ).json()
          assert.equal(try1.isCorrect, false)
          assert.equal(try1.attemptNumberOnItem, 1)
          assert.doesNotMatch(
            try1.feedbackShownText,
            /The correct answer is/i,
            'First incorrect attempt must strip the answer giveaway'
          )

          const try2Wrong = await (
            await postCourseInteraction(
              makeReq('/api/course-interaction', learnerP2.cookie, {
                participantId: learnerP2.participantId,
                action: 'tutor_attempt',
                pageSlug: 'p1',
                pageViewId: enterP1.pageViewId,
                activityId: 'T01_opt',
                selectedChoiceIds: [wrongChoices[1].id],
              })
            )
          ).json()
          assert.equal(try2Wrong.attemptNumberOnItem, 2)
          assert.match(try2Wrong.feedbackShownText, /The correct answer is/i)

          // Exit Visit 1 of p1 WITHOUT clicking Continue (so Visit 1 uses last_interaction_at - entered_at)
          await postCourseTelemetry(
            makeReq('/api/course-telemetry', learnerP2.cookie, {
              participantId: learnerP2.participantId,
              event: 'page_exit',
              pageViewId: enterP1.pageViewId,
              sessionKey: 'sess_p2',
              pageSlug: 'p1',
              activeVisibleMs: 18500,
            })
          )

          // Re-open p1 (Visit 2), watch 130s of the 260s narrated video, and click Continue (nav_continue_click)
          const enterP1Visit2 = await (
            await postCourseTelemetry(
              makeReq('/api/course-telemetry', learnerP2.cookie, {
                participantId: learnerP2.participantId,
                event: 'page_enter',
                sessionKey: 'sess_p2',
                pageSlug: 'p1',
                navigationTrigger: 'back_or_resume',
              })
            )
          ).json()
          await new Promise(r => setTimeout(r, 20))
          await postCourseTelemetry(
            makeReq('/api/course-telemetry', learnerP2.cookie, {
              participantId: learnerP2.participantId,
              event: 'video_play',
              pageViewId: enterP1Visit2.pageViewId,
              sessionKey: 'sess_p2',
              pageSlug: 'p1',
              videoDurationS: 260.05,
              videoWatchMs: 65000,
              watchedRanges: [[0, 65]],
              mediaPositionS: 65,
            })
          )
          await postCourseTelemetry(
            makeReq('/api/course-telemetry', learnerP2.cookie, {
              participantId: learnerP2.participantId,
              event: 'video_progress',
              pageViewId: enterP1Visit2.pageViewId,
              sessionKey: 'sess_p2',
              pageSlug: 'p1',
              videoDurationS: 260.05,
              videoWatchMs: 130000,
              watchedRanges: [[65, 130]],
              mediaPositionS: 130,
            })
          )
          await new Promise(r => setTimeout(r, 20))
          await postCourseTelemetry(
            makeReq('/api/course-telemetry', learnerP2.cookie, {
              participantId: learnerP2.participantId,
              event: 'nav_continue_click',
              pageViewId: enterP1Visit2.pageViewId,
              sessionKey: 'sess_p2',
              pageSlug: 'p1',
              targetSlug: 'p2',
              navigationTrigger: 'default_next',
              activeVisibleMs: 135000,
            })
          )

          // Start Quiz Attempt 1 -> verify identical Form_B items/order + draft resume across session reload
          const start1 = await (
            await postCourseInteraction(
              makeReq('/api/course-interaction', learnerP2.cookie, {
                participantId: learnerP2.participantId,
                action: 'quiz_start',
                phase: 'post_test',
              })
            )
          ).json()
          assert.deepEqual(start1.attempt.questions, learnerP1FormBQuestions)

          const firstQ = start1.attempt.questions[0]
          await postCourseInteraction(
            makeReq('/api/course-interaction', learnerP2.cookie, {
              participantId: learnerP2.participantId,
              action: 'quiz_draft',
              quizAttemptId: start1.attempt.id,
              answers: { [firstQ.activityId]: firstQ.choices[0].id },
            })
          )

          // Simulate closing tab and reloading course-session -> in_progress attempt & draft answer are preserved!
          const resumedSession = await (
            await getCourseSession(
              makeReq(
                `/api/course-session?participantId=${learnerP2.participantId}&pageSlug=post_quiz`,
                learnerP2.cookie
              )
            )
          ).json()
          assert.equal(resumedSession.quizAttempts.length, 1)
          assert.equal(resumedSession.quizAttempts[0].status, 'in_progress')
          assert.equal(
            resumedSession.quizAttempts[0].draftAnswers[firstQ.activityId],
            firstQ.choices[0].id
          )

          const answers = buildFormAnswers('Form_B', 7)
          const at = new Date().toISOString()
          const testedIds = [start1.attempt.questions[3].activityId, start1.attempt.questions[1].activityId]
          const save = (aid: string, cid: string, id: string, time = at) => postCourseInteraction(
            makeReq('/api/course-interaction', learnerP2.cookie, {
              participantId: learnerP2.participantId, action: 'quiz_draft', quizAttemptId: start1.attempt.id,
              answers: { [aid]: cid }, selection: { id, at: time },
            })
          )
          const eventId = randomUUID()
          assert.equal((await save(testedIds[0], answers[testedIds[0]], eventId)).status, 200)
          assert.equal((await save(testedIds[0], answers[testedIds[0]], eventId)).status, 200)
          assert.equal((await save(testedIds[1], answers[testedIds[1]], randomUUID())).status, 200)
          const staleChoice = start1.attempt.questions[3].choices.find((c: { id: string }) => c.id !== answers[testedIds[0]]).id
          assert.equal((await save(testedIds[0], staleChoice, randomUUID(), start1.attempt.startedAt)).status, 200)
          assert.equal((await save(testedIds[0], staleChoice, eventId)).status, 409)
          assert.equal((await save(testedIds[0], staleChoice, randomUUID(), '2099-01-01T00:00:00.000Z')).status, 409)
          const submit = (requireSavedAnswers: boolean) => postCourseInteraction(
            makeReq('/api/course-interaction', learnerP2.cookie, {
              participantId: learnerP2.participantId, action: 'quiz_submit', quizAttemptId: start1.attempt.id,
              answers, requireSavedAnswers,
            })
          )
          assert.equal((await submit(true)).status, 409)
          assert.equal((await submit(false)).status, 200)
          const timedRows = await rows(getPool(),
            'SELECT activity_id, occurred_at, answer_sequence, answer_time_source FROM course_item_interactions WHERE quiz_attempt_id=? ORDER BY occurred_at,answer_sequence',
            [start1.attempt.id])
          const clicked = timedRows.filter(r => r.answer_time_source === 'selection')
          assert.deepEqual(clicked.map(r => r.activity_id), testedIds)
          assert.deepEqual(clicked.map(r => r.answer_sequence), [1, 2])
          assert.ok(clicked.every(r => Date.parse(r.occurred_at) === Date.parse(at)))
          assert.ok(timedRows.some(r => r.answer_time_source === 'submission'))
          const xml = await (await getExportDataShop(makeReq(
            `/api/export-datashop?studyId=${study.id}`, researcher.cookie
          ))).text()
          const sameTimeTools = [...xml.matchAll(/<tool_message [^>]+>(.*?)<\/tool_message>/g)]
            .map(m => m[1]).filter(m => m.includes(`<time>${at.replace('T', ' ').slice(0, -1)}</time>`))
          assert.deepEqual(sameTimeTools.filter(m => testedIds.some(aid => m.includes(`Activity ${aid}, Part 1`)))
            .map(m => testedIds.find(aid => m.includes(`Activity ${aid}, Part 1`))), testedIds)
        }
      )

      await t.test(
        'Learner A1 (Active Emphasis): T04 Try-1 ordering hint vs correct, Option 2B optional video review, and 60 disjoint items across Pre-Test (Form_A) + Post-Test Attempts 1-5 (Forms B-F)',
        async () => {
          const enterA1 = await (
            await postCourseTelemetry(
              makeReq('/api/course-telemetry', learnerA1.cookie, {
                participantId: learnerA1.participantId,
                event: 'page_enter',
                sessionKey: 'sess_a1',
                pageSlug: 'a1',
                navigationTrigger: 'default_next',
              })
            )
          ).json()

          // Submit wrong T04 order on Try 1 -> must NOT reveal "The proposed flow is:"
          const t04 = pkg.activities.T04
          assert.equal(t04.subtype, 'oli_ordering')
          const reversedOrder = [...t04.correctOrderIds].reverse()
          const ordTry1 = await (
            await postCourseInteraction(
              makeReq('/api/course-interaction', learnerA1.cookie, {
                participantId: learnerA1.participantId,
                action: 'tutor_attempt',
                pageSlug: 'a1',
                pageViewId: enterA1.pageViewId,
                activityId: 'T04',
                selectedChoiceIds: reversedOrder,
              })
            )
          ).json()
          assert.equal(ordTry1.isCorrect, false)
          assert.doesNotMatch(ordTry1.feedbackShownText, /The proposed flow is/i)
          assert.match(ordTry1.feedbackShownText, /of 7 steps (is|are) in (its|their) exact position/)
          assert.match(ordTry1.feedbackShownText, /Check these ordering dependencies in your sequence:/)

          // Submit right T04 order on Try 2
          const ordTry2 = await (
            await postCourseInteraction(
              makeReq('/api/course-interaction', learnerA1.cookie, {
                participantId: learnerA1.participantId,
                action: 'tutor_attempt',
                pageSlug: 'a1',
                pageViewId: enterA1.pageViewId,
                activityId: 'T04',
                selectedChoiceIds: t04.correctOrderIds,
              })
            )
          ).json()
          assert.equal(ordTry2.isCorrect, true)

          // Open Option 2B Optional Video drawer on a1 + play video
          await postCourseTelemetry(
            makeReq('/api/course-telemetry', learnerA1.cookie, {
              participantId: learnerA1.participantId,
              event: 'optional_open',
              pageViewId: enterA1.pageViewId,
              sessionKey: 'sess_a1',
              pageSlug: 'a1',
            })
          )
          await postCourseTelemetry(
            makeReq('/api/course-telemetry', learnerA1.cookie, {
              participantId: learnerA1.participantId,
              event: 'video_play',
              pageViewId: enterA1.pageViewId,
              sessionKey: 'sess_a1',
              pageSlug: 'a1',
            })
          )

          // Complete Pre-Test (Form_A) + 6 Post-Test attempts (Forms B..F, then cycle to Form_B on Attempt 6)
          const seenAll60 = new Set<string>(pkg.preTestForm.activityIds)
          assert.equal(seenAll60.size, 10)

          for (let k = 1; k <= 6; k++) {
            const st = await (
              await postCourseInteraction(
                makeReq('/api/course-interaction', learnerA1.cookie, {
                  participantId: learnerA1.participantId,
                  action: 'quiz_start',
                  phase: 'post_test',
                })
              )
            ).json()
            assert.equal(st.attempt.attemptNumber, k)
            if (k === 1) {
              assert.equal(st.attempt.formId, 'Form_B')
              assert.deepEqual(st.attempt.questions, learnerP1FormBQuestions)
            }
            if (k <= 5) {
              for (const q of st.attempt.questions) {
                assert.equal(
                  seenAll60.has(q.activityId),
                  false,
                  `Duplicate item ${q.activityId} across Pre-Test + Post-Test Attempts 1-5`
                )
                seenAll60.add(q.activityId)
              }
            } else {
              assert.equal(st.attempt.formId, 'Form_B')
            }

            await postCourseInteraction(
              makeReq('/api/course-interaction', learnerA1.cookie, {
                participantId: learnerA1.participantId,
                action: 'quiz_submit',
                quizAttemptId: st.attempt.id,
                answers: buildFormAnswers(st.attempt.formId, Math.min(10, 4 + k)),
              })
            )
          }
          assert.equal(
            seenAll60.size,
            60,
            'Pre-Test (Form_A) + Post-Test Attempts 1-5 (Forms B-F) must span 60 unique items'
          )
        }
      )

      await t.test(
        'Learner A2 withdrawal & Researcher Exports (DataShop XML v4, Page Views CSV with optional_section_opened/video_played, Quiz Attempts CSV with assessment_phase)',
        async () => {
          const preEnter = await (
            await postCourseTelemetry(
              makeReq('/api/course-telemetry', learnerA2Withdrawn.cookie, {
                participantId: learnerA2Withdrawn.participantId,
                event: 'page_enter',
                sessionKey: 'sess_w',
                pageSlug: 'a1',
                navigationTrigger: 'initial_entry',
              })
            )
          ).json()
          const t01 = pkg.activities.T01
          if (t01.subtype === 'oli_multiple_choice') {
            await postCourseInteraction(
              makeReq('/api/course-interaction', learnerA2Withdrawn.cookie, {
                participantId: learnerA2Withdrawn.participantId,
                action: 'tutor_attempt',
                pageSlug: 'a1',
                pageViewId: preEnter.pageViewId,
                activityId: 'T01',
                selectedChoiceIds: [t01.choices[0].id],
              })
            )
          }

          await new Promise(r => setTimeout(r, 25))
          await withdraw(study.id, learnerA2Withdrawn.id, learnerA2Withdrawn.id)

          const postEnterRes = await postCourseTelemetry(
            makeReq('/api/course-telemetry', learnerA2Withdrawn.cookie, {
              participantId: learnerA2Withdrawn.participantId,
              event: 'page_enter',
              sessionKey: 'sess_w',
              pageSlug: 'a2',
              navigationTrigger: 'default_next',
            })
          )
          assert.equal(postEnterRes.status, 200)
          assert.equal((await postEnterRes.json()).operationalOnly, true)

          const t06a = pkg.activities.T06a
          if (t06a.subtype === 'oli_multiple_choice') {
            const postPracticeRes = await postCourseInteraction(
              makeReq('/api/course-interaction', learnerA2Withdrawn.cookie, {
                participantId: learnerA2Withdrawn.participantId,
                action: 'tutor_attempt',
                pageSlug: 'a2',
                activityId: 'T06a',
                selectedChoiceIds: [t06a.choices[0].id],
              })
            )
            assert.equal(postPracticeRes.status, 200)
            assert.equal((await postPracticeRes.json()).operationalOnly, true)
          }

          // Unauthorized learner blocked
          assert.equal(
            (await getExportDataShop(makeReq(`/api/export-datashop?studyId=${study.id}`, learnerP1.cookie))).status,
            403
          )

          // Approved researcher exports DataShop XML v4 (both strict parity and customFields=true)
          const xmlRes = await getExportDataShop(
            makeReq(`/api/export-datashop?studyId=${study.id}`, researcher.cookie)
          )
          assert.equal(xmlRes.status, 200)
          const xmlText = await xmlRes.text()
          assert.match(xmlText, /<tutor_related_message_sequence version_number="4"/)
          assert.doesNotMatch(xmlText, /T06a/)
          assert.match(xmlText, /CTA-Q01F/, 'Newly authored Form_F items must serialize cleanly in DataShop XML')
          assert.doesNotMatch(xmlText, /@example\.test|@andrew\.cmu\.edu/)
          validateXmlWithXsd(xmlText)

          const xmlCustomRes = await getExportDataShop(
            makeReq(`/api/export-datashop?studyId=${study.id}&customFields=true`, researcher.cookie)
          )
          assert.equal(xmlCustomRes.status, 200)
          const xmlCustomText = await xmlCustomRes.text()
          assert.match(xmlCustomText, /<custom_field><name>assessment_phase<\/name><value>pre_test<\/value><\/custom_field>/)
          assert.match(xmlCustomText, /<custom_field><name>assessment_phase<\/name><value>post_test<\/value><\/custom_field>/)
          assert.match(xmlCustomText, /<tutor_advice>/)
          validateXmlWithXsd(xmlCustomText)

          // Verify append-only immutability triggers on course_events
          await assert.rejects(
            () => getPool().query('DELETE FROM course_events LIMIT 1'),
            /append-only|cannot be deleted/i
          )
          await assert.rejects(
            () => getPool().query("UPDATE course_events SET event_type='tampered' LIMIT 1"),
            /append-only/i
          )

          // Verify an approved protocol researcher who is an app_admin (even if not in study_researchers) can export everything
          const adminUser = await createAuthenticatedAccount(
            `cta-admin-${runTag}@example.test`,
            'researcher'
          )
          await getPool().execute(
            "UPDATE researchers SET approval_status='approved', protocol_personnel_name='Ken Koedinger', approved_at=UTC_TIMESTAMP(3), approved_by=? WHERE id=?",
            [adminUser.id, adminUser.id]
          )
          await getPool().execute('INSERT IGNORE INTO app_admins (user_id, created_by) VALUES (?, ?)', [
            adminUser.id,
            adminUser.id,
          ])
          const adminExportXml = await getExportDataShop(
            makeReq(`/api/export-datashop?studyId=${study.id}&customFields=true`, adminUser.cookie)
          )
          assert.equal(adminExportXml.status, 200)

          // Page Views JSON/CSV includes optional_section_opened, video_played, interaction_span_ms, and video_coverage_pct
          const pvJson = (await (
            await getExportTelemetry(
              makeReq(`/api/export-course-telemetry?studyId=${study.id}&kind=page_views&format=json`, adminUser.cookie)
            )
          ).json()) as {
            page_slug: string
            optional_section_opened: boolean
            video_played: boolean
            interaction_span_ms: number
            video_unique_seconds: number
            video_coverage_pct: number
          }[]
          assert.ok(pvJson.some(r => r.page_slug === 'p1' && r.optional_section_opened === true))
          assert.ok(
            pvJson.some(
              r =>
                r.page_slug === 'p1' &&
                r.video_played === true &&
                r.video_unique_seconds === 130 &&
                r.video_coverage_pct > 49
            )
          )
          assert.ok(pvJson.some(r => r.page_slug === 'a1' && r.optional_section_opened === true && r.video_played === true))

          // Page Time Summary JSON/CSV verifies multi-visit summation: (View 1 last_interaction - open) + (View 2 nav_continue_click - open)
          const ptsJson = (await (
            await getExportTelemetry(
              makeReq(`/api/export-course-telemetry?studyId=${study.id}&kind=page_time_summary&format=json`, adminUser.cookie)
            )
          ).json()) as {
            page_slug: string
            visit_count: number
            total_interaction_span_ms: number
            visit_spans_breakdown: string
            video_unique_seconds: number
            video_coverage_pct: number
          }[]
          const multiVisitP1 = ptsJson.find(r => r.page_slug === 'p1' && r.visit_count === 2)
          assert.ok(multiVisitP1, 'Expected 2-visit rollup row for Learner P2 on p1')
          assert.ok(multiVisitP1.total_interaction_span_ms > 0)
          assert.match(
            multiVisitP1.visit_spans_breakdown,
            /v1:\d+ms\(last_interaction\) \+ v2:\d+ms\(nav_continue_click\)/
          )
          assert.equal(multiVisitP1.video_unique_seconds, 130)

          // Course Event Log CSV & Analytics Summary JSON
          const ceCsv = await (
            await getExportTelemetry(
              makeReq(`/api/export-course-telemetry?studyId=${study.id}&kind=course_events&format=csv`, adminUser.cookie)
            )
          ).text()
          assert.match(ceCsv, /page_open/)
          assert.match(ceCsv, /practice_option_select/)
          assert.match(ceCsv, /ordering_check_click/)
          assert.match(ceCsv, /nav_continue_click/)
          assert.match(ceCsv, /video_progress/)
          assert.doesNotMatch(ceCsv, /T06a/, 'Withdrawn post-cutoff events must not appear in research_course_events')

          const ptsCsv = await (
            await getExportTelemetry(
              makeReq(`/api/export-course-telemetry?studyId=${study.id}&kind=page_time_summary&format=csv`, adminUser.cookie)
            )
          ).text()

          const analyticsJson = (await (
            await getExportTelemetry(
              makeReq(`/api/export-course-telemetry?studyId=${study.id}&kind=analytics_summary&format=json`, adminUser.cookie)
            )
          ).json()) as {
            totalCourseEvents: number
            pageMetrics: { pageSlug: string; totalVisits: number }[]
            conditions: { enrolledCount: number; meanQuizAttempt1Pct: number | null }[]
          }
          for (const { entryPageSlug } of Object.values(pkg.routes)) {
            const metric = analyticsJson.pageMetrics.find(page => page.pageSlug === entryPageSlug)
            assert.ok(metric, entryPageSlug)
            assert.equal(metric.totalVisits, pvJson.filter(view => view.page_slug === entryPageSlug).length)
          }
          assert.equal(analyticsJson.pageMetrics.reduce((sum, page) => sum + page.totalVisits, 0), pvJson.length)
          assert.ok(analyticsJson.totalCourseEvents >= 25)
          assert.equal(analyticsJson.conditions.length, 2)
          assert.ok(analyticsJson.conditions.every(c => !('practiceProgress' in c)))
          assert.ok(analyticsJson.conditions.every(c => c.meanQuizAttempt1Pct != null))

          const pvCsv = await (
            await getExportTelemetry(
              makeReq(`/api/export-course-telemetry?studyId=${study.id}&kind=page_views&format=csv`, adminUser.cookie)
            )
          ).text()
          const qaCsv = await (
            await getExportTelemetry(
              makeReq(`/api/export-course-telemetry?studyId=${study.id}&kind=quiz_attempts&format=csv`, adminUser.cookie)
            )
          ).text()
          assert.match(qaCsv, /pre_test,1,Form_A,evaluated,false,4,10,40/)
          assert.match(qaCsv, /post_test,1,Form_B,evaluated,true,9,10,90/)
          assert.match(qaCsv, /post_test,5,Form_F,evaluated,false/)

          const iiCsv = await (
            await getExportTelemetry(
              makeReq(`/api/export-course-telemetry?studyId=${study.id}&kind=item_interactions&format=csv`, adminUser.cookie)
            )
          ).text()
          assert.match(iiCsv, /Stu_[0-9a-f]{10}/, 'Item interactions CSV must include anon_student_id bridge')
          assert.match(iiCsv, /CTA-Q01F/)

          const sampleDir = path.resolve('docs/testing/native-cta-samples')
          fs.mkdirSync(sampleDir, { recursive: true })
          fs.writeFileSync(path.join(sampleDir, 'sample_theoretical_cta_datashop_v4.xml'), xmlCustomText)
          fs.writeFileSync(path.join(sampleDir, 'sample_theoretical_cta_page_views.csv'), pvCsv)
          fs.writeFileSync(path.join(sampleDir, 'sample_theoretical_cta_page_time_summary.csv'), ptsCsv)
          fs.writeFileSync(path.join(sampleDir, 'sample_theoretical_cta_course_events.csv'), ceCsv)
          fs.writeFileSync(path.join(sampleDir, 'sample_theoretical_cta_quiz_attempts.csv'), qaCsv)
          fs.writeFileSync(path.join(sampleDir, 'sample_theoretical_cta_item_interactions.csv'), iiCsv)

          // Verify cross-study course_certificates: >=80% post-test + post-survey issues certificate; <80% does not
          // Before post_survey is completed, learnerP1 (90%) does not yet have a certificate
          const preSurveyCertRes = await (
            await getCertificates(makeReq(`/api/certificates?studyId=${study.id}`, learnerP1.cookie))
          ).json()
          assert.equal(preSurveyCertRes.status.earned, false)

          // Learner P1 (90% post-test) completes post_survey -> earns certificate!
          await recordProgress({
            p_participant_id: learnerP1.participantId,
            p_student_auth_id: learnerP1.id,
            p_email: learnerP1.email,
            p_action: 'post_survey',
            p_responses: { [postSurveyQId]: 'No' },
          })
          const postSurveyCertRes = await (
            await getCertificates(makeReq(`/api/certificates?studyId=${study.id}`, learnerP1.cookie))
          ).json()
          assert.equal(postSurveyCertRes.status.earned, true)
          assert.equal(postSurveyCertRes.status.certificate.qualifyingScorePct, 90)
          assert.match(postSurveyCertRes.status.certificate.certificateCode, /^LL-CERT-\d{4}-[0-9A-F]{8}$/)

          // SVG render endpoint returns filled single-template v2 SVG with Gautam & Ken signatures
          const svgText = await (
            await getCertificates(
              makeReq(
                `/api/certificates?certificateCode=${postSurveyCertRes.status.certificate.certificateCode}&format=svg`,
                learnerP1.cookie
              )
            )
          ).text()
          assert.match(svgText, /Certificate of Completion/)
          assert.match(svgText, /Gautam Yadav/)
          assert.match(svgText, /Assistant Director, Learning Sciences/)
          assert.match(svgText, /Ken Koedinger/)
          assert.match(svgText, /Director, LearnLab/)
          assert.match(svgText, new RegExp(postSurveyCertRes.status.certificate.certificateCode))

          // Signed capability verification token resolves authentic certificate without leaking email, while raw code fails
          const verifyToken = postSurveyCertRes.status.certificate.verificationId
          assert.ok(typeof verifyToken === 'string' && verifyToken.startsWith(`${postSurveyCertRes.status.certificate.certificateCode}.`))
          const verifiedView = await verifyCertificateByPublicToken(verifyToken)
          assert.ok(verifiedView)
          assert.equal(verifiedView.certificateCode, postSurveyCertRes.status.certificate.certificateCode)
          assert.equal(verifiedView.recipientEmail, '')
          assert.equal(
            await verifyCertificateByPublicToken(postSurveyCertRes.status.certificate.certificateCode),
            null
          )
          assert.equal(
            await verifyCertificateByPublicToken(`${verifyToken.slice(0, -2)}ZZ`),
            null
          )

          // Learner P2 (70% post-test < 80%) completes course + post_survey -> does NOT earn certificate
          await recordProgress({
            p_participant_id: learnerP2.participantId,
            p_student_auth_id: learnerP2.id,
            p_email: learnerP2.email,
            p_action: 'course_complete',
            p_responses: {},
          })
          await recordProgress({
            p_participant_id: learnerP2.participantId,
            p_student_auth_id: learnerP2.id,
            p_email: learnerP2.email,
            p_action: 'post_survey',
            p_responses: { [postSurveyQId]: 'No' },
          })
          const p2CertRes = await (
            await getCertificates(makeReq(`/api/certificates?studyId=${study.id}`, learnerP2.cookie))
          ).json()
          assert.equal(p2CertRes.status.earned, false)
          assert.equal(p2CertRes.status.bestPostQuizScorePct, 70)

          // Unauthenticated /api/certificates endpoint returns 401
          const unauthCertRes = await getCertificates(
            makeReq(`/api/certificates?certificateCode=${postSurveyCertRes.status.certificate.certificateCode}`, '')
          )
          assert.equal(unauthCertRes.status, 401)

          // Researcher telemetry export kind=certificates is strictly de-identified (omits PII, includes anon_student_id)
          const certCsv = await (
            await getExportTelemetry(
              makeReq(`/api/export-course-telemetry?studyId=${study.id}&kind=certificates&format=csv`, adminUser.cookie)
            )
          ).text()
          assert.match(certCsv, new RegExp(postSurveyCertRes.status.certificate.certificateCode))
          assert.match(certCsv, /anon_student_id/)
          assert.match(certCsv, /Stu_[0-9a-f]{10}/)
          assert.doesNotMatch(certCsv, /recipient_email/)
          assert.doesNotMatch(certCsv, /recipient_name/)
          assert.doesNotMatch(certCsv, new RegExp(learnerP1.email))
          assert.doesNotMatch(certCsv, new RegExp(learnerP2.email))

          const certJson = await (
            await getExportTelemetry(
              makeReq(`/api/export-course-telemetry?studyId=${study.id}&kind=certificates&format=json`, adminUser.cookie)
            )
          ).json()
          assert.equal(certJson.length, 1)
          assert.equal(certJson[0].certificate_code, postSurveyCertRes.status.certificate.certificateCode)
          assert.equal('recipient_email' in certJson[0], false)
          assert.equal('recipient_name' in certJson[0], false)

          // Restricted /api/export (IRB audit) includes certificate summary columns & certificates array
          const restrictedCsv = await (
            await getRestrictedExport(makeReq(`/api/export?studyId=${study.id}&format=csv`, adminUser.cookie))
          ).text()
          assert.match(
            restrictedCsv,
            /"?certificate_earned"?,"?certificate_code"?,"?certificate_score_pct"?,"?certificate_issued_at"?/
          )
          assert.match(restrictedCsv, new RegExp(postSurveyCertRes.status.certificate.certificateCode))

          const restrictedJson = await (
            await getRestrictedExport(makeReq(`/api/export?studyId=${study.id}&format=json`, adminUser.cookie))
          ).json()
          assert.equal(Array.isArray(restrictedJson.certificates), true)
          assert.equal(restrictedJson.certificates.length, 1)

          // Anti-AI & accessibility telemetry events log cleanly without closing active page view
          const guardEnterRes = await (
            await postCourseTelemetry(
              makeReq('/api/course-telemetry', learnerP1.cookie, {
                participantId: learnerP1.participantId,
                event: 'page_enter',
                pageSlug: 'p1',
                sessionKey: 'guard_test_sess',
              })
            )
          ).json()
          assert.ok(guardEnterRes.pageViewId)
          for (const evType of [
            'copy_blocked',
            'paste_blocked',
            'print_blocked',
            'assessment_focus_lost',
            'transcript_toggle',
          ]) {
            const evRes = await postCourseTelemetry(
              makeReq('/api/course-telemetry', learnerP1.cookie, {
                participantId: learnerP1.participantId,
                pageViewId: guardEnterRes.pageViewId,
                event: evType,
                pageSlug: 'p1',
                sessionKey: 'guard_test_sess',
                metadata: { automatedTest: true },
              })
            )
            assert.equal(evRes.status, 200, `Expected HTTP 200 for telemetry event ${evType}`)
          }

          // Append-only triggers block UPDATE and DELETE on course_certificates
          await assert.rejects(
            getPool().query("UPDATE course_certificates SET recipient_name='Tampered' WHERE participant_id=?", [
              learnerP1.participantId,
            ]),
            /append-only/
          )
          await assert.rejects(
            getPool().query('DELETE FROM course_certificates WHERE participant_id=?', [learnerP1.participantId]),
            /cannot be deleted/
          )

          // Migration 013 composite (condition_id, study_id) FK blocks cross-study condition mismatches
          await assert.rejects(
            getPool().query(
              `INSERT INTO course_events
               (id, study_id, participant_id, condition_id, session_key, page_slug, event_type, occurred_at)
               VALUES (?, '00000000-0000-4000-8000-000000000999', ?, ?, 'fk_test', 'p1', 'page_open', UTC_TIMESTAMP(6))`,
              [randomUUID(), learnerP1.participantId, passiveCond.id]
            ),
            /foreign key constraint fails/i
          )

          // Migration 014: Isolated homepage mailing list + manual researcher active-study announcement outbox
          await getPool().query('DELETE FROM course_mailing_list_outbox')
          await getPool().query('DELETE FROM course_mailing_list_broadcasts')
          await getPool().query('DELETE FROM course_mailing_list_subscribers')
          const sub1Email = `course-alert-1-${randomUUID().slice(0, 6)}@example.test`
          const sub2Email = `course-alert-2-${randomUUID().slice(0, 6)}@example.test`
          const sub1Res = await postMailingList(
            makeReq('/api/mailing-list', '', { email: sub1Email })
          )
          assert.equal(sub1Res.status, 200)
          const sub1Body = await sub1Res.json()
          assert.equal(
            sub1Body.message,
            'You’re on the list. We’ll email you when a new LearnLab research course opens.'
          )
          // Duplicate signup is idempotent
          const dupSubRes = await postMailingList(
            makeReq('/api/mailing-list', '', { email: `  ${sub1Email.toUpperCase()} ` })
          )
          assert.equal(dupSubRes.status, 200)

          await postMailingList(makeReq('/api/mailing-list', '', { email: sub2Email }))

          // Verify emails are encrypted at rest (zero plaintext email stored in SQL)
          const rawSubRows = await rows(getPool(), 'SELECT * FROM course_mailing_list_subscribers')
          assert.equal(rawSubRows.length, 2)
          for (const sr of rawSubRows) {
            assert.doesNotMatch(String(sr.email_encrypted), new RegExp(sub1Email, 'i'))
            assert.doesNotMatch(String(sr.email_encrypted), new RegExp(sub2Email, 'i'))
          }

          // Unauthenticated & student callers cannot access researcher announcement preview
          assert.equal(
            (await getMailingListAnnounce(makeReq(`/api/mailing-list/announce?studyId=${study.id}`, ''))).status,
            401
          )
          assert.equal(
            (
              await getMailingListAnnounce(
                makeReq(`/api/mailing-list/announce?studyId=${study.id}`, learnerP1.cookie)
              )
            ).status,
            403
          )

          // Approved researcher loads preview & queues announcement for active enrolling study
          const previewRes = await (
            await getMailingListAnnounce(
              makeReq(`/api/mailing-list/announce?studyId=${study.id}`, adminUser.cookie)
            )
          ).json()
          assert.equal(previewRes.canAnnounce, true)
          assert.equal(previewRes.activeSubscriberCount, 2)
          assert.equal(
            previewRes.preview.subject,
            'New free LearnLab research course on Theoretical Cognitive Task Analysis (20 seats)'
          )

          const sendRes = await postMailingListAnnounce(
            makeReq('/api/mailing-list/announce', adminUser.cookie, { studyId: study.id })
          )
          assert.equal(sendRes.status, 200)
          const sendBody = await sendRes.json()
          assert.equal(sendBody.queuedCount, 2)

          // Duplicate send without allowResend is rejected (409) to prevent accidental double-broadcast
          const dupSendRes = await postMailingListAnnounce(
            makeReq('/api/mailing-list/announce', adminUser.cookie, { studyId: study.id })
          )
          assert.equal(dupSendRes.status, 409)

          // 1-click capability token unsubscribe cancels pending outbox row & clears encrypted email
          const sub1Row = rawSubRows.find(
            r => unprotectMail(String(r.email_encrypted)) === sub1Email
          )!
          assert.ok(sub1Row)
          const firstToken = unprotectMail(String(sub1Row.unsubscribe_token_encrypted))
          const unsubLinkRes = await postMailingListUnsubscribe(
            makeReq('/api/mailing-list/unsubscribe', '', { token: firstToken })
          )
          assert.equal(unsubLinkRes.status, 200)

          // Manual researcher email unsubscribe cancels second subscriber's pending outbox row
          const manualUnsubRes = await postMailingListUnsubscribe(
            makeReq('/api/mailing-list/unsubscribe', adminUser.cookie, { email: sub2Email })
          )
          assert.equal(manualUnsubRes.status, 200)

          const outboxRows = await rows(
            getPool(),
            'SELECT payload, canceled_at FROM course_mailing_list_outbox WHERE broadcast_id=?',
            [sendBody.broadcastId]
          )
          assert.equal(outboxRows.length, 2)
          for (const ob of outboxRows) {
            assert.equal(ob.payload, null)
            assert.ok(ob.canceled_at)
          }

          // Append-only triggers block UPDATE and DELETE on course_mailing_list_broadcasts
          await assert.rejects(
            getPool().query("UPDATE course_mailing_list_broadcasts SET subject='Altered' WHERE id=?", [
              sendBody.broadcastId,
            ]),
            /append-only/
          )
          await assert.rejects(
            getPool().query('DELETE FROM course_mailing_list_broadcasts WHERE id=?', [sendBody.broadcastId]),
            /cannot be deleted/
          )
        }
      )
    } finally {
      await getPool().end()
    }
  }
)
