import assert from 'node:assert/strict'
import {getPool,rows} from '../../lib/mysql/pool'
async function main(){
  assert.equal(new URL(process.env.MYSQL_URL||'').pathname,'/learnlab_research')
  const pool=getPool()
  const [counts]=await rows(pool,'SELECT (SELECT COUNT(*) FROM auth_user) accounts,(SELECT COUNT(*) FROM studies) studies,(SELECT COUNT(*) FROM participants) participants,(SELECT COUNT(*) FROM study_consents) consents,(SELECT consented_count FROM protocol_capacity WHERE id=1) permanentLedger')
  if(process.argv.includes('--empty'))for(const value of Object.values(counts))assert.equal(Number(value),0,'Fresh production target must have zero account/study/consent records.')
  await assert.rejects(rows(pool,'SELECT * FROM migration_source_records LIMIT 0'),/denied/)
  await assert.rejects(pool.query("UPDATE study_consents SET consent_text_snapshot='forbidden' WHERE 1=0"),/denied/)
  await assert.rejects(pool.query('DELETE FROM irb_consent_ledger WHERE 1=0'),/denied/)
  console.log(JSON.stringify({database:'learnlab_research',counts,runtimeRestrictionsVerified:true,researchCollectionEnabled:process.env.LEARNLAB_RESEARCH_ENABLED==='true'}))
}
main().catch(()=>{console.error('Production database/readiness checks failed. Keep public activation disabled.');process.exitCode=1}).finally(()=>getPool().end())
