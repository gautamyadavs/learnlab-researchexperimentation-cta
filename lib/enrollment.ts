import { validBankResponse } from '@/lib/irb'
import {
  BackgroundCheckQuestion,
  CatalogBadge,
  Study,
  StudyStatus,
} from '@/lib/types'
export type ScreenerAnswer = {
  questionId: string
  responseValue: string
}

export function normalizeEmail(email: string) {
  return email.toLowerCase().trim()
}

export function canStudentViewStudy(status: StudyStatus, isEnrolled: boolean) {
  return status === 'active' || isEnrolled
}

export function splitDelimited(value: string) {
  return value
    .split('||')
    .map(item => item.trim())
    .filter(Boolean)
}

export function checkScreenerAnswer(response: string, expected: string, questionType: string) {
  if (!expected || questionType === 'short_text') return true

  if (questionType === 'multiple_choice') {
    return splitDelimited(expected).includes(response.trim())
  }

  if (questionType === 'checkbox') {
    const actual = new Set(splitDelimited(response))
    const required = new Set(splitDelimited(expected))
    if (actual.size !== required.size) return false
    for (const item of required) {
      if (!actual.has(item)) return false
    }
    return true
  }

  return response.trim() === expected.trim()
}

export function evaluateScreener(questions: BackgroundCheckQuestion[], answers: ScreenerAnswer[]) {
  const byQuestion = new Map(answers.map(answer => [answer.questionId, answer.responseValue]))

  for (const question of questions) {
    const response = byQuestion.get(question.id) ?? ''
    if (!validBankResponse(question.bank_id, response) || !response.trim()) {
      return { passed: false, reason: 'Please answer every required pre-study question.' }
    }
    if (
      question.correct_answer &&
      !checkScreenerAnswer(response, question.correct_answer, question.question_type)
    ) {
      return { passed: false, reason: 'Eligibility screener requirements were not met.' }
    }
  }

  return { passed: true, reason: 'Screener passed.' }
}

export function getStudyAvailability(
  study: Pick<Study, 'status' | 'enrollment_opens_at' | 'enrollment_closes_at'>,
  isFull: boolean,
  now = new Date()
): { badge: CatalogBadge; reason: string; canEnroll: boolean } {
  if (study.status === 'draft') {
    return { badge: 'Closed', reason: 'This course is not accepting learners yet.', canEnroll: false }
  }
  if (study.status === 'paused') {
    return { badge: 'Closed', reason: 'Enrollment is paused by the research team.', canEnroll: false }
  }
  if (study.status === 'closed') {
    return { badge: 'Closed', reason: 'Enrollment is closed.', canEnroll: false }
  }
  if (study.enrollment_opens_at && now < new Date(study.enrollment_opens_at)) {
    return { badge: 'Opens soon', reason: `Opens ${new Date(study.enrollment_opens_at).toLocaleString()}.`, canEnroll: false }
  }
  if (study.enrollment_closes_at && now > new Date(study.enrollment_closes_at)) {
    return { badge: 'Closed', reason: 'The enrollment window has ended.', canEnroll: false }
  }
  if (isFull) {
    return { badge: 'Full', reason: 'All available seats are currently filled.', canEnroll: false }
  }
  return { badge: 'Eligible', reason: 'Open for enrollment.', canEnroll: true }
}
