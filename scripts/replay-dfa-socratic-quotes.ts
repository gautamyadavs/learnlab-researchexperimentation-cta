import assert from 'node:assert/strict'
import { isDeepStrictEqual } from 'node:util'
import cases from '../tests/fixtures/dfa-socratic-exchanges.json'
import { evaluateWithGeminiTutor, type AiTutorMode, type PriorAiTurnContext } from '../lib/courses/gemini-tutor'
import { getCoursePackage, type AiTutorActivitySpec } from '../lib/courses/registry'

type Exchange = typeof cases[number]

function control(activityId: string, learner: number, explanation: string): Exchange {
  const original = cases.find(item => item.learner === 1 && item.activityId === activityId && item.expectedKC1)
  assert.ok(original)
  return { ...original, learner, turnNumber: 1, diagnosis: original.diagnosis + ' ' + explanation, expectedKC2: true }
}

function checkHint(item: Exchange, text: string, prior: PriorAiTurnContext[]): boolean {
  const match = text.match(/^You wrote “([^”]+)”\. (.+\?)$/u)
  if (!match) return false
  const [, quote, question] = match
  const factor = item.activityId === 'P01' ? /representation/i : /operator count/i
  const topic = item.learner === 4 ? /wording/i : item.activityId === 'P02' ? /reading hint/i :
    item.turnNumber === 2 ? /start-unknown|result-unknown/i : /unknown position/i
  const prematureAnswer = /factor [ab]\b|whole numbers?|decimals?|replace|worked redesign|cell 11 should|34%|54%|26%|-30|-13|29 percentage|\(72|symbolic substitution/i
  return (item.diagnosis.includes(quote) || item.redesign.includes(quote)) &&
    (item.learner !== 4 || quote === 'long wording') &&
    text.split('?').length === 2 && factor.test(question) && topic.test(question) &&
    !prematureAnswer.test(question) && !prior.some(turn => turn.tutorMessage === text)
}

async function run() {
  const live = process.argv.includes('--live')
  if (live) assert.ok(process.env.GEMINI_API_KEY, 'The live replay needs the configured Gemini key')
  else delete process.env.GEMINI_API_KEY
  const course = getCoursePackage('dfa_ai01_v1')!
  const controls = [
    control('P01', 5, 'Story lowers error overall (A = -13); start-unknown raises it (B = +29); interaction = -30 points. This is the change from +2 to -28.'),
    control('P02', 6, 'Composition increases errors by 34 percentage points. Hints lower errors by 2 points. There is no interaction: the composition penalty is identical in both hint conditions.'),
  ]
  assert.equal(cases.length, 9)
  const history = new Map<string, PriorAiTurnContext[]>()
  let allPassed = true
  for (const item of [...cases, ...controls]) {
    const key = item.learner + '/' + item.activityId
    const prior = history.get(key) ?? []
    const answer = await evaluateWithGeminiTutor({
      activity: course.activities[item.activityId] as AiTutorActivitySpec,
      tutorMode: item.mode as AiTutorMode, turnNumber: item.turnNumber,
      learnerDiagnosis: item.diagnosis, learnerRedesign: item.redesign, priorTurns: prior,
    })
    const expectedWorked = item.mode === 'early_worked' || item.turnNumber === 3 || (item.expectedKC1 && item.expectedKC2)
    const expectedKCs = [item.expectedKC1 && 'KC1', item.expectedKC2 && 'KC2'].filter(Boolean)
    const passed = answer.promptVersion === 'ai01_dfa_gemini_v1.5' && answer.fallbackUsed === !live &&
      (!live || answer.modelId === 'gemini-2.5-flash') && isDeepStrictEqual(answer.satisfiedKcIds, expectedKCs) &&
      answer.allCriteriaMet === (item.expectedKC1 && item.expectedKC2) && answer.scenarioResolved === expectedWorked &&
      answer.workedSolutionShown === expectedWorked && (expectedWorked || checkHint(item, answer.tutorMessage, prior))
    console.log(JSON.stringify({
      learner: item.learner, scenario: item.activityId, turn: item.turnNumber, mode: item.mode,
      earned: answer.satisfiedKcIds, revealed: answer.workedSolutionShown, model: answer.modelId,
      fallback: answer.fallbackUsed, reply: answer.tutorMessage, promptVersion: answer.promptVersion, passed,
    }))
    if (!passed) allPassed = false
    prior.push({ turnNumber: item.turnNumber, learnerDiagnosis: item.diagnosis, learnerRedesign: item.redesign, tutorMessage: answer.tutorMessage })
    history.set(key, prior)
  }
  assert.ok(allPassed, 'Review the exchanges with passed=false')
}

run().catch(error => { console.error(error.message); process.exitCode = 1 })
