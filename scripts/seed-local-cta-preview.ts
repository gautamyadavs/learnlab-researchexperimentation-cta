import { randomUUID } from 'node:crypto'
import { hashPassword } from 'better-auth/crypto'
import { getPool, insert, rows } from '../lib/mysql/pool'
import { migrate } from './mysql-migrate'
import { captureConsent, createStudy, enrollStudent } from '../lib/mysql/operations'
import { createServiceClient } from '../lib/database'
import { CONSENT_TEXT, preConsentText } from '../lib/irb'

const DEMO_PASSWORD = 'LearnLab-Preview-2026!'

async function ensureDemoAccount(email: string, name: string, accountType: 'student' | 'researcher') {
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
    await getPool().execute('UPDATE students SET email=?, full_name=? WHERE id=?', [email, name, id])
  }
  return id
}

async function main() {
  const url = new URL(process.env.MYSQL_URL || '')
  if (
    !['127.0.0.1', 'localhost'].includes(url.hostname) ||
    !['/learnlab_dev', '/learnlab_test_restore'].includes(url.pathname)
  ) {
    throw new Error('seed-local-cta-preview.ts only runs against localhost /learnlab_dev or /learnlab_test_restore.')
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
    "SELECT id FROM studies WHERE learning_topic='Theoretical Cognitive Task Analysis' LIMIT 1"
  )
  if (existingStudies.length > 0) {
    console.log(JSON.stringify({ ok: true, studyId: existingStudies[0].id, alreadySeeded: true }, null, 2))
    return
  }

  const studyInfo = {
    course_domain: '05-823 E-Learning Design Principles and Methods',
    learning_topic: 'Theoretical Cognitive Task Analysis',
    estimated_minutes: 60,
    session_count: 1,
    access_window: '1 month',
  }

  const study = await createStudy({
    p_researcher_id: researcherId,
    p_study: {
      ...studyInfo,
      target_per_condition: 50,
      variation_ids: [1, 2],
      learning_features: ['feedback', 'practice', 'examples'],
      enrollment_opens_at: null,
      enrollment_closes_at: null,
    },
    p_conditions: [
      {
        label: 'Passive Emphasis (Video Explanations + Optional Practice)',
        delivery_mode: 'native_course',
        course_package_id: 'theoretical_cta_v1',
        route_variant: 'passive_emphasis',
        internal_notes: 'Video-first path (Pre-Test -> What is CTA? -> P1 -> P2 -> P3 -> Post-Test) with Option 2B optional practice carousel below Continue.',
        max_enrollments: 50,
      },
      {
        label: 'Active Emphasis (Guided Practice + Optional Video Review)',
        delivery_mode: 'native_course',
        course_package_id: 'theoretical_cta_v1',
        route_variant: 'active_emphasis',
        internal_notes: 'Expanded inline guided-practice path (Pre-Test -> What is CTA? -> A1 -> A2 -> A3 -> Post-Test) with Option 2B optional video review below Continue.',
        max_enrollments: 50,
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

  const passiveCond = conditions.find(c => c.route_variant === 'passive_emphasis')
  const activeCond = conditions.find(c => c.route_variant === 'active_emphasis')
  const [screener] = await rows(getPool(), 'SELECT id FROM background_check_questions WHERE study_id=?', [study.id])
  const enrolledSlots: Array<{ uid: string; conditionId: string }> = []
  for (const [tempEmail, tempName] of [
    ['slot-1@example.test', 'Demo Slot 1'],
    ['slot-2@example.test', 'Demo Slot 2'],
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
    const isPassive = slot.conditionId === String(passiveCond?.id)
    const finalEmail = isPassive ? 'passive-learner@example.test' : 'active-learner@example.test'
    const finalName = isPassive ? 'Demo Passive Learner' : 'Demo Active Learner'
    await getPool().execute('UPDATE auth_user SET email=?, name=? WHERE id=?', [finalEmail, finalName, slot.uid])
    await getPool().execute('UPDATE students SET email=?, full_name=? WHERE id=?', [finalEmail, finalName, slot.uid])
    await getPool().execute('UPDATE participants SET email=? WHERE study_id=? AND student_auth_id=?', [
      finalEmail,
      study.id,
      slot.uid,
    ])
  }
  void activeCond

  console.log(
    JSON.stringify(
      {
        ok: true,
        studyId: study.id,
        demoPassword: DEMO_PASSWORD,
        accounts: {
          researcher: 'researcher-preview@example.test',
          passiveLearner: 'passive-learner@example.test',
          activeLearner: 'active-learner@example.test',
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
