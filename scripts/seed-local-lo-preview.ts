import { randomUUID } from 'node:crypto'
import { hashPassword } from 'better-auth/crypto'
import { getPool, insert, rows } from '../lib/mysql/pool'
import { migrate } from './mysql-migrate'
import { captureConsent, createStudy, enrollStudent } from '../lib/mysql/operations'
import { createServiceClient } from '../lib/database'
import { CONSENT_TEXT, preConsentText } from '../lib/irb'

const DEMO_PASSWORD = 'LearnLab-Preview-2026!'

async function ensureDemoAccount(
  email: string,
  name: string,
  accountType: 'student' | 'researcher'
) {
  const existing = await rows(getPool(), 'SELECT id FROM auth_user WHERE email=?', [email])
  if (existing.length > 0) return String(existing[0].id)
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
    password: await hashPassword(DEMO_PASSWORD),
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
  return id
}

async function main() {
  const url = new URL(process.env.MYSQL_URL || '')
  if (
    !['127.0.0.1', 'localhost'].includes(url.hostname) ||
    !['/learnlab_dev', '/learnlab_test', '/learnlab_test_restore'].includes(url.pathname)
  ) {
    throw new Error(
      'seed-local-lo-preview.ts only runs against localhost /learnlab_dev, /learnlab_test, or /learnlab_test_restore.'
    )
  }

  await migrate()

  const researcherId = await ensureDemoAccount(
    'researcher-preview@example.test',
    'Gautam Yadav (Preview)',
    'researcher'
  )
  await getPool().execute(
    `UPDATE researchers
        SET email=?,
            full_name=?,
            approval_status='approved',
            protocol_personnel_name=?,
            approved_at=UTC_TIMESTAMP(3),
            approved_by=?
      WHERE id=?`,
    [
      'researcher-preview@example.test',
      'Gautam Yadav',
      'Gautam Yadav',
      researcherId,
      researcherId,
    ]
  )
  await getPool().execute('INSERT IGNORE INTO app_admins (user_id, created_by) VALUES (?, ?)', [
    researcherId,
    researcherId,
  ])

  const existingStudies = await rows(
    getPool(),
    `SELECT s.id
       FROM studies s
       JOIN conditions c ON c.study_id = s.id
      WHERE c.delivery_mode = 'native_course' AND c.course_package_id = 'writing_los_v1'
      LIMIT 1`
  )
  if (existingStudies.length > 0) {
    console.log(
      JSON.stringify({ ok: true, studyId: existingStudies[0].id, alreadySeeded: true }, null, 2)
    )
    return
  }

  const studyInfo = {
    course_domain: '05-823 E-Learning Design Principles and Methods',
    learning_topic: "Writing Measurable Learning Objectives: KLI, Bloom's Taxonomy, and ABCD",
    estimated_minutes: 60,
    session_count: 1,
    access_window: '1 month',
  }

  const study = await createStudy({
    p_researcher_id: researcherId,
    p_study: {
      ...studyInfo,
      target_per_condition: 500,
      variation_ids: [1, 5, 8, 10],
      learning_features: ['feedback', 'practice', 'examples'],
      enrollment_opens_at: null,
      enrollment_closes_at: null,
    },
    p_conditions: [
      {
        label: 'Early Personalized Diagnosis + Worked Objective Rewrite (20-min Fixed Clock)',
        delivery_mode: 'native_course',
        course_package_id: 'writing_los_v1',
        route_variant: 'early_worked',
        internal_notes:
          'Study 3 Arm A (05-823 M4.1 Writing Learning Objectives): 1-turn Gemini 2.5 Flash personalized error diagnosis + immediate Worked Objective Rewrite card + 6 MCQ / 4 1-sentence OE parallel forms.',
        max_enrollments: 500,
      },
      {
        label: 'Multi-Turn Socratic Error Probing + Worked Objective Rewrite (20-min Fixed Clock)',
        delivery_mode: 'native_course',
        course_package_id: 'writing_los_v1',
        route_variant: 'socratic',
        internal_notes:
          'Study 3 Arm B (05-823 M4.1 Writing Learning Objectives): Up to 3 single-question Gemini 2.5 Flash Socratic turns before Worked Objective Rewrite card + 6 MCQ / 4 1-sentence OE parallel forms.',
        max_enrollments: 500,
      },
    ],
  })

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

  const earlyWorkedCond = conditions.find(c => c.route_variant === 'early_worked')
  const [screener] = await rows(
    getPool(),
    'SELECT id FROM background_check_questions WHERE study_id=?',
    [study.id]
  )
  const enrolledSlots: Array<{ uid: string; conditionId: string }> = []
  for (const [tempEmail, tempName] of [
    ['lo-slot-1@example.test', 'LO Demo Slot 1'],
    ['lo-slot-2@example.test', 'LO Demo Slot 2'],
  ] as const) {
    const uid = await ensureDemoAccount(tempEmail, tempName, 'student')
    await captureConsent({
      study_id: study.id,
      student_id: uid,
      student_email: tempEmail,
      consent_version: 13,
      affirmations: ['Yes', 'Yes', 'Yes'],
      pre_consent_snapshot: preConsentText(studyInfo),
      consent_text_snapshot: CONSENT_TEXT,
      irb_protocol_snapshot: 'STUDY2026_00000371',
    })
    const [res] = await enrollStudent({
      p_study_id: study.id,
      p_student_auth_id: uid,
      p_email: tempEmail,
      p_consent_version: 13,
      p_screener_answers: { [screener.id]: 'Yes' },
    })
    enrolledSlots.push({ uid, conditionId: String(res.condition_id) })
  }

  for (const slot of enrolledSlots) {
    const isEarlyWorked = slot.conditionId === String(earlyWorkedCond?.id)
    const finalEmail = isEarlyWorked
      ? 'lo-early-worked-learner@example.test'
      : 'lo-socratic-learner@example.test'
    const finalName = isEarlyWorked
      ? 'Demo LO Early-Worked Learner'
      : 'Demo LO Socratic Learner'
    await getPool().execute('UPDATE auth_user SET email=?, name=? WHERE id=?', [
      finalEmail,
      finalName,
      slot.uid,
    ])
    await getPool().execute('UPDATE students SET email=?, full_name=? WHERE id=?', [
      finalEmail,
      finalName,
      slot.uid,
    ])
    await getPool().execute(
      'UPDATE participants SET email=? WHERE study_id=? AND student_auth_id=?',
      [finalEmail, study.id, slot.uid]
    )
  }

  console.log(
    JSON.stringify(
      {
        ok: true,
        studyId: study.id,
        demoPassword: DEMO_PASSWORD,
        accounts: {
          researcher: 'researcher-preview@example.test',
          earlyWorkedLearner: 'lo-early-worked-learner@example.test',
          socraticLearner: 'lo-socratic-learner@example.test',
        },
      },
      null,
      2
    )
  )
}

main()
  .catch(err => {
    console.error(err)
    process.exitCode = 1
  })
  .finally(() => getPool().end())
