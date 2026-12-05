import { mkdtempSync,writeFileSync,rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomBytes,createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import mysql from 'mysql2/promise'
import { performance } from 'node:perf_hooks'
async function main(){
  const url=new URL(process.env.MYSQL_URL||'')
  const hciiStage=process.env.HCII_STAGE_TEST==='true'&&url.pathname==='/learnlab_research_stage'
  if(!['127.0.0.1','localhost'].includes(url.hostname)||(url.pathname!=='/learnlab_test'&&!hciiStage))throw new Error('Backup verification requires an explicitly selected isolated synthetic database.')
  const sourceName=hciiStage?'learnlab_research_stage':'learnlab_test',restoreName=sourceName+'_restore'
  const connection=(database:string)=>mysql.createConnection({host:url.hostname,port:Number(url.port||3306),user:decodeURIComponent(url.username),password:decodeURIComponent(url.password),database,...(process.env.MYSQL_SOCKET_PATH?{socketPath:process.env.MYSQL_SOCKET_PATH}:{})})
  const dir=mkdtempSync(join(tmpdir(),'learnlab-backup-verify-'))
  const source=await connection(sourceName)
  let restore:mysql.Connection|undefined
  const start=performance.now()
  try{
    if(hciiStage){
      // The operator pre-provisions this exact empty staging target. Never drop
      // an HCII schema or erase a prior restore rehearsal through this helper.
      restore=await connection(restoreName)
      const [existing]=await restore.query<mysql.RowDataPacket[]>('SELECT COUNT(*) n FROM information_schema.tables WHERE table_schema=?',[restoreName])
      if(existing[0].n!==0)throw new Error('HCII staging restore target must be empty; nothing was overwritten.')
    }else{
      await source.query('DROP DATABASE IF EXISTS learnlab_test_restore')
      await source.query('CREATE DATABASE learnlab_test_restore CHARACTER SET utf8mb4 COLLATE utf8mb4_bin')
    }
    const cnf=join(dir,'client.cnf'),backup=join(dir,'synthetic.sql.gz.enc')
    const quoted=(value:string)=>'"'+value.replaceAll('\\','\\\\').replaceAll('"','\\"').replaceAll('\n','\\n').replaceAll('\r','\\r')+'"'
    writeFileSync(cnf,`[client]\nhost=${url.hostname}\nport=${url.port||3306}\nuser=${quoted(decodeURIComponent(url.username))}\npassword=${quoted(decodeURIComponent(url.password))}\n${process.env.MYSQL_SOCKET_PATH?'socket='+quoted(process.env.MYSQL_SOCKET_PATH)+'\n':''}`,{mode:0o600})
    const env={...process.env,MYSQL_BACKUP_CNF_FILE:cnf,MYSQL_DATABASE:sourceName,MYSQL_RESTORE_DATABASE:restoreName,BACKUP_ENCRYPTION_KEY:randomBytes(32).toString('base64'),BACKUP_OUTPUT:backup,BACKUP_INPUT:backup}
    for(const script of ['deploy/scripts/backup-mysql.sh','deploy/scripts/restore-mysql.sh']){
      const result=spawnSync('bash',[script],{env,encoding:'utf8',timeout:300000})
      if(result.status!==0)throw new Error(`Synthetic ${script.includes('restore')?'restore':'backup'} failed: ${result.stderr.slice(0,600)}`)
    }
    restore??=await connection(restoreName)
    const [tableRows]=await source.query<mysql.RowDataPacket[]>('SELECT table_name FROM information_schema.tables WHERE table_schema=? AND table_type=\'BASE TABLE\' ORDER BY table_name',[sourceName])
    for(const {TABLE_NAME,table_name}of tableRows){
      const name=TABLE_NAME??table_name
      const [a]=await source.query<mysql.RowDataPacket[]>(`SELECT COUNT(*) n FROM \`${name}\``)
      const [b]=await restore.query<mysql.RowDataPacket[]>(`SELECT COUNT(*) n FROM \`${name}\``)
      if(a[0].n!==b[0].n)throw new Error('Restored table counts differ.')
    }
    const hash=async(db:mysql.Connection)=>{
      const [result]=await db.query<mysql.RowDataPacket[]>("SELECT id,SHA2(CONCAT_WS(CHAR(0),student_id,consent_text_snapshot,pre_consent_snapshot,CAST(affirmations AS CHAR),CAST(consented_at AS CHAR),COALESCE(CAST(withdrawn_at AS CHAR),'')),256) h FROM study_consents ORDER BY id")
      return {count:result.length,sha256:createHash('sha256').update(JSON.stringify(result)).digest('hex')}
    }
    const original=await hash(source),recovered=await hash(restore)
    if(JSON.stringify(original)!==JSON.stringify(recovered))throw new Error('Restored consent checksums differ.')
    // Triggers survive the restore as well as the data.
    const [triggers]=await restore.query<mysql.RowDataPacket[]>('SELECT TRIGGER_NAME FROM information_schema.TRIGGERS WHERE TRIGGER_SCHEMA=?',[restoreName])
    for(const name of ['consent_no_delete','consent_immutable','assignment_immutable','course_certificates_no_delete','course_certificates_no_update','course_mailing_list_broadcasts_no_delete','course_mailing_list_broadcasts_no_update','course_manual_grade_reviews_no_delete','course_manual_grade_reviews_no_update'])if(!triggers.some(t=>(t.TRIGGER_NAME??t.trigger_name)===name))throw new Error(`Restored history trigger is missing: ${name}`)
    const [first]=await restore.query<mysql.RowDataPacket[]>('SELECT id FROM study_consents LIMIT 1')
    let guarded=false
    if(first.length>0){
      try{await restore.query('DELETE FROM study_consents WHERE id=?',[first[0].id])}catch(error){guarded=/Consent history cannot be deleted/.test((error as Error).message)}
      if(!guarded)throw new Error('Restored history guard is missing.')
    }else{
      guarded=true
    }
    const report={verified:true,baseTables:tableRows.length,consentRecords:original.count,consentChecksum:original.sha256,encrypted:true,restoredHistoryGuard:guarded,durationMs:Math.round(performance.now()-start),environment:hciiStage?'isolated HCII MariaDB synthetic staging/restore schemas':'isolated local synthetic databases'}
    writeFileSync(process.argv[2]||join(tmpdir(),'learnlab-mysql-backup-report.json'),JSON.stringify(report,null,2),{mode:0o600})
    console.log(JSON.stringify(report,null,2))
  }finally{await source.end();await restore?.end();rmSync(dir,{recursive:true,force:true})}
}
main().catch(error=>{console.error(error.message);process.exitCode=1})
