import type { AiTutorActivitySpec, AiTutorRubricCriterion } from './registry'
import {
  scenarioDesigns,
  socraticHint,
  validateGeneratedSocraticTurn,
} from './dfa-socratic-hint'
import {
  diagnoseDfaSubmission,
  effectTargets,
  matchesInstruction,
  missingEffects,
  parseScenarioCells,
  type EffectEvidence,
} from './dfa-tutor-rubric'
import { evaluateLoWithGeminiTutor } from './lo-tutor-rubric'

export type AiTutorMode = 'early_worked' | 'socratic' | 'template_feedback' | 'generated_feedback'

export interface PriorAiTurnContext {
  turnNumber: number
  learnerDiagnosis: string
  learnerRedesign: string
  tutorMessage: string
}

export interface EvaluateAiTutorTurnParams {
  activity: AiTutorActivitySpec
  tutorMode: AiTutorMode
  turnNumber: number
  learnerDiagnosis: string
  learnerRedesign: string
  priorTurns?: PriorAiTurnContext[]
}

export interface EvaluateAiTutorTurnResult {
  allCriteriaMet: boolean
  satisfiedKcIds: string[]
  missingKcIds: string[]
  errorLabel: string
  tutorMessage: string
  workedSolutionShown: boolean
  scenarioResolved: boolean
  modelId: string
  promptVersion: string
  latencyMs: number
  inputTokens: number | null
  outputTokens: number | null
  fallbackUsed: boolean
}

export const AI_TUTOR_PROMPT_VERSION = 'ai01_dfa_gemini_v2.1'
const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash'
const GEMINI_TIMEOUT_MS = 8_500

let customFetchOverride: typeof fetch | null = null

export function setGeminiFetchForTests(fn: typeof fetch | null): void {
  customFetchOverride = fn
}

/**
 * Defense-in-depth PII scrubber on learner free-text before outbound LLM calls.
 * Never receives user IDs, emails, names, or session tokens in the first place.
 */
export function scrubAccidentalPii(text: string, maxChars = 1200): string {
  return text
    .slice(0, maxChars)
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted-email]')
    .replace(/\b(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/g, '[redacted-phone]')
    .trim()
}

function clampWords(text: string, maxWords: number): string {
  const normalized = text.replace(/\u2014/g, ', ').replace(/\s+/g, ' ').trim()
  const words = normalized.split(' ')
  if (words.length <= maxWords) return normalized
  return `${words.slice(0, maxWords).join(' ').replace(/[.,;:!?]+$/, '')}.`
}

const kc1DiagnosisMatchers: Record<string, RegExp> = {
  P01: /\b(?:decimals?|6\.50?|66\.40?|85\.90?)\b/i,
  P02: /\b(?:constant|arithmetic|replaces?\s+(?:the\s+)?(?:unknown\s+|variable\s+)?m|substitut\w*\s+\$?12|no\s+variable|removes?\s+symbol\w*)\b|\$12\b|\b12\b(?!\s*%)/i,
  P03: /same.{0,30}(?:story|data\w*|table|coffee|prompt)|all\s*(?:4|four).{0,25}(?:coffee|same|back|cells)|back[- ]to[- ]back|carryover|order effect|memory|repeat\w*\s+(?:the\s+)?(?:same|data|coffee)|latin/i,
  P04: /early[- ]exit|\bbreak\b|stop.{0,20}(?:early|before\s+i)|before\s+i\b|range\(i\)|\beven\b|triangular|fewer\s+(?:iterations|pairs)|variable\s+bound/i,
  P05: /\b(?:region\w*|group(?:\s+by|ing)?|\$?500|having|threshold|sum\w*\s+threshold|aggregat\w*)\b/i,
  P06: /\b(?:circle|tangent|secant|exterior)\b/i,
  P07: /\b(?:tree(?:\s+diagram)?|visual(?:\s+tree|\s+diagram|\s+scaffold)|pre[- ]drawn|diagram.{0,20}cell\s*10|cell\s*10.{0,20}diagram)\b/i,
  P08: /3\/4|1\/3|9\/12|4\/12|no(?:t)?\s+(?:actual(?:ly)?\s+)?(?:borrow\w*|regroup\w*)|zero\s+borrowing|unneeded|greater\s+than|larger\s+than/i,
  P09: /\b(?:unbalanc\w*|molar\s+mass\w*|unit\s+weights?|g\/mol|grams?\s+(?:of\s+)?h2o|missing.{0,20}(?:coeff\w*|weights?)|omits?.{0,20}(?:coeff\w*|weights?)|removes?\s+reaction\s+coeff\w*)\b/i,
  P10: /cross\w*\s+zero|-6\s*(?:m\/s)?|reverse\s+motion|total\s+distance|footsteps?|10\s*(?:m\/s)?.{0,15}-6|different\s+endpoints?|alters?\s+velocit\w*/i,
  P11: /\b(?:unless|inanimate|\bbill\b|non[- ]reversible|world\s+knowledge|extra\s+(?:conditional\s+)?clause|conditional\s+clause)\b/i,
  P12: /\b(?:compound\w*|interest|9%|quarterly|\bfee\b|2%|10,?000|\bloan\b)\b/i,
}

const kc1RepairMatchers: Record<string, RegExp> = {
  P01: /\b(?:whole|integers?|6\b.{0,15}66.{0,15}84|remove\s+decimals?|no\s+decimals?|match\w*\s+cell\s*01)\b/i,
  P02: /\b(?:variable|\bm\b|expression|symbol\w*|algebra\w*)\b/i,
  P03: /\b(?:latin|counterbalanc\w*|rotate|four\s+(?:distinct\s+|different\s+|matched\s+)?(?:forms?|stories|datasets?|scenarios?|contexts?)|4\s+(?:distinct\s+|different\s+|matched\s+)?(?:forms?|stories|datasets?|scenarios?|contexts?)|different\s+(?:datasets?|stories|contexts?))\b/i,
  P04: /\b(?:remove.{0,25}(?:early|break|even)|no[- ]early[- ]exit|no\s+(?:early|break)|without.{0,20}(?:early|break)|all\s+9|9[- ]pair|9\s+pairs|3\s*x\s*3|stop\w*\s+before\s+3|fixed.{0,15}bound|match\w*\s+cell\s*01)\b/i,
  P05: /\b(?:remove.{0,30}(?:group\w*|region\w*|\$?500|having|threshold|sum\w*)|without.{0,30}(?:group\w*|region\w*|\$?500|having|threshold|sum\w*)|zero\s+regional|no\s+(?:group\w*|region\w*|\$?500|having|threshold)|drop.{0,20}(?:group\w*|having|\$?500)|list\s+all\s+customers)\b/i,
  P06: /\b(?:remove.{0,20}(?:circle|tangent|secant)|standalone|only.{0,20}(?:tilted\s+)?triangle|ask.{0,20}vertex\s+angle|without.{0,20}circle)\b/i,
  P07: /\b(?:remove.{0,25}(?:visual\s+)?(?:tree|diagram)|text[- ]only|without.{0,20}(?:tree|diagram)|same.{0,25}(?:diagram|template)\s+in\s+all)\b/i,
  P08: /\b(?:1\/4|2\/3|3\/12|8\/12|smaller|require\w*\s+(?:borrow\w*|regroup\w*)|genuinely\s+requires?\s+regroup\w*|actually\s+(?:borrow\w*|regroup\w*))\b/i,
  P09: /\b(?:balanc\w*|2\s*h2|supply.{0,20}(?:weights?|g\/mol|molar|2\s*g\/mol)|give.{0,20}(?:weights?|g\/mol|molar)|ask.{0,20}mol(?:es)?\s+(?:of\s+)?h2o|mol\s+h2o)\b/i,
  P10: /\b(?:14\s*m\/s|2\s*m\/s|positive|above\s+zero|net\s+(?:forward\s+)?displacement|match\w*\s+(?:endpoints?|cell\s*01)|same\s+endpoints?)\b/i,
  P11: /\b(?:remove.{0,20}unless|human\s+nouns?|reversible|senator|reporter|drop.{0,20}(?:unless|conditional)|match\w*\s+(?:human|clause))\b/i,
  P12: /\b(?:\$?1,?200|linear|remove.{0,25}(?:loan|interest|compound|fee)|12[- ]month\s+(?:service|contract)|oct(?:ober)?\s*1|3\/12|prorat\w*\s+\$?1,?200)\b/i,
}

export function evaluateDeterministicKc1(
  activity: AiTutorActivitySpec,
  learnerDiagnosis: string,
  learnerRedesign: string
): {
  spottedKc1Diagnosis: boolean
  hasConcreteKc1Repair: boolean
  kc1Earned: boolean
  kc1DiagnosisOnly: boolean
} {
  const diagRe = kc1DiagnosisMatchers[activity.activityId]
  const repairRe = kc1RepairMatchers[activity.activityId]
  const spottedKc1Diagnosis = diagRe
    ? diagRe.test(learnerDiagnosis) || diagRe.test(learnerRedesign)
    : false
  const hasConcreteKc1Repair =
    learnerRedesign.trim().length >= 12 && (repairRe ? repairRe.test(learnerRedesign) : false)
  const kc1Earned = spottedKc1Diagnosis && hasConcreteKc1Repair
  const kc1DiagnosisOnly = !kc1Earned && spottedKc1Diagnosis
  return { spottedKc1Diagnosis, hasConcreteKc1Repair, kc1Earned, kc1DiagnosisOnly }
}

/**
 * Deterministic rubric evaluator used when GEMINI_API_KEY is unset,
 * during offline tests, or if the Gemini API times out / returns HTTP 429/5xx.
 */
function evaluateDeterministicRubric(params: {
  activity: AiTutorActivitySpec
  learnerDiagnosis: string
  learnerRedesign: string
}): {
  satisfiedKcIds: string[]
  missingCriteria: AiTutorRubricCriterion[]
  kc1DiagnosisOnly: boolean
} {
  const combinedLower = `${params.learnerDiagnosis} ${params.learnerRedesign}`.toLowerCase()
  const kc1Eval = evaluateDeterministicKc1(
    params.activity,
    params.learnerDiagnosis,
    params.learnerRedesign
  )

  const satisfiedKcIds: string[] = []
  const missingCriteria: AiTutorRubricCriterion[] = []

  for (const crit of params.activity.rubricCriteria) {
    const earned =
      crit.kcId === 'KC2'
        ? missingEffects(params.activity, combinedLower).length === 0 &&
          matchesInstruction(params.activity, params.learnerRedesign)
        : kc1Eval.kc1Earned
    if (earned) {
      satisfiedKcIds.push(crit.kcId)
    } else {
      missingCriteria.push(crit)
    }
  }

  return {
    satisfiedKcIds,
    missingCriteria,
    kc1DiagnosisOnly: kc1Eval.kc1DiagnosisOnly,
  }
}

function buildFallbackResult(params: {
  activity: AiTutorActivitySpec
  tutorMode: AiTutorMode
  turnNumber: number
  learnerDiagnosis: string
  learnerRedesign: string
  latencyMs: number
  modelId: string
  priorTurns?: PriorAiTurnContext[]
}): EvaluateAiTutorTurnResult {
  const { satisfiedKcIds, missingCriteria, kc1DiagnosisOnly } = evaluateDeterministicRubric({
    activity: params.activity,
    learnerDiagnosis: params.learnerDiagnosis,
    learnerRedesign: params.learnerRedesign,
  })
  const diag = diagnoseDfaSubmission(
    params.activity,
    params.learnerDiagnosis,
    params.learnerRedesign
  )
  const missingKcIds = missingCriteria.map(c => c.kcId)
  const allCriteriaMet = missingKcIds.length === 0
  const maxTurns = params.activity.maxSocraticTurns || 3

  let errorLabel = 'complete_diagnosis_and_redesign'
  if (!allCriteriaMet) {
    errorLabel =
      missingCriteria.length === 1
        ? `missing_${missingCriteria[0].kcId.toLowerCase()}`
        : `missing_${missingKcIds.map(k => k.toLowerCase()).join('_')}`
  }

  if (params.tutorMode === 'early_worked' || params.tutorMode === 'template_feedback') {
    const earnedLead =
      satisfiedKcIds.includes('KC1') && !allCriteriaMet
        ? 'Good catch isolating and repairing the 2x2 task confound! '
        : satisfiedKcIds.includes('KC2') && !allCriteriaMet
          ? 'Your 2x2 error-table calculations and bottleneck instruction are exact! '
          : ''
    const tutorMessage = allCriteriaMet
      ? 'Strong DFA audit! You caught both the 2x2 task-contrast flaw and the error-table bottleneck, and specified a clean redesign. Compare your solution with the Worked DFA Audit & Redesign below.'
      : `${earnedLead}${missingCriteria.map(c => c.conciseDiagnosis).join(' ')} Review the Worked DFA Audit & Redesign below before moving to the next scenario.`

    return {
      allCriteriaMet,
      satisfiedKcIds,
      missingKcIds,
      errorLabel,
      tutorMessage: clampWords(tutorMessage, 75),
      workedSolutionShown: true,
      scenarioResolved: true,
      modelId: params.modelId,
      promptVersion: AI_TUTOR_PROMPT_VERSION,
      latencyMs: params.latencyMs,
      inputTokens: null,
      outputTokens: null,
      fallbackUsed: true,
    }
  }

  if (allCriteriaMet) {
    return {
      allCriteriaMet: true,
      satisfiedKcIds,
      missingKcIds: [],
      errorLabel: 'complete_diagnosis_and_redesign',
      tutorMessage:
        'Spot-on DFA audit! You isolated the 2x2 task confound, verified both marginal effects and the interaction, and matched instruction to the bottleneck. Compare your work with the Worked DFA Audit & Redesign below.',
      workedSolutionShown: true,
      scenarioResolved: true,
      modelId: params.modelId,
      promptVersion: AI_TUTOR_PROMPT_VERSION,
      latencyMs: params.latencyMs,
      inputTokens: null,
      outputTokens: null,
      fallbackUsed: true,
    }
  }

  if (params.turnNumber >= maxTurns) {
    const earnedLead = satisfiedKcIds.includes('KC1')
      ? 'You cleanly repaired the 2x2 task-design confound. '
      : ''
    const summary = missingCriteria.map(c => c.conciseDiagnosis).join(' ')
    return {
      allCriteriaMet: false,
      satisfiedKcIds,
      missingKcIds,
      errorLabel,
      tutorMessage: clampWords(
        `Good persistence across ${maxTurns} turns. ${earnedLead}${summary} Study the Worked DFA Audit & Redesign below to consolidate both fixes.`,
        75
      ),
      workedSolutionShown: true,
      scenarioResolved: true,
      modelId: params.modelId,
      promptVersion: AI_TUTOR_PROMPT_VERSION,
      latencyMs: params.latencyMs,
      inputTokens: null,
      outputTokens: null,
      fallbackUsed: true,
    }
  }

  return {
    allCriteriaMet: false,
    satisfiedKcIds,
    missingKcIds,
    errorLabel,
    tutorMessage: socraticHint({
      activity: params.activity,
      turnNumber: params.turnNumber,
      learnerDiagnosis: params.learnerDiagnosis,
      learnerRedesign: params.learnerRedesign,
      kc1Met: satisfiedKcIds.includes('KC1'),
      kc1DiagnosisOnly,
      verifiedEffects: diag.verifiedEffects,
      gaps: diag.missingEffects,
      detectedMathBug: diag.detectedMathBug,
      previous: params.priorTurns?.at(-1)?.tutorMessage,
    }),
    workedSolutionShown: false,
    scenarioResolved: false,
    modelId: params.modelId,
    promptVersion: AI_TUTOR_PROMPT_VERSION,
    latencyMs: params.latencyMs,
    inputTokens: null,
    outputTokens: null,
    fallbackUsed: true,
  }
}

export async function evaluateWithGeminiTutor(
  params: EvaluateAiTutorTurnParams
): Promise<EvaluateAiTutorTurnResult> {
  if (params.activity.objectiveIds.some(id => id.startsWith('KC_LO_'))) {
    return evaluateLoWithGeminiTutor(params, customFetchOverride)
  }

  const startedAt = Date.now()
  const runtimeEnv = typeof process !== 'undefined' ? process.env : undefined
  const apiKey = runtimeEnv?.GEMINI_API_KEY?.trim() ?? ''
  const configuredModel = runtimeEnv?.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL

  const cleanDiagnosis = scrubAccidentalPii(params.learnerDiagnosis, 1200)
  const cleanRedesign = scrubAccidentalPii(params.learnerRedesign, 1200)

  if (!apiKey) {
    return buildFallbackResult({
      activity: params.activity,
      tutorMode: params.tutorMode,
      turnNumber: params.turnNumber,
      priorTurns: params.priorTurns,
      learnerDiagnosis: cleanDiagnosis,
      learnerRedesign: cleanRedesign,
      latencyMs: Math.max(0, Date.now() - startedAt),
      modelId: 'deterministic-rubric-fallback',
    })
  }

  const maxTurns = params.activity.maxSocraticTurns || 3
  const isFinalSocraticTurn = params.tutorMode === 'socratic' && params.turnNumber >= maxTurns
  const validKcIds = params.activity.rubricCriteria.map(c => c.kcId)
  const cellsObj = parseScenarioCells(params.activity)
  const publicRates = [cellsObj.e00, cellsObj.e10, cellsObj.e01, cellsObj.e11]
  const targets = effectTargets(params.activity)
  const preKc1 = evaluateDeterministicKc1(params.activity, cleanDiagnosis, cleanRedesign)
  const preDiag = diagnoseDfaSubmission(params.activity, cleanDiagnosis, cleanRedesign)
  const instructionMatched = matchesInstruction(params.activity, cleanRedesign)
  const [facA, a0, a1, facB, b0, b1] = scenarioDesigns[params.activity.activityId]

  const mA0 = (cellsObj.e00 + cellsObj.e01) / 2
  const mA1 = (cellsObj.e10 + cellsObj.e11) / 2
  const mB0 = (cellsObj.e00 + cellsObj.e10) / 2
  const mB1 = (cellsObj.e01 + cellsObj.e11) / 2
  const combinedText = `${cleanDiagnosis} ${cleanRedesign}`
  const hasNum = (n: number) =>
    new RegExp(`(?<![\\w.])${Math.abs(n)}(?!\\w|\\.\\d)`).test(combinedText)
  const hasZeroInteractionWords =
    /\b(?:no|zero|without|absent|none|negligible)\b.{0,24}\binteraction|\binteraction.{0,24}\b(?:0|zero|none|absent)\b|\b(?:identical|same|equal|parallel|unchanged|additive)\b/i.test(
      combinedText
    )
  const canHaveMainA =
    preDiag.verifiedEffects.includes('mainA') ||
    targets.mainA === 0 ||
    hasNum(targets.mainA) ||
    (hasNum(mA0) && hasNum(mA1))
  const canHaveMainB =
    preDiag.verifiedEffects.includes('mainB') ||
    targets.mainB === 0 ||
    hasNum(targets.mainB) ||
    (hasNum(mB0) && hasNum(mB1))
  const canHaveInter =
    preDiag.verifiedEffects.includes('interaction') ||
    (targets.interaction === 0 ? hasNum(0) || hasZeroInteractionWords : hasNum(targets.interaction))
  const hasHardMathBug =
    preDiag.detectedMathBug !== null &&
    (preDiag.detectedMathBug.startsWith('sign_reversal_') ||
      preDiag.detectedMathBug === 'false_interaction_on_additive')
  const kc2DefinitelyIncomplete =
    !instructionMatched || !canHaveMainA || !canHaveMainB || !canHaveInter || hasHardMathBug
  const submissionDefinitelyIncomplete = !preKc1.kc1Earned || kc2DefinitelyIncomplete

  const rubricText = params.activity.rubricCriteria
    .map(
      (c, idx) =>
        `Criterion ${idx + 1} [${c.kcId} - ${c.flawName}]: ${c.requiredConcept} (Reference fix: ${
          idx === 0 ? params.activity.workedRedesign.flaw1Fix : params.activity.workedRedesign.flaw2Fix
        })`
    )
    .join('\n')

  const historyText =
    params.priorTurns && params.priorTurns.length > 0
      ? params.priorTurns
          .map(
            t =>
              `Turn ${t.turnNumber} Learner Diagnosis: ${scrubAccidentalPii(t.learnerDiagnosis, 500)}\n` +
              `Turn ${t.turnNumber} Learner Redesign: ${scrubAccidentalPii(t.learnerRedesign, 500)}\n` +
              `Turn ${t.turnNumber} Tutor Reply: ${t.tutorMessage}`
          )
          .join('\n\n')
      : 'None (Turn 1).'

  const requestSocratic = params.tutorMode === 'socratic' && !isFinalSocraticTurn

  let nextSocraticDirective = ''
  if (requestSocratic && submissionDefinitelyIncomplete) {
    const kc2Praise =
      preDiag.missingEffects.length === 0 && instructionMatched
        ? 'Explicitly confirm that their 2x2 table contrasts and instructional redesign are exact! '
        : ''
    if (!preKc1.kc1Earned && !preKc1.kc1DiagnosisOnly) {
      nextSocraticDirective =
        params.turnNumber >= 2
          ? `NEXT SOCRATIC FOCUS (Turn 2 — Confound Discovery): Sentence 1: ${kc2Praise}Weave the learner's own hypothesis naturally into your opening without starting with "You wrote". Sentence 2: Name the exact confounded cell pair at the same level of "${facB}" (or "${facA}") for the learner to compare side by side to spot what concrete task step changed, WITHOUT naming the hidden confound or repair terms.`
          : `NEXT SOCRATIC FOCUS (Turn 1 — Confound Discovery): Sentence 1: ${kc2Praise}Weave the learner's own observation naturally into your opening without starting with "You wrote" and without validating an unverified claim. Sentence 2: Ask 1 focused question guiding them to compare prompts across "${facA}" (${a0} vs. ${a1}) while holding "${facB}" constant to check whether an unintended variable shifted, WITHOUT naming the hidden confound or repair terms.`
    } else if (preKc1.kc1DiagnosisOnly) {
      nextSocraticDirective = `NEXT SOCRATIC FOCUS (Cell/Form Repair): Sentence 1: Explicitly confirm that the learner pinpointed the unintended 2x2 confound. Sentence 2: Ask 1 concrete question on how to rewrite that specific cell (or counterbalance 4 forms) so everything except "${facA}" and "${facB}" stays matched.`
    } else if (preDiag.detectedMathBug) {
      nextSocraticDirective = `NEXT SOCRATIC FOCUS (Table Contrast Misconception — ${preDiag.detectedMathBug}): Sentence 1: Explicitly confirm their valid 2x2 confound repair${
        preDiag.verifiedEffects.length ? ` and accurate ${preDiag.verifiedEffects.join(', ')}` : ''
      }. Sentence 2: Gently point out the contrast flaw (${preDiag.detectedMathBug}: e.g., Level 1 minus Level 0 sign direction, diagonal Cell 11 vs Cell 00 changing both "${facA}" and "${facB}" at once, single-row simple effect vs two-row marginal average, or claiming interaction when simple effects match) and ask 1 question to recompute that contrast WITHOUT revealing ${targets.mainA}, ${targets.mainB}, or ${targets.interaction}.`
    } else if (preDiag.missingEffects.length > 0) {
      nextSocraticDirective = `NEXT SOCRATIC FOCUS (Signed 2x2 Calculation): Sentence 1: Explicitly confirm their valid 2x2 confound repair${
        preDiag.verifiedEffects.length ? ` and accurate ${preDiag.verifiedEffects.join(', ')}` : ''
      }. Sentence 2: Ask 1 concrete calculation question for the first missing signed percentage-point contrast in [${preDiag.missingEffects.join(', ')}] using the visible factor names "${facA}" (${a0} vs. ${a1}) and "${facB}" (${b0} vs. ${b1}), WITHOUT revealing ${targets.mainA}, ${targets.mainB}, or ${targets.interaction}.`
    } else {
      nextSocraticDirective = `NEXT SOCRATIC FOCUS (Bottleneck Instructional Alignment): Sentence 1: Explicitly confirm that their 2x2 confound repair and all three table effects ("${facA}", "${facB}", and interaction) are exact. Sentence 2: Note why their proposed practice targets a low-error or generic skill, and ask 1 question guiding them to scaffold the exact high-error bottleneck transition shown by "${facA}" and "${facB}" WITHOUT handing them the worked redesign.`
    }
  }

  const modeInstruction =
    params.tutorMode === 'early_worked' || isFinalSocraticTurn
      ? [
          'MODE: Direct Personalized Feedback + Worked Solution Reveal (25-55 words, ZERO questions).',
          `Authoritative rubric check: 2x2 confound repair earned=${preKc1.kc1Earned}; verified table contrasts=[${preDiag.verifiedEffects.join(', ')}]; missing table contrasts=[${preDiag.missingEffects.join(', ')}]; bottleneck instruction matched=${instructionMatched}. Do NOT include KC2 in satisfiedKcIds if any table contrast is missing or bottleneck instruction is unmatched.`,
          '1. Explicitly confirm any specific analytical move the learner got right (process-focused confirmation; never empty person praise).',
          '2. Concisely explain the exact "why" for any missing confound repair or missing signed error-table contrast, then direct them to compare with the Worked Redesign below.',
        ].join(' ')
      : submissionDefinitelyIncomplete
        ? [
            `MODE: Evidence-Based Socratic Scaffolding (Turn ${params.turnNumber} of ${maxTurns - 1} before bottom-out; STRICT 20-45 words total).`,
            'AUTHORITATIVE RUBRIC STATE: This submission is NOT yet complete. DO NOT congratulate full completion and DO NOT mention the Worked Redesign.',
            'Write tutorMessage as TWO concise sentences (20-45 words total, <= 52 words max) following Carvalho, Koedinger, & LearnLM principles:',
            `  - ${nextSocraticDirective}`,
            `  - HARD GUARDRAILS: End tutorMessage with EXACTLY ONE question mark (?). Never start with "You wrote". Never print internal rubric codes ("KC1", "KC2", "mainA", "mainB") in tutorMessage. Always include at least one visible factor/level name ("${facA}", "${facB}", "${a0}", "${a1}", "${b0}", "${b1}"), NEVER bare "Factor A" or "Factor B", and NEVER leak unspotted confound terms or uncomputed target numbers (${targets.mainA}, ${targets.mainB}, ${targets.interaction})!`,
            'Also extract hintAnchor (2-8 verbatim words from the learner’s current submission capturing their key hypothesis or observation, or "" if none).',
          ].join('\n')
        : [
            `MODE: Evidence-Based Socratic Scaffolding or Mastery Confirmation (Turn ${params.turnNumber}; 22-48 words total).`,
            'If BOTH KC1 and KC2 (all three signed contrasts + bottleneck-aligned instructional redesign) are substantively accurate, congratulate their specific reasoning in tutorMessage (ZERO questions, no internal codes like KC1/KC2) and invite them to compare with the Worked Redesign.',
            `Otherwise, write TWO concise sentences (20-45 words) confirming earned work and ending with EXACTLY ONE question mark (?) using visible factor names ("${facA}", "${facB}") without leaking unsolved answers.`,
            'Also extract hintAnchor (2-8 verbatim words from the learner’s current submission, or "").',
          ].join('\n')

  const systemInstruction = [
    'You are an expert Carnegie Mellon University learning-engineering Socratic tutor for Quantitative Cognitive Task Analysis: Difficulty Factors Assessment (DFA).',
    'Evaluate whether the current learner submission BOTH diagnoses and repairs (1) KC1: the 2x2 factorial task-contrast or form-counterbalancing confound AND (2) KC2: both signed marginal main effects, the signed 2x2 interaction (difference of differences, including 0), accurate bottleneck interpretation, and a concrete bottleneck-matched instructional redesign.',
    `Only include kcIds from [${validKcIds.join(', ')}] in satisfiedKcIds when BOTH the diagnosis AND concrete repair/instructional fix for that KC are substantively correct in the CURRENT submission.`,
    'Never award credit for numbers copied without attribution, single-row simple effects reported as main effects, or prior tutor hints. A and B refer to the first and second cell-code digits (Level 1 minus Level 0).',
    'For effectEvidence.mainA, mainB, and interaction, quote the exact short learner span reporting each rightly attributed signed value, its two marginal means in from/to or versus order, or "no interaction" when 0; use "" if missing or wrong. Never fabricate spans absent from the learner text.',
    `Never use em-dashes (—), and never print internal rubric/variable codes ("KC1", "KC2", "mainA", "mainB", "Factor A", "Factor B") in tutorMessage; always use the scenario’s visible factor names ("${facA}" and "${facB}").`,
    modeInstruction,
  ].join('\n')

  const preCheckSummary = [
    `Authoritative pre-check: kc1Earned=${preKc1.kc1Earned}, kc1DiagnosisOnly=${preKc1.kc1DiagnosisOnly}, verifiedEffects=[${preDiag.verifiedEffects.join(', ')}], stillMissingEffects=[${preDiag.missingEffects.join(', ')}], detectedMathBug=${preDiag.detectedMathBug ?? 'none'}, instructionMatched=${instructionMatched}.`,
    `Public scenario factor labels: first digit = "${facA}" (0 = ${a0}, 1 = ${a1}); second digit = "${facB}" (0 = ${b0}, 1 = ${b1}).`,
  ].join('\n')

  const userPrompt = [
    `SCENARIO (${params.activity.title}):`,
    params.activity.stem,
    '',
    'HIDDEN RUBRIC CRITERIA (DO NOT LEAK UNSOLVED ANSWERS):',
    rubricText,
    `Reference signed percentage-point contrasts (Level 1 - Level 0): ${facA} (A) = ${targets.mainA}, ${facB} (B) = ${targets.mainB}, interaction = ${targets.interaction}.`,
    preCheckSummary,
    '',
    `PRIOR TURNS ON THIS SCENARIO:\n${historyText}`,
    '',
    `CURRENT SUBMISSION (Turn ${params.turnNumber}):`,
    `1. Learner DFA Flaw & Table Diagnosis: ${cleanDiagnosis}`,
    `2. Learner Repaired Cell & Instructional Redesign: ${cleanRedesign}`,
  ].join('\n')

  const fetchFn = customFetchOverride ?? globalThis.fetch
  const apiBaseUrl = (
    runtimeEnv?.GEMINI_API_BASE_URL?.trim() || 'https://generativelanguage.googleapis.com'
  ).replace(/\/+$/, '')
  const endpoint = `${apiBaseUrl}/v1beta/models/${encodeURIComponent(
    configuredModel
  )}:generateContent`

  try {
    const response = await fetchFn(endpoint, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemInstruction }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: userPrompt }],
          },
        ],
        generationConfig: {
          temperature: 0.25,
          maxOutputTokens: 520,
          responseMimeType: 'application/json',
          thinkingConfig: {
            thinkingBudget: 0,
          },
          responseSchema: {
            type: 'OBJECT',
            required: [
              'satisfiedKcIds',
              'effectEvidence',
              'kc1DiagnosisOnly',
              'errorLabel',
              'tutorMessage',
              ...(requestSocratic ? ['hintAnchor'] : []),
            ],
            properties: {
              satisfiedKcIds: {
                type: 'ARRAY',
                items: { type: 'STRING' },
              },
              effectEvidence: {
                type: 'OBJECT',
                required: ['mainA', 'mainB', 'interaction'],
                properties: {
                  mainA: { type: 'STRING' },
                  mainB: { type: 'STRING' },
                  interaction: { type: 'STRING' },
                },
              },
              kc1DiagnosisOnly: { type: 'BOOLEAN' },
              ...(requestSocratic && { hintAnchor: { type: 'STRING' } }),
              errorLabel: {
                type: 'STRING',
              },
              tutorMessage: {
                type: 'STRING',
              },
            },
          },
        },
      }),
    })

    if (!response.ok) {
      throw new Error(`Gemini HTTP ${response.status}`)
    }

    const payload = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
      usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number }
    }
    const rawJsonText = payload.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
    const parsed = JSON.parse(rawJsonText) as {
      effectEvidence?: EffectEvidence
      hintAnchor?: unknown
      kc1DiagnosisOnly?: boolean
      satisfiedKcIds?: unknown
      errorLabel?: unknown
      tutorMessage?: unknown
    }

    const rawSatisfied = Array.isArray(parsed.satisfiedKcIds)
      ? parsed.satisfiedKcIds.map(String)
      : []
    const postDiag = diagnoseDfaSubmission(
      params.activity,
      cleanDiagnosis,
      cleanRedesign,
      parsed.effectEvidence ?? {}
    )
    const gaps = postDiag.missingEffects
    const kc1Earned = preKc1.kc1Earned
    const kc1DiagOnly = preKc1.kc1DiagnosisOnly
    const kc2Earned = gaps.length === 0 && instructionMatched
    const llmClaimedKc2 = rawSatisfied.includes('KC2')
    const vetoed = llmClaimedKc2 && !kc2Earned

    const satisfiedSet = new Set<string>()
    if (kc1Earned && validKcIds.includes('KC1')) satisfiedSet.add('KC1')
    if (kc2Earned && validKcIds.includes('KC2')) satisfiedSet.add('KC2')

    const satisfiedKcIds = validKcIds.filter(k => satisfiedSet.has(k))
    const missingKcIds = validKcIds.filter(k => !satisfiedSet.has(k))
    const allCriteriaMet = missingKcIds.length === 0

    const workedSolutionShown =
      params.tutorMode === 'early_worked' ||
      params.tutorMode === 'template_feedback' ||
      allCriteriaMet ||
      params.turnNumber >= maxTurns
    const scenarioResolved = workedSolutionShown

    const rawTutorText = typeof parsed.tutorMessage === 'string' ? parsed.tutorMessage.trim() : ''
    if (workedSolutionShown && !vetoed && !allCriteriaMet && !rawTutorText) {
      throw new Error('Empty tutorMessage from Gemini')
    }

    const missingLabel = `missing_${missingKcIds.map(k => k.toLowerCase()).join('_')}`
    const rawErrorLabel = allCriteriaMet
      ? 'complete_diagnosis_and_redesign'
      : !vetoed && typeof parsed.errorLabel === 'string' && parsed.errorLabel.trim()
        ? parsed.errorLabel.trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 75)
        : missingLabel

    let cleanedMessage = rawTutorText
      ? clampWords(rawTutorText, 70)
      : 'Spot-on DFA audit! You isolated the 2x2 task confound, verified both marginal effects and the interaction, and matched instruction to the bottleneck. Compare your work with the Worked DFA Audit & Redesign below.'

    if (!workedSolutionShown) {
      // Carvalho's Generate-Then-Validate: accept Gemini's natural Socratic turn if it passes
      // all 8 pedagogical & anti-spoiler invariants; otherwise repair via deterministic socraticHint.
      const priorMsgs = (params.priorTurns ?? []).map(t => t.tutorMessage)
      const isValidLlmSocratic = validateGeneratedSocraticTurn({
        candidate: rawTutorText,
        activity: params.activity,
        learnerDiagnosis: cleanDiagnosis,
        learnerRedesign: cleanRedesign,
        kc1Met: kc1Earned,
        kc1DiagnosisOnly: kc1DiagOnly,
        gaps,
        targets,
        publicCellRates: publicRates,
        priorTutorMessages: priorMsgs,
      })
      cleanedMessage = isValidLlmSocratic
        ? rawTutorText.replace(/\u2014/g, ', ').replace(/\s+/g, ' ').trim()
        : socraticHint({
            activity: params.activity,
            turnNumber: params.turnNumber,
            learnerDiagnosis: cleanDiagnosis,
            learnerRedesign: cleanRedesign,
            kc1Met: kc1Earned,
            kc1DiagnosisOnly: kc1DiagOnly,
            verifiedEffects: postDiag.verifiedEffects,
            gaps,
            detectedMathBug: postDiag.detectedMathBug,
            suggestedAnchor: parsed.hintAnchor,
            previous: params.priorTurns?.at(-1)?.tutorMessage,
          })
    } else if (vetoed) {
      const earnedLead = kc1Earned
        ? 'Good catch isolating and repairing the 2x2 task confound! '
        : ''
      const feedback = params.activity.rubricCriteria
        .filter(c => missingKcIds.includes(c.kcId))
        .map(c => c.conciseDiagnosis)
        .join(' ')
      cleanedMessage = clampWords(
        `${earnedLead}${feedback} Compare your calculations and instructional fix with the Worked Redesign below.`,
        75
      )
    }

    return {
      allCriteriaMet,
      satisfiedKcIds,
      missingKcIds,
      errorLabel: rawErrorLabel,
      tutorMessage: cleanedMessage,
      workedSolutionShown,
      scenarioResolved,
      modelId: configuredModel,
      promptVersion: AI_TUTOR_PROMPT_VERSION,
      latencyMs: Math.max(0, Date.now() - startedAt),
      inputTokens: payload.usageMetadata?.promptTokenCount ?? null,
      outputTokens: payload.usageMetadata?.candidatesTokenCount ?? null,
      fallbackUsed: false,
    }
  } catch {
    return buildFallbackResult({
      activity: params.activity,
      tutorMode: params.tutorMode,
      turnNumber: params.turnNumber,
      priorTurns: params.priorTurns,
      learnerDiagnosis: cleanDiagnosis,
      learnerRedesign: cleanRedesign,
      latencyMs: Math.max(0, Date.now() - startedAt),
      modelId: 'deterministic-rubric-fallback',
    })
  }
}
