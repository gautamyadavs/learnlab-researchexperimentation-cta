import { readFileSync,writeFileSync,openSync,closeSync,fchmodSync } from 'node:fs'
import { importSnapshot,reconcileSnapshot,type Snapshot } from '../lib/mysql/transfer'
import { getPool } from '../lib/mysql/pool'

async function main(){
  const [command,file,reportFile]=process.argv.slice(2)
  if(!['import','reconcile'].includes(command)||!file||!reportFile)throw new Error('Usage: mysql-transfer.ts import|reconcile snapshot.json report.json')
  const snapshot=JSON.parse(readFileSync(file,'utf8')) as Snapshot
  const report=command==='import'?await importSnapshot(snapshot):await reconcileSnapshot(getPool(),snapshot)
  const fd=openSync(reportFile,'wx',0o600)
  try{fchmodSync(fd,0o600);writeFileSync(fd,JSON.stringify(report,null,2))}finally{closeSync(fd)}
  console.log('Transfer verification complete. The report contains counts only.')
}
main().catch(error=>{
  const code=typeof error.code==='string' && /^[A-Z_]+$/.test(error.code) ? error.code : null
  console.error(code ? `Transfer failed (${code}). Inspect the source privately; no partial import was committed.` : error.message)
  process.exitCode=1
}).finally(()=>getPool().end())
