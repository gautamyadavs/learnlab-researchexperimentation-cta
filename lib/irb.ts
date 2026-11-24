import data from './irb-data.json'

export const IRB_PROTOCOL = data.protocol
export const IRB_PROTOCOL_VERSION = '1.2'
export const IRB_VERSION = data.version
// Approved November 2, 2026 form. Historical consent snapshots remain immutable.
export const CONSENT_REVISION = 13
export const CONSENT_TEXT = data.consentText
export const CONSENT_BLOCKS = data.consentBlocks
export const CONSENT_PDF_PATH = '/irb/LearnLab_Online_Informed_Consent_v1.3.pdf'
export const PARTICIPANT_LIMIT = 100_000
export const APPROVED_COURSES = [
  '05-823 E-Learning Design Principles and Methods',
  '05-738 Evidence-Based Educational Design',
  '05-840 Tools for Online Learning',
  '05-660 Interaction Design Fundamentals',
  'Learnvia Calculus I',
  'Learnvia Calculus II',
] as const
export const ACTIVE_MINUTES = [30, 60, 90, 120] as const
export const SESSION_COUNTS = [1, 2, 3] as const
export const ACCESS_WINDOWS = [
  '3 weeks',
  '1 month',
  '2 months',
  '3 months',
] as const
export const STUDY_PERSONNEL = [
  'Gautam Yadav',
  'Ken Koedinger',
  'Elizabeth McLaughlin',
  'Yue Wang',
] as const
export const VARIATIONS = data.variations
export const QUESTION_BANK = data.questions
export const CONSENT_AFFIRMATIONS = [
  'I am 18 years of age or older.',
  'I have read and understand the information above and have no further questions about my participation at this time.',
  'I agree to participate in this research and continue with the study activities.',
] as const
export type IrbStudyInfo = {
  course_domain: string
  learning_topic: string
  estimated_minutes: number
  session_count: number
  access_window: string
}
export type BankQuestion = (typeof QUESTION_BANK)[number]
export const COUNTRY_OPTIONS = data.countries

export function questionAllowedForPhase(bankId: unknown, phase: 'screening' | 'pre' | 'post') {
  if (typeof bankId !== 'number') return false
  if (phase === 'screening') return bankId >= 2 && bankId <= 7
  if (phase === 'pre') return bankId >= 4 && bankId <= 10
  return bankId >= 11 && bankId <= 41 && ![29, 30, 31, 32].includes(bankId)
}

export function validStudyDesign(value: { variation_ids?: unknown; learning_features?: unknown }) {
  return Array.isArray(value.variation_ids) && value.variation_ids.length > 0 &&
    value.variation_ids.every(id => VARIATIONS.some(v => v.id === id)) &&
    new Set(value.variation_ids).size === value.variation_ids.length &&
    Array.isArray(value.learning_features) && value.learning_features.every(v => ['feedback', 'practice', 'examples'].includes(v))
}

// Every first affirmative consent consumes one of the study's locked seats.
export function studySeatLimit(conditions: { max_enrollments?: number | null }[], target: number) {
  const caps = conditions.map(c => c.max_enrollments ?? target)
  if (caps.length < 2 || caps.some(n => !Number.isInteger(n) || n < 1) || caps.reduce((a,b) => a+b,0) > PARTICIPANT_LIMIT)
    throw new Error('Study seat caps must total between 2 and 100,000.')
  return caps.reduce((a,b) => a+b,0)
}

export function validateStudyInfo(value: unknown): value is IrbStudyInfo {
  if (!value || typeof value !== 'object') return false
  const v = value as IrbStudyInfo
  return (
    APPROVED_COURSES.some((c) => c === v.course_domain) &&
    typeof v.learning_topic === 'string' &&
    v.learning_topic.trim().length >= 2 &&
    v.learning_topic.length <= 160 &&
    !/[\[\]\n\r<>]/.test(v.learning_topic) &&
    ACTIVE_MINUTES.some((m) => m === v.estimated_minutes) &&
    SESSION_COUNTS.some((s) => s === v.session_count) &&
    ACCESS_WINDOWS.some((w) => w === v.access_window)
  )
}

export function preConsentText(info: IrbStudyInfo) {
  if (!validateStudyInfo(info))
    throw new Error('Select the approved study-information values.')
  return data.preConsentTemplate
    .replace(/\[specific learning topic[^\]]*\]/, info.learning_topic.trim())
    .replace('[30 minutes / 60 minutes / 90 minutes / 120 minutes]', `${info.estimated_minutes} minutes`)
    .replace('[1 / 2 / 3]', String(info.session_count))
    .replace('[3 weeks / 1 month / 2 months / 3 months]', info.access_window)
}

export function canonicalStudy(info: IrbStudyInfo) {
  return {
    course_domain: info.course_domain,
    estimated_minutes: info.estimated_minutes,
    session_count: info.session_count,
    access_window: info.access_window,
    learning_topic: info.learning_topic.trim(),
    title: `LearnLab Learning Study: ${info.learning_topic.trim()}`,
    description: preConsentText(info),
    consent_text: CONSENT_TEXT,
    consent_version: CONSENT_REVISION,
    irb_protocol: IRB_PROTOCOL,
    course_topics: [info.learning_topic.trim()],
    format: 'Online',
    difficulty: 'beginner',
    prerequisites:
      'Eligibility questions, when applicable, follow informed consent.',
    learning_outcomes: [],
    incentive_summary: 'Voluntary research · No compensation',
    eligibility_rules: {},
  }
}

export function canonicalQuestion(bankId: unknown, screening = false, phase?: 'pre' | 'post') {
  const entry = QUESTION_BANK.find((q) => q.id === bankId)
  if (!entry || entry.id === 1 || (screening && !entry.screening)) {
    throw new Error('Select an approved question-bank item for this use.')
  }
  // This platform assigns one version. Comparison items require verified completion of multiple versions.
  if (entry.multipleVersions)
    throw new Error(
      'Comparison items require participants to complete multiple versions; this study flow assigns one version.'
    )
  if (phase && !questionAllowedForPhase(bankId, phase))
    throw new Error('Select a question from the approved survey for this stage.')
  return {
    bank_id: entry.id,
    question_text: entry.text,
    question_type:
      entry.kind === 'text'
        ? ('short_text' as const)
        : ('multiple_choice' as const),
    options_json:
      entry.kind === 'text'
        ? null
        : {
            choices: entry.kind === 'country' ? COUNTRY_OPTIONS : entry.choices,
          },
  }
}

export function isCanonicalQuestion(question: { bank_id?: unknown; question_text?: unknown; question_type?: unknown; options_json?: unknown }, phase: 'screening' | 'pre' | 'post') {
  try {
    if (!questionAllowedForPhase(question.bank_id, phase)) return false
    const expected = canonicalQuestion(question.bank_id, phase === 'screening', phase === 'screening' ? undefined : phase)
    return question.question_text === expected.question_text && question.question_type === expected.question_type &&
      JSON.stringify(question.options_json) === JSON.stringify(expected.options_json)
  } catch { return false }
}

export function questionApplies(
  bankId: number | null | undefined,
  answers: Record<number, string>
) {
  const entry = QUESTION_BANK.find((q) => q.id === bankId)
  return !entry?.parentId || answers[entry.parentId] === 'Yes'
}

export function validBankResponse(
  bankId: number | null | undefined,
  value: string
) {
  const entry = QUESTION_BANK.find((q) => q.id === bankId)
  if (!entry || entry.multipleVersions) return false
  if (!value) return true // Requiredness is checked separately.
  if (entry.kind === 'text') return value.length <= 10000
  return (entry.kind === 'country' ? COUNTRY_OPTIONS : entry.choices).includes(
    value
  )
}

export function accessExpiresAt(enrolledAt: string, accessWindow: string) {
  const start = new Date(enrolledAt)
  if (
    !ACCESS_WINDOWS.some((w) => w === accessWindow) ||
    !Number.isFinite(start.getTime())
  )
    return null
  const end = new Date(start)
  if (accessWindow === '3 weeks') end.setUTCDate(end.getUTCDate() + 21)
  else {
    const day = end.getUTCDate()
    end.setUTCDate(1)
    end.setUTCMonth(end.getUTCMonth() + Number(accessWindow[0]))
    const lastDay = new Date(
      Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0)
    ).getUTCDate()
    end.setUTCDate(Math.min(day, lastDay))
  }
  return end.toISOString()
}
export function hasMaterialAccess(
  expiresAt: string | null | undefined,
  now = new Date()
) {
  return (
    !!expiresAt &&
    Number.isFinite(Date.parse(expiresAt)) &&
    now.getTime() < Date.parse(expiresAt)
  )
}
