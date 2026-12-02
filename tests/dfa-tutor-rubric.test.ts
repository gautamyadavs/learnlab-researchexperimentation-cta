import assert from 'node:assert/strict'
import test from 'node:test'
import {
  socraticHint,
  validateGeneratedSocraticTurn,
} from '../lib/courses/dfa-socratic-hint'
import {
  diagnoseDfaSubmission,
  effectTargets,
  missingEffects,
  parseScenarioCells,
} from '../lib/courses/dfa-tutor-rubric'
import { getCoursePackage, type AiTutorActivitySpec } from '../lib/courses/registry'
import {
  evaluateDeterministicKc1,
  evaluateWithGeminiTutor,
  setGeminiFetchForTests,
} from '../lib/courses/gemini-tutor'

const course = getCoursePackage('dfa_ai01_v1')!
const first = course.activities.P01 as AiTutorActivitySpec

test('each published table requires both signed marginal effects and the interaction', () => {
  const expected = [
    [-13, 29, -30],
    [34, -2, 0],
    [28, 2, 0],
    [18, 20, 0],
    [25, 23, 42],
    [19, 20, 32],
    [-36, -20, 24],
    [6, 34, 0],
    [7, 35, 2],
    [18, 20, 32],
    [29, 7, 2],
    [4, 26, 0],
  ]
  for (const [i, values] of expected.entries()) {
    const a = course.activities['P' + String(i + 1).padStart(2, '0')] as AiTutorActivitySpec
    assert.deepEqual(Object.values(effectTargets(a)), values, a.activityId)
    const labels = ['A', 'B', 'interaction']
    const parts = values.map((v, j) => labels[j] + ' = ' + v)
    assert.deepEqual(missingEffects(a, parts.join('; ')), [])
    for (let j = 0; j < 3; j++) {
      assert.equal(missingEffects(a, parts.filter((_, k) => k !== j).join('; ')).length, 1)
      assert.equal(
        missingEffects(a, parts.map((p, k) => (k === j ? labels[j] + ' = ' + (values[j] + 1) : p)).join('; ')).length,
        1
      )
    }
  }
  assert.deepEqual(missingEffects(first, 'A = 19 - 32 = -13; B = 40 - 11; interaction = -28 - 2.'), [])
  assert.deepEqual(missingEffects(first, 'A = 19 - 32 = +13; B = 29; interaction = -30.'), ['mainA'])
  const second = course.activities.P02 as AiTutorActivitySpec
  assert.deepEqual(
    missingEffects(
      second,
      'Composition increases errors by 34 percentage points. Hints lower errors by 2 points. There is no interaction.'
    ),
    []
  )
  assert.deepEqual(
    missingEffects(
      second,
      'Composition increases errors by 34 points. Hints increase errors by 2 points. There is no interaction.'
    ),
    ['mainB']
  )
  assert.deepEqual(
    missingEffects(
      first,
      'Story goes from 32 to 19. Unknown position has 40 versus 11. The interaction is -30.',
      { mainA: 'from 32 to 19', mainB: '40 versus 11', interaction: '-30' }
    ),
    []
  )
  assert.deepEqual(missingEffects(first, 'A = -13; B = +29; A × B = -30'), [])
  assert.deepEqual(
    missingEffects(first, 'I copied -13, +29 and -30 numbers.', {
      mainA: '-13',
      mainB: '+29',
      interaction: '-30',
    }),
    ['mainA', 'mainB', 'interaction']
  )
  assert.deepEqual(missingEffects(first, 'A = +29, B = -13, interaction = −30.'), ['mainA', 'mainB'])
  assert.deepEqual(
    missingEffects(
      first,
      'Story was 13 points lower. Start unknown added 29 points. The interaction was -30 points.',
      { mainA: '13 points lower', mainB: '29 points', interaction: '-30 points' }
    ),
    []
  )
  assert.deepEqual(
    missingEffects(first, '54% versus 26%. I would teach equations.', {
      mainA: '-13',
      mainB: '+29',
      interaction: '-30',
    }),
    ['mainA', 'mainB', 'interaction']
  )
})

test('Generate-Then-Validate preserves valid Gemini Socratic turns and repairs leaky or compound drafts', async () => {
  const previousKey = process.env.GEMINI_API_KEY
  process.env.GEMINI_API_KEY = 'synthetic'

  // 1. Valid, research-aligned Gemini Socratic turn is preserved verbatim!
  const validDraft =
    'Good catch equating Cell 11 to whole numbers so representation is cleanly isolated! Building on your start-unknown comparison (54% vs. 26%), how many signed percentage points does representation shift error once you average in the result-unknown row?'
  setGeminiFetchForTests(async () =>
    Response.json({
      candidates: [
        {
          content: {
            parts: [
              {
                text: JSON.stringify({
                  satisfiedKcIds: ['KC1'],
                  kc1DiagnosisOnly: false,
                  errorLabel: 'missing_kc2',
                  tutorMessage: validDraft,
                  hintAnchor: '54% versus 26%',
                  effectEvidence: { mainA: '', mainB: '', interaction: '' },
                }),
              },
            ],
          },
        },
      ],
    })
  )
  try {
    const request = {
      activity: first,
      tutorMode: 'socratic' as const,
      turnNumber: 1,
      learnerDiagnosis: 'One cell uses decimal amounts. Start-unknown equations had 54% versus 26% errors.',
      learnerRedesign: 'Keep whole numbers 6, 66, and 84 and scaffold the bridge from story to equation.',
    }
    const preserved = await evaluateWithGeminiTutor(request)
    assert.equal(preserved.fallbackUsed, false)
    assert.equal(preserved.workedSolutionShown, false)
    assert.equal(preserved.tutorMessage, validDraft)

    // 2. Leaky / compound Gemini Socratic draft is blocked and repaired by socraticHint!
    const leakyCompound =
      'Use whole numbers and note main effect A = -13. What is the main effect and how would you repair Cell 11?'
    setGeminiFetchForTests(async () =>
      Response.json({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    satisfiedKcIds: ['KC1', 'KC2'],
                    kc1DiagnosisOnly: false,
                    errorLabel: 'complete',
                    tutorMessage: leakyCompound,
                    hintAnchor: '',
                    effectEvidence: { mainA: '-13', mainB: '+29', interaction: '-30' },
                  }),
                },
              ],
            },
          },
        ],
      })
    )
    const repaired = await evaluateWithGeminiTutor(request)
    assert.equal(repaired.fallbackUsed, false)
    assert.deepEqual(repaired.missingKcIds, ['KC2'])
    assert.equal(repaired.workedSolutionShown, false)
    assert.match(repaired.tutorMessage, /representation/)
    assert.match(repaired.tutorMessage, /Good catch/i)
    assert.doesNotMatch(repaired.tutorMessage, /-13|factor [ab]\b|worked redesign/i)
    assert.equal(repaired.tutorMessage.match(/\?/g)?.length, 1)

    // 3. Turn 3 bottom-out reveals worked redesign cleanly
    const last = await evaluateWithGeminiTutor({ ...request, turnNumber: 3 })
    assert.equal(last.workedSolutionShown, true)
    assert.equal(last.allCriteriaMet, false)
    assert.notEqual(last.tutorMessage, leakyCompound)

    // 4. Validator directly rejects KC1 confound spoilers & KC2 target-number spoilers
    const cellsObj = parseScenarioCells(first)
    const pubRates = [cellsObj.e00, cellsObj.e10, cellsObj.e01, cellsObj.e11]
    assert.equal(
      validateGeneratedSocraticTurn({
        candidate:
          'Wording varies across prompts, so look closely at Cell 11. Did you notice Cell 11 uses decimals instead of whole numbers as representation changes?',
        activity: first,
        learnerDiagnosis: 'The long wording makes it harder.',
        learnerRedesign: 'Shorten the wording.',
        kc1Met: false,
        kc1DiagnosisOnly: false,
        gaps: ['mainA', 'mainB', 'interaction'],
        targets: effectTargets(first),
        publicCellRates: pubRates,
        priorTutorMessages: [],
      }),
      false
    )
    assert.equal(
      validateGeneratedSocraticTurn({
        candidate:
          'Good catch isolating the 2x2 task design! Since representation lowers error by 13 points overall, what is the unknown position main effect?',
        activity: first,
        learnerDiagnosis: 'Cell 11 uses decimals.',
        learnerRedesign: 'Use whole numbers 6, 66, and 84.',
        kc1Met: true,
        kc1DiagnosisOnly: false,
        gaps: ['mainA', 'mainB', 'interaction'],
        targets: effectTargets(first),
        publicCellRates: pubRates,
        priorTutorMessages: [],
      }),
      false
    )
  } finally {
    setGeminiFetchForTests(null)
    if (previousKey === undefined) delete process.env.GEMINI_API_KEY
    else process.env.GEMINI_API_KEY = previousKey
  }
})

test('Socratic hints use natural uptake (never robotic "You wrote"), confirm earned subgoals, and diagnose misconceptions', () => {
  const base = {
    activity: first,
    learnerDiagnosis: 'I think the long wording is what makes this harder.',
    learnerRedesign: 'I would simplify the text.',
    kc1Met: false,
    kc1DiagnosisOnly: false,
    gaps: ['mainA'] as const,
  }
  const wording1 = socraticHint({ ...base, turnNumber: 1, suggestedAnchor: 'long wording' })
  const wording2 = socraticHint({
    ...base,
    turnNumber: 2,
    suggestedAnchor: 'long wording',
    previous: wording1,
  })
  assert.doesNotMatch(wording1, /^You wrote/i)
  assert.doesNotMatch(wording2, /^You wrote/i)
  assert.match(wording1, /“long wording”/)
  assert.notEqual(wording1, wording2)
  assert.match(wording2, /Cells 01 and 11/)

  // Sign-reversal misconception detection & Socratic probe
  const signFlipDiag = diagnoseDfaSubmission(
    first,
    'Cell 11 uses decimals. Main effect of A = +13%, B = +29%, interaction = -30%.',
    'Replace Cell 11 with whole numbers 6, 66, and 84.'
  )
  assert.equal(signFlipDiag.detectedMathBug, 'sign_reversal_mainA')
  const signFlipHint = socraticHint({
    activity: first,
    turnNumber: 1,
    learnerDiagnosis: 'Cell 11 uses decimals. Main effect of A = +13%, B = +29%, interaction = -30%.',
    learnerRedesign: 'Replace Cell 11 with whole numbers 6, 66, and 84.',
    kc1Met: true,
    kc1DiagnosisOnly: false,
    verifiedEffects: signFlipDiag.verifiedEffects,
    gaps: signFlipDiag.missingEffects,
    detectedMathBug: signFlipDiag.detectedMathBug,
  })
  assert.match(signFlipHint, /unknown position, and the interaction/i)
  assert.match(signFlipHint, /direction on representation/i)
  assert.doesNotMatch(signFlipHint, /-13/)

  // Diagonal cell subtraction misconception on P03
  const p03 = course.activities.P03 as AiTutorActivitySpec
  const diagBug = diagnoseDfaSubmission(
    p03,
    'Use a 4-story Latin square. Cell 11 has 42% error vs. 12% in Cell 00, showing a 30-point interaction.',
    'Rotate 4 stories across 4 forms and teach students to ignore text columns.'
  )
  assert.equal(diagBug.detectedMathBug, 'diagonal_cell_subtraction')
  const diagHint = socraticHint({
    activity: p03,
    turnNumber: 1,
    learnerDiagnosis: 'Use a 4-story Latin square. Cell 11 has 42% error vs. 12% in Cell 00.',
    learnerRedesign: 'Rotate 4 stories across 4 forms.',
    kc1Met: true,
    kc1DiagnosisOnly: false,
    verifiedEffects: diagBug.verifiedEffects,
    gaps: diagBug.missingEffects,
    detectedMathBug: diagBug.detectedMathBug,
  })
  assert.match(diagHint, /Cell 11 directly against Cell 00 changes both/i)
  assert.equal(diagHint.match(/\?/g)?.length, 1)
})

test('all twelve scenarios use the visible factor names for both main effects and the interaction', () => {
  for (const act of Object.values(course.activities)) {
    if (act.subtype !== 'oli_ai_tutor') continue
    const base = {
      activity: act,
      learnerDiagnosis: 'I compared the error rates.',
      learnerRedesign: 'I would check the conditions.',
      kc1Met: true,
      kc1DiagnosisOnly: false,
    }
    for (const gap of ['mainA', 'mainB', 'interaction'] as const) {
      const hint = socraticHint({ ...base, gaps: [gap] })
      const names = act.stem.match(/crossing (.*?) \(0 = .*?\) (?:with|and) (.*?) \(0 = /)
      assert.ok(names, act.activityId)
      for (const name of names.slice(1)) {
        assert.ok(hint.toLowerCase().includes(name.toLowerCase().replace(/ column$/, '')), hint)
      }
      assert.doesNotMatch(hint, /factor [ab]\b|^You wrote/i)
      assert.equal(hint.match(/\?/g)?.length, 1)
    }
  }
})

test('multi-term marginal formulas, P03-P12 visible factor names, Part a: prefixes, and empty Socratic tutorMessage are accepted', async () => {
  assert.deepEqual(
    missingEffects(
      first,
      'A = (12 + 26)/2 - (10 + 54)/2 = -13%; B = (54 + 26)/2 - (10 + 12)/2 = +29%; Interaction = (26 - 54) - (12 - 10) = -30%.',
      { mainA: '-13%', mainB: '+29%', interaction: '-30%' }
    ),
    []
  )
  assert.deepEqual(missingEffects(first, first.workedRedesign.flaw2Fix, {}), [])

  const p02 = course.activities.P02 as AiTutorActivitySpec
  assert.deepEqual(
    missingEffects(p02, 'A = +34%, B = -2%, Interaction = (46 - 12) - (48 - 14) = 0%.', {}),
    []
  )

  const p04 = course.activities.P04 as AiTutorActivitySpec
  assert.deepEqual(
    missingEffects(
      p04,
      'Loop stop rule increases error rate by 18 percentage points. Loop depth increases error rate by 20 percentage points. There is no interaction.',
      {}
    ),
    []
  )

  assert.deepEqual(
    missingEffects(
      first,
      'Part a: 10% in E00 vs 54% in E01. Main effect of A = -13, Main effect of B = +29, Interaction = -30.',
      {}
    ),
    []
  )

  const previousKey = process.env.GEMINI_API_KEY
  process.env.GEMINI_API_KEY = 'synthetic'
  setGeminiFetchForTests(async () =>
    Response.json({
      candidates: [
        {
          content: {
            parts: [
              {
                text: JSON.stringify({
                  satisfiedKcIds: ['KC1'],
                  kc1DiagnosisOnly: false,
                  errorLabel: 'missing_kc2',
                  tutorMessage: '',
                  hintAnchor: 'equation errors exceed story errors',
                  effectEvidence: { mainA: '', mainB: '', interaction: '' },
                }),
              },
            ],
          },
        },
      ],
    })
  )
  try {
    const turn = await evaluateWithGeminiTutor({
      activity: first,
      tutorMode: 'socratic',
      turnNumber: 1,
      learnerDiagnosis:
        'Cell 11 uses decimals. At start-unknown, equation errors exceed story errors (54% vs 26%).',
      learnerRedesign: 'Replace decimals with whole numbers 6, 66, and 84.',
    })
    assert.equal(turn.fallbackUsed, false)
    assert.deepEqual(turn.satisfiedKcIds, ['KC1'])
    assert.equal(turn.workedSolutionShown, false)
    assert.match(turn.tutorMessage, /Good catch/i)
    assert.match(turn.tutorMessage, /equation errors exceed story errors/)
  } finally {
    setGeminiFetchForTests(null)
    if (previousKey === undefined) delete process.env.GEMINI_API_KEY
    else process.env.GEMINI_API_KEY = previousKey
  }

  // Visible factor-name direct equations (e.g. "Cash timing = +4%, month span = +26%") & P01-P12 KC1 matchers
  const p12 = course.activities.P12 as AiTutorActivitySpec
  assert.deepEqual(
    missingEffects(p12, 'Cash timing = +4%, month span = +26%, interaction = 0% (no interaction).', {}),
    []
  )
  for (let i = 1; i <= 12; i++) {
    const id = 'P' + String(i).padStart(2, '0')
    const act = course.activities[id] as AiTutorActivitySpec
    const kc1 = act.rubricCriteria.find(c => c.kcId === 'KC1')!
    const evalRes = evaluateDeterministicKc1(act, kc1.requiredConcept, act.workedRedesign.flaw1Fix)
    assert.equal(evalRes.kc1Earned, true, `${id} workedRedesign.flaw1Fix must satisfy KC1`)
  }
})

