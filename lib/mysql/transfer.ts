import { createHash,randomUUID } from 'node:crypto'
import { rows,insert,transaction,type Connection,type Row,sqlValue } from './pool'

export type Snapshot={format:'learnlab-supabase-v1';exportedAt:string;tables:Record<string,Row[]>}
export function canonical(value:unknown):string {
  if(Array.isArray(value))return `[${value.map(canonical).join(',')}]`
  if(value && typeof value==='object')return `{${Object.keys(value).sort().map(k=>`${JSON.stringify(k)}:${canonical((value as Row)[k])}`).join(',')}}`
  return JSON.stringify(value)
}
export const digest=(value:unknown)=>createHash('sha256').update(canonical(value)).digest('hex')
export const importOrder=['researchers','students','app_admins','researcher_approval_events','studies','study_researchers','conditions','survey_questions','background_check_questions','study_consents','study_consent_declines','participants','survey_responses','background_check_responses','study_disqualifications','screening_attempts','oli_linkage']
const normalizeEmail=(email:unknown)=>String(email??'').trim().toLowerCase()
export function validateSnapshot(snapshot:Snapshot){
  if(snapshot.format!=='learnlab-supabase-v1'||!snapshot.tables||!Array.isArray(snapshot.tables['auth.users']))throw new Error('Invalid snapshot format.')
  for(const [table,records] of Object.entries(snapshot.tables))if(!/^(public|private|auth)\.[a-z_]+$/.test(table)||!Array.isArray(records))throw new Error('Invalid source table.')
  const users=snapshot.tables['auth.users'], emails=users.map(u=>normalizeEmail(u.email))
  if(emails.some(e=>!e.includes('@'))||new Set(emails).size!==emails.length)throw new Error('Source accounts have missing or duplicate normalized emails; reconcile before importing.')
  const keys=new Set<string>()
  for(const [table,records] of Object.entries(snapshot.tables))for(const record of records){const key=table+':'+sourceKey(record);if(keys.has(key))throw new Error('Duplicate source identity.');keys.add(key)}
}
function sourceKey(row:Row){return digest(row.id??(row.study_id&&row.student_id?[row.study_id,row.student_id]:row.study_id&&row.researcher_id?[row.study_id,row.researcher_id]:row.user_id??row.participant_id??row))}
async function columns(db:Connection,table:string){return (await rows(db,`SHOW COLUMNS FROM \`${table}\``)).map(c=>String(c.Field))}
function mapped(table:string,row:Row,allowed:string[]){
  const result:Row={}
  for(const [key,value] of Object.entries(row))if(allowed.includes(key))result[key]=value
  for(const key of ['email','student_email'])if(typeof result[key]==='string')result[key]=normalizeEmail(result[key])
  if(table==='study_consent_declines')result.decision_key=null // Historical repeated decisions remain separate.
  return result
}
export async function importSnapshot(snapshot:Snapshot){
  validateSnapshot(snapshot)
  return transaction(async db=>{
    if((await rows(db,'SELECT COUNT(*) n FROM auth_user'))[0].n || (await rows(db,'SELECT COUNT(*) n FROM migration_source_records'))[0].n)throw new Error('Import requires an empty migrated target. No existing target data was changed.')
    const researchers=new Set((snapshot.tables['public.researchers']??[]).map(r=>r.id))
    for(const user of snapshot.tables['auth.users']){
      await insert(db,'auth_user',{id:user.id,email:normalizeEmail(user.email),name:user.raw_user_meta_data?.full_name??'',emailVerified:!!user.email_confirmed_at,accountType:researchers.has(user.id)?'researcher':'student',createdAt:user.created_at,updatedAt:user.updated_at??user.created_at})
      // A reset establishes a new provider password. No active Supabase session is imported.
      await insert(db,'auth_account',{id:randomUUID(),userId:user.id,accountId:user.id,providerId:'credential',password:null,createdAt:user.created_at,updatedAt:user.updated_at??user.created_at})
    }
    for(const table of importOrder){
      const allowed=await columns(db,table)
      for(const raw of snapshot.tables[`public.${table}`]??[]){
        const value=mapped(table,raw,allowed)
        if(table==='students'||table==='researchers'){
          const keys=Object.keys(value)
          await db.query(`INSERT INTO \`${table}\` (${keys.map(k=>`\`${k}\``).join(',')}) VALUES (${keys.map(()=>'?').join(',')}) ON DUPLICATE KEY UPDATE ${keys.filter(k=>k!=='id').map(k=>`\`${k}\`=VALUES(\`${k}\`)`).join(',')}`,keys.map(k=>sqlValue(k,value[k])))
        }else await insert(db,table,value)
      }
    }
    const ledger=new Map<string,Row>()
    for(const c of snapshot.tables['private.irb_consent_ledger']??[])ledger.set(`${c.study_id}:${c.student_id}`,c)
    for(const c of snapshot.tables['public.study_consents']??[]){
      const key=`${c.study_id}:${c.student_id}`,existing=ledger.get(key)
      if(!existing || c.consented_at<existing.first_consented_at)ledger.set(key,{study_id:c.study_id,student_id:c.student_id,first_consented_at:c.consented_at})
    }
    if(ledger.size>100000)throw new Error('Source exceeds the protocol consent ceiling; review before cutover.')
    for(const row of ledger.values())await insert(db,'irb_consent_ledger',row)
    await db.query('UPDATE protocol_capacity SET consented_count=? WHERE id=1',[ledger.size])
    for(const [table,records] of Object.entries(snapshot.tables))for(const record of records){
      await insert(db,'migration_source_records',{source_table:table,source_key:sourceKey(record),record_json:record,sha256:digest(record)})
    }
    await reconcileSnapshot(db,snapshot)
    return {accounts:snapshot.tables['auth.users'].length,consentedStudyAccounts:ledger.size,sourceRecords:Object.values(snapshot.tables).reduce((n,rs)=>n+rs.length,0)}
  })
}
export async function reconcileSnapshot(db:Connection,snapshot:Snapshot){
  validateSnapshot(snapshot)
  const differences:string[]=[]
  const archive=await rows(db,'SELECT source_table,source_key,record_json,sha256 FROM migration_source_records')
  const saved=new Map(archive.map(r=>[`${r.source_table}:${r.source_key}`,r]))
  let sourceCount=0
  for(const [table,records]of Object.entries(snapshot.tables))for(const record of records){
    sourceCount++
    const entry=saved.get(`${table}:${sourceKey(record)}`)
    if(!entry||entry.sha256!==digest(record)||digest(entry.record_json)!==digest(record))differences.push(`${table}: archive checksum mismatch`)
  }
  if(archive.length!==sourceCount)differences.push('Archive row count differs.')
  for(const table of importOrder){
    const source=snapshot.tables[`public.${table}`]??[]
    if(!source.length)continue
    const target=await rows(db,`SELECT * FROM \`${table}\``), allowed=await columns(db,table)
    const targetByKey=new Map(target.map(r=>[sourceKey(r),r]))
    if(source.length!==target.length)differences.push(`${table}: row count differs`)
    for(const row of source){
      const actual=targetByKey.get(sourceKey(row)), expected=mapped(table,row,allowed)
      if(!actual){differences.push(`${table}: missing identity`);continue}
      for(const [key,value] of Object.entries(expected)){
        let a=actual[key],b=value
        if(typeof b==='boolean')a=!!a
        if(typeof b==='string' && /(_at|At)$/.test(key) && /^\d{4}-/.test(b)){
          const normalize=(s:string)=>s.replace(' ','T').replace(/\+00:00$/,'Z').replace(/(\.\d*?)0+Z$/,'$1Z').replace(/\.Z$/,'Z')
          a=normalize(String(a));b=normalize(b)
        }
        if(canonical(a)!==canonical(b))differences.push(`${table}.${key}: value differs`)
      }
    }
  }
  for(const sourceUser of snapshot.tables['auth.users']){
    const [target]=await rows(db,'SELECT * FROM auth_user WHERE id=?',[sourceUser.id])
    if(!target||target.email!==normalizeEmail(sourceUser.email)||!!target.emailVerified!==!!sourceUser.email_confirmed_at)differences.push('Account identity or verification differs.')
  }
  const [capacity]=await rows(db,'SELECT consented_count FROM protocol_capacity WHERE id=1')
  const [ledger]=await rows(db,'SELECT COUNT(*) n FROM irb_consent_ledger')
  if(capacity.consented_count!==ledger.n)differences.push('Consent capacity counter differs from permanent ledger.')
  const missingLedger=await rows(db,'SELECT c.id FROM study_consents c LEFT JOIN irb_consent_ledger l ON l.study_id=c.study_id AND l.student_id=c.student_id WHERE l.study_id IS NULL LIMIT 1')
  if(missingLedger.length)differences.push('A consent is absent from the permanent ledger.')
  const conflictingWithdrawal=await rows(db,`SELECT p.id FROM participants p JOIN study_consents c ON c.study_id=p.study_id AND c.student_id=p.student_auth_id
    WHERE c.withdrawn_at IS NOT NULL AND (p.withdrawn_at IS NULL OR p.withdrawn_at>c.withdrawn_at) LIMIT 1`)
  if(conflictingWithdrawal.length)differences.push('Source enrollment and consent withdrawal status conflict; resolve before cutover.')
  if(differences.length)throw new Error(`Reconciliation failed: ${[...new Set(differences)].slice(0,20).join('; ')}`)
  return {verified:true,sourceRecords:sourceCount,consentedStudyAccounts:ledger.n}
}
