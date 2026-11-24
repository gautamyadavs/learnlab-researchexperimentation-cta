import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { performance } from 'node:perf_hooks'
import { getPool,rows,insert } from '../lib/mysql/pool'
import { createStudy,captureConsent,enrollStudent,recordProgress,withdraw } from '../lib/mysql/operations'
import { canonicalStudy,CONSENT_TEXT,preConsentText } from '../lib/irb'
import { loadStudyRecords } from '../lib/study-records'
import { createServiceClient } from '../lib/database'
async function main(){
  const url=new URL(process.env.MYSQL_URL||'')
  const hciiStage=process.env.HCII_STAGE_TEST==='true' && url.pathname==='/learnlab_research_stage'
  assert.ok(['127.0.0.1','localhost'].includes(url.hostname)&&(url.pathname==='/learnlab_test'||hciiStage),'Load testing requires an explicitly selected synthetic database.')
  const skipCeiling=hciiStage||process.env.LOAD_SKIP_CEILING==='true'
  const learners=10000, concurrency=Number(process.env.LOAD_CONCURRENCY||40), pool=getPool()
  assert.ok(Number.isInteger(concurrency)&&concurrency>=1&&concurrency<=40)
  const researcherId=randomUUID(), prefix=randomUUID().slice(0,8)
  await insert(pool,'auth_user',{id:researcherId,name:'Synthetic PI',email:`pi-${prefix}@example.test`,emailVerified:true,accountType:'researcher',createdAt:new Date(),updatedAt:new Date()})
  await pool.query("UPDATE researchers SET approval_status='approved',protocol_personnel_name='Gautam Yadav' WHERE id=?",[researcherId])
  const info={course_domain:'Learnvia Calculus I',learning_topic:'Synthetic concurrency',estimated_minutes:30,session_count:1,access_window:'3 weeks'}
  const study=await createStudy({p_researcher_id:researcherId,p_study:{...canonicalStudy(info),variation_ids:[1],learning_features:[],target_per_condition:5000,enrollment_opens_at:null,enrollment_closes_at:null},p_conditions:[{label:'A',course_url:'https://oli.cmu.edu/synthetic-a',internal_notes:'Synthetic A'},{label:'B',course_url:'https://oli.cmu.edu/synthetic-b',internal_notes:'Synthetic B'}]})
  const launch=await createServiceClient().from('studies').update({status:'active'}).eq('id',study.id)
  assert.equal(launch.error,null)
  const [question]=await rows(pool,'SELECT id FROM background_check_questions WHERE study_id=?',[study.id])
  const accounts=Array.from({length:learners},(_,i)=>({id:randomUUID(),email:`synthetic-${prefix}-${i}@example.test`}))
  const seedStart=performance.now()
  // Auth profile triggers create real learner rows; no demographic fixtures are enrolled.
  for(let i=0;i<accounts.length;i+=250){
    const batch=accounts.slice(i,i+250)
    await pool.query('INSERT INTO auth_user(id,name,email,emailVerified,accountType,createdAt,updatedAt) VALUES '+batch.map(()=>"(?,?,?,true,'student',UTC_TIMESTAMP(6),UTC_TIMESTAMP(6))").join(','),batch.flatMap(a=>[a.id,'Synthetic learner',a.email]))
  }
  const seedMs=performance.now()-seedStart
  let next=0,operations=0
  const latencies:number[]=[],errors:string[]=[]
  const started=performance.now()
  await Promise.all(Array.from({length:concurrency},async()=>{
    while(next<accounts.length){
      const index=next++,a=accounts[index],start=performance.now()
      try{
        const consent={study_id:study.id,student_id:a.id,student_email:a.email,consent_version:13,affirmations:['Yes','Yes','Yes'],consent_text_snapshot:CONSENT_TEXT,irb_protocol_snapshot:'STUDY2026_00000371',pre_consent_snapshot:preConsentText(info)}
        await captureConsent(consent);operations++
        if(index%10===0){await captureConsent(consent);operations++}
        const params={p_study_id:study.id,p_student_auth_id:a.id,p_email:a.email,p_consent_version:13,p_screener_answers:{[question.id]:'Yes'}}
        const [assignment]=await enrollStudent(params);operations++
        assert.ok(assignment.participant_id)
        if(index%10===0){const [retry]=await enrollStudent(params);assert.equal(retry.participant_id,assignment.participant_id);operations++}
        if(index%5===0){
          await recordProgress({p_participant_id:assignment.participant_id,p_student_auth_id:a.id,p_action:'course_complete'});operations++
        }
        if(index%20===0){await withdraw(study.id,a.id,a.id);operations++}
        if(index%5===0){await rows(pool,'SELECT id,condition_id,access_expires_at FROM participants WHERE student_auth_id=?',[a.id]);operations++}
      }catch(error){errors.push((error as Error).message)}
      latencies.push(performance.now()-start)
    }
  }))
  const durationMs=performance.now()-started
  assert.deepEqual(errors,[])
  const [count]=await rows(pool,'SELECT COUNT(*) n,COUNT(DISTINCT student_auth_id) users FROM participants WHERE study_id=?',[study.id])
  assert.equal(count.n,learners);assert.equal(count.users,learners)
  const conditions=await rows(pool,'SELECT condition_id,COUNT(*) n FROM participants WHERE study_id=? GROUP BY condition_id',[study.id])
  assert.ok(conditions.every(c=>c.n===5000))
  assert.equal((await rows(pool,'SELECT COUNT(*) n FROM study_consents WHERE study_id=?',[study.id]))[0].n,learners)
  assert.equal((await rows(pool,'SELECT COUNT(*) n FROM screening_attempts WHERE study_id=?',[study.id]))[0].n,learners)
  const exportStart=performance.now()
  const exported=await loadStudyRecords(createServiceClient(),{id:study.id,title:study.title,status:'active'})
  assert.equal(exported.participants.length,learners);assert.equal(exported.consents.length,learners);assert.equal(exported.screeningResponses.length,learners)
  const exportMs=performance.now()-exportStart
  let ceilingRace=null
  if(!skipCeiling){
  // Tighten to one last seat, then race 20 learners to prove the global ceiling.
  // These synthetic ledger entries stand for historical consented study/account pairs.
  const current=(await rows(pool,'SELECT consented_count n FROM protocol_capacity WHERE id=1'))[0].n
  for(let i=current;i<99999;i+=500){
    const n=Math.min(500,99999-i)
    await pool.query('INSERT INTO irb_consent_ledger(study_id,student_id,first_consented_at) VALUES '+Array.from({length:n},()=>'(?,?,UTC_TIMESTAMP(6))').join(','),Array.from({length:n},()=>[randomUUID(),randomUUID()]).flat())
  }
  await pool.query('UPDATE protocol_capacity SET consented_count=99999 WHERE id=1')
  const ceiling=await Promise.allSettled(accounts.slice(0,20).map(a=>captureConsent({study_id:study.id,student_id:a.id,student_email:a.email,consent_version:13,affirmations:['Yes','Yes','Yes'],consent_text_snapshot:CONSENT_TEXT,irb_protocol_snapshot:'STUDY2026_00000371',pre_consent_snapshot:preConsentText(info)})))
  // Existing consent retries neither consume capacity nor reopen withdrawn consent.
  assert.ok(ceiling.some(r=>r.status==='fulfilled'))
  const newAccounts=[]
  for(let i=0;i<20;i++){const a={id:randomUUID(),email:`ceiling-${prefix}-${i}@example.test`};await insert(pool,'auth_user',{...a,name:'Synthetic ceiling',emailVerified:true,accountType:'student',createdAt:new Date(),updatedAt:new Date()});newAccounts.push(a)}
  const results=await Promise.allSettled(newAccounts.map(a=>captureConsent({study_id:study.id,student_id:a.id,student_email:a.email,consent_version:13,affirmations:['Yes','Yes','Yes'],consent_text_snapshot:CONSENT_TEXT,irb_protocol_snapshot:'STUDY2026_00000371',pre_consent_snapshot:preConsentText(info)})))
  assert.equal(results.filter(r=>r.status==='fulfilled').length,1)
  assert.equal((await rows(pool,'SELECT consented_count n FROM protocol_capacity WHERE id=1'))[0].n,100000)
  assert.equal((await rows(pool,'SELECT COUNT(*) n FROM irb_consent_ledger'))[0].n,100000)
    ceilingRace={requests:20,accepted:1,rejected:19,permanentLedger:100000}
  }
  if(hciiStage){
    const closed=await createServiceClient().from('studies').update({status:'closed'}).eq('id',study.id)
    assert.equal(closed.error,null)
  }
  latencies.sort((a,b)=>a-b)
  const report={environment:hciiStage?'isolated HCII MariaDB staging; synthetic records only':'isolated local MySQL; synthetic records only',mysqlVersion:(await rows(pool,'SELECT VERSION() version'))[0].version,learners,concurrency,poolSize:Number(process.env.MYSQL_POOL_SIZE||10),operations,seedMs:Math.round(seedMs),durationMs:Math.round(durationMs),operationsPerSecond:Number((operations/(durationMs/1000)).toFixed(1)),learnerFlowLatencyMs:{p50:Math.round(latencies[Math.floor(latencies.length*.5)]),p95:Math.round(latencies[Math.floor(latencies.length*.95)]),p99:Math.round(latencies[Math.floor(latencies.length*.99)])},exportMs:Math.round(exportMs),errors:errors.length,assignments:count.n,conditionCounts:conditions.map(c=>c.n),ceilingRace,limitations:hciiStage?'Bounded staging workload on the shared HCII server, not an availability guarantee. Uses preverified synthetic accounts; the ceiling-fill race is omitted so staging remains usable.':'Local measurements are not HCII capacity validation. Auth hashing is tested separately; this workload uses preverified synthetic accounts.'}
  writeFileSync(process.argv[2]||'/private/tmp/learnlab-mysql-load-report.json',JSON.stringify(report,null,2),{mode:0o600})
  console.log(JSON.stringify(report,null,2))
}
main().catch(error=>{console.error(error.message);process.exitCode=1}).finally(()=>getPool().end())
