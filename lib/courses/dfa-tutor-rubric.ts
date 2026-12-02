import type { AiTutorActivitySpec } from './registry'
import { scenarioDesigns } from './dfa-socratic-hint'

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
  const { mainA, mainB, interaction } = effectComparisons(activity)
  return { mainA: mainA[0] - mainA[1], mainB: mainB[0] - mainB[1], interaction: interaction[0] - interaction[1] }
}

// Names of the level-1 contrasts used in the published cell codes. Recognize
// common quantified prose offline, e.g. "composition raises errors by 34 points".
const factorNames: Record<string, [string, string]> = {
  P01: ['story(?: representation)?|stories', 'start[- ]unknown(?: position)?'],
  P02: ['2[- ]op(?: composition)?|two[- ]op(?:eration)?(?: composition)?|composition', '(?:reading |comprehension )?hints?'],
  P03: ['(?:nominal|text)(?: text)?(?: distractors?)?', 'extra numeric(?: distractors?)?'],
  P04: ['exclusive (?:bounds?|stop rules?)', '(?:loop )?nesting|nested(?: loops?)?'],
  P05: ['(?:keep[- ]all(?:[- ]customers| left)?|left joins?)', '(?:year |2026 )?filter(?:ing)?'],
  P06: ['tilt(?:ing|ed)?|orientation', 'base[- ]given|base angle(?: given)?'],
  P07: ['natural frequenc(?:y|ies)|frequenc(?:y|ies)', 'common(?: vs\\.? rare)?(?: base rates?| rarity)?'],
  P08: ['unlike(?: denominators?)?', 'borrowing'],
  P09: ['grams', 'limiting (?:checks?|reactant checks?)'],
  P10: ['graphs?|graph representation', 'slowing[- ]down'],
  P11: ['object[- ]first(?: clauses?)?', 'passive(?: voice)?'],
  P12: ['billed[- ]later(?: timing)?', 'partial[- ]year(?: proration)?'],
}

function factorSubjectPattern(activityId: string, key: 'mainA' | 'mainB'): string {
  const levelOne = factorNames[activityId]?.[key === 'mainA' ? 0 : 1] ?? ''
  const visibleFactor = scenarioDesigns[activityId]?.[key === 'mainA' ? 0 : 3] ?? ''
  const escapedVisible = visibleFactor
    .replace(/[.*+?^$(){}|[\]\\]/g, '\\$&')
    .replace(/[- ]+/g, '[- ]')
  return [levelOne, escapedVisible].filter(Boolean).join('|')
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

/**
 * Safe deterministic parser for pure arithmetic expressions (+, -, *, /, (), [])
 * with % stripped, e.g. "(12 + 26)/2 - (10 + 54)/2" or "(26 - 54) - (12 - 10)".
 * Returns NaN if the expression contains non-arithmetic tokens or unbalanced parens.
 */
function evaluateArithmeticSegment(raw: string): number {
  const cleaned = raw
    .replace(/%/g, '')
    .replace(/\[/g, '(')
    .replace(/\]/g, ')')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .trim()
  if (!cleaned || !/\d/.test(cleaned) || !/^[0-9+\-*/().\s]+$/.test(cleaned)) return NaN

  let pos = 0
  const skipWs = () => {
    while (pos < cleaned.length && /\s/.test(cleaned[pos])) pos += 1
  }

  const parseExpr = (): number => {
    let left = parseTerm()
    while (true) {
      skipWs()
      const op = cleaned[pos]
      if (op !== '+' && op !== '-') break
      pos += 1
      const right = parseTerm()
      left = op === '+' ? left + right : left - right
    }
    return left
  }

  const parseTerm = (): number => {
    let left = parseFactor()
    while (true) {
      skipWs()
      const op = cleaned[pos]
      if (op !== '*' && op !== '/') break
      pos += 1
      const right = parseFactor()
      if (op === '/' && right === 0) return NaN
      left = op === '*' ? left * right : left / right
    }
    return left
  }

  const parseFactor = (): number => {
    skipWs()
    if (cleaned[pos] === '+' || cleaned[pos] === '-') {
      const sign = cleaned[pos] === '-' ? -1 : 1
      pos += 1
      return sign * parseFactor()
    }
    if (cleaned[pos] === '(') {
      pos += 1
      const val = parseExpr()
      skipWs()
      if (cleaned[pos] !== ')') return NaN
      pos += 1
      return val
    }
    const start = pos
    while (pos < cleaned.length && /[0-9.]/.test(cleaned[pos])) pos += 1
    if (pos === start) return NaN
    const numStr = cleaned.slice(start, pos)
    if ((numStr.match(/\./g)?.length ?? 0) > 1) return NaN
    return Number(numStr)
  }

  const result = parseExpr()
  skipWs()
  return pos === cleaned.length && Number.isFinite(result) ? result : NaN
}

function buildLabelPattern(activityId: string, key: Effect): RegExp {
  const nonFactorPrefix = '(?<!\\b(?:part|cell|row|column|col|form|option|choice|item|group|question|team|model|plan)\\s+)'
  if (key === 'interaction') {
    return /\b(?:a\s*[×x*]\s*b\s+)?interaction\s*(?:=|:|is|was|of)\s*/gi
  }
  const letter = key === 'mainA' ? 'a' : 'b'
  const factorPat = factorSubjectPattern(activityId, key)
  const namedMain = factorPat ? `|(?:${factorPat})\\s+main\\s+effect\\s*(?:=|:|is|was|of)\\s*` : ''
  // Explicit "main effect of A" / "factor A" allows =, :, is, was, of; bare A/B requires "=" so "Part a: 10%" or "a of 4" never false-triggers.
  return new RegExp(
    `\\b(?:(?:main\\s+effect\\s+(?:of\\s+)?|factor\\s+)${letter}\\s*(?:=|:|is|was|of)\\s*${namedMain}|${nonFactorPrefix}${letter}\\s*=\\s*)`,
    'gi'
  )
}

function trimJuxtaposedNoteAndUnmatchedClose(raw: string): string {
  // Stop before a juxtaposed parenthetical note after a number/%, e.g. "+29% (40% - 11%)"
  const juxtaposed = raw.match(/\d\s*%?\s+[([[]/)
  let s = juxtaposed ? raw.slice(0, juxtaposed.index! + juxtaposed[0].length - 1).trim() : raw
  // Strip any unmatched trailing ")" or "]" when the whole "A = -13" sits inside "(A = -13)"
  while (s.endsWith(')') || s.endsWith(']')) {
    const openChar = s.endsWith(')') ? '(' : '['
    const closeChar = s.endsWith(')') ? ')' : ']'
    const opens = (s.match(new RegExp('\\' + openChar, 'g')) ?? []).length
    const closes = (s.match(new RegExp('\\' + closeChar, 'g')) ?? []).length
    if (closes > opens) s = s.slice(0, -1).trim()
    else break
  }
  return s
}

function labelledAnswers(activityId: string, text: string, key: Effect): number[] {
  const labelRe = buildLabelPattern(activityId, key)
  const results: number[] = []
  for (const match of text.matchAll(labelRe)) {
    const rest = text.slice(match.index! + match[0].length)
    const exprMatch = rest.match(/^[0-9+\-*/()[\].%\s=×÷]+/)
    if (!exprMatch) continue
    let rawChain = trimJuxtaposedNoteAndUnmatchedClose(exprMatch[0])
    // Trim trailing sentence-final period (e.g. "A = -13.") while preserving decimals ("12.5").
    rawChain = rawChain.replace(/\.(?!\d)\s*$/, '').trim()
    rawChain = trimJuxtaposedNoteAndUnmatchedClose(rawChain)
    if (!rawChain || !/\d/.test(rawChain)) continue

    const afterChain = rest.slice(rawChain.length)
    const segments = rawChain.split('=').map(s => s.trim()).filter(Boolean)
    if (!segments.length) continue
    const evaluated = segments.map(evaluateArithmeticSegment)
    if (evaluated.some(v => Number.isNaN(v))) {
      results.push(NaN)
      continue
    }
    const firstVal = evaluated[0]
    if (!evaluated.every(v => Math.abs(v - firstVal) < 1e-6)) {
      results.push(NaN)
      continue
    }
    let value = firstVal
    if (/^\s*(?:(?:percentage\s+)?points?\s+|pp\s+)?(?:lower|less)\b/i.test(afterChain)) {
      value = -Math.abs(value)
    }
    results.push(value)
  }
  return results
}

export function missingEffects(activity: AiTutorActivitySpec, learnerText: string, evidence: EffectEvidence = {}) {
  const comparisons = effectComparisons(activity)
  const text = normalize(learnerText).replace(/\ba\s*[×x*]\s*b\b(?:\s+interaction)?/g, 'interaction')
  return effectNames.filter(key => {
    const [exposed, baseline] = comparisons[key]
    // A wrong or conflicting explicitly labelled result overrides a model's interpretation.
    const answers = labelledAnswers(activity.activityId, text, key)
    if (answers.length) return !answers.every(value => Math.abs(value - (exposed - baseline)) < 1e-6)
    if (key === 'interaction') {
      if (/(?:^|[.;,]\s*)\s*(?:there (?:is|was) )?(?:no interaction|interaction (?:is|=) zero)\s*(?:[.;,:]|$)/.test(text)) return exposed !== baseline
    } else {
      const name = factorSubjectPattern(activity.activityId, key)
      if (name) {
        const change = '(?:increases?|raises?|adds?|lowers?|reduces?|decreases?|cuts?|drops?)'
        const result = '\\s+(?:the |overall |mean |error rates? |errors? |by )*[+-]?\\d+(?:\\.\\d+)?(?:\\s*(?:%|(?:percentage )?points?|pp)\\b)?'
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
    const factorPat = key === 'interaction' ? '' : factorSubjectPattern(activity.activityId, key)
    const subject = key === 'interaction' ? /\b(?:interaction|difference of differences|simple effects?)\b/
      : new RegExp('\\b(?:' + factorPat
        + '|factor ' + factor + '|main effect (?:of )?' + factor + '|'
        + (key === 'mainA' ? 'first factor' : 'second factor') + ')\\b')
    const attested = text.split(/;|[.!?](?:\s|$)/).some(sentence => subject.test(sentence) && literal.test(sentence))
    return !attested || !quoteSupports(quote, comparisons[key], key)
  })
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
  P10: /(?:height|positive (?:velocity|area)|v\s*(?:\(t\))?\s*>\s*0).{0,90}(?:slope|slowing|downward)|(?:slope|slowing|downward).{0,90}(?:height|positive (?:velocity|area)|v\s*(?:\(t\))?\s*>\s*0)/i,
  P11: /(?:pars|trac|identif|map).{0,90}(?:embedded|subject|object.first)/i,
  P12: /(?:month|prorat).{0,80}(?:timeline|count|fraction|3\/12)|(?:timeline|count).{0,80}month/i,
}
export function matchesInstruction(activity: AiTutorActivitySpec, redesign: string) {
  return instructionalTargets[activity.activityId]?.test(redesign) ?? false
}
