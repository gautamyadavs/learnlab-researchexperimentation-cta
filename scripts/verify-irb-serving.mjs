// Public, read-only release checks plus a deliberately empty request that must
// be blocked by the production research gate before authentication or writes.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const [input,output]=process.argv.slice(2)
if(!input)throw Error('Provide the deployed application base URL.')
const base=input.replace(/\/$/,'')
const checks={base,checkedAt:new Date().toISOString()}
const health=await fetch(base+'/api/health');assert.equal(health.status,200)
const info=await health.json();assert.equal(info.irbVersion,'1.3');assert.equal(info.consentRevision,13);assert.equal(info.researchCollectionEnabled,false)
checks.health=info
for(const path of ['/student/signup','/account-privacy']){
 const response=await fetch(base+path);assert.equal(response.status,200)
 const html=await response.text()
 for(const link of ['https://www.cmu.edu/legal/privacy-notice','https://www.cmu.edu/legal/transfer-personal-information-between-countries','mailto:privacy@andrew.cmu.edu'])assert.ok(html.includes(`href="${link}"`))
 assert.ok(html.includes('Encrypted database backups currently reside on the same HCII server.'))
 if(path.endsWith('signup')){
  assert.match(html,/<form[^>]*method="post"/i,'A non-hydrated form must not put account fields in a GET URL.')
  assert.ok(html.indexOf('Carnegie Mellon University stores your name')<html.indexOf('id="student-name"'))
  for(const [id,auto]of [['student-name','name'],['student-email','email'],['student-password','new-password']]){
   assert.ok(html.includes(`for="${id}"`));assert.ok(html.includes(`autoComplete="${auto}"`)||html.includes(`autocomplete="${auto}"`))
  }
 }
 assert.match(response.headers.get('content-security-policy')||'',/frame-ancestors 'self'/)
 assert.equal(response.headers.get('x-frame-options'),'SAMEORIGIN')
 checks[path]='notice and protection headers verified'
}
const manifest=JSON.parse(fs.readFileSync('docs/testing/approved-2026-11-04/pdf-verification.json','utf8'))
const pdf=await fetch(base+'/irb/LearnLab_Online_Informed_Consent_v1.3.pdf');assert.equal(pdf.status,200)
assert.match(pdf.headers.get('cache-control')||'',/no-store/)
assert.equal(createHash('sha256').update(Buffer.from(await pdf.arrayBuffer())).digest('hex'),manifest.pdf_sha256)
for(const method of ['GET','HEAD'])for(const path of ['/irb/02_LearnLab_Online_Informed_Consent_v1.1.pdf','/irb/LearnLab_Online_Informed_Consent_v1.2.pdf']){
 const retired=await fetch(base+path,{method});assert.equal(retired.status,410)
}
const favicon=await fetch(base+'/favicon.ico');assert.equal(favicon.status,200)
assert.equal(createHash('sha256').update(Buffer.from(await favicon.arrayBuffer())).digest('hex'),manifest.favicon_sha256)
const options=await (await fetch(base+'/api/auth-options')).json();assert.equal(options.google,false)
const blocked=await fetch(base+'/api/student-consent',{method:'POST',headers:{origin:new URL(base).origin,'content-type':'application/json'},body:'{}'})
assert.equal(blocked.status,503)
checks.currentPdfExact=true;checks.retiredPdfStatus=410;checks.researchConsentBlocked=true;checks.faviconMatchesLearnLab=true;checks.productionGoogleDisabled=true
if(output)fs.writeFileSync(output,JSON.stringify(checks,null,2)+'\n')
console.log(JSON.stringify(checks,null,2))
