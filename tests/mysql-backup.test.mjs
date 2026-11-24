import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
test('encrypted backups round-trip, authenticate before restore and preserve existing files',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'learnlab-backup-')),file=path.join(dir,'backup.enc'),content='Synthetic SQL with exact unicode: café — ℵ\n'.repeat(100)
 const env={...process.env,BACKUP_ENCRYPTION_KEY:randomBytes(32).toString('base64')}
 const run=(action,input)=>spawnSync(process.execPath,['scripts/backup-crypt.mjs',action,file],{env,input,encoding:'utf8'})
 try{
  const encrypted=run('encrypt',content);assert.equal(encrypted.status,0,encrypted.stderr)
  const bytes=fs.readFileSync(file);assert.ok(!bytes.includes(Buffer.from('Synthetic SQL')))
  assert.equal(fs.statSync(file).mode&0o777,0o600)
  const decrypted=run('decrypt');assert.equal(decrypted.status,0,decrypted.stderr);assert.equal(decrypted.stdout,content)
  assert.notEqual(run('encrypt','replacement').status,0);assert.deepEqual(fs.readFileSync(file),bytes)
  bytes[30]^=1;fs.writeFileSync(file,bytes)
  const tampered=run('decrypt');assert.notEqual(tampered.status,0);assert.equal(tampered.stdout,'')
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
})
