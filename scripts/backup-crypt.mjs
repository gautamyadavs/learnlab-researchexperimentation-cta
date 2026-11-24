import { createCipheriv,createDecipheriv,randomBytes } from 'node:crypto'
import { createReadStream,createWriteStream,openSync,readSync,closeSync,unlinkSync } from 'node:fs'
import { pipeline } from 'node:stream/promises'
const [action,file]=process.argv.slice(2), key=Buffer.from(process.env.BACKUP_ENCRYPTION_KEY||'','base64')
if(key.length!==32||!['encrypt','decrypt'].includes(action)||!file)throw new Error('Provide encrypt|decrypt, a file, and a 32-byte base64 BACKUP_ENCRYPTION_KEY.')
let created=false
try{
 if(action==='encrypt'){
  const fd=openSync(file,'wx',0o600)
  created=true
  const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv),out=createWriteStream(file,{fd})
  out.write(Buffer.concat([Buffer.from('LLBK1'),iv]))
  await pipeline(process.stdin,cipher,out,{end:false})
  out.end(cipher.getAuthTag())
  await new Promise((resolve,reject)=>{out.on('finish',resolve);out.on('error',reject)})
 }else{
  // Verify the entire encrypted backup before exposing any SQL to the restore client.
  const {statSync}=await import('node:fs'), size=statSync(file).size,fd=openSync(file,'r')
  const header=Buffer.alloc(17),tag=Buffer.alloc(16)
  readSync(fd,header,0,17,0);readSync(fd,tag,0,16,size-16);closeSync(fd)
  if(header.subarray(0,5).toString()!=='LLBK1')throw new Error('Invalid backup format.')
  const verify=createDecipheriv('aes-256-gcm',key,header.subarray(5));verify.setAuthTag(tag)
  const {Writable}=await import('node:stream')
  await pipeline(createReadStream(file,{start:17,end:size-17}),verify,new Writable({write(_chunk,_encoding,cb){cb()}}))
  const decipher=createDecipheriv('aes-256-gcm',key,header.subarray(5));decipher.setAuthTag(tag)
  await pipeline(createReadStream(file,{start:17,end:size-17}),decipher,process.stdout)
 }
}catch{
 if(action==='encrypt'&&created){try{unlinkSync(file)}catch{}}
 console.error('Backup encryption or authentication failed. No unverified restore is permitted.');process.exitCode=1
}
