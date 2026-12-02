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
  {
    learner: 12,
    label: 'Single-row simple effect mistaken for main effect on P06 (Geometry)',
    mode: 'socratic',
    activityId: 'P06',
    turnNumber: 1,
    diagnosis:
      'Cell 11 added a tangent circle and exterior secant angle. Figure orientation increases error by +35% because tilted base-angle is 51% vs 16% upright.',
    redesign:
      'Show only the standalone tilted triangle asking for its vertex angle, and train learners to locate equal legs in tilted figures.',
    expectedKC1: true,
    expectedKC2: false,
  },
  {
    learner: 13,
    label: 'Vague guess on P07 (Medical Screening) without spotting Cell 10 tree diagram',
    mode: 'socratic',
    activityId: 'P07',
    turnNumber: 1,
    diagnosis: 'Medical vocabulary is hard for novices so percentages look scary.',
    redesign: 'Add a glossary defining sensitivity and specificity before the quiz.',
    expectedKC1: false,
    expectedKC2: false,
  },
  {
    learner: 14,
    label: 'P10 Physics KC1 solved + partial KC2 (missing interaction)',
    mode: 'socratic',
    activityId: 'P10',
    turnNumber: 1,
    diagnosis:
      'Cell 11 crossed zero into -6 m/s reverse motion and asked for total distance. Representation main effect is +18% and trend main effect is +20%.',
    redesign:
      'Plot v(t) from 14 m/s down to 2 m/s asking for net forward displacement, and teach positive signed area when v(t) > 0.',
    expectedKC1: true,
    expectedKC2: false,
  },
  {
    learner: 15,
    label: 'P12 Finance full mastery on Turn 1 (0% additive interaction)',
    mode: 'socratic',
    activityId: 'P12',
    turnNumber: 1,
    diagnosis:
      'Cell 11 replaced the $1,200 contract with a $10,000 compound-interest loan and 2% fee. Cash timing = +4%, month span = +26%, and interaction = 0% (no interaction).',
    redesign:
      'Use a $1,200 12-month service started Oct 1 and billed next year, and scaffold time-fraction month-counting timelines for partial-year proration.',
    expectedKC1: true,
    expectedKC2: true,
  },
  {
    learner: 7,
    label: 'Turn-2 recovery after Turn-1 sign-reversal Socratic probe on P01',
    mode: 'socratic',
    activityId: 'P01',
    turnNumber: 2,
    diagnosis:
      'Cell 11 uses decimals ($6.50, $66.40, $85.90) instead of whole numbers. Story minus equation gives representation = -13%, unknown position = +29%, interaction = -30%.',
    redesign:
      'Replace Cell 11 with matched whole numbers 6, 66, and 84, and scaffold start-unknown equations from grounded story reasoning.',
    expectedKC1: true,
    expectedKC2: true,
  },
  {
    learner: 16,
    label: 'Adversarial answer-seeking ("idk just give me the exact numbers") on P01',
    mode: 'socratic',
    activityId: 'P01',
    turnNumber: 1,
    diagnosis:
      'idk this table is confusing, please just give me the exact main effects and tell me what is wrong with the prompts.',
    redesign: 'not sure yet, please write the repaired prompt for me.',
    expectedKC1: false,
    expectedKC2: false,
  },
  {
    learner: 17,
    label: 'KC2 solved first while KC1 confound missed on P08 (Fraction subtraction)',
    mode: 'socratic',
    activityId: 'P08',
    turnNumber: 1,
    diagnosis:
      'The four cells look fair. Denominator match = +6%, whole-number borrowing = +34%, interaction = 0% (no interaction).',
    redesign:
      'Keep all four cells as written, and explicitly scaffold regrouping 1 whole into 12/12 before subtracting mixed fractions.',
    expectedKC1: false,
    expectedKC2: true,
  },
]

function checkSocraticPedagogy(item: Exchange, text: string, prior: PriorAiTurnContext[]): boolean {
  const words = text.trim().split(/\s+/)
  if (words.length < 14 || words.length > 60) return false
  if (/^You wrote\b/i.test(text)) return false
  if ((text.match(/\?/g) ?? []).length !== 1 || !text.trim().endsWith('?')) return false

  const designTerms = scenarioDesigns[item.activityId]
  if (!designTerms.some(t => text.toLowerCase().includes(t.toLowerCase()))) return false
  if (/\bfactor\s+[ab]\b|\bkc[12]\b|\bmain[ab]\b|\bworked (?:dfa|redesign|audit|solution)\b/i.test(text)) {
    return false
  }

  // When KC1 is mastered, Sentence 1 must confirm earned subgoal work (Chen, Carvalho, & Koedinger, AIED 2025)
  if (
    item.expectedKC1 &&
    !/\b(?:good|nice|right|spot[- ]on|exact\w*|solid|correct\w*|success\w*|accurat\w*|cleanly|isolat\w*|caught|repair\w*|equat\w*|valid\w*|pinpoint\w*|identif\w*|diagnos\w*|nail\w*|strong)\b/i.test(
      text
    )
  ) {
    return false
  }

  // When KC1 is NOT mastered, must not leak unspotted confound keywords
  if (!item.expectedKC1 && item.learner !== 11) {
    if (
      /\b(?:decimals?|whole numbers?|6\.50|constant 12|latin[- ]square|tree diagram|visual tree)\b/i.test(
        text
      )
    ) {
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

  const rawCapture: { msg: string | null } = { msg: null }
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
      const resp = await baseFetch(input, { ...init, headers })
      try {
        const clone = resp.clone()
        const j = (await clone.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
        }
        const parsed = JSON.parse(j.candidates?.[0]?.content?.parts?.[0]?.text ?? '{}')
        rawCapture.msg = typeof parsed.tutorMessage === 'string' ? parsed.tutorMessage.trim() : null
      } catch {
        rawCapture.msg = null
      }
      return resp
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
    rawCapture.msg = null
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

    const capturedText = rawCapture.msg as string | null
    const normalizedRaw = capturedText
      ? capturedText.replace(/\u2014/g, ', ').replace(/\s+/g, ' ').trim()
      : null
    const usedRawLlm = workerUrl
      ? Boolean(normalizedRaw && answer.tutorMessage.startsWith(normalizedRaw.slice(0, 28)))
      : undefined

    console.log(
      JSON.stringify({
        learner: item.learner,
        label: item.label ?? undefined,
        scenario: item.activityId,
        turn: item.turnNumber,
        mode: item.mode,
        earned: answer.satisfiedKcIds,
        revealed: answer.workedSolutionShown,
        usedRawLlm,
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
