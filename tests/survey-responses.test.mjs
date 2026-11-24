import test from 'node:test'
import assert from 'node:assert/strict'
import { irb, loadTs } from './helpers.mjs'
const { responsesForSurvey } = loadTs('lib/survey-responses.ts', { './irb': irb })
const questions = [{ id: 'clarity', bank_id: 11 }, { id: 'problems', bank_id: 33 }, { id: 'details', bank_id: 34 }]
test('pre-survey state cannot leak into the post-survey payload', () => {
  const result = responsesForSurvey(questions, { familiarity: 'Slightly familiar', clarity: 'Agree', problems: 'No', details: 'Previously typed and now hidden' })
  assert.equal(JSON.stringify(result), JSON.stringify([{ questionId: 'clarity', responseValue: 'Agree' }, { questionId: 'problems', responseValue: 'No' }]))
})
test('applicable conditional text is submitted exactly, including commas and quotes', () => {
  const result = responsesForSurvey(questions, { clarity: 'Disagree', problems: 'Yes', details: 'Synthetic: "slow", then recovered.\nSecond line.' })
  assert.equal(result.length, 3)
  assert.equal(result[2].responseValue, 'Synthetic: "slow", then recovered.\nSecond line.')
})
