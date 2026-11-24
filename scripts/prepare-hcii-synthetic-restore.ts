// Preserve a prior synthetic restore, then empty ONLY that isolated rehearsal
// target. Never selects production, and never erases the staging source.
import { mkdtempSync, writeFileSync, chmodSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomBytes } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import mysql from 'mysql2/promise'

export function restoreTarget(raw: string, enabled: string | undefined) {
  const url=new URL(raw)
  if(enabled!=='true'||url.protocol!=='mysql:'||!['localhost','127.0.0.1'].includes(url.hostname)||url.pathname!=='/learnlab_research_stage')throw Error('Only the explicitly selected synthetic HCII staging source is permitted.')
  return {url,target:'learnlab_research_stage_restore'}
}
async function main() {
  const {url,target}=restoreTarget(process.env.MYSQL_URL || '',process.env.HCII_STAGE_TEST)
  const db=await mysql.createConnection({host:url.hostname,port:Number(url.port||3306),user:decodeURIComponent(url.username),password:decodeURIComponent(url.password),database:target,...(process.env.MYSQL_SOCKET_PATH?{socketPath:process.env.MYSQL_SOCKET_PATH}:{})})
  const temporary=mkdtempSync(join(tmpdir(),'learnlab-stage-restore-'))
  try {
    const [tables]=await db.query<mysql.RowDataPacket[]>('SELECT COUNT(*) n FROM information_schema.tables WHERE table_schema=?',[target])
    if(!tables[0].n){console.log('Synthetic restore target is already empty.');return}
    const [accounts]=await db.query<mysql.RowDataPacket[]>("SELECT COUNT(*) n FROM auth_user WHERE email NOT LIKE '%@example.test'")
    if(accounts[0].n)throw Error('Restore target contains non-synthetic accounts; nothing was erased.')
    const quoted=(v:string)=>'"'+v.replaceAll('\\','\\\\').replaceAll('"','\\"').replaceAll('\n','\\n').replaceAll('\r','\\r')+'"'
    const cnf=join(temporary,'client.cnf')
    writeFileSync(cnf,`[client]\nhost=${url.hostname}\nport=${url.port||3306}\nuser=${quoted(decodeURIComponent(url.username))}\npassword=${quoted(decodeURIComponent(url.password))}\n${process.env.MYSQL_SOCKET_PATH?'socket='+quoted(process.env.MYSQL_SOCKET_PATH)+'\n':''}`,{mode:0o600})
    const recovery=mkdtempSync(join(process.cwd(),'previous-synthetic-restore-'))
    chmodSync(recovery,0o700)
    const key=randomBytes(32).toString('base64')
    writeFileSync(join(recovery,'recovery.env'),`BACKUP_ENCRYPTION_KEY=${key}\nMYSQL_RESTORE_DATABASE=${target}\n`,{mode:0o600})
    const result=spawnSync('bash',['deploy/scripts/backup-mysql.sh'],{env:{...process.env,MYSQL_BACKUP_CNF_FILE:cnf,MYSQL_DATABASE:target,BACKUP_ENCRYPTION_KEY:key,BACKUP_OUTPUT:join(recovery,'previous.sql.gz.enc')},stdio:['ignore','ignore','pipe'],timeout:180000})
    if(result.status!==0)throw Error('Previous synthetic restore could not be preserved; nothing was erased.')
    // Fixed schema name, checked source, synthetic identities, encrypted prior
    // copy. Production and the staging source are never reset by this helper.
    await db.query('DROP DATABASE learnlab_research_stage_restore')
    await db.query('CREATE DATABASE learnlab_research_stage_restore CHARACTER SET utf8mb4 COLLATE utf8mb4_bin')
    console.log('Prior synthetic restore retained encrypted on HCII; isolated restore target is empty.')
  } finally {await db.end();rmSync(temporary,{recursive:true,force:true})}
}
if(process.argv[1]?.endsWith('prepare-hcii-synthetic-restore.ts')||process.argv[1]?.endsWith('prepare-hcii-synthetic-restore.cjs'))main().catch(error=>{console.error(error.message);process.exitCode=1})
