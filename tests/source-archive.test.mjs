import test from 'node:test'
import assert from 'node:assert/strict'
import {encryptedSnapshotSql,snapshotFingerprintSql} from '../scripts/source-archive-sql.mjs'
const key='-----BEGIN PGP PUBLIC KEY BLOCK-----\nsynthetic-public-fixture\n-----END PGP PUBLIC KEY BLOCK-----'
const tables=[{table_schema:'auth',table_name:'users'},{table_schema:'public',table_name:'study_consents'},{table_schema:'private',table_name:'irb_consent_ledger'},{table_schema:'private',table_name:'api_rate_limits'}]
test('connector snapshot encrypts records and returns only ciphertext and aggregate metadata',()=>{
  const sql=encryptedSnapshotSql(tables,key)
  assert.match(sql,/WITH snapshot AS MATERIALIZED/)
  assert.match(sql,/extensions\.pgp_pub_encrypt\(record::text/)
  assert.match(sql,/FROM "auth"\."users"/)
  assert.match(sql,/FROM "public"\."study_consents"/)
  assert.match(sql,/FROM "private"\."irb_consent_ledger"/)
  assert.doesNotMatch(sql,/api_rate_limits/)
  assert.match(sql,/cipher-algo=aes256/)
  assert.doesNotMatch(sql,/\b(?:INSERT|UPDATE|DELETE|ALTER|CREATE|COPY)\b/)
})
test('cutover fingerprint uses the archived time and returns no source records',()=>{
  const sql=snapshotFingerprintSql(tables,'2026-10-27T15:47:37.916500Z')
  assert.match(sql,/'exportedAt','2026-10-27T15:47:37.916500Z'/)
  assert.doesNotMatch(sql,/clock_timestamp|encrypted_snapshot/)
  assert.match(sql,/AS plaintext_sha256/)
  assert.match(sql,/AS current_table_names/)
  assert.throws(()=>snapshotFingerprintSql(tables,"unsafe';"),/timestamp/)
})
test('archive builder rejects private keys, missing history and injected identifiers',()=>{
  assert.throws(()=>encryptedSnapshotSql(tables,key.replaceAll('PUBLIC','PRIVATE')),/public archive key/)
  assert.throws(()=>encryptedSnapshotSql(tables.slice(0,2),key),/permanent consent ledger/)
  assert.throws(()=>encryptedSnapshotSql([...tables,{table_schema:'public',table_name:'unsafe;sql'}],key),/identifier/)
})
