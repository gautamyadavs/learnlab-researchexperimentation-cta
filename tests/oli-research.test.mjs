import test from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './helpers.mjs'
const {filterOliResearch}=loadTs('lib/mysql/oli-research.ts')
const link={study_id:'s',oli_account_id:'oli',matching_email:'learner@example.test',created_at:'2026-10-01T00:00:00.000000Z',access_expires_at:'2026-11-01T00:00:00.000000Z',withdrawn_at:'2026-10-20T12:00:00.123456Z'}
const event=time=>({studyId:'s',oliAccountId:'oli',email:'LEARNER@example.test',occurredAt:time,correct:1})
test('OLI research filtering matches verified linkage and preserves the microsecond withdrawal cutoff',()=>{
 const input=[event('2026-10-20T12:00:00.123455Z'),event(link.withdrawn_at),event('2026-10-21T00:00:00Z'),{...event('2026-10-10T00:00:00Z'),email:'different@example.test'},event('2026-09-30T23:59:59Z')]
 const original=JSON.stringify(input),result=filterOliResearch(input,[link])
 assert.equal(result.events.length,1)
 assert.equal(result.events[0].occurredAt,'2026-10-20T12:00:00.123455Z')
 assert.equal(result.excluded.afterWithdrawal,2)
 assert.equal(result.excluded.unmatched,1)
 assert.equal(result.excluded.beforeEnrollment,1)
 assert.equal(result.identifiable,true,'A filtered research file must never be mislabeled anonymous.')
 assert.equal(JSON.stringify(input),original,'OLI source records remain untouched.')
})
test('OLI filtering fails closed on missing timestamps and excludes expired or unmatched records',()=>{
 assert.throws(()=>filterOliResearch([{...event(''),occurredAt:undefined}],[link]))
 assert.throws(()=>filterOliResearch([event('2026-02-30T00:00:00Z')],[link]))
 const result=filterOliResearch([event('2026-11-01T00:00:00Z')],[{...link,withdrawn_at:null}])
 assert.equal(result.events.length,0)
 assert.equal(result.excluded.accessEnded,1)
 assert.equal(filterOliResearch([event('2026-10-10T00:00:00Z')],[]).events.length,0)
})

test('restricted intermediate retains sensitive source fields and explicitly forbids DataShop transfer',()=>{
 const input={...event('2026-10-10T00:00:00Z'),session:'learner@example.test:session',lookupEmail:'learner@example.test',rawLearnerId:'raw-oli-user',responseText:'My name is Synthetic Learner',nested:{email:'learner@example.test'}}
 const result=filterOliResearch([input],[link])
 assert.equal(result.identifiable,true)
 assert.equal(result.dataShopTransferAllowed,false)
 assert.equal(result.classification,'restricted_identifiable_research')
 assert.equal(result.events[0].session,input.session)
 assert.equal(result.events[0].responseText,input.responseText)
 assert.equal(result.events[0].nested.email,input.nested.email)
})
