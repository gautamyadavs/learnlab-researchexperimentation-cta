import assert from 'node:assert/strict'
import { getPool, rows } from '../../lib/mysql/pool'
import { createStudy } from '../../lib/mysql/operations'
import { STUDY_PERSONNEL } from '../../lib/irb'

async function main() {
  const url = new URL(process.env.MYSQL_URL || '')
  assert.ok(
    ['localhost', '127.0.0.1'].includes(url.hostname) &&
      ['/learnlab_research', '/learnlab_research_stage'].includes(url.pathname),
    'Run seed-production-cta-study only against HCII localhost learnlab_research or learnlab_research_stage.'
  )

  const pool = getPool()
  const ownerEmail = (process.env.CTA_STUDY_OWNER_EMAIL || 'gyadav@andrew.cmu.edu').toLowerCase()
  const [owner] = await rows(
    pool,
    "SELECT id, email, approval_status, protocol_personnel_name FROM researchers WHERE LOWER(email)=? LIMIT 1",
    [ownerEmail]
  )
  if (!owner || owner.approval_status !== 'approved' || !STUDY_PERSONNEL.includes(owner.protocol_personnel_name)) {
    throw new Error(
      `Approved protocol researcher ${ownerEmail} not found in researchers table. Sign up and approve the researcher account first.`
    )
  }

  const existing = await rows(
    pool,
    `SELECT s.id, s.status
       FROM studies s
       JOIN conditions c ON c.study_id = s.id
      WHERE c.delivery_mode = 'native_course' AND c.course_package_id = 'theoretical_cta_v1'
      LIMIT 1`
  )
  if (existing.length > 0) {
    const studyId = String(existing[0].id)
    if (existing[0].status === 'draft') {
      await pool.query(
        'UPDATE studies SET target_per_condition = GREATEST(target_per_condition, 500) WHERE id = ?',
        [studyId]
      )
      await pool.query(
        "UPDATE conditions SET max_enrollments = 500 WHERE study_id = ? AND delivery_mode = 'native_course' AND (max_enrollments IS NULL OR max_enrollments < 500)",
        [studyId]
      )
    }
    // Ensure all currently approved protocol personnel have study_researchers visibility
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
      learning_topic: 'Theoretical Cognitive Task Analysis',
      estimated_minutes: 60,
      session_count: 1,
      access_window: '1 month',
      target_per_condition: 500,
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
        internal_notes:
          'Video-first path (Welcome -> Pre-Test Form_A -> What is CTA? -> P1 -> P2 -> P3 -> Quiz Forms B..F) with Option 2B 1-at-a-time optional practice carousel below Continue.',
        max_enrollments: 500,
      },
      {
        label: 'Active Emphasis (Guided Practice + Optional Video Review)',
        delivery_mode: 'native_course',
        course_package_id: 'theoretical_cta_v1',
        route_variant: 'active_emphasis',
        internal_notes:
          'Expanded inline guided-practice path (Welcome -> Pre-Test Form_A -> What is CTA? -> A1 -> A2 -> A3 -> Quiz Forms B..F) with Option 2B optional video review below Continue.',
        max_enrollments: 500,
      },
    ],
  })

  // Grant study_researchers membership to all approved protocol researchers (e.g., Ken Koedinger)
  const approvedTeam = await rows(
    pool,
    "SELECT id, protocol_personnel_name FROM researchers WHERE approval_status='approved' AND protocol_personnel_name IS NOT NULL"
  )
  for (const member of approvedTeam) {
    if (STUDY_PERSONNEL.includes(member.protocol_personnel_name) && String(member.id) !== String(owner.id)) {
      await pool.query(
        'INSERT IGNORE INTO study_researchers (study_id, researcher_id, role) VALUES (?, ?, ?)',
        [study.id, member.id, 'member']
      )
    }
  }

  console.log(
    JSON.stringify({
      ok: true,
      created: true,
      studyId: study.id,
      status: 'draft',
      note: 'Created in draft mode with approved English screener (Bank ID 2) so PI/researchers can optionally select Pre/Post Survey items on /researchexperimentation/dashboard before clicking Launch.',
    })
  )
}

main()
  .catch(err => {
    console.error(err instanceof Error ? err.message : err)
    process.exitCode = 1
  })
  .finally(() => getPool().end())
