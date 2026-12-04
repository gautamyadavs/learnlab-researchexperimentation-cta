import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
export function parseEnv(contents){
  const values={}
  for(const line of contents.split(/\r?\n/).map(s=>s.trim())){
    if(!line||line.startsWith('#')||!line.includes('='))continue
    const at=line.indexOf('='),key=line.slice(0,at).trim()
    let value=line.slice(at+1).trim()
    if((value.startsWith('"')&&value.endsWith('"'))||(value.startsWith("'")&&value.endsWith("'")))value=value.slice(1,-1)
    values[key]=value
  }
  return values
}
export function validateEnvironment(values){
  const errors=[]
  for(const key of ['MYSQL_URL','BETTER_AUTH_URL','BETTER_AUTH_SECRET','MAIL_ENCRYPTION_KEY','SMTP_FROM','APP_HOSTING'])if(!values[key])errors.push(`${key} is required`)
  if((values.SMTP_TRANSPORT||'smtp')==='smtp'&&!values.SMTP_HOST)errors.push('SMTP_HOST is required for SMTP delivery')
  if(!['smtp','sendmail'].includes(values.SMTP_TRANSPORT||'smtp'))errors.push('SMTP_TRANSPORT must be smtp or sendmail')
  if(!!values.GOOGLE_CLIENT_ID!==!!values.GOOGLE_CLIENT_SECRET)errors.push('Configure both GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET')
  try{
    const authUrl=new URL(values.BETTER_AUTH_URL)
    if(authUrl.protocol!=='https:')errors.push('BETTER_AUTH_URL must use HTTPS')
    const authPath=authUrl.pathname.replace(/\/+$/,'')
    if(authPath&&(values.NEXT_PUBLIC_BASE_PATH||'')!==authPath)errors.push(`NEXT_PUBLIC_BASE_PATH must match BETTER_AUTH_URL path (${authPath})`)
  }catch{errors.push('BETTER_AUTH_URL must be a valid URL')}
  try{
    const url=new URL(values.MYSQL_URL)
    if(url.protocol!=='mysql:')errors.push('MYSQL_URL must use mysql:')
    if(!['localhost','127.0.0.1','[::1]'].includes(url.hostname)&&!values.MYSQL_SSL_CA_FILE)errors.push('Remote MySQL requires MYSQL_SSL_CA_FILE')
  }catch{errors.push('MYSQL_URL must be a valid URL')}
  if(values.BETTER_AUTH_SECRET?.length<32)errors.push('BETTER_AUTH_SECRET must be at least 32 random characters')
  if(values.CERTIFICATE_VERIFY_SECRET&&values.CERTIFICATE_VERIFY_SECRET.length<32)errors.push('CERTIFICATE_VERIFY_SECRET must be at least 32 random characters')
  if(values.MAIL_ENCRYPTION_KEY&&Buffer.from(values.MAIL_ENCRYPTION_KEY,'base64').length!==32)errors.push('MAIL_ENCRYPTION_KEY must encode 32 random bytes')
  if(!['cmu','vercel'].includes(values.APP_HOSTING))errors.push('APP_HOSTING must identify cmu or vercel')
  for(const [key,value]of Object.entries(values)){
    if(key.startsWith('NEXT_PUBLIC_')&&/MYSQL|SECRET|SMTP|PASSWORD|ENCRYPTION|SUPABASE|GOOGLE_CLIENT|GEMINI|CERTIFICATE_VERIFY/.test(key))errors.push(`${key} must not expose server configuration`)
    if(/SUPABASE/.test(key))errors.push(`${key} is obsolete in the MySQL runtime`)
    if(/change-me|replace-me|placeholder/i.test(value))errors.push(`${key} still contains a placeholder`)
  }
  if(values.NEXT_PUBLIC_BASE_PATH&&(!values.NEXT_PUBLIC_BASE_PATH.startsWith('/')||values.NEXT_PUBLIC_BASE_PATH.endsWith('/')))errors.push('NEXT_PUBLIC_BASE_PATH must start with / and have no trailing slash')
  return errors
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const file=path.resolve(process.argv[2]||'.env.production')
  if(!fs.existsSync(file)){console.error('Environment file not found.');process.exit(1)}
  const errors=validateEnvironment(parseEnv(fs.readFileSync(file,'utf8')))
  if(errors.length){console.error(errors.join('\n'));process.exit(1)}
  console.log('MySQL production environment is valid. Hosting, SMTP and HCII integration still require deployment verification.')
}
