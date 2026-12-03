import type { Row } from '@/lib/mysql/pool'
import type { DatabaseClient } from '@/lib/database'

export type StudyRecords = {
  study: { id: string; title: string; status: string }
  conditions: { id: string; label: string }[]
  participants: { id: string; student_id: string; student_auth_id: string; email: string; condition_id: string; created_at: string; completed_pre_survey: boolean; completed_course: boolean; completed_post_survey: boolean; access_expires_at: string; withdrawn_at: string | null }[]
  consents: { id: string; student_id: string; student_email: string; consent_version: number; consented_at: string; affirmations: string[]; pre_consent_snapshot: string; consent_text_snapshot: string; irb_protocol_snapshot: string; withdrawn_at: string | null }[]
  declines: { id: string; student_id: string; consent_version: number; affirmations: string[]; decided_at: string; pre_consent_snapshot: string; consent_text_snapshot: string }[]
  screeningAttempts: { id: string; student_id: string; participant_id: string | null; study_consent_id: string; outcome: string; reason: string; answers_json: Record<string,string>; created_at: string }[]
  screenerQuestions: { id: string; bank_id: number; question_text: string; order_index: number }[]
  surveyQuestions: { id: string; condition_id: string; bank_id: number; survey_type: string; question_text: string; order_index: number }[]
  screeningResponses: { participant_id: string; question_id: string; response_value: string; created_at: string }[]
  surveyResponses: { participant_id: string; question_id: string; response_value: string; created_at: string }[]
  certificates?: { participant_id: string; student_id: string; certificate_code: string; qualifying_score_pct: number; issued_at: string }[]
}

// Page every export query so a larger
// study cannot silently produce a partial research dataset.
export async function allRows<T>(query: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>) {
  const rows: T[] = []
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await query(offset, offset + 999)
    if (error) throw new Error(error.message)
    rows.push(...(data ?? []))
    if ((data?.length ?? 0) < 1000) return rows
  }
}

export async function loadStudyRecords(db: DatabaseClient, study: StudyRecords['study']): Promise<StudyRecords> {
  const id = study.id
  const conditions = await allRows((from, to) => db.from('conditions').select('id,label').eq('study_id', id).order('id').range(from, to))
  const [participants, consents, declines, screeningAttempts, screenerQuestions, surveyQuestions, screeningResponses, surveyResponses, certificates] = await Promise.all([
    allRows((from, to) => db.from('participants').select('id,student_id,student_auth_id,email,condition_id,created_at,completed_pre_survey,completed_course,completed_post_survey,access_expires_at,withdrawn_at').eq('study_id', id).order('id').range(from, to)),
    allRows((from, to) => db.from('study_consents').select('id,student_id,student_email,consent_version,consented_at,affirmations,pre_consent_snapshot,consent_text_snapshot,irb_protocol_snapshot,withdrawn_at').eq('study_id', id).order('id').range(from, to)),
    allRows((from, to) => db.from('study_consent_declines').select('id,student_id,consent_version,affirmations,decided_at,pre_consent_snapshot,consent_text_snapshot').eq('study_id', id).order('id').range(from, to)),
    allRows((from, to) => db.from('screening_attempts').select('id,student_id,participant_id,study_consent_id,outcome,reason,answers_json,created_at').eq('study_id', id).order('id').range(from, to)),
    allRows((from, to) => db.from('background_check_questions').select('id,bank_id,question_text,order_index').eq('study_id', id).order('id').range(from, to)),
    allRows((from, to) => db.from('survey_questions').select('id,condition_id,bank_id,survey_type,question_text,order_index,conditions!inner(study_id)').eq('conditions.study_id', id).order('id').range(from, to)),
    allRows((from, to) => db.from('research_background_check_responses').select('id,participant_id,question_id,response_value,created_at,participants!inner(study_id)').eq('participants.study_id', id).order('id').range(from, to)),
    allRows((from, to) => db.from('research_survey_responses').select('id,participant_id,question_id,response_value,created_at,participants!inner(study_id)').eq('participants.study_id', id).order('id').range(from, to)),
    allRows((from, to) => db.from('course_certificates').select('id,participant_id,student_id,certificate_code,qualifying_score_pct,issued_at').eq('study_id', id).order('id').range(from, to)),
  ])
  const withdrawals = new Map(participants.filter(p => p.withdrawn_at).map(p => [p.id,p.withdrawn_at]))
  const beforeWithdrawal = (r: Row) => !withdrawals.get(r.participant_id) || r.created_at < withdrawals.get(r.participant_id)!
  const certBeforeWithdrawal = (c: Row) => !withdrawals.get(c.participant_id) || c.issued_at < withdrawals.get(c.participant_id)!
  participants.sort((a,b) => b.created_at.localeCompare(a.created_at) || a.id.localeCompare(b.id))
  screenerQuestions.sort((a,b) => a.order_index - b.order_index)
  surveyQuestions.sort((a,b) => (a.survey_type === 'pre' ? 0 : 1) - (b.survey_type === 'pre' ? 0 : 1) || a.order_index - b.order_index || a.id.localeCompare(b.id))
  return { study, conditions, participants, consents, declines, screeningAttempts, screenerQuestions, surveyQuestions, screeningResponses: screeningResponses.filter(beforeWithdrawal), surveyResponses: surveyResponses.filter(beforeWithdrawal), certificates: certificates.filter(certBeforeWithdrawal) } as StudyRecords
}

function cell(value: unknown) {
  let text = String(value ?? '')
  // Preserve exact values in JSON; prevent spreadsheet formula execution in CSV.
  if (/^[\s]*[=+@-]/.test(text)) text = `'${text}`
  return `"${text.replaceAll('"', '""')}"`
}

export function recordsCsv(records: StudyRecords) {
  const certs = records.certificates ?? []
  const questions = [
    ...records.screenerQuestions.map(q => ({ ...q, phase: 'eligibility' })),
    ...records.surveyQuestions.map(q => ({ ...q, phase: q.survey_type })),
  ]
  const columns = [...new Map(questions.map(q => [`${q.phase}_bank_${q.bank_id}`, q])).entries()].sort(([,a], [,b]) => ['eligibility','pre','post'].indexOf(a.phase) - ['eligibility','pre','post'].indexOf(b.phase) || a.bank_id - b.bank_id)
  const header = ['student_id','participant_id','email','condition_id','condition','outcome','enrolled_at','consent_version','consented_at','age_affirmation','understanding_affirmation','participation_affirmation','declined_at','withdrawn_at','pre_survey_done','course_done_self_reported','post_survey_done','certificate_earned','certificate_code','certificate_score_pct','certificate_issued_at','pre_consent_snapshot','consent_text_snapshot',...columns.map(([key,q]) => `${key}: ${q.question_text}`)]
  const students = new Set([...records.consents.map(c => c.student_id), ...records.declines.map(c => c.student_id), ...records.participants.map(p => p.student_auth_id)])
  const rows = [...students].map(id => {
    const p = records.participants.find(p => p.student_auth_id === id)
    const cert = p ? certs.find(c => c.participant_id === p.id) : undefined
    const consent = records.consents.find(c => c.student_id === id)
    const decline = records.declines.filter(c => c.student_id === id).sort((a,b) => b.decided_at.localeCompare(a.decided_at))[0]
    const attempt = records.screeningAttempts.filter(a => a.student_id === id).sort((a,b) => b.created_at.localeCompare(a.created_at))[0]
    const affirmations = consent?.affirmations ?? decline?.affirmations ?? []
    const outcome = p ? 'enrolled' : attempt?.outcome ?? (consent ? 'consented_not_enrolled' : 'declined')
    return [p?.student_id ?? id,p?.id,p?.email ?? consent?.student_email,p?.condition_id,records.conditions.find(c => c.id === p?.condition_id)?.label,outcome,p?.created_at,consent?.consent_version ?? decline?.consent_version,consent?.consented_at,...[0,1,2].map(i => affirmations[i]),decline?.decided_at,consent?.withdrawn_at,p?.completed_pre_survey,p?.completed_course,p?.completed_post_survey,Boolean(cert),cert?.certificate_code ?? '',cert?.qualifying_score_pct ?? '',cert?.issued_at ?? '',consent?.pre_consent_snapshot ?? decline?.pre_consent_snapshot,consent?.consent_text_snapshot ?? decline?.consent_text_snapshot,
      ...columns.map(([key]) => {
        const matches = questions.filter(q => `${q.phase}_bank_${q.bank_id}` === key)
        if (key.startsWith('eligibility_')) {
          const saved = records.screeningResponses.find(r => r.participant_id === p?.id && matches.some(q => q.id === r.question_id))
          if (saved) return saved.response_value
          const q = matches.find(q => attempt && Object.hasOwn(attempt.answers_json, q.id))
          return q ? attempt?.answers_json[q.id] : ''
        }
        return records.surveyResponses.find(r => r.participant_id === p?.id && matches.some(q => q.id === r.question_id))?.response_value ?? ''
      }),
    ].map(cell).join(',')
  })
  return [header.map(cell).join(','), ...rows].join('\r\n')
}
