import { spawn } from 'node:child_process'
import { randomBytes,randomUUID } from 'node:crypto'
import { readFileSync,writeFileSync } from 'node:fs'
import { performance } from 'node:perf_hooks'
import assert from 'node:assert/strict'
import { getPool,rows } from '../lib/mysql/pool'
import { hashPassword } from 'better-auth/crypto'
async function main(){
  const url=new URL(process.env.MYSQL_URL||'')
  const hciiStage=process.env.HCII_STAGE_TEST==='true'&&url.pathname==='/learnlab_research_stage'
  assert.ok(url.hostname==='127.0.0.1'&&(url.pathname==='/learnlab_test_restore'||hciiStage),'HTTP test requires the explicitly selected synthetic load database.')
  // HCII mode uses only the already-running private preview through SSH; it
  // neither starts another server nor alters its authentication configuration.
  const stageBase='http://127.0.0.1:43101/researchexperimentation'
  if(hciiStage)assert.equal(process.env.HCII_STAGE_BASE_URL,stageBase)
  const basePath=hciiStage?'/researchexperimentation':JSON.parse(readFileSync('.next/routes-manifest.json','utf8')).basePath||''
  const origin=hciiStage?'http://127.0.0.1:43101':'http://127.0.0.1:33308',base=origin+basePath
  const secret=randomBytes(48).toString('base64'), mailKey=randomBytes(32).toString('base64')
  let stage='server startup'
  const server=hciiStage?null:spawn(process.execPath,['node_modules/next/dist/bin/next','start','-p','33308','-H','127.0.0.1'],{env:{...process.env,NEXT_PUBLIC_BASE_PATH:basePath,BETTER_AUTH_URL:base,BETTER_AUTH_SECRET:secret,MAIL_ENCRYPTION_KEY:mailKey,LEARNLAB_WRITES_ENABLED:'true',LEARNLAB_RESEARCH_ENABLED:'true',TRUST_PROXY:'true',NODE_ENV:'production'},stdio:['ignore','pipe','pipe']})
  // Keep child output private; never log request headers, bodies or credentials.
  let log=''
  server?.stdout.on('data',data=>{log=(log+data.toString()).slice(-4000)})
  server?.stderr.on('data',data=>{log=(log+data.toString()).slice(-4000)})
  try{
    let ready=false
    for(let i=0;i<100;i++){
      try{ready=(await fetch(base+'/api/health')).ok}catch{}
      if(ready)break
      await new Promise(resolve=>setTimeout(resolve,100))
    }
    assert.ok(ready,'Production server failed to start or connect to synthetic MySQL.')
    const [count]=await rows(getPool(),'SELECT COUNT(*) n FROM participants')
    assert.ok(count.n>=10000,'HTTP test must run with at least 10,000 stored learners.')
    stage='synthetic credential setup'
    const learners=await rows(getPool(),'SELECT u.id,u.email,p.study_id FROM auth_user u JOIN participants p ON p.student_auth_id=u.id WHERE p.withdrawn_at IS NULL LIMIT ?',[hciiStage?10:40])
    const password='Synthetic-http-password-123!',hash=await hashPassword(password)
    for(const learner of learners)await getPool().query("INSERT INTO auth_account(id,userId,accountId,providerId,password,createdAt,updatedAt) VALUES (?,?,?,'credential',?,UTC_TIMESTAMP(6),UTC_TIMESTAMP(6)) ON DUPLICATE KEY UPDATE password=VALUES(password)",[randomUUID(),learner.id,learner.id,hash])
    const latencies:number[]=[],errors:number[]=[],start=performance.now()
    stage='concurrent HTTP requests'
    const outcomes=await Promise.allSettled(learners.map(async(learner,index)=>{
      const loginStart=performance.now()
      const login=await fetch(base+'/api/auth/sign-in/email',{method:'POST',headers:{origin,'content-type':'application/json','x-real-ip':`192.0.2.${index+1}`},body:JSON.stringify({email:learner.email,password})})
      assert.equal(login.status,200,`Login failed: HTTP ${login.status}, ${login.headers.get('content-type')}, body length ${(await login.clone().text()).length}`)
      latencies.push(performance.now()-loginStart)
      const cookie=login.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ')
      assert.ok(cookie.includes('session_token='))
      for(let j=0;j<5;j++)for(const endpoint of ['/api/catalog','/api/student',`/api/student-course?studyId=${learner.study_id}`]){
        const at=performance.now(),response=await fetch(base+endpoint,{headers:{cookie}})
        await response.arrayBuffer()
        latencies.push(performance.now()-at)
        if(!response.ok)errors.push(response.status)
      }
      const forbidden=await fetch(base+`/api/export?studyId=${learner.study_id}`,{headers:{cookie,'x-real-ip':`192.0.2.${index+1}`}})
      assert.equal(forbidden.status,403)
      const csrf=await fetch(base+'/api/withdraw',{method:'POST',headers:{cookie,origin:'https://untrusted.example.test','content-type':'application/json'},body:JSON.stringify({studyId:learner.study_id})})
      assert.equal(csrf.status,403)
      const logout=await fetch(base+'/api/auth/sign-out',{method:'POST',headers:{cookie,origin,'content-type':'application/json','x-real-ip':`192.0.2.${index+1}`},body:'{}'})
      assert.equal(logout.status,200,`Logout failed: HTTP ${logout.status}`)
      const after=await fetch(base+'/api/student',{headers:{cookie}})
      assert.equal(after.status,401)
    }))
    const failures=outcomes.filter(r=>r.status==='rejected')
    assert.equal(failures.length,0,failures.map(r=>r.status==='rejected'?String(r.reason?.message):'').join('; ').slice(0,500))
    assert.deepEqual(errors,[])
    latencies.sort((a,b)=>a-b)
    const report={verified:true,storedLearners:count.n,concurrentClients:learners.length,applicationRequests:learners.length*20,successfulMixedReadRequests:learners.length*15,durationMs:Math.round(performance.now()-start),measuredLatencyMs:{p50:Math.round(latencies[Math.floor(latencies.length*.5)]),p95:Math.round(latencies[Math.floor(latencies.length*.95)]),p99:Math.round(latencies[Math.floor(latencies.length*.99)])},permissionChecks:['learner export denied','cross-origin withdrawal denied','revoked session denied'],basePath:basePath||'/',errors:errors.length,limitations:hciiStage?'Actual HCII Linux app and MariaDB through a private SSH tunnel, 10 clients share one network identity. No public Apache/TLS, SMTP or real Google login tested.':'Local HTTP and MySQL only; SMTP and HCII network/hosting are not exercised.'}
    writeFileSync(process.argv[2]||'/private/tmp/learnlab-mysql-http-report.json',JSON.stringify(report,null,2),{mode:0o600})
    console.log(JSON.stringify(report,null,2))
    void log
  }catch(error){throw new Error(`${stage}: ${(error as Error).message}`)}finally{server?.kill('SIGTERM');await getPool().end()}
}
main().catch(error=>{console.error('Synthetic production HTTP smoke test failed: '+error.message);process.exitCode=1})
