// Build one read-only MVCC snapshot whose records are encrypted inside the
// source database. Only ciphertext and count metadata leave the connector.
function snapshotCte(tables,exportedAt){
  if(exportedAt&&!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{6}Z$/.test(exportedAt))throw new Error('Unexpected source timestamp.')
  const accepted=tables.filter(({table_schema:s,table_name:t})=>s==='public'||(s==='private'&&['irb_configuration','irb_consent_ledger'].includes(t))||(s==='auth'&&t==='users'))
  for(const {table_schema:s,table_name:t}of accepted)if(!/^[a-z_][a-z0-9_]*$/.test(s)||!/^[a-z_][a-z0-9_]*$/.test(t))throw new Error('Unexpected source identifier.')
  if(!accepted.some(t=>t.table_schema==='auth'&&t.table_name==='users')||!accepted.some(t=>t.table_schema==='private'&&t.table_name==='irb_consent_ledger'))throw new Error('The account table and permanent consent ledger are required.')
  const pairs=accepted.sort((a,b)=>(a.table_schema+'.'+a.table_name).localeCompare(b.table_schema+'.'+b.table_name)).map(({table_schema:s,table_name:t})=>`'${s}.${t}',(SELECT COALESCE(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text),'[]'::jsonb) FROM "${s}"."${t}" t)`)
  return `WITH snapshot AS MATERIALIZED (
    SELECT jsonb_build_object('format','learnlab-supabase-v1',
      'exportedAt',${exportedAt?`'${exportedAt}'`:"to_char(clock_timestamp() AT TIME ZONE 'UTC','YYYY-MM-DD\"T\"HH24:MI:SS.US\"Z\"')"},
      'tables',jsonb_build_object(${pairs.join(',\n')})) AS record
  )`
}
export function encryptedSnapshotSql(tables,publicKey){
  if(!publicKey.startsWith('-----BEGIN PGP PUBLIC KEY BLOCK-----')||!publicKey.trim().endsWith('-----END PGP PUBLIC KEY BLOCK-----')||publicKey.includes('$cmu_archive_key$'))throw new Error('Expected the HCII public archive key; never provide a private key.')
  return snapshotCte(tables)+`
  SELECT encode(extensions.pgp_pub_encrypt(record::text,
    extensions.dearmor($cmu_archive_key$${publicKey}$cmu_archive_key$),
    'cipher-algo=aes256,compress-algo=1,unicode-mode=1'),'base64') AS encrypted_snapshot,
    (SELECT jsonb_object_agg(name,jsonb_array_length(records)) FROM jsonb_each(record->'tables') entries(name,records)) AS table_counts,
    encode(extensions.digest(convert_to(record::text,'UTF8'),'sha256'),'hex') AS plaintext_sha256,
    record->>'exportedAt' AS exported_at
  FROM snapshot;`
}
export function snapshotFingerprintSql(tables,exportedAt){
  if(!exportedAt)throw new Error('The archived timestamp is required.')
  return snapshotCte(tables,exportedAt)+`
  SELECT encode(extensions.digest(convert_to(record::text,'UTF8'),'sha256'),'hex') AS plaintext_sha256,
    (SELECT jsonb_agg(table_schema||'.'||table_name ORDER BY table_schema,table_name) FROM information_schema.tables
     WHERE table_type='BASE TABLE' AND (table_schema='public' OR (table_schema='private' AND table_name IN ('irb_configuration','irb_consent_ledger')) OR (table_schema='auth' AND table_name='users'))) AS current_table_names
  FROM snapshot;`
}
