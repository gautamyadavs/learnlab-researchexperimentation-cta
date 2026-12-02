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

export const AI_TUTOR_PROMPT_VERSION = 'ai01_dfa_gemini_v2.0'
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
  P01: /decimal|6\.50|66\.40|85\.90/i,
  P02: /constant|12|arithmetic/i,
  P03: /same.{0,25}(?:story|data|table|coffee)|back[- ]to[- ]back|carryover|order effect|latin/i,
  P04: /early[- ]exit|break|stop.{0,20}early|triangular|fewer iterations/i,
  P05: /region|group by|\$?500|having|threshold/i,
  P06: /equal[- ]leg|unmarked|extra.{0,20}line|not standalone/i,
  P07: /tree diagram|visual tree|diagram.{0,20}cell 10/i,
  P08: /3\/4.{0,15}1\/3|9\/12|no(?:t)? (?:actual(?:ly)? )?(?:borrow|regroup)/i,
  P09: /unbalanced|molar mass|grams? of h2o|missing.{0,20}weight/i,
  P10: /curve|nonlinear|endpoint|net displacement|acceleration/i,
  P11: /inanimate|non[- ]reversible|extra clause/i,
  P12: /discount|compounding|non[- ]linear|\$1,?200/i,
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
  const hasRedesignSubstance =
    params.learnerRedesign.trim().length >= 15 &&
    /\b(?:keep|hold|match|same|equal|equat|replace|rewrite|remove|isolat|counterbalanc|latin|whole|integer|variable|substitut|decompos|practice|scaffold|target|drill|inductive|symbol|sequence|bridge|on-clause|where|regroup|borrow|ratio|prorat|timeline|clause|convert|translate|cell|fix)/i.test(
      params.learnerRedesign
    )

  const diagMatcher = kc1DiagnosisMatchers[params.activity.activityId]
  const spottedKc1Diagnosis = diagMatcher
    ? diagMatcher.test(params.learnerDiagnosis) || diagMatcher.test(params.learnerRedesign)
    : false

  const satisfiedKcIds: string[] = []
  const missingCriteria: AiTutorRubricCriterion[] = []

  for (const crit of params.activity.rubricCriteria) {
    const matchedKeyword = crit.detectionKeywords.some(kw =>
      combinedLower.includes(kw.toLowerCase())
    )
    const concreteTaskEvidence =
      params.activity.activityId === 'P01'
        ? /decimal|6\.50|66\.40|85\.90/i.test(params.learnerDiagnosis) &&
          /whole|integer|6.{0,12}66.{0,12}84/i.test(params.learnerRedesign)
        : params.activity.activityId === 'P02'
          ? /constant|12|arithmetic/.test(params.learnerDiagnosis.toLowerCase()) &&
            /variable|expression|symbol/i.test(params.learnerRedesign)
          : matchedKeyword
    const earned =
      crit.kcId === 'KC2'
        ? missingEffects(params.activity, combinedLower).length === 0 &&
          matchesInstruction(params.activity, params.learnerRedesign)
        : concreteTaskEvidence && hasRedesignSubstance
    if (earned) {
      satisfiedKcIds.push(crit.kcId)
    } else {
      missingCriteria.push(crit)
    }
  }

  const kc1DiagnosisOnly = !satisfiedKcIds.includes('KC1') && spottedKc1Diagnosis
  return { satisfiedKcIds, missingCriteria, kc1DiagnosisOnly }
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
  const startedAt = Date.now()
  const apiKey = process.env.GEMINI_API_KEY?.trim() ?? ''
  const configuredModel = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL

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
  const preDiag = diagnoseDfaSubmission(params.activity, cleanDiagnosis, cleanRedesign)
  const [facA, a0, a1, facB, b0, b1] = scenarioDesigns[params.activity.activityId]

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

  const targets = effectTargets(params.activity)
  const requestSocratic = params.tutorMode === 'socratic' && !isFinalSocraticTurn

  const modeInstruction =
    params.tutorMode === 'early_worked' || isFinalSocraticTurn
      ? [
          'MODE: Direct Personalized Feedback + Worked Solution Reveal (25-55 words, ZERO questions).',
          '1. Explicitly confirm any specific analytical move the learner got right (process-focused confirmation; never empty person praise).',
          '2. Concisely explain the exact "why" for any missing confound repair or error-table contrast, then direct them to compare with the Worked Redesign below.',
        ].join(' ')
      : [
          `MODE: Evidence-Based Socratic Scaffolding (Turn ${params.turnNumber} of ${maxTurns - 1} before bottom-out; 22-52 words total).`,
          'If BOTH KC1 and KC2 are completely mastered, congratulate their specific reasoning in tutorMessage (ask NO questions) and refer to the Worked Redesign.',
          'If incomplete, write tutorMessage as TWO tight sentences (22-52 words total) following Carvalho, Koedinger, & LearnLM principles:',
          '  - Sentence 1 (Specific Process Confirmation & Natural Uptake): If KC1 or any table effect is already correct, explicitly confirm that specific subgoal so the learner locks it in. Otherwise, weave their concrete observation naturally into your opening (NEVER start with "You wrote", and NEVER validate an incorrect claim).',
          `  - Sentence 2 (Single Targeted Socratic Question): End with EXACTLY ONE question mark (?) targeting ONLY the single highest-priority next gap (order: KC1 confound spot -> KC1 cell/form repair -> missing ${facA} / ${facB} marginal or interaction calculation -> bottleneck-matched instructional fix).`,
          `  - Use visible scenario factor names ("${facA}": ${a0} vs. ${a1}; "${facB}": ${b0} vs. ${b1}), NEVER bare "Factor A" or "Factor B", NEVER generic reflection ("How do you feel?"), and NEVER leak unspotted confound terms, uncomputed target numbers (${targets.mainA}, ${targets.mainB}, ${targets.interaction}), or the worked instructional fix!`,
          params.turnNumber >= 2
            ? '  - Turn 2 Escalation: Be more operationally concrete than Turn 1 by naming the exact cell pair or two marginal averages the learner should compare right now, without repeating Turn 1’s question.'
            : '  - Turn 1 Orientation: Guide attention to the specific cell contrast or marginal comparison that tests their hypothesis.',
          'Also extract hintAnchor (2-8 verbatim words from the learner’s current submission capturing their key hypothesis or observation, or "" if none).',
        ].join('\n')

  const systemInstruction = [
    'You are an expert Carnegie Mellon University learning-engineering Socratic tutor for Quantitative Cognitive Task Analysis: Difficulty Factors Assessment (DFA).',
    'Evaluate whether the current learner submission BOTH diagnoses and repairs (1) KC1: the 2x2 factorial task-contrast or form-counterbalancing confound AND (2) KC2: both signed marginal main effects, the signed 2x2 interaction (difference of differences, including 0), accurate bottleneck interpretation, and a concrete bottleneck-matched instructional redesign.',
    `Only include kcIds from [${validKcIds.join(', ')}] in satisfiedKcIds when BOTH the diagnosis AND concrete repair/instructional fix for that KC are substantively correct in the CURRENT submission.`,
    'Never award credit for numbers copied without attribution, single-row simple effects reported as main effects, or prior tutor hints. A and B refer to the first and second cell-code digits (Level 1 minus Level 0).',
    'For effectEvidence.mainA, mainB, and interaction, quote the exact short learner span reporting each rightly attributed signed value, its two marginal means in from/to or versus order, or "no interaction" when 0; use "" if missing or wrong. Set kc1DiagnosisOnly = true ONLY when the learner names the specific KC1 confound but omits a valid cell/form repair.',
    'Never use em-dashes (—).',
    modeInstruction,
  ].join('\n')

  const preCheckSummary = [
    `Pre-parsed arithmetic check on current submission: verifiedEffects=[${preDiag.verifiedEffects.join(', ')}], stillMissingEffects=[${preDiag.missingEffects.join(', ')}], detectedMathBug=${preDiag.detectedMathBug ?? 'none'}.`,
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
    process.env.GEMINI_API_BASE_URL?.trim() || 'https://generativelanguage.googleapis.com'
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
    const satisfiedSet = new Set(validKcIds.filter(k => rawSatisfied.includes(k)))
    const postDiag = diagnoseDfaSubmission(
      params.activity,
      cleanDiagnosis,
      cleanRedesign,
      parsed.effectEvidence ?? {}
    )
    const gaps = postDiag.missingEffects
    const vetoed = gaps.length > 0 && satisfiedSet.delete('KC2')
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
      const cellsObj = parseScenarioCells(params.activity)
      const publicRates = [cellsObj.e00, cellsObj.e10, cellsObj.e01, cellsObj.e11]
      const priorMsgs = (params.priorTurns ?? []).map(t => t.tutorMessage)
      const isValidLlmSocratic = validateGeneratedSocraticTurn({
        candidate: rawTutorText,
        activity: params.activity,
        learnerDiagnosis: cleanDiagnosis,
        learnerRedesign: cleanRedesign,
        kc1Met: satisfiedSet.has('KC1'),
        kc1DiagnosisOnly: parsed.kc1DiagnosisOnly === true,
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
            kc1Met: satisfiedSet.has('KC1'),
            kc1DiagnosisOnly: parsed.kc1DiagnosisOnly === true,
            verifiedEffects: postDiag.verifiedEffects,
            gaps,
            detectedMathBug: postDiag.detectedMathBug,
            suggestedAnchor: parsed.hintAnchor,
            previous: params.priorTurns?.at(-1)?.tutorMessage,
          })
    } else if (vetoed) {
      const earnedLead = satisfiedSet.has('KC1')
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
