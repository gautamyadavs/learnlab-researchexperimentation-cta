import type { AiTutorActivitySpec } from './registry'

const effectNames = ['mainA', 'mainB', 'interaction'] as const
type Effect = typeof effectNames[number]
export type EffectEvidence = Partial<Record<Effect, string>>

// Read the four labelled rates the learner sees, including in older packages.
function effectComparisons(activity: AiTutorActivitySpec) {
  const cells = new Map(Array.from(activity.stem.matchAll(/\(E(00|10|01|11)\):\s*(\d+(?:\.\d+)?)%/g),
    match => [match[1], Number(match[2])] as const))
  if (cells.size !== 4) throw new Error('DFA scenario is missing a labelled error rate')
  const [e00, e10, e01, e11] = ['00', '10', '01', '11'].map(cell => cells.get(cell)!)
  return {
    mainA: [(e10 + e11) / 2, (e00 + e01) / 2],
    mainB: [(e01 + e11) / 2, (e00 + e10) / 2],
    interaction: [e11 - e01, e10 - e00],
  }
}

export function effectTargets(activity: AiTutorActivitySpec) {
  const {mainA, mainB, interaction} = effectComparisons(activity)
  return { mainA: mainA[0] - mainA[1], mainB: mainB[0] - mainB[1], interaction: interaction[0] - interaction[1] }
}

const labels: Record<Effect, string> = {
  mainA: '(?:main\\s+effect\\s+(?:of\\s+)?)?(?:factor\\s+)?A',
  mainB: '(?:main\\s+effect\\s+(?:of\\s+)?)?(?:factor\\s+)?B',
  interaction: '(?:A\\s*[×x*]\\s*B\\s+)?interaction',
}
// Names of the level-1 contrasts used in the published cell codes. Recognize
// common quantified prose offline, e.g. "composition raises errors by 34 points".
const factorNames: Record<string, [string, string]> = {
  P01: ['story(?: representation)?|stories', 'start[- ]unknown(?: position)?'],
  P02: ['composition|two[- ]operation composition', '(?:reading )?hints?'],
  P03: ['(?:nominal|text) distractors?', '(?:extra )?numeric distractors?'],
  P04: ['exclusive (?:bounds?|stop rules?)', '(?:loop )?nesting'],
  P05: ['(?:keep[- ]all(?: customers)?|left joins?)', '(?:year |2026 )?filter(?:ing)?'],
  P06: ['tilt(?:ing)?|orientation', 'base[- ]given|base angle given'],
  P07: ['natural frequenc(?:y|ies)', 'common(?: base rates?)?'],
  P08: ['unlike denominators?', 'borrowing'],
  P09: ['grams', 'limiting (?:checks?|reactant checks?)'],
  P10: ['graphs?|graph representation', 'slowing down'],
  P11: ['object[- ]first(?: clauses?)?', 'passive(?: voice)?'],
  P12: ['billed[- ]later(?: timing)?', 'partial[- ]year(?: proration)?'],
}

function normalize(text: string) {
  return text.toLowerCase().replace(/[−–]/g, '-').replace(/\s+/g, ' ').trim()
}

const numericToken = /(?<![\w.])[+-]?\s*\d+(?:\.\d+)?(?!\w|\.\d)/g

function quoteSupports(quote: string, comparison: number[], key: Effect) {
  const [exposed, baseline] = comparison
  const expected = exposed - baseline
  if (key === 'interaction' && expected === 0 && /^(?:no interaction|zero interaction|interaction (?:is )?zero)$/.test(quote)) return true
  const numbers = Array.from(quote.matchAll(numericToken), m => Number(m[0].replace(/\s/g, '')))
  if (numbers.length === 2) {
    if (/\bfrom\b.*\bto\b/.test(quote)) return numbers[0] === baseline && numbers[1] === exposed
    return /\b(?:vs\.?|versus|compared (?:with|to))\b/.test(quote) && numbers[0] === exposed && numbers[1] === baseline
  }
  if (numbers.length !== 1) return false
  const decrease = /\b(?:lower(?:s|ed|ing)?|less|decreas\w*|reduc\w*|drop\w*|cuts?|fell|negative|minus)\b/.test(quote)
  return (decrease ? -Math.abs(numbers[0]) : numbers[0]) === expected
}

function labelledAnswers(text: string, key: Effect) {
  const number = '([+-]?\\s*\\d+(?:\\.\\d+)?)'
  // Read the result or a two-term subtraction, optionally followed by its result.
  const pattern = '\\b' + labels[key] + '\\s*(?:=|:|is|was|of)\\s*\\(?\\s*' + number
    + '\\s*%?(?:\\s*-\\s*' + number + '\\s*%?)?\\s*\\)?(?:\\s*=\\s*' + number + ')?'
  return Array.from(text.matchAll(new RegExp(pattern, 'gi')), match => {
    const asNumber = (s: string) => Number(s.replace(/\s/g, ''))
    let value = asNumber(match[1])
    if (match[2]) value -= asNumber(match[2])
    if (match[3] && value !== asNumber(match[3])) return NaN
    const tail = text.slice(match.index! + match[0].length)
    if (/^\s*[+*/=×÷-]\s*\d/.test(tail)) return NaN
    if (/^\s*(?:(?:percentage )?points?\s+)?(?:lower|less)\b/.test(tail)) return -Math.abs(value)
    return value
  })
}

export function missingEffects(activity: AiTutorActivitySpec, learnerText: string, evidence: EffectEvidence = {}) {
  const comparisons = effectComparisons(activity)
  const text = normalize(learnerText).replace(/\ba\s*[×x*]\s*b\b(?:\s+interaction)?/g, 'interaction')
  return effectNames.filter(key => {
    const [exposed, baseline] = comparisons[key]
    // A wrong or conflicting explicitly labelled result overrides a model's interpretation.
    const answers = labelledAnswers(text, key)
    if (answers.length) return !answers.every(value => value === exposed - baseline)
    if (key === 'interaction') {
      if (/(?:^|[.;,]\s*)\s*(?:there (?:is|was) )?(?:no interaction|interaction (?:is|=) zero)\s*(?:[.;,:]|$)/.test(text)) return exposed !== baseline
    } else {
      const name = factorNames[activity.activityId]?.[key === 'mainA' ? 0 : 1]
      if (name) {
        const change = '(?:increases?|raises?|adds?|lowers?|reduces?|decreases?|cuts?|drops?)'
        const result = '\\s+(?:the |overall |error rates? |errors? |by )*[+-]?\\d+(?:\\.\\d+)?(?:\\s*(?:%|(?:percentage )?points?|pp)\\b)?'
        const claims = Array.from(text.matchAll(new RegExp('\\b(?:' + name + ')\\s+(' + change + result + ')', 'gi')))
        if (claims.length) return !claims.every(match => quoteSupports(match[1], comparisons[key], key))
      }
    }
    const raw = evidence[key]
    if (typeof raw !== 'string' || !raw.trim()) return true
    const quote = normalize(raw)
    // Match a literal learner span, never a number embedded in a larger or signed number.
    const escaped = quote.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&')
    const literal = new RegExp('(?<![\\w+\\-.])' + escaped + '(?!\\w|\\.\\d)')
    const factor = key === 'mainA' ? 'a' : 'b'
    const subject = key === 'interaction' ? /\b(?:interaction|difference of differences|simple effects?)\b/
      : new RegExp('\\b(?:' + factorNames[activity.activityId]?.[key === 'mainA' ? 0 : 1]
        + '|factor ' + factor + '|main effect (?:of )?' + factor + '|'
        + (key === 'mainA' ? 'representation|operator count|first factor' : 'unknown position|second factor') + ')\\b')
    const attested = text.split(/;|[.!?](?:\s|$)/).some(sentence => subject.test(sentence) && literal.test(sentence))
    return !attested || !quoteSupports(quote, comparisons[key], key)
  })
}

// Each reviewed question asks for one piece of evidence without giving the solution.
const questions = {
  contrast: ['What unintended difference do you see between two tasks that should be comparable?',
    'Which feature changes besides the factor the study meant to vary?'],
  repair: ['How would you revise the task set to isolate the intended comparison?',
    'What change to your design would remove the confound you identified?'],
  mainA: ['What is the marginal effect of factor A on the error rate in percentage points?',
    'What difference do you get between the two factor A marginal means?'],
  mainB: ['What is the marginal effect of factor B on the error rate in percentage points?',
    'What difference do you get between the two factor B marginal means?'],
  interaction: ['What is the difference between the two simple effects in percentage points?',
    'What interaction do you obtain from the four error rates?'],
  instruction: ['What instructional change would address the difficulty shown by your analysis?',
    'Which learner difficulty should your proposed instruction target?'],
} as const

export function allowedHints(kc1Met: boolean, gaps: readonly Effect[], kc1DiagnosisOnly: boolean) {
  const focus = kc1Met ? gaps[0] ?? 'instruction' : kc1DiagnosisOnly ? 'repair' : 'contrast'
  return questions[focus]
}

export function chooseHint(pair: readonly string[], candidate: string, previous: string | undefined) {
  const available = pair.filter(question => question !== previous)
  return available.includes(candidate) ? candidate : available[0]
}

// During an outage the instructional redesign must still address the scenario's bottleneck.
const instructionalTargets: Record<string, RegExp> = {
  P01: /(?:stor(?:y|ies)|informal|grounded).{0,90}(?:equation|symbolic)|(?:equation|symbolic).{0,90}(?:stor(?:y|ies)|informal|grounded)/i,
  P02: /(?:compos|nest|group|substitut).{0,65}(?:operation|expression|72|variable)|\(\s*72\s*-\s*m\s*\)\s*\/\s*4/i,
  P03: /(?:reject|exclud|filter|identif|select|distinguish).{0,70}(?:numeric|nominal|categorical)/i,
  P04: /(?:exclusive|endpoint|stop rule).{0,90}(?:nest|single.loop)|single.loop.{0,90}(?:exclusive|endpoint)/i,
  P05: /(?:left join|keep.all|null|unmatched|blank).{0,90}(?:filter|on.clause)|(?:filter|on.clause).{0,90}(?:null|unmatched|blank)/i,
  P06: /(?:base angle|equal leg|isosceles).{0,90}(?:tilt|rotat)|(?:tilt|rotat).{0,90}(?:base angle|equal leg|isosceles)/i,
  P07: /(?:convert|translat|represent|rewrite).{0,90}(?:count|frequenc)/i,
  P08: /(?:regroup|borrow).{0,80}(?:whole|fraction|n\/n|mixed)/i,
  P09: /(?:ratio|coefficient).{0,90}(?:reactant|mole|limiting)|(?:reactant|mole|limiting).{0,90}(?:ratio|coefficient)/i,
  P10: /(?:height|positive velocity).{0,90}(?:slope|slowing)|(?:slope|slowing).{0,90}(?:height|positive velocity)/i,
  P11: /(?:pars|trac|identif|map).{0,90}(?:embedded|subject|object.first)/i,
  P12: /(?:month|prorat).{0,80}(?:timeline|count|fraction|3\/12)|(?:timeline|count).{0,80}month/i,
}
export function matchesInstruction(activity: AiTutorActivitySpec, redesign: string) {
  return instructionalTargets[activity.activityId]?.test(redesign) ?? false
}
