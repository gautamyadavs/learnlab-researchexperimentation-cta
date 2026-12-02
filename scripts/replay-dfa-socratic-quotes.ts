import assert from 'node:assert/strict'
import { isDeepStrictEqual } from 'node:util'
import cases from '../tests/fixtures/dfa-socratic-exchanges.json'
import {
  AI_TUTOR_PROMPT_VERSION,
  evaluateWithGeminiTutor,
  type AiTutorMode,
  type PriorAiTurnContext,
} from '../lib/courses/gemini-tutor'
import { scenarioDesigns } from '../lib/courses/dfa-socratic-hint'
import { getCoursePackage, type AiTutorActivitySpec } from '../lib/courses/registry'

type Exchange = (typeof cases)[number] & { label?: string }

function control(activityId: string, learner: number, explanation: string, label: string): Exchange {
  const original = cases.find(item => item.learner === 1 && item.activityId === activityId && item.expectedKC1)
  assert.ok(original)
  return {
    ...original,
    learner,
    label,
    turnNumber: 1,
    diagnosis: original.diagnosis + ' ' + explanation,
    expectedKC2: true,
  }
}

const misconceptionCases: Exchange[] = [
  {
    learner: 7,
    label: 'Sign-reversal misconception on A (+13 instead of -13)',
    mode: 'socratic',
    activityId: 'P01',
    turnNumber: 1,
    diagnosis:
      'Cell 11 uses decimals ($6.50, $66.40, $85.90) instead of whole numbers. Main effect of A = +13%, B = +29%, interaction = -30%.',
    redesign:
      'Replace Cell 11 with matched whole numbers 6, 66, and 84, and scaffold start-unknown equations from grounded story reasoning.',
    expectedKC1: true,
    expectedKC2: false,
  },
  {
    learner: 8,
    label: 'Diagonal E11 - E00 subtraction misconception on P03',
    mode: 'socratic',
    activityId: 'P03',
    turnNumber: 1,
    diagnosis:
      'All 4 cells use the same Campus Coffee Shop dataset back-to-back. Cell 11 has 42% error versus 12% in Cell 00, a +30% jump proving strong interaction.',
    redesign:
      'Counterbalance 4 distinct story datasets across 4 forms using a Latin square, and train students to exclude categorical text columns.',
    expectedKC1: true,
    expectedKC2: false,
  },
  {
    learner: 9,
    label: 'False interaction claim on additive table P04',
    mode: 'socratic',
    activityId: 'P04',
    turnNumber: 1,
    diagnosis:
      'Cell 11 added an early-exit break rule. Loop stop rule increases error by 18 percentage points, loop depth increases error by 20 percentage points, and they strongly interact.',
    redesign:
      'Remove the early-exit rule so Cell 11 runs all 9 pairs, and practice tracing exclusive stop bounds inside nested loops.',
    expectedKC1: true,
    expectedKC2: false,
  },
  {
    learner: 10,
    label: 'KC1 + all 3 table numbers right, generic-drill mismatch on P05',
    mode: 'socratic',
    activityId: 'P05',
    turnNumber: 1,
    diagnosis:
      'Cell 11 added regional GROUP BY and $500 HAVING. A = +25%, B = +23%, Interaction = +42%.',
    redesign:
      'Remove GROUP BY and $500 threshold from Cell 11, and assign 20 basic INNER JOIN warm-up drills.',
    expectedKC1: true,
    expectedKC2: false,
  },
  {
    learner: 11,
    label: 'Confound diagnosed without concrete cell repair (kc1DiagnosisOnly) on P02',
    mode: 'socratic',
    activityId: 'P02',
    turnNumber: 1,
    diagnosis:
      'Cell 11 replaced variable m with $12 so students only do arithmetic instead of writing an expression.',
    redesign: 'Make the instructions clearer across all four cells.',
    expectedKC1: false,
    expectedKC2: false,
  },
]

function checkSocraticPedagogy(item: Exchange, text: string, prior: PriorAiTurnContext[]): boolean {
  const words = text.trim().split(/\s+/)
  if (words.length < 14 || words.length > 60) return false
  if (/^You wrote\b/i.test(text)) return false
  if ((text.match(/\?/g) ?? []).length !== 1 || !text.trim().endsWith('?')) return false

  const designTerms = scenarioDesigns[item.activityId]
  if (!designTerms.some(t => text.toLowerCase().includes(t.toLowerCase()))) return false
  if (/\bfactor\s+[ab]\b|\bworked redesign\b/i.test(text)) return false

  // When KC1 is mastered, Sentence 1 must confirm earned subgoal work (Chen, Carvalho, & Koedinger, AIED 2025)
  if (
    item.expectedKC1 &&
    !/\b(?:good|nice|right|spot[- ]on|exact|solid|correct|cleanly|isolated|caught|repaired|target)\b/i.test(
      text
    )
  ) {
    return false
  }

  // When KC1 is NOT mastered, must not leak unspotted confound keywords
  if (!item.expectedKC1 && item.learner !== 11) {
    if (/\b(?:decimals?|whole numbers?|6\.50|constant 12|latin[- ]square)\b/i.test(text)) {
      return false
    }
  }

  // Must not repeat an identical turn reply
  if (prior.some(turn => turn.tutorMessage === text)) return false
  return true
}

async function run() {
  const workerIdx = process.argv.indexOf('--worker')
  const workerUrl =
    workerIdx >= 0
      ? (process.argv[workerIdx + 1] && !process.argv[workerIdx + 1].startsWith('--')
          ? process.argv[workerIdx + 1]
          : 'https://dfa-ai01-tutor-proxy.orchhapalace-hotel.workers.dev')
      : ''
  const live = process.argv.includes('--live') || Boolean(workerUrl)

  if (workerUrl) {
    process.env.GEMINI_API_BASE_URL = workerUrl.replace(/\/+$/, '')
    process.env.GEMINI_API_KEY = 'edge-worker-managed'
    const baseFetch = globalThis.fetch.bind(globalThis)
    const { setGeminiFetchForTests } = await import('../lib/courses/gemini-tutor')
    setGeminiFetchForTests(async (input, init) => {
      const headers = new Headers(init?.headers)
      headers.delete('x-goog-api-key')
      headers.set('Origin', 'https://gautamyadavs.github.io')
      headers.set('X-DFA-Access-Code', process.env.DFA_THINK_ALOUD_PASSCODE || 'CMU-DFA-ThinkAloud-2026')
      return baseFetch(input, { ...init, headers })
    })
  } else if (live) {
    assert.ok(process.env.GEMINI_API_KEY, 'The live replay needs the configured Gemini key')
  } else {
    delete process.env.GEMINI_API_KEY
  }

  const course = getCoursePackage('dfa_ai01_v1')!
  const controls: Exchange[] = [
    control(
      'P01',
      5,
      'Story lowers error overall (A = -13); start-unknown raises it (B = +29); interaction = -30 points. This is the change from +2 to -28.',
      'Full mastery prose + parenthesized A/B on P01'
    ),
    control(
      'P02',
      6,
      'Composition increases errors by 34 percentage points. Hints lower errors by 2 points. There is no interaction: the composition penalty is identical in both hint conditions.',
      'Full mastery prose on P02'
    ),
  ]

  const allExchanges: Exchange[] = [...cases, ...controls, ...misconceptionCases]
  const history = new Map<string, PriorAiTurnContext[]>()
  let allPassed = true

  for (const item of allExchanges) {
    const key = item.learner + '/' + item.activityId
    const prior = history.get(key) ?? []
    const answer = await evaluateWithGeminiTutor({
      activity: course.activities[item.activityId] as AiTutorActivitySpec,
      tutorMode: item.mode as AiTutorMode,
      turnNumber: item.turnNumber,
      learnerDiagnosis: item.diagnosis,
      learnerRedesign: item.redesign,
      priorTurns: prior,
    })

    const expectedWorked =
      item.mode === 'early_worked' ||
      item.turnNumber === 3 ||
      (item.expectedKC1 && item.expectedKC2)
    const expectedKCs = [item.expectedKC1 && 'KC1', item.expectedKC2 && 'KC2'].filter(Boolean)

    const passed =
      answer.promptVersion === AI_TUTOR_PROMPT_VERSION &&
      answer.fallbackUsed === !live &&
      (!live || answer.modelId === 'gemini-2.5-flash') &&
      isDeepStrictEqual(answer.satisfiedKcIds, expectedKCs) &&
      answer.allCriteriaMet === (item.expectedKC1 && item.expectedKC2) &&
      answer.scenarioResolved === expectedWorked &&
      answer.workedSolutionShown === expectedWorked &&
      (expectedWorked || checkSocraticPedagogy(item, answer.tutorMessage, prior))

    console.log(
      JSON.stringify({
        learner: item.learner,
        label: item.label ?? undefined,
        scenario: item.activityId,
        turn: item.turnNumber,
        mode: item.mode,
        earned: answer.satisfiedKcIds,
        revealed: answer.workedSolutionShown,
        words: answer.tutorMessage.split(/\s+/).length,
        reply: answer.tutorMessage,
        passed,
      })
    )
    if (!passed) allPassed = false
    prior.push({
      turnNumber: item.turnNumber,
      learnerDiagnosis: item.diagnosis,
      learnerRedesign: item.redesign,
      tutorMessage: answer.tutorMessage,
    })
    history.set(key, prior)
  }
  assert.ok(allPassed, 'Review the exchanges with passed=false')
}

run().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
