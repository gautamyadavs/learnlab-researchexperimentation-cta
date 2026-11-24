// One consistent, read-only source snapshot. Never called by the application.
import pg from 'pg'
import fs from 'node:fs'
const output=process.argv[2]
if(!output||!process.env.SOURCE_POSTGRES_URL)throw new Error('Provide a secure output path and SOURCE_POSTGRES_URL via the environment.')
const sourceUrl=new URL(process.env.SOURCE_POSTGRES_URL)
if(!['localhost','127.0.0.1','[::1]'].includes(sourceUrl.hostname)&&!process.env.SOURCE_POSTGRES_CA_FILE)throw new Error('Remote source export requires SOURCE_POSTGRES_CA_FILE.')
if(['sslmode','sslcert','sslkey','sslrootcert'].some(key=>sourceUrl.searchParams.has(key)))throw new Error('Configure verified source TLS with SOURCE_POSTGRES_CA_FILE instead of URL SSL overrides.')
const ssl=process.env.SOURCE_POSTGRES_CA_FILE?{ca:fs.readFileSync(process.env.SOURCE_POSTGRES_CA_FILE,'utf8'),rejectUnauthorized:true}:undefined
const db=new pg.Client({connectionString:process.env.SOURCE_POSTGRES_URL,ssl})
let fd
try{
  fd=fs.openSync(output,'wx',0o600)
  await db.connect()
  await db.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY')
  await db.query("SET LOCAL TIME ZONE 'UTC'")
  const tables={}
  const result=await db.query("SELECT table_schema,table_name FROM information_schema.tables WHERE table_type='BASE TABLE' AND (table_schema='public' OR (table_schema='private' AND table_name IN ('irb_configuration','irb_consent_ledger')) OR (table_schema='auth' AND table_name='users')) ORDER BY table_schema,table_name")
  for(const {table_schema:schema,table_name:table}of result.rows){
    const quote=s=>'"'+s.replaceAll('"','""')+'"'
    const data=await db.query(`SELECT row_to_json(t) AS record FROM ${quote(schema)}.${quote(table)} t`)
    tables[`${schema}.${table}`]=data.rows.map(r=>r.record)
  }
  await db.query('COMMIT')
  fs.writeFileSync(fd,JSON.stringify({format:'learnlab-supabase-v1',exportedAt:new Date().toISOString(),tables}))
  console.log('Read-only source snapshot saved. Protect this file as identifiable research data.')
}catch{console.error('Source export failed. No source writes were made.');process.exitCode=1}
finally{if(fd!==undefined)fs.closeSync(fd);await db.end()}
