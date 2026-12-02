import assert from 'node:assert/strict'
import test from 'node:test'
import { socraticHint } from '../lib/courses/dfa-socratic-hint'
import { effectTargets, missingEffects } from '../lib/courses/dfa-tutor-rubric'
import { getCoursePackage, type AiTutorActivitySpec } from '../lib/courses/registry'
import { evaluateWithGeminiTutor, setGeminiFetchForTests } from '../lib/courses/gemini-tutor'

const course = getCoursePackage('dfa_ai01_v1')!
const first = course.activities.P01 as AiTutorActivitySpec

test('each published table requires both signed marginal effects and the interaction', () => {
  const expected = [
    [-13,29,-30], [34,-2,0], [28,2,0], [18,20,0], [25,23,42], [19,20,32],
    [-36,-20,24], [6,34,0], [7,35,2], [18,20,32], [29,7,2], [4,26,0],
  ]
  for (const [i, values] of expected.entries()) {
    const a = course.activities['P' + String(i+1).padStart(2,'0')] as AiTutorActivitySpec
    assert.deepEqual(Object.values(effectTargets(a)), values, a.activityId)
    const labels = ['A', 'B', 'interaction']
    const parts = values.map((v,j) => labels[j] + ' = ' + v)
    assert.deepEqual(missingEffects(a, parts.join('; ')), [])
    for (let j=0; j<3; j++) {
      assert.equal(missingEffects(a, parts.filter((_,k)=>k!==j).join('; ')).length, 1)
      assert.equal(missingEffects(a, parts.map((p,k)=>k===j ? labels[j]+' = '+(values[j]+1) : p).join('; ')).length, 1)
    }
  }
  assert.deepEqual(missingEffects(first,'A = 19 - 32 = -13; B = 40 - 11; interaction = -28 - 2.'), [])
  assert.deepEqual(missingEffects(first,'A = 19 - 32 = +13; B = 29; interaction = -30.'), ['mainA'])
  const second = course.activities.P02 as AiTutorActivitySpec
  assert.deepEqual(missingEffects(second,'Composition increases errors by 34 percentage points. Hints lower errors by 2 points. There is no interaction.'), [])
  assert.deepEqual(missingEffects(second,'Composition increases errors by 34 points. Hints increase errors by 2 points. There is no interaction.'), ['mainB'])
  assert.deepEqual(missingEffects(first,'Story goes from 32 to 19. Unknown position has 40 versus 11. The interaction is -30.',
    {mainA:'from 32 to 19',mainB:'40 versus 11',interaction:'-30'}), [])
  assert.deepEqual(missingEffects(first,'A = -13; B = +29; A × B = -30'), [])
  assert.deepEqual(missingEffects(first,'I copied -13, +29 and -30 numbers.', {mainA:'-13',mainB:'+29',interaction:'-30'}), ['mainA','mainB','interaction'])
  assert.deepEqual(missingEffects(first,'A = +29, B = -13, interaction = −30.'), ['mainA','mainB'])
  assert.deepEqual(missingEffects(first,'Story was 13 points lower. Start unknown added 29 points. The interaction was -30 points.',
    {mainA:'13 points lower', mainB:'29 points', interaction:'-30 points'}), [])
  assert.deepEqual(missingEffects(first,'54% versus 26%. I would teach equations.',
    {mainA:'-13',mainB:'+29',interaction:'-30'}), ['mainA','mainB','interaction'])
})

test('incorrect Gemini mastery and unsolicited fixes cannot unlock or leak a Socratic solution', async () => {
  const previousKey = process.env.GEMINI_API_KEY
  process.env.GEMINI_API_KEY = 'synthetic'
  const compound = 'Use whole numbers. What is the main effect and how would you repair Cell 11?'
  const decoded = { satisfiedKcIds:['KC1','KC2'], kc1DiagnosisOnly:false, errorLabel:'complete', tutorMessage:compound,
    effectEvidence:{mainA:'-13',mainB:'+29',interaction:'-30'} }
  setGeminiFetchForTests(async () => Response.json({candidates:[{content:{parts:[{text:JSON.stringify(decoded)}]}}]}))
  try {
    const request = {activity:first, tutorMode:'socratic' as const, turnNumber:1,
      learnerDiagnosis:'One cell uses decimal amounts. Start-unknown equations had 54% versus 26% errors.',
      learnerRedesign:'Keep whole numbers and scaffold the bridge from story to equation.'}
    const turn = await evaluateWithGeminiTutor(request)
    assert.equal(turn.fallbackUsed,false)
    assert.deepEqual(turn.missingKcIds,['KC2'])
    assert.equal(turn.workedSolutionShown,false)
    assert.match(turn.tutorMessage, /representation/)
    assert.doesNotMatch(turn.tutorMessage, /use whole numbers|factor [ab]\b/i)
    assert.equal(turn.tutorMessage.match(/\?/g)?.length, 1)
    const last = await evaluateWithGeminiTutor({...request,turnNumber:3})
    assert.equal(last.workedSolutionShown,true)
    assert.equal(last.allCriteriaMet,false)
    assert.notEqual(last.tutorMessage,compound)
    delete process.env.GEMINI_API_KEY
    const offline = await evaluateWithGeminiTutor(request)
    assert.equal(offline.allCriteriaMet,false)
    const complete = {...request, learnerDiagnosis:request.learnerDiagnosis+' A = -13; B = +29; interaction = -30.'}
    assert.equal((await evaluateWithGeminiTutor(complete)).allCriteriaMet,true)
    assert.equal((await evaluateWithGeminiTutor({...complete,learnerRedesign:'Keep the numbers the same.'})).allCriteriaMet,false)
  } finally {
    setGeminiFetchForTests(null)
    if (previousKey === undefined) delete process.env.GEMINI_API_KEY
    else process.env.GEMINI_API_KEY=previousKey
  }
})

test('hints ground the question in the current learner claim and identify the scenario factors', () => {
  const base = {activity:first, learnerDiagnosis:'The long wording makes it harder.', learnerRedesign:'I would simplify the text.',
    kc1Met:false, kc1DiagnosisOnly:false, gaps:['mainA'] as const}
  const wording = socraticHint({...base, suggestedAnchor:'long wording'})
  const numbers = socraticHint({...base, learnerDiagnosis:'I notice different number formats.', learnerRedesign:'I would compare the cells.'})
  assert.match(wording, /“long wording”/)
  assert.match(wording, /test your explanation about wording/)
  assert.match(numbers, /“different number formats”/)
  assert.doesNotMatch(numbers, /wording/)
  const repeat = socraticHint({...base, previous:wording})
  assert.match(repeat, /Cells 01 and 11/)
  assert.notEqual(repeat, wording)
  const row = socraticHint({...base,kc1Met:true, learnerDiagnosis:'At start-unknown, equation errors exceed story errors.'})
  assert.match(row, /start-unknown comparison/)
  assert.match(row, /result-unknown/)
  const second = course.activities.P02 as AiTutorActivitySpec
  const across = socraticHint({...base,activity:second,kc1Met:true,learnerDiagnosis:'Two-operation problems have higher error in both rows.'})
  assert.match(across, /higher error in both rows/)
  assert.match(across, /operator count/)
  assert.match(across, /reading hint/)
  const repair = socraticHint({...base,kc1DiagnosisOnly:true,learnerRedesign:'I would change the task sequence.',suggestedAnchor:'change the task sequence'})
  assert.match(repair, /change the task sequence/)
  assert.match(repair, /your redesign/)
  const target = socraticHint({...base,activity:second,kc1Met:true,gaps:[],learnerRedesign:'I would teach glossary words.',suggestedAnchor:'teach glossary words'})
  assert.match(target, /teach glossary words/)
  assert.match(target, /specific learner difficulty/)
  const invented = socraticHint({...base, suggestedAnchor:'replace the decimal values'})
  assert.doesNotMatch(invented, /decimal|whole numbers|replace/)
  for (const hint of [wording,numbers,repeat,row,across,repair,target,invented]) {
    assert.equal(hint.match(/\?/g)?.length, 1)
    assert.doesNotMatch(hint, /factor [ab]\b|worked redesign|54%|34%/i)
  }
})

test('Socratic hints quote a complete learner observation even when the model selects a fragment', () => {
  const input = {activity:first, kc1Met:false, kc1DiagnosisOnly:false, gaps:['mainA'] as const,
    learnerDiagnosis:'I think the long wording is what makes this harder. I would like a hint about what else to compare.',
    learnerRedesign:'I would shorten the wording across the worksheet and give students a little more time to read.'}
  for (const suggestedAnchor of ['long wording is what makes', 'shorten the wording', '', 'a phrase I never wrote']) {
    const firstHint = socraticHint({...input, suggestedAnchor})
    const nextHint = socraticHint({...input, suggestedAnchor, previous:firstHint})
    for (const hint of [firstHint, nextHint]) {
      assert.ok(hint.startsWith('You wrote “long wording”. '))
      assert.equal(hint.match(/\?/g)?.length, 1)
      assert.match(hint, /representation/)
    }
    assert.notEqual(firstHint, nextHint)
  }
  const other = {...input, learnerDiagnosis:'I noticed that the diagram scale is what makes this harder.', learnerRedesign:''}
  assert.match(socraticHint({...other, suggestedAnchor:'diagram scale is what makes'}), /“the diagram scale is what makes this harder”/)
  const longClaim = 'One of these diagrams requires several mental steps when students try to interpret both of the unfamiliar axes together.'
  assert.doesNotMatch(socraticHint({...input, learnerDiagnosis:longClaim, learnerRedesign:'', suggestedAnchor:'mental steps when students try to'}), /You wrote/)
})

test('all twelve scenarios use the visible factor names for both main effects and the interaction', () => {
  for (const act of Object.values(course.activities)) {
    if (act.subtype !== 'oli_ai_tutor') continue
    const base = {activity:act, learnerDiagnosis:'I compared the error rates.', learnerRedesign:'I would check the conditions.',
      kc1Met:true, kc1DiagnosisOnly:false}
    for (const gap of ['mainA','mainB','interaction'] as const) {
      const hint = socraticHint({...base,gaps:[gap]})
      const names = act.stem.match(/crossing (.*?) \(0 = .*?\) (?:with|and) (.*?) \(0 = /)
      assert.ok(names, act.activityId)
      // The short P03 names omit the redundant word "column".
      for (const name of names.slice(1)) assert.ok(hint.toLowerCase().includes(name.toLowerCase().replace(/ column$/, '')), hint)
      assert.doesNotMatch(hint, /factor [ab]\b/i)
      assert.equal(hint.match(/\?/g)?.length,1)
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
    assert.match(turn.tutorMessage, /equation errors exceed story errors/)
  } finally {
    setGeminiFetchForTests(null)
    if (previousKey === undefined) delete process.env.GEMINI_API_KEY
    else process.env.GEMINI_API_KEY = previousKey
  }
})

