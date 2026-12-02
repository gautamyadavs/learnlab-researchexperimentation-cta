import type { AiTutorActivitySpec, AiTutorRubricCriterion } from './registry'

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

export const AI_TUTOR_PROMPT_VERSION = 'ai01_dfa_gemini_v1.2'
const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash'
const GEMINI_TIMEOUT_MS = 8_000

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

/**
 * Deterministic rubric-keyword evaluator used when GEMINI_API_KEY is unset,
 * during offline tests, or if the Gemini API times out / returns HTTP 429/5xx.
 */
export function evaluateDeterministicRubric(params: {
  criteria: AiTutorRubricCriterion[]
  learnerDiagnosis: string
  learnerRedesign: string
}): { satisfiedKcIds: string[]; missingCriteria: AiTutorRubricCriterion[] } {
  const combinedLower = `${params.learnerDiagnosis} ${params.learnerRedesign}`.toLowerCase()
  // Require substantive redesign text too (at least 15 chars referencing a task/instructional fix action)
  const hasRedesignSubstance =
    params.learnerRedesign.trim().length >= 15 &&
    /\b(?:keep|hold|match|same|equal|equat|replace|rewrite|remove|isolat|counterbalanc|latin|whole|integer|variable|substitut|decompos|practice|scaffold|target|drill|inductive|symbol|sequence|bridge|on-clause|where|regroup|borrow|ratio|prorat|timeline|clause|convert|translate|cell|fix)/i.test(
      params.learnerRedesign
    )

  const satisfiedKcIds: string[] = []
  const missingCriteria: AiTutorRubricCriterion[] = []

  for (const crit of params.criteria) {
    const matchedKeyword = crit.detectionKeywords.some(kw =>
      combinedLower.includes(kw.toLowerCase())
    )
    if (matchedKeyword && hasRedesignSubstance) {
      satisfiedKcIds.push(crit.kcId)
    } else {
      missingCriteria.push(crit)
    }
  }

  return { satisfiedKcIds, missingCriteria }
}

function buildFallbackResult(params: {
  activity: AiTutorActivitySpec
  tutorMode: AiTutorMode
  turnNumber: number
  learnerDiagnosis: string
  learnerRedesign: string
  latencyMs: number
  modelId: string
}): EvaluateAiTutorTurnResult {
  const { satisfiedKcIds, missingCriteria } = evaluateDeterministicRubric({
    criteria: params.activity.rubricCriteria,
    learnerDiagnosis: params.learnerDiagnosis,
    learnerRedesign: params.learnerRedesign,
  })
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
    const tutorMessage = allCriteriaMet
      ? 'Strong DFA audit! You caught both the 2x2 task-contrast flaw and the error-table misinterpretation, and specified a clean redesign. Compare your solution with the Worked DFA Audit & Redesign below.'
      : `${missingCriteria.map(c => c.conciseDiagnosis).join(' ')} Review the Worked DFA Audit & Redesign below before moving to the next scenario.`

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

  // Socratic mode (up to maxTurns)
  if (allCriteriaMet) {
    return {
      allCriteriaMet: true,
      satisfiedKcIds,
      missingKcIds: [],
      errorLabel: 'complete_diagnosis_and_redesign',
      tutorMessage:
        'Spot on! You diagnosed both the 2x2 task-contrast flaw and the error-table bottleneck, with a clean redesign. Compare your work with the Worked DFA Audit & Redesign below.',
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
    const summary = missingCriteria.map(c => c.conciseDiagnosis).join(' ')
    return {
      allCriteriaMet: false,
      satisfiedKcIds,
      missingKcIds,
      errorLabel,
      tutorMessage: clampWords(
        `Good effort across ${maxTurns} turns. ${summary} Study the Worked DFA Audit & Redesign below to consolidate both fixes.`,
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

  // Turns 1..2 with missing criteria: ask ONE focused Socratic question on the first missing flaw
  const targetCriterion = missingCriteria[0]
  const praisePrefix =
    satisfiedKcIds.length > 0
      ? `You nailed one core part (${satisfiedKcIds.join(', ')}). Now for the remaining DFA issue: `
      : ''
  return {
    allCriteriaMet: false,
    satisfiedKcIds,
    missingKcIds,
    errorLabel,
    tutorMessage: `${praisePrefix}${targetCriterion.socraticQuestion}`,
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
      learnerDiagnosis: cleanDiagnosis,
      learnerRedesign: cleanRedesign,
      latencyMs: Math.max(0, Date.now() - startedAt),
      modelId: 'deterministic-rubric-fallback',
    })
  }

  const maxTurns = params.activity.maxSocraticTurns || 3
  const isFinalSocraticTurn = params.tutorMode === 'socratic' && params.turnNumber >= maxTurns
  const validKcIds = params.activity.rubricCriteria.map(c => c.kcId)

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
              `Turn ${t.turnNumber} Tutor Feedback: ${t.tutorMessage}`
          )
          .join('\n\n')
      : 'None (Turn 1).'

  const modeInstruction =
    params.tutorMode === 'early_worked' || isFinalSocraticTurn
      ? 'MODE: CONCISE PERSONALIZED DIAGNOSIS (<= 55 words). Briefly acknowledge any criterion the learner got right, clearly name and explain any missing/inaccurate 2x2 task-contrast flaw or error-table/instructional gap in plain language, and invite them to study the Worked DFA Audit & Redesign card shown below. Do NOT ask open questions.'
      : 'MODE: SOCRATIC ERROR PROBING (<= 50 words). If BOTH KC1 (2x2 task/form contrast + repair) AND KC2 (2x2 error-table main effect/interaction diagnosis + targeted instructional fix) are satisfied, praise briefly and invite them to check the Worked Redesign below. Otherwise, acknowledge any KC already satisfied in <= 12 words, then ask EXACTLY ONE concrete, pointed Socratic question targeting the highest-priority missing flaw or missing fix WITHOUT naming the answer or giving away the fix.'

  const systemInstruction = [
    'You are an instructional tutor for Carnegie Mellon University learning-engineering students studying Quantitative Cognitive Task Analysis: Difficulty Factors Assessment (DFA).',
    'Evaluate whether the learner has BOTH diagnosed and repaired (1) the KC1 2x2 factorial task-contrast or Latin-square form confound AND (2) the KC2 2x2 error-rate table main-effect/interaction misinterpretation and bottleneck-matched instructional redesign.',
    `Only return kcIds from [${validKcIds.join(', ')}] in satisfiedKcIds when BOTH the diagnosis AND concrete repair/instructional fix for that KC are substantively correct.`,
    'Never use em-dashes (—). Keep tone encouraging, rigorous, and concise.',
    modeInstruction,
  ].join(' ')

  const userPrompt = [
    `SCENARIO (${params.activity.title}):`,
    params.activity.stem,
    '',
    'HIDDEN RUBRIC CRITERIA:',
    rubricText,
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
          temperature: 0.2,
          maxOutputTokens: 280,
          responseMimeType: 'application/json',
          thinkingConfig: {
            thinkingBudget: 0,
          },
          responseSchema: {
            type: 'OBJECT',
            required: ['satisfiedKcIds', 'errorLabel', 'tutorMessage'],
            properties: {
              satisfiedKcIds: {
                type: 'ARRAY',
                items: { type: 'STRING' },
              },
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
      satisfiedKcIds?: unknown
      errorLabel?: unknown
      tutorMessage?: unknown
    }

    if (typeof parsed.tutorMessage !== 'string' || !parsed.tutorMessage.trim()) {
      throw new Error('Empty tutorMessage from Gemini')
    }

    const rawSatisfied = Array.isArray(parsed.satisfiedKcIds)
      ? parsed.satisfiedKcIds.map(String)
      : []
    const satisfiedSet = new Set(validKcIds.filter(k => rawSatisfied.includes(k)))
    const satisfiedKcIds = validKcIds.filter(k => satisfiedSet.has(k))
    const missingKcIds = validKcIds.filter(k => !satisfiedSet.has(k))
    const allCriteriaMet = missingKcIds.length === 0

    const workedSolutionShown =
      params.tutorMode === 'early_worked' ||
      params.tutorMode === 'template_feedback' ||
      allCriteriaMet ||
      params.turnNumber >= maxTurns
    const scenarioResolved = workedSolutionShown

    const rawErrorLabel =
      typeof parsed.errorLabel === 'string' && parsed.errorLabel.trim()
        ? parsed.errorLabel.trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 75)
        : allCriteriaMet
          ? 'complete_diagnosis_and_redesign'
          : `missing_${missingKcIds.map(k => k.toLowerCase()).join('_')}`

    let cleanedMessage = clampWords(parsed.tutorMessage, 70)
    // Guardrail: in non-final Socratic turns when criteria are missing, ensure tutorMessage ends with a question mark
    if (
      params.tutorMode === 'socratic' &&
      !allCriteriaMet &&
      params.turnNumber < maxTurns &&
      !cleanedMessage.includes('?')
    ) {
      const firstMissing = params.activity.rubricCriteria.find(c => missingKcIds.includes(c.kcId))
      if (firstMissing) {
        cleanedMessage = `${cleanedMessage} ${firstMissing.socraticQuestion}`
      }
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
      learnerDiagnosis: cleanDiagnosis,
      learnerRedesign: cleanRedesign,
      latencyMs: Math.max(0, Date.now() - startedAt),
      modelId: 'deterministic-rubric-fallback',
    })
  }
}
