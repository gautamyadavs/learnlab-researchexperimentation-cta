import type { AiTutorActivitySpec } from './registry'

// The names and levels are public in each scenario. Only these labels and the
// learner's own words enter a question; the hidden rubric and worked card do not.
const designs: Record<string, [string, string, string, string, string, string]> = {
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

type Focus = 'contrast' | 'repair' | 'mainA' | 'mainB' | 'interaction' | 'instruction'

interface HintInput {
  activity: AiTutorActivitySpec
  learnerDiagnosis: string
  learnerRedesign: string
  kc1Met: boolean
  kc1DiagnosisOnly: boolean
  gaps: readonly ('mainA' | 'mainB' | 'interaction')[]
  previous?: string
  suggestedAnchor?: unknown
}

function learnerPhrase(input: HintInput, focus: Focus) {
  const writing = [input.learnerDiagnosis, input.learnerRedesign]
  if (focus === 'repair' || focus === 'instruction') writing.reverse()
  const text = writing.join('\n')
  // Accept a short, contiguous phrase. Always display the spelling from the
  // submission. A provider's suggested question or invented feedback is discarded.
  const suggested = typeof input.suggestedAnchor === 'string' ? input.suggestedAnchor.trim() : ''
  if (/^[\p{L}\d%]+(?:[ ’'\-]+[\p{L}\d%]+){1,9}$/u.test(suggested) && suggested.length <= 80
    && /[a-z]{3}/i.test(suggested) && !/^(?:I think|I would|I am not sure|the problem|the learner)$/i.test(suggested)) {
    const escaped = suggested.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&')
    const exact = text.match(new RegExp('(?<![\\p{L}\\d])' + escaped + '(?![\\p{L}\\d])', 'iu'))
    if (exact) return exact[0]
  }
  // Offline and malformed responses use an observation from the same submission.
  const patterns = focus === 'contrast' || focus === 'repair'
    ? [/\b(?:different|same|matching|unmatched) (?:number formats?|values?|units?|contexts?)\b/i,
       /\b(?:long|short|longer|shorter|complex|confusing) (?:wording|sentences?|instructions?)\b/i]
    : [/\b(?:higher|lower|more|fewer) errors? (?:in|across) both (?:rows|columns)\b/i,
       /\b(?:equation|story) errors? (?:exceed|surpass|are higher than|are lower than) (?:story|equation) errors?\b/i]
  for (const pattern of patterns) {
    const match = text.match(pattern)
    if (match) return match[0]
  }
  for (const field of writing) {
    for (const clause of field.split(/[.,;:!?\n]/)) {
      const phrase = clause.trim().replace(/^I (?:think|believe|would|noticed|see) (?:that )?/i, '')
        .split(/\s+/).slice(0, 10).join(' ')
      if (/^[\p{L}\d%]+(?:[ ’'\-]+[\p{L}\d%]+){1,11}$/u.test(phrase) && phrase.length <= 80) return phrase
    }
  }
  return ''
}

export function socraticHint(input: HintInput): string {
  const [a, a0, a1, b, b0, b1] = designs[input.activity.activityId]
  const focus: Focus = input.kc1Met ? input.gaps.at(0) ?? 'instruction' : input.kc1DiagnosisOnly ? 'repair' : 'contrast'
  const anchor = learnerPhrase(input, focus)
  const pair = input.activity.activityId === 'P07' ? '00 and 10' : '01 and 11'
  let probes: [string, string]
  if (focus === 'contrast' && input.activity.activityId === 'P03') {
    probes = [
      `What feature of the quiz form could affect later responses independently of the ${a} and the ${b}?`,
      `Across combinations of the nominal text distractor and extra numeric distractor, what might the learner recognize from an earlier task?`,
    ]
  } else if (focus === 'contrast' && /wording|word length|long (?:word|sentence)|time to read/i.test(input.learnerDiagnosis + ' ' + input.learnerRedesign)) {
    probes = [
      `Holding ${b} constant, how would you use the ${a} contrast (${a0} versus ${a1}) to test your explanation about wording?`,
      `In Cells ${pair}, what difference in the work itself could you check alongside your explanation about wording as ${a} changes?`,
    ]
  } else {
    switch (focus) {
      case 'contrast':
        probes = [
          `With ${b} held constant, where can you pinpoint an unintended difference as ${a} changes from ${a0} to ${a1}?`,
          `Comparing Cells ${pair}, what changes about the learner’s task besides ${a}?`,
        ]
        break
      case 'repair':
        probes = [
          `How would your redesign preserve the intended contrast in ${a} at the same ${b}?`,
          `How would you check whether your revised tasks still isolate ${a}?`,
        ]
        break
      case 'mainA':
      case 'mainB': {
        const [factor, from, to, other] = focus === 'mainA' ? [a,a0,a1,b] : [b,b0,b1,a]
        probes = [
          `Averaging over both levels of ${other}, by how many percentage points does the error rate change with ${factor} from ${from} to ${to}?`,
          `Which two marginal means would you compare to measure the overall effect of ${factor} (${from} versus ${to})?`,
        ]
        // A simple effect is useful evidence, but it covers only one level of the other factor.
        const observation = input.learnerDiagnosis.toLowerCase()
        const otherLevels = focus === 'mainA' ? [b0, b1] : [a0, a1]
        const discussed = otherLevels.filter(level => observation.includes(level))
        const statedEstimate = focus === 'mainA' ? /\b(?:factor )?a\s*[=:]\s*[+−-]?\d/i : /\b(?:factor )?b\s*[=:]\s*[+−-]?\d/i
        if (statedEstimate.test(input.learnerDiagnosis + ' ' + input.learnerRedesign)) {
          probes[0] = `Which two marginal means did you use for your estimate of the effect of ${factor} (${from} to ${to})?`
        } else if (discussed.length === 1 && observation.includes(from) && observation.includes(to)) {
          const remaining = otherLevels.find(level => level !== discussed[0])
          probes[0] = `Starting from your ${discussed[0]} comparison, what is the overall effect of ${factor} (${from} to ${to}) in percentage points once you include the ${remaining} cases?`
        } else if (/both (?:rows|columns)|across (?:both|the two) (?:rows|columns|levels)/i.test(observation)) {
          probes[0] = `Across both ${other} conditions, by how many percentage points does the mean error rate change when ${factor} goes from ${from} to ${to}?`
        }
        break
      }
      case 'interaction':
        probes = [
          `How much does the effect of ${a} change between the two ${b} levels, in percentage points?`,
          `What difference do you get when you compare the ${a} contrast at ${b1} with the same contrast at ${b0}?`,
        ]
        break
      case 'instruction':
        probes = [
          `Given your results for ${a} and ${b}, which specific learner difficulty should your instruction address?`,
          `How would your proposed instruction help a learner with the difficulty visible in your ${a} by ${b} comparison?`,
        ]
    }
  }
  const question = input.previous?.endsWith(probes[0]) ? probes[1] : probes[0]
  return anchor ? `You wrote “${anchor}”. ${question}` : question
}
