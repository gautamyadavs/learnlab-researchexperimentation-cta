import assert from 'node:assert/strict'
import { getPool, rows } from '../../lib/mysql/pool'
import { createStudy } from '../../lib/mysql/operations'
import { STUDY_PERSONNEL } from '../../lib/irb'

async function main() {
  const url = new URL(process.env.MYSQL_URL || '')
  assert.ok(
    ['localhost', '127.0.0.1'].includes(url.hostname) &&
      ['/learnlab_research', '/learnlab_research_stage'].includes(url.pathname),
    'Run seed-production-lo-study only against HCII localhost learnlab_research or learnlab_research_stage.'
  )

  const pool = getPool()
  const ownerEmail = (process.env.LO_STUDY_OWNER_EMAIL || 'gyadav@andrew.cmu.edu').toLowerCase()
  const [owner] = await rows(
    pool,
    'SELECT id, email, approval_status, protocol_personnel_name FROM researchers WHERE LOWER(email)=? LIMIT 1',
    [ownerEmail]
  )
  if (
    !owner ||
    owner.approval_status !== 'approved' ||
    !STUDY_PERSONNEL.includes(owner.protocol_personnel_name)
  ) {
    throw new Error(
      `Approved protocol researcher ${ownerEmail} not found in researchers table. Sign up and approve the researcher account first.`
    )
  }

  const existing = await rows(
    pool,
    `SELECT s.id, s.status
       FROM studies s
       JOIN conditions c ON c.study_id = s.id
      WHERE c.delivery_mode = 'native_course' AND c.course_package_id = 'writing_los_v1'
      LIMIT 1`
  )
  if (existing.length > 0) {
    const studyId = String(existing[0].id)
    const approvedTeam = await rows(
      pool,
      "SELECT id, protocol_personnel_name FROM researchers WHERE approval_status='approved' AND protocol_personnel_name IS NOT NULL"
    )
    for (const member of approvedTeam) {
      if (STUDY_PERSONNEL.includes(member.protocol_personnel_name)) {
        await pool.query(
          'INSERT IGNORE INTO study_researchers (study_id, researcher_id, role) VALUES (?, ?, ?)',
          [studyId, member.id, String(member.id) === String(owner.id) ? 'owner' : 'member']
        )
      }
    }
    console.log(
      JSON.stringify({
        ok: true,
        alreadyExists: true,
        studyId,
        status: existing[0].status,
        totalSeats: 1000,
      })
    )
    return
  }

  const study = await createStudy({
    p_researcher_id: String(owner.id),
    p_study: {
      course_domain: '05-823 E-Learning Design Principles and Methods',
      learning_topic: "Writing Measurable Learning Objectives: KLI, Bloom's Taxonomy, and ABCD",
      estimated_minutes: 60,
      session_count: 1,
      access_window: '1 month',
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
          'Study 3 Arm A (05-823 M4.1 Writing Learning Objectives): Silent Pre-Test (Form_A: 6 MCQ + 4 1-sentence OE) -> 2 Core LO Rules & Worked Examples -> 20:00 latency-paused AI Objective Arena (1-turn Gemini 2.5 Flash error diagnosis + Worked Objective Rewrite) -> Post-Quiz (Forms B..F, 0/0.5/1.0 hybrid autograding, >=80% certificate).',
        max_enrollments: 500,
      },
      {
        label: 'Multi-Turn Socratic Error Probing + Worked Objective Rewrite (20-min Fixed Clock)',
        delivery_mode: 'native_course',
        course_package_id: 'writing_los_v1',
        route_variant: 'socratic',
        internal_notes:
          'Study 3 Arm B (05-823 M4.1 Writing Learning Objectives): Silent Pre-Test (Form_A: 6 MCQ + 4 1-sentence OE) -> 2 Core LO Rules & Worked Examples -> 20:00 latency-paused AI Objective Arena (up to 3 single-question Gemini 2.5 Flash Socratic turns before Worked Objective Rewrite) -> Post-Quiz (Forms B..F, 0/0.5/1.0 hybrid autograding, >=80% certificate).',
        max_enrollments: 500,
      },
    ],
  })

  const approvedTeam = await rows(
    pool,
    "SELECT id, protocol_personnel_name FROM researchers WHERE approval_status='approved' AND protocol_personnel_name IS NOT NULL"
  )
  for (const member of approvedTeam) {
    if (
      STUDY_PERSONNEL.includes(member.protocol_personnel_name) &&
      String(member.id) !== String(owner.id)
    ) {
      await pool.query(
        'INSERT IGNORE INTO study_researchers (study_id, researcher_id, role) VALUES (?, ?, ?)',
        [study.id, member.id, 'member']
      )
    }
  }

  console.log(
    JSON.stringify({
      ok: true,
      alreadyExists: false,
      studyId: study.id,
      status: study.status,
      totalSeats: 1000,
      note: 'Study 3 (writing_los_v1, 05-823 Module 4.1) created in draft mode with 500 seats per condition. Review and add post-survey items in the Researcher Dashboard before clicking Launch Study.',
    })
  )
}

main()
  .catch(err => {
    console.error(err)
    process.exitCode = 1
  })
  .finally(() => getPool().end())
