import { readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { getPool, rows } from '../lib/mysql/pool'
import { supportedServer, isLocalTestDatabase } from '../lib/mysql/version'

export async function migrate() {
  const db=await getPool().getConnection()
  try {
    const [server]=await rows(db,'SELECT VERSION() version')
    if(!supportedServer(server.version) && !isLocalTestDatabase())throw new Error('MySQL 8.0.16+ or HCII MariaDB 10.11.18+ is required; unsupported server version.')
    const [schema]=await rows(db,'SELECT DEFAULT_CHARACTER_SET_NAME charset FROM information_schema.SCHEMATA WHERE SCHEMA_NAME=DATABASE()')
    if(schema?.charset!=='utf8mb4')throw new Error('The target database must use utf8mb4 before migration.')
    const [lock]=await rows(db,"SELECT GET_LOCK('learnlab_schema_migration',30) AS acquired")
    if(!lock.acquired)throw new Error('Another migration is running.')
    await db.query('CREATE TABLE IF NOT EXISTS schema_migrations (version varchar(100) PRIMARY KEY, checksum char(64) NOT NULL, applied_at datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), state varchar(10) NOT NULL) ENGINE=InnoDB')
    for(const file of readdirSync('mysql/migrations').filter(f=>f.endsWith('.sql')).sort()){
      const sql=readFileSync(`mysql/migrations/${file}`,'utf8'), checksum=createHash('sha256').update(sql).digest('hex')
      const [existing]=await rows(db,'SELECT * FROM schema_migrations WHERE version=?',[file])
      if(existing){if(existing.checksum!==checksum || existing.state!=='complete')throw new Error(`Migration ${file} changed or was interrupted; restore the empty staging database and investigate.`);continue}
      // MySQL DDL auto-commits. An interrupted marker intentionally prevents unsafe retries.
      await db.query('INSERT INTO schema_migrations(version,checksum,state) VALUES (?,?,?)',[file,checksum,'started'])
      const statements=file.startsWith('001')?sql.replace(/--[^\n]*/g,'').split(';'):sql.split('-- migrate:split')
      for(const statement of statements)if(statement.replace(/--[^\n]*/g,'').trim())await db.query(statement)
      await db.query("UPDATE schema_migrations SET state='complete' WHERE version=?",[file])
    }
  }finally{await db.query("SELECT RELEASE_LOCK('learnlab_schema_migration')");db.release()}
}
if(process.argv[1]?.endsWith('mysql-migrate.ts')){
  migrate().then(()=>console.log('MySQL migrations complete.')).catch(()=>{console.error('Migration failed. Check schema_migrations and restore the pre-migration backup before retrying.');process.exitCode=1}).finally(()=>getPool().end())
}
