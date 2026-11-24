import { questionApplies } from './irb'

type SurveyItem = { id: string; bank_id?: number | null }

// A page may retain answers from an earlier phase. Only submit the current
// survey's questions, and omit follow-ups whose parent answer is no longer Yes.
export function responsesForSurvey(questions: SurveyItem[], answers: Record<string, string>) {
  const bankAnswers = Object.fromEntries(questions.map(q => [q.bank_id, answers[q.id] ?? '']))
  return questions
    .filter(q => Object.hasOwn(answers, q.id) && questionApplies(q.bank_id, bankAnswers))
    .map(q => ({ questionId: q.id, responseValue: answers[q.id] }))
}
