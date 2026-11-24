import { IRB_VERSION, IRB_PROTOCOL_VERSION, CONSENT_REVISION } from '@/lib/irb'
import { researchCollectionEnabled } from '@/lib/deployment'
import { NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/database'
import { getPool, rows } from '@/lib/mysql/pool'
import { supportedServer, isLocalTestDatabase } from '@/lib/mysql/version'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const [server]=await rows(getPool(),'SELECT VERSION() version')
    if(!supportedServer(server.version) && !isLocalTestDatabase())throw new Error('Unsupported MySQL version.')
    const db = createServiceClient()
    const { error } = await db
      .from('studies')
      .select('id, session_count, access_window, variation_ids', { head: true, count: 'exact' })
      .limit(1)

    if (error) throw error

    return NextResponse.json(
      {
        status: 'ok',
        database: 'reachable',
        irbVersion: IRB_VERSION,
        protocolVersion: IRB_PROTOCOL_VERSION,
        consentDisplayVersion: IRB_VERSION,
        consentRevision: CONSENT_REVISION,
        researchCollectionEnabled: researchCollectionEnabled(),
      },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch {
    return NextResponse.json(
      {
        status: 'unavailable',
        database: 'unreachable',
      },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    )
  }
}
