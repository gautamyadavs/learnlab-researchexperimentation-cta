import type { ResultSetHeader } from 'mysql2/promise'
import { getPool, type Connection } from '../lib/mysql/pool'

/**
 * Strict allowlist of ephemeral security scratchpad and delivered-receipt tables.
 * Research, study, account, consent, capacity-ledger, telemetry, certificate,
 * subscriber, and broadcast-audit tables are NEVER touched by maintenance.
 */
export const EPHEMERAL_MAINTENANCE_TABLES = [
  'api_rate_limits',
  'auth_rate_limit',
  'auth_session',
  'auth_verification',
  'auth_mail_outbox',
  'course_mailing_list_outbox',
] as const

export interface MaintenancePruneSummary {
  ok: true
  outboxRetentionDays: number
  pruned: {
    apiRateLimits: number
    authRateLimits: number
    expiredSessions: number
    expiredVerifications: number
    deliveredAuthMailReceipts: number
    deliveredAnnouncementMailReceipts: number
  }
}

export async function pruneEphemeralScratchpad(
  db: Pick<Connection, 'query'> = getPool(),
  options?: { outboxRetentionDays?: number }
): Promise<MaintenancePruneSummary> {
  const rawDays = Number(options?.outboxRetentionDays ?? process.env.OUTBOX_RETENTION_DAYS ?? 90)
  const outboxRetentionDays = Number.isFinite(rawDays) && rawDays >= 7 ? Math.floor(rawDays) : 90
  const staleRateEpochMs = Date.now() - 24 * 60 * 60 * 1000

  const [rApiRate] = (await db.query(
    'DELETE FROM api_rate_limits WHERE window_ends_at < DATE_SUB(UTC_TIMESTAMP(6), INTERVAL 1 HOUR)'
  )) as [ResultSetHeader, unknown]

  const [rAuthRate] = (await db.query(
    'DELETE FROM auth_rate_limit WHERE lastRequest < ?',
    [staleRateEpochMs]
  )) as [ResultSetHeader, unknown]

  const [rSessions] = (await db.query(
    'DELETE FROM auth_session WHERE expiresAt < DATE_SUB(UTC_TIMESTAMP(6), INTERVAL 1 DAY)'
  )) as [ResultSetHeader, unknown]

  const [rVerifications] = (await db.query(
    'DELETE FROM auth_verification WHERE expiresAt < DATE_SUB(UTC_TIMESTAMP(6), INTERVAL 1 DAY)'
  )) as [ResultSetHeader, unknown]

  const [rAuthOutbox] = (await db.query(
    `DELETE FROM auth_mail_outbox
      WHERE payload IS NULL
        AND sent_at IS NOT NULL
        AND sent_at < DATE_SUB(UTC_TIMESTAMP(6), INTERVAL ? DAY)`,
    [outboxRetentionDays]
  )) as [ResultSetHeader, unknown]

  const [rMailingOutbox] = (await db.query(
    `DELETE FROM course_mailing_list_outbox
      WHERE payload IS NULL
        AND (sent_at IS NOT NULL OR canceled_at IS NOT NULL)
        AND created_at < DATE_SUB(UTC_TIMESTAMP(6), INTERVAL ? DAY)`,
    [outboxRetentionDays]
  )) as [ResultSetHeader, unknown]

  return {
    ok: true,
    outboxRetentionDays,
    pruned: {
      apiRateLimits: Number(rApiRate?.affectedRows ?? 0),
      authRateLimits: Number(rAuthRate?.affectedRows ?? 0),
      expiredSessions: Number(rSessions?.affectedRows ?? 0),
      expiredVerifications: Number(rVerifications?.affectedRows ?? 0),
      deliveredAuthMailReceipts: Number(rAuthOutbox?.affectedRows ?? 0),
      deliveredAnnouncementMailReceipts: Number(rMailingOutbox?.affectedRows ?? 0),
    },
  }
}

if (process.argv[1]?.endsWith('mysql-maintenance.ts')) {
  pruneEphemeralScratchpad()
    .then(report => {
      console.log(JSON.stringify(report))
    })
    .catch(() => {
      console.error('Database scratchpad maintenance failed.')
      process.exitCode = 1
    })
    .finally(() => getPool().end())
}
