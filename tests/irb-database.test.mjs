import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { irb } from './helpers.mjs'

test('Historical v1.1 migration and enforcement in PostgreSQL', async t => {
  const db = new PGlite()
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create schema auth;
      create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb default '{}');
      create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      create function auth.jwt() returns jsonb language sql as $$ select '{}'::jsonb $$;
      create function auth.role() returns text language sql as $$ select current_user::text $$;`)
    const files = fs.readdirSync('supabase/migrations').filter(f => f.endsWith('.sql')).sort()
    for (const file of files) {
      // gen_random_uuid is built into PostgreSQL; PGlite does not ship pgcrypto.
      await db.exec(fs.readFileSync(`supabase/migrations/${file}`, 'utf8').replace('create extension if not exists "pgcrypto";', ''))
    }
    const researcher = '10000000-0000-4000-8000-000000000001'
    const student = '20000000-0000-4000-8000-000000000001'
    const student2 = '20000000-0000-4000-8000-000000000002'
    await db.query(`insert into auth.users(id,email,raw_user_meta_data) values($1,'gyadav@andrew.cmu.edu','{"account_type":"researcher"}'),($2,'learner@example.test','{}'),($3,'learner2@example.test','{}')`, [researcher, student, student2])
    await db.query(`update public.researchers set approval_status='approved',protocol_personnel_name='Gautam Yadav' where id=$1`, [researcher])
    const info = { course_domain: irb.APPROVED_COURSES[0], learning_topic: 'Cognitive task analysis', estimated_minutes: 60, session_count: 2, access_window: '1 month', variation_ids: [1], learning_features: ['feedback'], target_per_condition: 1 }
    const conditions = [{ label: 'A', course_url: 'https://example.test/a', internal_notes: 'No feedback', max_enrollments: 1 }, { label: 'B', course_url: 'https://example.test/b', internal_notes: 'Correctness feedback', max_enrollments: 1 }]
    const create = async (study = info, cs = conditions) => (await db.query('select public.create_irb_study($1,$2,$3) as study', [study, cs, researcher])).rows[0].study
    await t.test('creation is atomic and requires two documented conditions and approved enums', async () => {
      for (const patch of [{ course_domain: 'Other' }, { learning_topic: '[topic]' }, { estimated_minutes: 45 }, { session_count: 4 }, { access_window: '4 months' }, { variation_ids: [16] }]) await assert.rejects(create({ ...info, ...patch }), undefined, JSON.stringify(patch))
      await assert.rejects(create(info, conditions.slice(0, 1)), /At least two/)
      await assert.rejects(create(info, [{ ...conditions[0], internal_notes: '' }, conditions[1]]), /Document/)
      assert.equal((await db.query('select count(*)::int n from public.studies')).rows[0].n, 0)
    })
    await db.exec('set role service_role')
    const study = await create()
    await db.exec('reset role')
    const cid = (await db.query('select id from public.conditions where study_id=$1 order by display_order', [study.id])).rows[0].id
    const screener = (await db.query('select id from public.background_check_questions where study_id=$1', [study.id])).rows[0].id
    const insertSurvey = (id, text = 'Injected text', type = 'short_text', opts = null) => db.query(`insert into public.survey_questions(condition_id,survey_type,bank_id,question_text,question_type,options_json) values($1,'post',$2,$3,$4,$5) returning *`, [cid, id, text, type, opts])
    await t.test('stored wording/options are canonical and unsupported uses are rejected', async () => {
      const q = (await insertSurvey(11)).rows[0]
      assert.equal(q.question_text, irb.QUESTION_BANK[10].text)
      assert.deepEqual(q.options_json.choices, Array.from(irb.canonicalQuestion(11).options_json.choices))
      await assert.rejects(insertSurvey(999), /approved bank/)
      await assert.rejects(insertSurvey(29), /approved bank/)
      await assert.rejects(insertSurvey(34), /parent/)
      await insertSurvey(33); await insertSurvey(34)
      await assert.rejects(db.query('delete from public.survey_questions where condition_id=$1 and bank_id=33', [cid]), /follow-up/)
      await assert.rejects(insertSurvey(22), /feature/)
      await assert.rejects(db.query(`update public.background_check_questions set correct_answer='No' where id=$1`, [screener]), /requires Yes/)
    })
    const otherCid = (await db.query('select id from public.conditions where study_id=$1 and id<>$2', [study.id,cid])).rows[0].id
    for (const bank of [11,33,34]) await db.query("insert into public.survey_questions(condition_id,survey_type,bank_id,question_text,question_type) values($1,'post',$2,'','short_text')", [otherCid,bank])
    await db.query(`update public.studies set status='active' where id=$1`, [study.id])
    await t.test('launch locks design changes and direct researcher writes are revoked', async () => {
      await assert.rejects(insertSurvey(24), /locked/)
      await assert.rejects(db.query('delete from public.conditions where id=$1', [cid]), /locked/)
      await assert.rejects(db.query(`update public.studies set estimated_minutes=120 where id=$1`, [study.id]), /locked/)
      for (const table of ['studies', 'conditions', 'survey_questions', 'background_check_questions']) assert.equal((await db.query(`select has_table_privilege('authenticated',$1,'UPDATE') as allowed`, [`public.${table}`])).rows[0].allowed, false)
    })
    const consent = (studentId = student, affirmations = ['Yes','Yes','Yes'], snapshot = study.description) => db.query(`insert into public.study_consents(study_id,student_id,student_email,consent_version,consent_text_snapshot,irb_protocol_snapshot,affirmations,pre_consent_snapshot) values($1,$2,'learner@example.test',11,$3,$4,$5,$6) returning *`, [study.id, studentId, study.consent_text, irb.IRB_PROTOCOL, affirmations, snapshot])
    const enroll = async (studentId = student, answers = { [screener]: 'Yes' }, email = studentId === student ? 'learner@example.test' : 'learner2@example.test') => {
      await db.exec('set role service_role')
      try { return await db.query('select * from public.enroll_student($1,$2,$3,11,$4)', [study.id, studentId, email, answers]) }
      finally { await db.exec('reset role') }
    }
    await t.test('consent precedes screening/enrollment and snapshots cannot be forged', async () => {
      assert.equal((await enroll()).rows[0].reason, 'consent_required')
      await assert.rejects(consent(student, ['Yes','No','Yes']), /three explicit Yes/)
      await assert.rejects(consent(student, ['Yes','Yes','Yes'], 'Stale information'), /Current study information/)
      await consent()
      for (const answers of [{}, { [screener]: 'No' }]) {
        await db.exec('begin')
        assert.equal((await enroll(student, answers)).rows[0].reason, 'ineligible')
        assert.equal((await db.query("select count(*)::int n from public.screening_attempts where outcome='screened_out'")).rows[0].n, 1)
        const original = (await db.query('select id,answers_json from public.screening_attempts')).rows[0]
        assert.equal((await enroll()).rows[0].reason, 'ineligible')
        assert.equal((await enroll(student, { [screener]: 'Yes' }, 'changed@example.test')).rows[0].reason, 'ineligible')
        await consent(student2)
        assert.equal((await enroll(student2, { [screener]: 'Yes' }, '  LEARNER@EXAMPLE.TEST ')).rows[0].reason, 'ineligible')
        const attempts = (await db.query('select id,answers_json from public.screening_attempts')).rows
        assert.equal(attempts.length,1)
        assert.deepEqual(attempts[0],original)
        assert.equal((await db.query('select count(*)::int n from public.participants')).rows[0].n,0)
        for (const action of ['INSERT','UPDATE','DELETE']) assert.equal((await db.query("select has_table_privilege('authenticated','public.study_disqualifications',$1) allowed",[action])).rows[0].allowed,false)
        await db.exec('rollback')
      }
      await db.exec(`create function public.fail_test_response() returns trigger language plpgsql as $$begin raise exception 'forced response failure'; end$$;
        create trigger fail_test_response before insert on public.background_check_responses for each row execute function public.fail_test_response()`)
      await assert.rejects(enroll(), /forced response failure/)
      assert.equal((await db.query('select count(*)::int n from public.participants')).rows[0].n, 0)
      assert.equal((await db.query('select count(*)::int n from public.screening_attempts')).rows[0].n, 0)
      await db.exec('drop trigger fail_test_response on public.background_check_responses; drop function public.fail_test_response()')
      const participant = (await enroll()).rows[0]
      assert.ok(participant.participant_id)
      assert.equal((await db.query('select count(*)::int n from public.background_check_responses')).rows[0].n, 1)
      assert.equal((await db.query("select count(*)::int n from public.screening_attempts where outcome='passed'")).rows[0].n, 1)
      await enroll()
      assert.equal((await db.query('select count(*)::int n from public.screening_attempts')).rows[0].n, 1)
      const row = (await db.query('select * from public.participants where id=$1', [participant.participant_id])).rows[0]
      assert.equal(row.access_expires_at.toISOString(), irb.accessExpiresAt(row.created_at.toISOString(), '1 month'))
      assert.equal((await db.query('select count(*)::int n from public.demographic_responses')).rows[0].n, 0)
      await assert.rejects(db.query(`update public.study_consents set consented_at=now()+interval '1 day' where student_id=$1`, [student]), /immutable/)
      await assert.rejects(db.query(`update public.participants set access_expires_at=now()+interval '1 year' where id=$1`, [participant.participant_id]), /immutable/)
    })
    await t.test('balanced allocation, idempotency, atomic survey storage and conditional answers', async () => {
      const first = (await db.query('select * from public.participants where student_auth_id=$1',[student])).rows[0]
      const progress = async (p, studentId, action, responses={}) => {
        await db.exec('set role service_role')
        try { return await db.query('select public.record_student_progress($1,$2,$3,$4,$5)',[p.id,studentId,studentId===student?'learner@example.test':'learner2@example.test',action,responses]) }
        finally { await db.exec('reset role') }
      }
      const questions = (await db.query('select id,bank_id from public.survey_questions where condition_id=$1',[first.condition_id])).rows
      const answer = values => Object.fromEntries(questions.filter(q=>Object.hasOwn(values,q.bank_id)).map(q=>[q.id,values[q.bank_id]]))
      await assert.rejects(progress(first,student,'post_survey',{}), /learning activity first/)
      await progress(first,student,'course_complete')
      await assert.rejects(progress(first,student,'post_survey',answer({11:'Agree',33:'Yes'})), /required question/)
      assert.equal((await db.query('select count(*)::int n from public.survey_responses')).rows[0].n,0)
      await db.exec(`create function public.fail_test_flag() returns trigger language plpgsql as $$begin if new.completed_post_survey then raise exception 'forced completion failure'; end if; return new; end$$;
        create trigger fail_test_flag before update on public.participants for each row execute function public.fail_test_flag()`)
      await assert.rejects(progress(first,student,'post_survey',answer({11:'Agree',33:'Yes',34:'Synthetic: "slow", then recovered.\nSecond line.'})), /forced completion failure/)
      assert.equal((await db.query('select count(*)::int n from public.survey_responses')).rows[0].n,0)
      assert.equal((await db.query('select completed_post_survey from public.participants where id=$1',[first.id])).rows[0].completed_post_survey,false)
      await db.exec('drop trigger fail_test_flag on public.participants; drop function public.fail_test_flag()')
      await progress(first,student,'post_survey',answer({11:'Agree',33:'Yes',34:'Synthetic: "slow", then recovered.\nSecond line.'}))
      await progress(first,student,'post_survey',answer({11:'Disagree',33:'No'}))
      assert.equal((await db.query('select response_value from public.survey_responses where question_id=$1',[questions.find(q=>q.bank_id===11).id])).rows[0].response_value,'Agree')
      await db.exec('begin')
      await consent(student2)
      const second = (await enroll(student2)).rows[0]
      assert.notEqual(second.condition_id,first.condition_id)
      assert.equal((await db.query('select count(*)::int n from public.participants')).rows[0].n,2)
      const q2 = (await db.query('select id,bank_id from public.survey_questions where condition_id=$1',[second.condition_id])).rows
      const p2 = {id:second.participant_id}
      await progress(p2,student2,'course_complete')
      await progress(p2,student2,'post_survey',Object.fromEntries(q2.map(q=>[q.id, q.bank_id===11?'Disagree':q.bank_id===33?'No':'Hidden stale text'])))
      const count = (await db.query('select count(*)::int n from public.survey_responses where participant_id=$1',[p2.id])).rows[0].n
      assert.equal(count,2)
      await db.exec('rollback')
    })
    await t.test('withdrawals cannot reset consent or reduce protocol participant counts', async () => {
      await db.query('update public.study_consents set withdrawn_at=now() where student_id=$1', [student])
      await assert.rejects(db.query('update public.study_consents set withdrawn_at=null where student_id=$1', [student]), /cannot be reset/)
      assert.equal((await db.query('select count(*)::int n from private.irb_consent_ledger')).rows[0].n, 1)
    })
    await t.test('100000-person ceiling counts consented screen-outs and withdrawals', async () => {
      await db.exec(`insert into private.irb_consent_ledger select gen_random_uuid(),gen_random_uuid(),now() from generate_series(1,99999)`)
      await assert.rejects(consent(student2), /protocol-wide/)
      assert.equal((await db.query('select count(*)::int n from private.irb_consent_ledger')).rows[0].n, 100000)
    })
  } finally { await db.close() }
})
