import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { createHash, scryptSync } from 'node:crypto'
import { hashPassword } from 'better-auth/crypto'
import { spawnSync } from 'node:child_process'
import { getPool, rows } from '../../lib/mysql/pool'
import { IRB_VERSION, CONSENT_REVISION } from '../../lib/irb'
import { googleEnabled } from '../../lib/auth-options'

async function main() {
  assert.equal(new URL(process.env.MYSQL_URL || '').pathname,'/learnlab_research')
  assert.ok(['localhost','127.0.0.1'].includes(new URL(process.env.MYSQL_URL || '').hostname),'Database connection must stay on HCII.')
  assert.equal(process.env.LEARNLAB_RESEARCH_ENABLED,'false','Research must remain disabled.')
  assert.equal(googleEnabled(),false,'Only approved HCII email/password authentication is enabled in production.')
  assert.equal(process.env.SMTP_HOST,'relay.andrew.cmu.edu')
  assert.equal(process.env.SMTP_PORT,'25')
  const pool=getPool()
  const [identity]=await rows(pool,'SELECT CURRENT_USER() identity,VERSION() version')
  assert.equal(String(identity.identity).split('@').at(-1),'localhost')
  await assert.rejects(rows(pool,'SELECT * FROM migration_source_records LIMIT 0'),/denied/)
  await assert.rejects(pool.query("UPDATE study_consents SET consent_text_snapshot='forbidden' WHERE 1=0"),/denied/)
  await assert.rejects(pool.query('DELETE FROM irb_consent_ledger WHERE 1=0'),/denied/)
  // Check the existing INSERT permission for new audit columns without adding
  // any row or widening the service's database privileges.
  await pool.query("INSERT INTO linkage_events (id,participant_id,actor_id,action,verification_reference,source_oli_account_id,source_email) SELECT NULL,NULL,NULL,NULL,NULL,NULL,NULL WHERE FALSE")
  const [passwords]=await rows(pool,"SELECT COUNT(*) credentials,SUM(CASE WHEN password REGEXP '^[0-9a-f]{32}:[0-9a-f]{128}$' THEN 1 ELSE 0 END) scrypt_encoding FROM auth_account WHERE providerId='credential'")
  assert.equal(Number(passwords.credentials),Number(passwords.scrypt_encoding || 0),'Unexpected authentication hash format; inspect privately.')
  const probe='Synthetic release hash self-test'
  const [salt,key]=(await hashPassword(probe)).split(':')
  assert.equal(scryptSync(probe.normalize('NFKC'),salt,64,{N:16384,r:16,p:1,maxmem:128*16384*16*2}).toString('hex'),key)
  const backupDir=process.env.BACKUP_DIR || '/var/backups/learnlab-mysql'
  assert.equal(Buffer.from(process.env.BACKUP_ENCRYPTION_KEY || '', 'base64').length,32)
  assert.notEqual(process.env.BACKUP_ENCRYPTION_KEY,process.env.MAIL_ENCRYPTION_KEY)
  const files=readdirSync(backupDir).filter(name=>name.endsWith('.sql.gz.enc')).map(name=>({name,mtime:statSync(`${backupDir}/${name}`).mtimeMs})).sort((a,b)=>b.mtime-a.mtime)
  assert.ok(files[0] && Date.now()-files[0].mtime<24*60*60*1000,'A recent encrypted backup is required.')
  const backup=`${backupDir}/${files[0].name}`
  assert.equal(statSync(backup).mode & 0o077,0,'Backup must not be readable by other users.')
  const verified=spawnSync(process.execPath,['scripts/backup-crypt.mjs','decrypt',backup],{env:process.env,stdio:['ignore','ignore','pipe'],timeout:120000})
  assert.equal(verified.status,0,'Backup authentication failed; no contents are printed.')
  assert.equal(spawnSync('systemctl',['is-active','--quiet','learnlab-mysql-backup.timer']).status,0,'The daily backup timer must remain active.')
  const manifest=JSON.parse(readFileSync('material-manifest.json','utf8'))
  const pdf=readFileSync('/opt/learnlab/current/public/irb/LearnLab_Online_Informed_Consent_v1.3.pdf')
  assert.equal(createHash('sha256').update(pdf).digest('hex'),manifest.pdf_sha256)
  assert.equal(createHash('sha256').update(readFileSync('/opt/learnlab/current/.next/server/app/favicon.ico.body')).digest('hex'),manifest.favicon_sha256)
  console.log(JSON.stringify({verified:true,irbVersion:IRB_VERSION,consentRevision:CONSENT_REVISION,researchCollectionEnabled:false,databaseVersion:identity.version,databaseConnection:'HCII local connection and localhost runtime identity',runtimeRestrictionsVerified:true,credentialHashEncodingVerified:true,credentialCount:Number(passwords.credentials),hashAlgorithm:'Better Auth node scrypt N=16384,r=16,p=1,64-byte key,16-byte salt',backupLocation:'same HCII server',dailyBackupTimerActive:true,recentEncryptedBackupAuthenticated:true,backupAgeMinutes:Math.round((Date.now()-files[0].mtime)/60000),consentPdfMatchesReviewedArtifact:true}))
}
main().catch(()=>{console.error('IRB release verification failed. Keep research disabled and inspect the private server configuration. No credentials or backup contents were printed.');process.exitCode=1}).finally(()=>getPool().end())
