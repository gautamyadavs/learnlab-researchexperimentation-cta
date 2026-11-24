import { NextRequest, NextResponse } from 'next/server'
import { createHash } from 'node:crypto'
import { createServiceClient } from '@/lib/database'

type RateLimitOptions = {
  name: string
  limit: number
  windowMs: number
  identity?: string
}

function clientIp(req: NextRequest) {
  return process.env.TRUST_PROXY === 'true' ? req.headers.get('x-real-ip') || 'unknown' : 'untrusted-proxy'
}

type DistributedRateLimitRow = {
  allowed: boolean
  request_count: number
  reset_at: string
}

export async function applyRateLimit(req: NextRequest, options: RateLimitOptions) {
  const identity = options.identity || clientIp(req)
  const bucketKey = createHash('sha256')
    .update(`${options.name}:${identity}`)
    .digest('hex')

  try {
    const db = createServiceClient()
    const { data, error } = await db.operation('take_api_rate_limit', {
      p_bucket_key: bucketKey,
      p_limit: options.limit,
      p_window_seconds: Math.max(1, Math.ceil(options.windowMs / 1000)),
    })

    const result = (Array.isArray(data) ? data[0] : data) as DistributedRateLimitRow | null
    if (!error && result) {
      if (result.allowed) return null

      const resetAt = new Date(result.reset_at).getTime()
      const retryAfter = Math.max(1, Math.ceil((resetAt - Date.now()) / 1000))
      return NextResponse.json(
        { code: 'rate_limited', error: 'Too many requests. Please try again shortly.' },
        {
          status: 429,
          headers: {
            'Retry-After': String(retryAfter),
            'X-RateLimit-Limit': String(options.limit),
            'X-RateLimit-Remaining': String(Math.max(0, options.limit - result.request_count)),
            'X-RateLimit-Reset': String(Math.ceil(resetAt / 1000)),
          },
        }
      )
    }
  } catch {
    // Fail closed when the shared limiter is unavailable.
  }

  return NextResponse.json({ error: 'The service is temporarily unavailable.' }, { status: 503 })
}
