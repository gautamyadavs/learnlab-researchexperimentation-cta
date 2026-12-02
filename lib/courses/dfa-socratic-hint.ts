import type { AiTutorActivitySpec } from './registry'
import type { DfaMathMisconception } from './dfa-tutor-rubric'

// The names and levels are public in each scenario. Only these labels and the
// learner's own words enter a question; the hidden rubric and worked card do not.
export const scenarioDesigns: Record<string, [string, string, string, string, string, string]> = {
  P01: ['representation', 'equation', 'story', 'unknown position', 'result-unknown', 'start-unknown'],
  P02: ['operator count', 'one operation', 'two operations', 'reading hint', 'no hint', 'comprehension hint'],
  P03: ['nominal text distractor', 'absent', 'present', 'extra numeric distractor', 'absent', 'present'],
  P04: ['loop stop rule', 'inclusive', 'exclusive', 'loop depth', 'single', 'nested'],
  P05: ['join type', 'matched-only', 'keep-all', 'year filter', 'no filter', '2026 filter'],
  P06: ['figure orientation', 'upright', 'tilted', 'given angle role', 'vertex angle', 'base angle'],
  P07: ['numerical format', 'percentages', 'natural frequencies', 'condition rarity', 'rare', 'common'],
  P08: ['denominator match', 'like', 'unlike', 'whole-number borrowing', 'unneeded', 'required'],
  P09: ['input unit', 'moles', 'grams', 'limiting check', 'excess stated', 'limiting check required'],
  P10: ['representation', 'velocity formula', 'velocity-time graph', 'trend', 'speeding up', 'slowing down'],
  P11: ['embedded clause order', 'subject-first', 'object-first', 'main verb voice', 'active', 'passive'],
  P12: ['cash timing', 'prepaid', 'billed later', 'month span', 'full year', 'partial year'],
}

// Scenario-specific KC1 confound spoilers that MUST NOT be leaked before the learner spots KC1.
export const kc1SpoilerTerms: Record<string, RegExp> = {
  P01: /\b(?:decimals?|whole numbers?|integers?|6\.50|66\.40|85\.90)\b/i,
  P02: /\b(?:constant\s+12|\$12|replaces?\s+m|pure arithmetic)\b/i,
  P03: /\b(?:latin[- ]square|counterbalanc\w*|carryover|four stories|4\s+distinct)\b/i,
  P04: /\b(?:early[- ]exit|break rule|stopping before i|range\(i\)|9[- ]pair)\b/i,
  P05: /\b(?:group by|having|\$500|regional grouping)\b/i,
  P06: /\b(?:tangent circle|secant|exterior angle|circle theorem\w*)\b/i,
  P07: /\b(?:tree diagram|visual tree)\b/i,
  P08: /\b(?:9\/12|4\/12|3\/12|8\/12|4\s+1\/4)\b/i,
  P09: /\b(?:unbalanced|molar mass\w*|32\s*g\/mol|grams\s+h2o)\b/i,
  P10: /\b(?:cross\w*\s+zero|-6\s*m\/s|reverse motion|total distance|14\s*m\/s|2\s*m\/s|net forward displacement)\b/i,
  P11: /\b(?:reversible human|inanimate|\bunles\w*\b)\b/i,
  P12: /\b(?:compound interest|quarterly|2%\s+fee|10,000|oct\s*1|3\/12|\$1,200\s*\*\s*\(3\/12\))\b/i,
}

type Focus = 'contrast' | 'repair' | 'mainA' | 'mainB' | 'interaction' | 'instruction'

export interface HintInput {
  activity: AiTutorActivitySpec
  turnNumber?: number
  learnerDiagnosis: string
  learnerRedesign: string
  kc1Met: boolean
  kc1DiagnosisOnly: boolean
  verifiedEffects?: readonly ('mainA' | 'mainB' | 'interaction')[]
  gaps: readonly ('mainA' | 'mainB' | 'interaction')[]
  detectedMathBug?: DfaMathMisconception
  previous?: string
  suggestedAnchor?: unknown
}

export function extractLearnerPhrase(input: HintInput, focus: Focus): string {
  const writing =
    focus === 'repair' || focus === 'instruction'
      ? [input.learnerRedesign, input.learnerDiagnosis]
      : [input.learnerDiagnosis]
  const suggested =
    typeof input.suggestedAnchor === 'string' ? input.suggestedAnchor.trim().toLowerCase() : ''
  const patterns =
    focus === 'contrast' || focus === 'repair'
      ? [
          /\b(?:different|same|matching|unmatched) (?:number formats?|values?|units?|contexts?)\b/i,
          /\b(?:long|short|longer|shorter|complex|confusing) (?:wording|sentences?|instructions?)\b/i,
        ]
      : [
          /\b(?:higher|lower|more|fewer) errors? (?:in|across) both (?:rows|columns)\b/i,
          /\b(?:equation|story) errors? (?:exceed|surpass|are higher than|are lower than) (?:story|equation) errors?\b/i,
        ]
  let firstClause = ''
  for (const field of writing) {
    for (const pattern of patterns) {
      const match = field.match(pattern)
      if (match) return match[0]
    }
    // Split on sentence punctuation or non-numeric commas so "6, 66, and 84" stays intact
    for (const clause of field.split(/(?:[.;:!?]+(?=\s|$)|(?<!\d),(?!\s*\d)(?=\s)|[\r\n]+)/u)) {
      const phrase = clause
        .trim()
        .replace(/^(?:and|but|so|then)\s+/i, '')
        .replace(/^I (?:think|believe|would|noticed|see) (?:that )?/i, '')
      const words = phrase.split(/\s+/)
      if (
        phrase.length > 80 ||
        words.length < 2 ||
        words.length > 10 ||
        !words.every(word => /^[\p{L}\d%]+(?:[’'-][\p{L}\d%]+)*$/u.test(word))
      ) {
        continue
      }
      if (suggested && phrase.toLowerCase().includes(suggested)) return phrase
      if (!firstClause) firstClause = phrase
    }
  }
  return firstClause
}

/**
 * Builds Sentence 1 (Uptake & Specific Process Praise — Chen, Carvalho, & Koedinger, AIED 2025;
 * Asher & Carvalho, 2025; Demszky et al., 2021) without robotic parroting.
 */
function buildUptakeLead(input: HintInput, focus: Focus, anchor: string): string {
  const [a, , , b] = scenarioDesigns[input.activity.activityId]
  const verified = input.verifiedEffects ?? []
  const turn = input.turnNumber ?? 1

  // 1. When KC1 is already mastered, explicitly lock it in (+ any verified table contrasts)
  // so the learner never wastes fixed-clock time redoing correct work.
  if (input.kc1Met) {
    const effectLabels = verified.map(eff =>
      eff === 'mainA' ? `${a}` : eff === 'mainB' ? `${b}` : 'the interaction'
    )
    if (focus === 'instruction') {
      return anchor
        ? `Your 2x2 contrast repair and table calculations are exact, and you proposed “${anchor}”.`
        : `Your 2x2 contrast repair and all three table effects (${a}, ${b}, and interaction) are exact.`
    }
    if (effectLabels.length === 1) {
      return `Your 2x2 design repair and ${effectLabels[0]} calculation are right on target.`
    }
    if (effectLabels.length >= 2) {
      return `Your 2x2 design repair, ${effectLabels.slice(0, -1).join(', ')}, and ${effectLabels.at(-1)} calculations are right on target.`
    }
    return anchor && !input.previous?.includes(`“${anchor}”`)
      ? `Good catch isolating the 2x2 design flaw and noting “${anchor}”.`
      : `Good catch isolating and repairing the 2x2 task-design confound.`
  }

  // 2. When KC1 confound was spotted cleanly, but its cell/form repair is still incomplete
  if (focus === 'repair') {
    return anchor
      ? `You pinpointed the unintended task confound, and proposed “${anchor}”.`
      : `You pinpointed the unintended task confound in the 2x2 design.`
  }

  // 3. When KC1 is still unspotted: confirm verified table effects if any, or use natural uptake
  if (verified.length === 3) {
    return `Your signed 2x2 table contrasts (${a}, ${b}, and interaction) are exact, so let's check the task prompts themselves.`
  }
  if (!anchor) return ''
  if (turn >= 2 && input.previous?.includes(`“${anchor}”`)) {
    return `Keeping your hypothesis about “${anchor}” in mind, look directly at the task mechanics.`
  }
  return `Starting from your observation about “${anchor}”, let's test whether another variable shifted.`
}

/**
 * Research-grounded Socratic turn generator (Carvalho, Asher, Lin, Koedinger, & LearnLM):
 * - Sentence 1: Specific process confirmation of earned subgoals + natural uptake of learner's phrase.
 * - Sentence 2: Exactly ONE targeted, fast-to-verify question addressing the specific misconception
 *   or highest-priority missing subgoal, escalating in specificity from Turn 1 to Turn 2.
 */
export function socraticHint(input: HintInput): string {
  const [a, a0, a1, b, b0, b1] = scenarioDesigns[input.activity.activityId]
  const focus: Focus = input.kc1Met
    ? (input.gaps.at(0) ?? 'instruction')
    : input.kc1DiagnosisOnly
      ? 'repair'
      : 'contrast'
  const anchor = extractLearnerPhrase(input, focus)
  const lead = buildUptakeLead(input, focus, anchor)
  const pair = input.activity.activityId === 'P07' ? '00 and 10' : '01 and 11'
  const combined = `${input.learnerDiagnosis} ${input.learnerRedesign}`
  const bug = input.detectedMathBug ?? null

  let probes: [string, string]

  // Misconception-specific Socratic probes (MathDial / LearnLM / Carvalho & Koedinger)
  if (input.kc1Met && bug === 'diagonal_cell_subtraction') {
    probes = [
      `Comparing Cell 11 directly against Cell 00 changes both ${a} and ${b} at once: what happens when you compare the ${a} shift at ${b0} separately from ${b1}?`,
      `To avoid mixing ${a} and ${b} in a diagonal jump, what are the two row averages for ${b} (${b0} versus ${b1}) and two column averages for ${a}?`,
    ]
  } else if (
    input.kc1Met &&
    (bug === 'sign_reversal_mainA' || bug === 'sign_reversal_mainB')
  ) {
    const [factor, from, to] = bug === 'sign_reversal_mainA' ? [a, a0, a1] : [b, b0, b1]
    probes = [
      `Check the direction on ${factor}: moving from ${from} (0) to ${to} (1), does the marginal mean error rate increase or decrease?`,
      `Using Level 1 minus Level 0 for ${factor} (${to} minus ${from}), what sign do you get when you subtract those two marginal means?`,
    ]
  } else if (input.kc1Met && bug === 'sign_reversal_interaction') {
    probes = [
      `Check the sign of the interaction: when you subtract the ${a} simple effect at ${b0} from the ${a} simple effect at ${b1}, is that difference positive or negative?`,
      `Compute (E11 - E01) minus (E10 - E00) for ${a} across ${b1} versus ${b0}: what signed percentage-point difference do you get?`,
    ]
  } else if (input.kc1Met && bug === 'false_interaction_on_additive') {
    probes = [
      `Before concluding ${a} and ${b} interact, compare the ${a} error jump at ${b0} (E10 - E00) with the ${a} jump at ${b1} (E11 - E01): how much do those two simple effects actually differ?`,
      `Subtract the ${a} effect at ${b0} from the ${a} effect at ${b1}: does ${b} amplify ${a}'s penalty, or are the two main effects purely additive?`,
    ]
  } else if (focus === 'contrast' && input.activity.activityId === 'P03') {
    probes = [
      `What feature of administering all four quiz questions back-to-back on the same story could distort error rates independently of ${a} and ${b}?`,
      `If every student works the same dataset across Questions 1 to 4, how could earlier items change performance across ${a} and ${b} combinations?`,
    ]
  } else if (
    focus === 'contrast' &&
    /wording|word length|long (?:word|sentence)|time to read/i.test(combined)
  ) {
    probes = [
      `Holding ${b} constant, how can you compare the ${a} contrast (${a0} versus ${a1}) to check whether wording is really the only thing changing?`,
      `Compare Cells ${pair} side by side at the same ${b}: what concrete step in the task itself changes alongside wording as ${a} shifts from ${a0} to ${a1}?`,
    ]
  } else {
    switch (focus) {
      case 'contrast':
        probes = [
          `With ${b} held constant, where do the four cell prompts introduce an extra difference besides changing ${a} from ${a0} to ${a1}?`,
          `Inspect Cells ${pair} line by line: what requirement or value changes in the learner's task besides ${a}?`,
        ]
        break
      case 'repair':
        probes = [
          `How would you rewrite that confounded prompt so it holds constant everything except ${a} (${a0} versus ${a1}) at the same ${b}?`,
          `Which exact numbers, structure, or counterbalanced form rule in your redesign guarantees ${a} and ${b} are cleanly isolated?`,
        ]
        break
      case 'mainA':
      case 'mainB': {
        const [factor, from, to, other] =
          focus === 'mainA' ? [a, a0, a1, b] : [b, b0, b1, a]
        probes = [
          `Averaging across both levels of ${other}, by how many signed percentage points does error change when ${factor} moves from ${from} to ${to}?`,
          `Average the two ${to} cells and subtract the average of the two ${from} cells (across ${other}): what signed percentage-point main effect do you get for ${factor}?`,
        ]
        const observation = input.learnerDiagnosis.toLowerCase()
        const otherLevels = focus === 'mainA' ? [b0, b1] : [a0, a1]
        const discussed = otherLevels.filter(level => observation.includes(level))
        const statedEstimate =
          focus === 'mainA'
            ? /\b(?:factor )?a\s*[=:]\s*[+−-]?\d/i
            : /\b(?:factor )?b\s*[=:]\s*[+−-]?\d/i
        if (
          statedEstimate.test(combined) ||
          bug === 'single_level_simple_effect_mainA' ||
          bug === 'single_level_simple_effect_mainB'
        ) {
          probes[0] = `Check both levels of ${other}: what marginal mean error do you get for ${to} versus ${from} when estimating the overall effect of ${factor}?`
        } else if (
          discussed.length === 1 &&
          observation.includes(from) &&
          observation.includes(to)
        ) {
          const remaining = otherLevels.find(level => level !== discussed[0])
          probes[0] = `Building on your ${discussed[0]} comparison, what is the overall signed percentage-point effect of ${factor} (${from} to ${to}) once you average in the ${remaining} row?`
        } else if (
          /both (?:rows|columns)|across (?:both|the two) (?:rows|columns|levels)/i.test(observation)
        ) {
          probes[0] = `Across both ${other} conditions, by how many signed percentage points does the mean error rate shift when ${factor} moves from ${from} to ${to}?`
        }
        break
      }
      case 'interaction':
        probes = [
          `How many signed percentage points does the effect of ${a} (${a0} to ${a1}) change when ${b} shifts from ${b0} to ${b1}?`,
          `Subtract the ${a} simple effect at ${b0} (E10 - E00) from the ${a} simple effect at ${b1} (E11 - E01): what signed interaction value do you get?`,
        ]
        break
      case 'instruction':
        probes = [
          `Given those error rates across ${a} and ${b}, which specific high-error bottleneck transition should your instructional redesign target instead of general practice?`,
          `How can your instructional activity directly scaffold the exact cognitive step where ${a} and ${b} produce the highest error rate?`,
        ]
    }
  }

  // Progressive escalation: prefer probe[1] (more operational) on Turn 2+ or if probe[0] was already asked
  const useSecondProbe =
    Boolean(input.previous && input.previous.includes(probes[0])) ||
    ((input.turnNumber ?? 1) >= 2 && Boolean(input.previous && !input.previous.includes(probes[1])))
  const question = useSecondProbe ? probes[1] : probes[0]
  return lead ? `${lead} ${question}` : question
}

/**
 * Carvalho's "Generate-Then-Validate" + SocraGate inference-time pedagogical validator.
 * Accepts Gemini's natural, personalized Socratic turn ONLY when all 6 safety & KLI
 * pedagogical invariants hold; otherwise returns false so `socraticHint` repairs it.
 */
export function validateGeneratedSocraticTurn(params: {
  candidate: string
  activity: AiTutorActivitySpec
  learnerDiagnosis: string
  learnerRedesign: string
  kc1Met: boolean
  kc1DiagnosisOnly: boolean
  gaps: readonly ('mainA' | 'mainB' | 'interaction')[]
  targets: { mainA: number; mainB: number; interaction: number }
  publicCellRates: number[]
  priorTutorMessages: string[]
}): boolean {
  const text = params.candidate.replace(/\u2014/g, ', ').replace(/\s+/g, ' ').trim()
  if (!text) return false

  // 1. Concise cognitive-load budget (14-60 words) & no robotic "You wrote" parrot
  const words = text.split(' ')
  if (words.length < 14 || words.length > 60) return false
  if (/^you wrote\b/i.test(text)) return false

  // 2. Single-question discipline: exactly one "?" at the end of the turn
  const qCount = (text.match(/\?/g) ?? []).length
  if (qCount !== 1 || !text.endsWith('?')) return false

  // 3. Never mention Worked Redesign prematurely or print bare internal jargon ("Factor A/B", "KC1/KC2", "mainA/B")
  if (/\bworked (?:dfa|redesign|audit|solution)\b/i.test(text)) return false
  if (/\bfactor\s+[ab]\b|\bkc[12]\b|\bmain[ab]\b/i.test(text)) return false

  // 4. Must ground the question in at least one visible scenario factor or level name
  const designTerms = scenarioDesigns[params.activity.activityId]
  const lower = text.toLowerCase()
  if (!designTerms.some(term => lower.includes(term.toLowerCase()))) return false

  const learnerCombinedLower = `${params.learnerDiagnosis} ${params.learnerRedesign}`.toLowerCase()

  // 5. Anti-leakage on KC1 confound when learner has not yet spotted KC1
  if (!params.kc1Met && !params.kc1DiagnosisOnly) {
    const spoilerRe = kc1SpoilerTerms[params.activity.activityId]
    if (spoilerRe) {
      const leakedMatch = text.match(spoilerRe)
      if (leakedMatch && !learnerCombinedLower.includes(leakedMatch[0].toLowerCase())) {
        return false
      }
    }
  }

  // 6. Anti-leakage on uncomputed non-zero KC2 target effect magnitudes
  const publicSet = new Set([0, 1, 2, 3, 4, 10, 11, ...params.publicCellRates.map(n => Math.abs(n))])
  for (const gap of params.gaps) {
    const targetMag = Math.abs(params.targets[gap])
    if (targetMag === 0 || publicSet.has(targetMag)) continue
    const numRe = new RegExp(`(?<![\\w.])${targetMag}(?!\\w|\\.\\d)`)
    if (numRe.test(text) && !numRe.test(learnerCombinedLower)) {
      return false
    }
  }

  // 7. If KC1 is already earned, must include positive uptake/confirmation rather than ignoring earned work
  if (
    params.kc1Met &&
    !/\b(?:good|nice|right|spot[- ]on|exact\w*|solid|correct\w*|success\w*|accurat\w*|cleanly|isolat\w*|caught|repair\w*|equat\w*|valid\w*|pinpoint\w*|identif\w*|diagnos\w*|nail\w*|strong)\b/i.test(
      text
    )
  ) {
    return false
  }

  // 8. Non-repetition across turns: final question sentence must not duplicate a prior turn's question
  const currentQuestion = text.split(/(?<=[.!])\s+/).at(-1)?.toLowerCase() ?? lower
  if (
    params.priorTutorMessages.some(prev => {
      const prevQ = prev.trim().split(/(?<=[.!])\s+/).at(-1)?.toLowerCase() ?? prev.toLowerCase()
      return prevQ === currentQuestion
    })
  ) {
    return false
  }

  return true
}
