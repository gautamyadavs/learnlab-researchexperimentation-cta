import { createPool, type Pool, type PoolConnection, type RowDataPacket, type QueryOptions } from 'mysql2/promise'
import { readFileSync } from 'node:fs'

let pool: Pool | undefined
export function getPool() {
  if (typeof window !== 'undefined') throw new Error('Database access is server-only.')
  if (pool) return pool
  const raw = process.env.MYSQL_URL
  if (!raw) throw new Error('MYSQL_URL is required.')
  const url = new URL(raw)
  if (url.protocol !== 'mysql:') throw new Error('MYSQL_URL must use mysql:.')
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  const socketPath=process.env.MYSQL_SOCKET_PATH
  if(socketPath && (!local || !socketPath.startsWith('/')))throw new Error('MYSQL_SOCKET_PATH requires an absolute local socket path and a localhost database URL.')
  if (!local && !process.env.MYSQL_SSL_CA_FILE) throw new Error('Remote MySQL requires MYSQL_SSL_CA_FILE.')
  pool = createPool({
    host: url.hostname, port: Number(url.port || 3306),
    user: decodeURIComponent(url.username), password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.slice(1)), timezone: 'Z', charset: 'utf8mb4',
    ...(socketPath?{socketPath}:{}),
    connectionLimit: Number(process.env.MYSQL_POOL_SIZE || 10), queueLimit: 200, waitForConnections: true,
    connectTimeout: 10000, multipleStatements: false,
    ...(process.env.MYSQL_SSL_CA_FILE ? { ssl: { ca: readFileSync(process.env.MYSQL_SSL_CA_FILE, 'utf8'), rejectUnauthorized: true, verifyIdentity: true, minVersion:'TLSv1.2' } } : {}),
  })
  pool.pool.on('connection', (connection: import('mysql2').PoolConnection) => {
    // Driver timezone affects Date conversion; the session timezone separately
    // controls SQL defaults. Set both before any auth/application statements.
    connection.query("SET SESSION time_zone='+00:00'", error => { if(error)connection.destroy() })
    connection.query("SET SESSION sql_mode=IF(FIND_IN_SET('STRICT_TRANS_TABLES',@@SESSION.sql_mode),@@SESSION.sql_mode,CONCAT_WS(',',NULLIF(@@SESSION.sql_mode,''),'STRICT_TRANS_TABLES'))", error => { if(error)connection.destroy() })
  })
  return pool
}
export type Connection = Pool | PoolConnection
// Query results are validated at each domain boundary; database columns are dynamic here.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = Record<string, any>
export async function rows(db: Connection, sql: string, values: unknown[] = []): Promise<Row[]> {
  const preparedValues = values.map(value => {
    if (value === null || ['string','number','boolean'].includes(typeof value) || value instanceof Date || Buffer.isBuffer(value)) return value as string | number | boolean | null | Date | Buffer
    throw new Error('Invalid SQL parameter.')
  })
  const options: QueryOptions = { sql, typeCast(field, next) {
    if (field.type === 'DATETIME' || field.type === 'TIMESTAMP') {
      const value = field.string()
      return value ? value.replace(' ', 'T') + 'Z' : null
    }
    return next()
  } }
  const [result] = await db.execute<RowDataPacket[]>(options, preparedValues)
  return result.map(row => Object.fromEntries(Object.entries(row).map(([key, value]) => {
    // MariaDB exposes its JSON alias as LONGTEXT; decode only declared JSON
    // columns, preserving ordinary text and exact consent snapshots verbatim.
    if(jsonColumns.has(key) && typeof value==='string')return [key,JSON.parse(value)]
    return [key,value instanceof Date ? value.toISOString() : /^(completed_|has_background_check|is_required|is_correct|reference_visited|optional_section_opened|video_played|video_completed|all_criteria_met|worked_solution_shown|scenario_resolved|fallback_used|blind_graded|notification_queued)/.test(key) ? !!value : value]
  })))
}
export async function transaction<T>(work: (db: PoolConnection) => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const db = await getPool().getConnection()
    try {
      await db.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED')
      await db.beginTransaction()
      const result = await work(db)
      await db.commit()
      return result
    } catch (error) {
      await db.rollback()
      if ((error as { code?: string }).code !== 'ER_LOCK_DEADLOCK' || attempt >= 2) throw error
    } finally { db.release() }
  }
}
export const jsonColumns = new Set(['variation_ids','learning_features','course_topics','learning_outcomes','eligibility_rules','options_json','affirmations','answers_json','interests','domain_experience','record_json','item_order_json','draft_answers_json','answer_timing_json','selected_choice_ids','kc_labels_json','metadata_json','grading_metadata_json','video_watched_ranges_json','completed_scenario_ids_json','missing_kc_codes_json','cell_scores_json','cell_feedback_json'])
export function sqlValue(key: string, value: unknown) {
  if (value === undefined) return null
  if (jsonColumns.has(key) && value !== null) return JSON.stringify(value)
  if (typeof value === 'string' && /^\d{4}-\d\d-\d\dT/.test(value) && /(_at|At)$/.test(key)) return value.replace('T',' ').replace(/(?:Z|\+00:00)$/, '')
  return value
}
export async function insert(db: Connection, table: string, data: Row) {
  const keys = Object.keys(data).filter(k => data[k] !== undefined)
  await db.query(`INSERT INTO \`${table}\` (${keys.map(k => `\`${k}\``).join(',')}) VALUES (${keys.map(() => '?').join(',')})`, keys.map(k => sqlValue(k, data[k])))
}
