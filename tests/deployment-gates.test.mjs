import test from 'node:test'
import assert from 'node:assert/strict'
import {loadTs,irb} from './helpers.mjs'
const {researchCollectionEnabled}=loadTs('lib/deployment.ts')

test('production research collection requires its own explicit enablement',()=>{
  assert.equal(researchCollectionEnabled({NODE_ENV:'production',LEARNLAB_WRITES_ENABLED:'true'}),false)
  assert.equal(researchCollectionEnabled({NODE_ENV:'production',LEARNLAB_RESEARCH_ENABLED:'false'}),false)
  assert.equal(researchCollectionEnabled({NODE_ENV:'production',LEARNLAB_RESEARCH_ENABLED:'true'}),true)
  assert.equal(researchCollectionEnabled({NODE_ENV:'test'}),true)
})
test('disabled research cannot write consent, assignments, progress or launch a study',async()=>{
  let transactions=0
  const operations=loadTs('lib/mysql/operations.ts',{'../irb':irb,'../oli-course':loadTs('lib/oli-course.ts'),'../deployment':{researchCollectionEnabled:()=>false},'./pool':{transaction:()=>{transactions++;throw new Error('Unexpected database access')}}})
  for(const work of [()=>operations.captureConsent({}),()=>operations.captureConsent({},true),()=>operations.enrollStudent({}),()=>operations.recordProgress({}),()=>operations.validateLaunch({}, {})])await assert.rejects(work,/currently|disabled/)
  assert.equal(transactions,0)
})
test('production can admit account requests while research writes remain disabled',()=>{
  const previous=Object.fromEntries(['NODE_ENV','LEARNLAB_WRITES_ENABLED','BETTER_AUTH_URL'].map(k=>[k,process.env[k]]))
  try{
    Object.assign(process.env,{NODE_ENV:'production',LEARNLAB_WRITES_ENABLED:'true',BETTER_AUTH_URL:'https://learnlab.org/researchexperimentation'})
    const {proxy}=loadTs('proxy.ts',{'@/lib/deployment':{researchCollectionEnabled:()=>false},'next/server':{NextResponse:{json:(body,options)=>new Response(JSON.stringify(body),options),next:()=>new Response(null,{status:200})}}})
    const request=path=>({method:'POST',nextUrl:{pathname:'/researchexperimentation'+path},headers:new Headers({origin:'https://learnlab.org','content-type':'application/json'})})
    assert.equal(proxy(request('/api/auth/sign-up/email')).status,200)
    assert.equal(proxy(request('/api/withdraw')).status,200)
    for(const path of ['/api/student-consent','/api/student-enroll','/api/student-progress'])assert.equal(proxy(request(path)).status,503)
  }finally{for(const [key,value]of Object.entries(previous))if(value===undefined)delete process.env[key];else process.env[key]=value}
})
