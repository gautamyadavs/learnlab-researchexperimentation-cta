import test from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './helpers.mjs'
const { allRows, recordsCsv } = loadTs('lib/study-records.ts')

// Parse the exported CSV independently, including escaped quotes and line breaks.
function parseCsv(text) {
  const rows = []; let row = [], value = '', quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (c === '"') { if (quoted && text[i+1] === '"') { value += '"'; i++ } else quoted = !quoted }
    else if (c === ',' && !quoted) { row.push(value); value = '' }
    else if (c === '\n' && !quoted) { row.push(value.replace(/\r$/, '')); rows.push(row); row = []; value = '' }
    else value += c
  }
  row.push(value); rows.push(row); return rows
}

const records = {
  study: {id:'s1',title:'Synthetic'},
  conditions: [{id:'c1',label:'Version "A", brief'},{id:'c2',label:'Version B'}],
  participants: [{id:'p1',student_id:'public-id-1',student_auth_id:'u1',email:'a@example.test',condition_id:'c1',completed_pre_survey:true,completed_course:true,completed_post_survey:true}],
  consents: ['u1','u2'].map((student_id,i)=>({id:`consent${i}`,student_id,student_email:`${i}@example.test`,consent_version:11,consented_at:'2026-10-19T00:00:00Z',affirmations:['Yes','Yes','Yes'],pre_consent_snapshot:'Information, "exact"\nSecond line',consent_text_snapshot:'Fixed consent'})),
  declines: [{id:'d1',student_id:'u3',consent_version:11,affirmations:['No','',''],decided_at:'2026-10-19T00:00:00Z',pre_consent_snapshot:'Information',consent_text_snapshot:'Fixed consent'}],
  screeningAttempts: [{student_id:'u2',outcome:'screened_out',answers_json:{english:'No'},created_at:'2026-10-19T00:00:00Z'}],
  screenerQuestions: [{id:'english',bank_id:2,question_text:'English?'}],
  surveyQuestions: [{id:'q1',condition_id:'c1',bank_id:4,survey_type:'pre',question_text:'Before today, how familiar?'},{id:'q2',condition_id:'c2',bank_id:4,survey_type:'pre',question_text:'Before today, how familiar?'},{id:'text',condition_id:'c1',bank_id:34,survey_type:'post',question_text:'Describe the problem.'}],
  screeningResponses: [{participant_id:'p1',question_id:'english',response_value:'Yes'}],
  surveyResponses: [{participant_id:'p1',question_id:'q1',response_value:'Slightly familiar'},{participant_id:'p1',question_id:'text',response_value:'=not a formula, "slow"\nRecovered.'}],
}

test('research CSV aligns exact answers and consent with the correct learner and condition', () => {
  const [header,...rows] = parseCsv(recordsCsv(records))
  assert.equal(rows.length,3)
  assert.ok(rows.every(row=>row.length===header.length))
  assert.equal(header.filter(h=>h.startsWith('pre_bank_4:')).length,1)
  const value = (row,key) => row[header.indexOf(key)]
  const participant = rows.find(row=>value(row,'participant_id')==='p1')
  assert.equal(value(participant,'condition'),'Version "A", brief')
  assert.equal(value(participant,'pre_bank_4: Before today, how familiar?'),'Slightly familiar')
  assert.equal(value(participant,'pre_consent_snapshot'),'Information, "exact"\nSecond line')
  assert.equal(value(participant,'post_bank_34: Describe the problem.'),'\'=not a formula, "slow"\nRecovered.')
  const screenout = rows.find(row=>value(row,'student_id')==='u2')
  assert.equal(value(screenout,'outcome'),'screened_out')
  assert.equal(value(screenout,'eligibility_bank_2: English?'),'No')
  assert.equal(value(screenout,'condition'),'')
  const decline = rows.find(row=>value(row,'student_id')==='u3')
  assert.equal(value(decline,'age_affirmation'),'No')
  assert.equal(value(decline,'outcome'),'declined')
})

test('exports page beyond Supabase row limits and fail instead of returning partial data', async () => {
  const source = Array.from({length:2003},(_,id)=>({id}))
  const requested = []
  const result = await allRows(async(from,to)=>{ requested.push([from,to]); return {data:source.slice(from,to+1),error:null} })
  assert.equal(result.length,2003)
  assert.deepEqual(requested,[[0,999],[1000,1999],[2000,2999]])
  await assert.rejects(allRows(async from=> from===0 ? {data:source.slice(0,1000),error:null} : {data:null,error:{message:'interrupted'}}),/interrupted/)
})

test('research export rejects access before reading any study data', async () => {
  let reads = 0
  const api = loadTs('app/api/export/route.ts', {
    '@/lib/database':{createServiceClient:()=>({from(){reads++;throw new Error('Unexpected read')}})},
    '@/lib/server-auth':{getUserFromRequest:async()=>({user:{id:'outside'}}),isApprovedStudyResearcher:async()=>({allowed:false})},
    '@/lib/rate-limit':{applyRateLimit:async()=>null},
    '@/lib/study-records':{loadStudyRecords:()=>{throw new Error('Unexpected read')},recordsCsv},
  })
  const req = new Request('http://localhost/api/export?studyId=s1'); req.nextUrl = new URL(req.url)
  assert.equal((await api.GET(req)).status,403)
  assert.equal(reads,0)
})
