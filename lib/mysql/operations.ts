import { randomUUID } from 'node:crypto'
import { transaction, rows, insert, sqlValue, type Row, type Connection } from './pool'
import { accessExpiresAt, canonicalQuestion, canonicalStudy, CONSENT_REVISION, CONSENT_TEXT, IRB_PROTOCOL, PARTICIPANT_LIMIT, preConsentText, questionApplies, validBankResponse, validateStudyInfo, validStudyDesign, studySeatLimit, isCanonicalQuestion, QUESTION_BANK, STUDY_PERSONNEL } from '../irb'
import { isValidCourseCondition, normalizeCourseConditionFields } from '../oli-course'
import { researchCollectionEnabled } from '../deployment'

export class StudyError extends Error { code = 'P0001' }
function requireValue(value: unknown, message: string): void { if (!value) throw new StudyError(message) }
function open(study: Row) {
  return study.status === 'active' && study.materials_locked_at &&
    (!study.enrollment_opens_at || Date.parse(study.enrollment_opens_at) <= Date.now()) &&
    (!study.enrollment_closes_at || Date.parse(study.enrollment_closes_at) >= Date.now())
}
export async function captureConsent(input: Row, declined = false) {
  requireValue(researchCollectionEnabled(), 'Studies are not currently accepting research participation.')
  return transaction(async db => {
    // A permanent ledger and one locked counter cover every study, outcome and withdrawal.
    await rows(db, 'SELECT id FROM protocol_capacity WHERE id=1 FOR UPDATE')
    const [study] = await rows(db, 'SELECT * FROM studies WHERE id=? FOR UPDATE', [input.study_id])
    requireValue(study && open(study) && validateStudyInfo({...study}) && validStudyDesign(study), 'Enrollment is closed or study information requires review.')
    requireValue(study.consent_version === CONSENT_REVISION && input.consent_version === study.consent_version &&
      input.consent_text_snapshot === CONSENT_TEXT && study.consent_text === CONSENT_TEXT &&
      input.pre_consent_snapshot === preConsentText(study as import('../irb').IrbStudyInfo) && study.irb_protocol === IRB_PROTOCOL, 'Study information changed. Review it again before consent.')
    const affirmations = input.affirmations
    requireValue(Array.isArray(affirmations) && affirmations.length === 3 && affirmations.every(v => ['Yes','No',''].includes(v)) &&
      (declined ? affirmations.includes('No') : affirmations.every(v => v === 'Yes')), 'Three explicit consent affirmations are required.')
    if (declined) {
      // Stable decision fingerprint makes network retries idempotent, retaining differing decisions.
      const { createHash } = await import('node:crypto')
      const fingerprint = createHash('sha256').update(JSON.stringify([input.study_id,input.student_id,input.consent_version,affirmations,input.pre_consent_snapshot,input.consent_text_snapshot])).digest('hex')
      const [existing] = await rows(db, 'SELECT * FROM study_consent_declines WHERE decision_key=?', [fingerprint])
      if (existing) return existing
      const decision: Row = { ...input, id: randomUUID(), decision_key: fingerprint, decided_at: new Date().toISOString() }
      delete decision.irb_protocol_snapshot
      delete decision.student_email
      await insert(db, 'study_consent_declines', decision)
      return decision
    }
    const [existing] = await rows(db, 'SELECT * FROM study_consents WHERE study_id=? AND student_id=? AND consent_version=?', [input.study_id,input.student_id,input.consent_version])
    requireValue(!existing?.withdrawn_at, 'This consent has been withdrawn.')
    if (existing) return existing
    const [disqualified] = await rows(db, 'SELECT id FROM study_disqualifications WHERE study_id=? AND (student_id=? OR student_email=?)', [input.study_id,input.student_id,input.student_email])
    requireValue(!disqualified, 'This study is no longer available.')
    const [counted] = await rows(db, 'SELECT study_id FROM irb_consent_ledger WHERE study_id=? AND student_id=?', [input.study_id,input.student_id])
    if (!counted) {
      const conditions = await rows(db, 'SELECT max_enrollments FROM conditions WHERE study_id=?', [study.id])
      const [studyCount] = await rows(db, 'SELECT COUNT(*) n FROM irb_consent_ledger WHERE study_id=?', [study.id])
      requireValue(Number(studyCount.n) < studySeatLimit(conditions,study.target_per_condition), 'This study has reached its consented-participant seat limit.')
      const [capacity] = await rows(db, 'SELECT consented_count FROM protocol_capacity WHERE id=1')
      requireValue(capacity.consented_count < PARTICIPANT_LIMIT, 'The protocol-wide consented-participant limit has been reached.')
      await insert(db, 'irb_consent_ledger', { study_id: input.study_id, student_id: input.student_id, first_consented_at: new Date().toISOString() })
      await db.query('UPDATE protocol_capacity SET consented_count=consented_count+1 WHERE id=1')
    }
    const consent: Row = { ...input, id: randomUUID(), consented_at: new Date().toISOString(), withdrawn_at: null }
    await insert(db, 'study_consents', consent)
    return consent
  })
}

export async function enrollStudent(p: Row) {
  requireValue(researchCollectionEnabled(), 'Studies are not currently accepting research participation.')
  return transaction(async db => {
    const [s] = await rows(db, 'SELECT * FROM studies WHERE id=? FOR UPDATE', [p.p_study_id])
    const unavailable = (reason: string) => [{ participant_id: null, condition_id: null, already_enrolled: false, reason }]
    if (!s) return unavailable('not_found')
    const [existing] = await rows(db, 'SELECT * FROM participants WHERE study_id=? AND (student_auth_id=? OR email=?)', [s.id,p.p_student_auth_id,p.p_email])
    if (existing) return [{ participant_id: existing.id, condition_id: existing.condition_id, already_enrolled: true, reason: 'already_enrolled' }]
    if (!open(s)) return unavailable('closed')
    if (s.consent_version !== CONSENT_REVISION || s.consent_version !== p.p_consent_version || s.consent_text !== CONSENT_TEXT || !validateStudyInfo({...s}) || !validStudyDesign(s)) return unavailable('consent_version_mismatch')
    const [consent] = await rows(db, 'SELECT * FROM study_consents WHERE study_id=? AND student_id=? AND consent_version=? AND withdrawn_at IS NULL FOR UPDATE', [s.id,p.p_student_auth_id,p.p_consent_version])
    if (!consent || JSON.stringify(consent.affirmations) !== '["Yes","Yes","Yes"]') return unavailable('consent_required')
    if (consent.consent_text_snapshot !== CONSENT_TEXT || consent.pre_consent_snapshot !== preConsentText(s as import('../irb').IrbStudyInfo)) return unavailable('consent_version_mismatch')
    const [dq] = await rows(db, 'SELECT id FROM study_disqualifications WHERE study_id=? AND (student_id=? OR student_email=?)', [s.id,p.p_student_auth_id,p.p_email])
    if (dq) return unavailable('ineligible')
    const questions = await rows(db, 'SELECT * FROM background_check_questions WHERE study_id=?', [s.id])
    requireValue(questions.some(q => q.bank_id === 2 && q.correct_answer === 'Yes') && questions.every(q => isCanonicalQuestion(q,'screening')), 'Screening configuration requires review.')
    validateQuestions(questions,[],s.learning_features)
    const answers = p.p_screener_answers ?? {}
    requireValue(answers && typeof answers === 'object' && !Array.isArray(answers) && Object.keys(answers).every(id => questions.some(q => q.id === id)), 'Invalid pre-study responses.')
    requireValue(questions.every(q => typeof answers[q.id] === 'string' && answers[q.id].trim() && validBankResponse(q.bank_id, answers[q.id])), 'Please answer every pre-study question.')
    const attempt = { id: randomUUID(), study_id: s.id, student_id: p.p_student_auth_id, student_email: p.p_email, study_consent_id: consent.id, answers_json: answers }
    if (questions.some(q => q.correct_answer && !q.correct_answer.split('||').includes(answers[q.id]))) {
      await insert(db, 'study_disqualifications', { id: randomUUID(), study_id: s.id, student_id: p.p_student_auth_id, student_email: p.p_email })
      await insert(db, 'screening_attempts', { ...attempt, outcome: 'screened_out', reason: 'screener_mismatch' })
      return unavailable('ineligible')
    }
    const [condition] = await rows(db, `SELECT c.id, COUNT(p.id) AS enrolled FROM conditions c LEFT JOIN participants p ON p.condition_id=c.id
      WHERE c.study_id=? GROUP BY c.id,c.max_enrollments,c.display_order HAVING COUNT(p.id)<COALESCE(c.max_enrollments,?) ORDER BY enrolled,RAND() LIMIT 1`, [s.id,s.target_per_condition])
    if (!condition) return unavailable('full')
    const created = new Date().toISOString(), id = randomUUID()
    await insert(db, 'participants', { id, study_id: s.id, condition_id: condition.id, student_auth_id: p.p_student_auth_id, student_id: randomUUID(), email: p.p_email, consent_given_at: consent.consented_at, consent_version: consent.consent_version, created_at: created, access_expires_at: accessExpiresAt(created,s.access_window) })
    for (const q of questions) await insert(db, 'background_check_responses', { id: randomUUID(), participant_id: id, question_id: q.id, response_value: answers[q.id] })
    await insert(db, 'screening_attempts', { ...attempt, participant_id: id, outcome: 'passed', reason: 'enrolled' })
    return [{ participant_id: id, condition_id: condition.id, already_enrolled: false, reason: 'enrolled' }]
  })
}

export async function recordProgress(p: Row) {
  requireValue(researchCollectionEnabled(), 'Research activity is currently unavailable. Content access is retained.')
  return transaction(async db => {
    const [participant] = await rows(db, 'SELECT * FROM participants WHERE id=? FOR UPDATE', [p.p_participant_id])
    requireValue(participant && (participant.student_auth_id === p.p_student_auth_id || (!participant.student_auth_id && participant.email === p.p_email)), 'Enrollment not found.')
    requireValue(!participant.withdrawn_at && Date.parse(participant.access_expires_at) > Date.now(), 'Research activity is no longer available.')
    const [consent] = await rows(db, 'SELECT affirmations FROM study_consents WHERE study_id=? AND student_id=? AND consent_version=? AND withdrawn_at IS NULL', [participant.study_id,p.p_student_auth_id,participant.consent_version])
    requireValue(participant.consent_version === CONSENT_REVISION && consent && JSON.stringify(consent.affirmations) === '["Yes","Yes","Yes"]', 'Current informed consent is required for research activity. Content access is retained.')
    requireValue(['pre_survey','course_complete','post_survey'].includes(p.p_action), 'Invalid progress action.')
    const questions = await rows(db, 'SELECT * FROM survey_questions WHERE condition_id=?', [participant.condition_id])
    const [study] = await rows(db, 'SELECT * FROM studies WHERE id=?', [participant.study_id])
    const screeners = await rows(db, 'SELECT * FROM background_check_questions WHERE study_id=?', [participant.study_id])
    requireValue(study && study.consent_version === CONSENT_REVISION && study.consent_text === CONSENT_TEXT, 'Current study configuration is required.')
    validateQuestions(screeners,questions,study.learning_features)
    requireValue(p.p_action === 'pre_survey' || participant.completed_pre_survey || !questions.some(q => q.survey_type === 'pre'), 'Complete the pre-survey first.')
    requireValue(p.p_action !== 'post_survey' || participant.completed_course, 'Complete the learning activity first.')
    const flag = { pre_survey: 'completed_pre_survey', course_complete: 'completed_course', post_survey: 'completed_post_survey' }[p.p_action as string]!
    if (participant[flag]) return null
    if (p.p_action === 'course_complete') {
      const [assignedCondition] = await rows(db, 'SELECT delivery_mode FROM conditions WHERE id=?', [participant.condition_id])
      if (assignedCondition?.delivery_mode === 'native_course') {
        const [evaluatedCount] = await rows(db, "SELECT COUNT(*) AS n FROM course_quiz_attempts WHERE participant_id=? AND assessment_phase='post_test' AND status='evaluated'", [participant.id])
        requireValue(Number(evaluatedCount?.n ?? 0) >= 1, 'Submit your first completed Quiz attempt before finishing the course.')
      }
    } else {
      const phase = p.p_action === 'pre_survey' ? 'pre' : 'post', responses = p.p_responses
      const selected = questions.filter(q => q.survey_type === phase)
      requireValue(responses && typeof responses === 'object' && !Array.isArray(responses) && Object.keys(responses).every(id => selected.some(q => q.id === id)), 'Invalid survey question.')
      const bankAnswers = Object.fromEntries(selected.map(q => [q.bank_id,responses[q.id] ?? '']))
      for (const q of selected) {
        if (!questionApplies(q.bank_id, bankAnswers)) continue
        const value = responses[q.id] ?? ''
        requireValue(typeof value === 'string' && (!q.is_required || value.trim()) && validBankResponse(q.bank_id,value), 'Invalid or missing survey response.')
        if (Object.hasOwn(responses,q.id)) await insert(db, 'survey_responses', { id: randomUUID(), participant_id: participant.id, question_id: q.id, response_value: value })
      }
    }
    await db.query(`UPDATE participants SET ${flag}=TRUE WHERE id=?`, [participant.id])
    await insert(db, 'research_progress_events', { id: randomUUID(), participant_id: participant.id, action: p.p_action })
    if (p.p_action === 'post_survey' || p.p_action === 'course_complete') {
      const { ensureParticipantCertificateInTx } = await import('../certificates')
      await ensureParticipantCertificateInTx(db, String(participant.id))
    }
    return null
  })
}

export async function withdraw(studyId: string, studentId: string, actorId: string) {
  return transaction(async db => {
    await rows(db, 'SELECT id FROM studies WHERE id=? FOR UPDATE', [studyId])
    await rows(db, 'SELECT id FROM study_consents WHERE study_id=? AND student_id=? FOR UPDATE', [studyId,studentId])
    const [participant] = await rows(db, 'SELECT * FROM participants WHERE study_id=? AND student_auth_id=? FOR UPDATE', [studyId,studentId])
    const timestamp = participant?.withdrawn_at ?? (await rows(db, 'SELECT UTC_TIMESTAMP(6) AS now'))[0].now
    await db.query('UPDATE study_consents SET withdrawn_at=COALESCE(withdrawn_at,?) WHERE study_id=? AND student_id=?', [sqlValue('withdrawn_at',timestamp),studyId,studentId])
    await db.query('UPDATE participants SET withdrawn_at=COALESCE(withdrawn_at,?) WHERE study_id=? AND student_auth_id=?', [sqlValue('withdrawn_at',timestamp),studyId,studentId])
    await db.query('INSERT IGNORE INTO withdrawal_events (id,study_id,student_id,actor_id,withdrawn_at) VALUES (?,?,?,?,?)', [randomUUID(),studyId,studentId,actorId,sqlValue('withdrawn_at',timestamp)])
    return { withdrawn_at: timestamp }
  })
}

function validateQuestions(screeners: Row[], surveys: Row[], features: string[]) {
  requireValue(screeners.every(q => isCanonicalQuestion(q,'screening') &&
    (q.bank_id !== 3 || (!q.correct_answer && ['enrollment_administration','compliance'].includes(q.administration_purpose))) &&
    (!(q.bank_id >= 4 && q.bank_id <= 7) || q.correct_answer?.trim())) &&
    surveys.every(q => ['pre','post'].includes(q.survey_type) && isCanonicalQuestion(q,q.survey_type)), 'Question wording, options and timing must match the approved surveys.')
  requireValue(!surveys.some(q => q.survey_type === 'pre' && screeners.some(s => s.bank_id === q.bank_id)), 'A screening question cannot also be asked in the pre-learning survey.')
  for (const q of surveys) {
    const entry = QUESTION_BANK.find(e => e.id === q.bank_id)!
    requireValue(!entry.feature || features?.includes(entry.feature), 'This item requires the corresponding learning activity feature.')
    requireValue(!entry.parentId || surveys.some(parent => parent.bank_id === entry.parentId && parent.condition_id === q.condition_id && parent.survey_type === q.survey_type), 'A conditional follow-up requires its parent question.')
  }
}

export async function validateLaunch(db: Connection, study: Row) {
  requireValue(researchCollectionEnabled(), 'Study launch is currently disabled. Review the deployment and current consent wording before enabling research.')
  requireValue(study.consent_text === CONSENT_TEXT && study.consent_version === CONSENT_REVISION && validateStudyInfo({...study}) && validStudyDesign(study), 'Study information and Appendix B design require review.')
  const conditions = await rows(db,'SELECT * FROM conditions WHERE study_id=?',[study.id])
  const screeners = await rows(db,'SELECT * FROM background_check_questions WHERE study_id=?',[study.id])
  const surveys = await rows(db,'SELECT q.* FROM survey_questions q JOIN conditions c ON c.id=q.condition_id WHERE c.study_id=?',[study.id])
  const cap = studySeatLimit(conditions,study.target_per_condition)
  const [capacity] = await rows(db,'SELECT consented_count FROM protocol_capacity WHERE id=1')
  const [counted] = await rows(db,'SELECT COUNT(*) n FROM irb_consent_ledger WHERE study_id=?',[study.id])
  requireValue(cap - Number(counted.n) <= PARTICIPANT_LIMIT - Number(capacity.consented_count), 'The study seat cap exceeds remaining protocol capacity.')
  requireValue(conditions.every(c => c.internal_notes?.trim() && isValidCourseCondition(c)) &&
    screeners.some(q => q.bank_id === 2 && q.correct_answer === 'Yes'), 'Launch requires documented CMU OLI or LearnLab native course conditions and English comprehension screening.')
  validateQuestions(screeners,surveys,study.learning_features)
}
export async function createStudy(p: Row) {
  return transaction(async db => {
    const [r] = await rows(db, 'SELECT * FROM researchers WHERE id=? FOR UPDATE',[p.p_researcher_id])
    requireValue(r?.approval_status === 'approved' && STUDY_PERSONNEL.some(n => n === r.protocol_personnel_name), 'Researcher approval is required.')
    requireValue(validateStudyInfo({...p.p_study}) && validStudyDesign(p.p_study), 'Invalid study information or Appendix B design.')
    requireValue(Array.isArray(p.p_conditions) && p.p_conditions.length >= 2 && p.p_conditions.every((c: Row) => isValidCourseCondition(c)), 'Provide at least two valid CMU OLI or LearnLab native course conditions.')
    studySeatLimit(p.p_conditions,p.p_study.target_per_condition)
    requireValue(p.p_conditions.every((c: Row) => typeof c.label === 'string' && c.label.trim() && typeof c.internal_notes === 'string' && c.internal_notes.trim()), 'Document each instructional condition before launch.')
    const study: Row = { ...p.p_study, ...canonicalStudy(p.p_study), id: randomUUID(), status: 'draft', has_background_check: true }
    await insert(db,'studies',study)
    await insert(db,'study_researchers',{ study_id: study.id, researcher_id: r.id, role: 'owner' })
    for (const [index,c] of p.p_conditions.entries()) {
      const delivery = normalizeCourseConditionFields(c)
      await insert(db,'conditions',{ id:randomUUID(),study_id:study.id,label:c.label.trim(),course_url:delivery.course_url,delivery_mode:delivery.delivery_mode,course_package_id:delivery.course_package_id,route_variant:delivery.route_variant,internal_notes:c.internal_notes.trim(),max_enrollments:c.max_enrollments ?? study.target_per_condition,display_order:index })
    }
    await insert(db,'background_check_questions',{ id:randomUUID(),study_id:study.id,...canonicalQuestion(2,true),correct_answer:'Yes',order_index:0 })
    return study
  })
}

export async function takeRateLimit(p: Row) {
  return transaction(async db => {
    await db.query(`INSERT INTO api_rate_limits (bucket_key,request_count,window_ends_at) VALUES (?,1,DATE_ADD(UTC_TIMESTAMP(3),INTERVAL ? SECOND))
      ON DUPLICATE KEY UPDATE request_count=IF(window_ends_at<=UTC_TIMESTAMP(3),1,request_count+1),window_ends_at=IF(window_ends_at<=UTC_TIMESTAMP(3),DATE_ADD(UTC_TIMESTAMP(3),INTERVAL ? SECOND),window_ends_at)`, [p.p_bucket_key,p.p_window_seconds,p.p_window_seconds])
    const [row] = await rows(db,'SELECT request_count,window_ends_at AS reset_at FROM api_rate_limits WHERE bucket_key=?',[p.p_bucket_key])
    return [{ ...row, allowed: row.request_count <= p.p_limit }]
  })
}
