import assert from 'node:assert/strict'
import test from 'node:test'
import { allowedHints, chooseHint, effectTargets, missingEffects } from '../lib/courses/dfa-tutor-rubric'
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
    const pair = allowedHints(true,['mainA'],false)
    assert.equal(turn.tutorMessage,pair[0])
    assert.equal(chooseHint(pair,compound,turn.tutorMessage),pair[1])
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
