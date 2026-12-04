import { NextRequest, NextResponse } from 'next/server'
import { sessionUser } from '@/lib/auth'
import { applyRateLimit } from '@/lib/rate-limit'
import { rows, transaction } from '@/lib/mysql/pool'

export const runtime = 'nodejs'

export async function GET(request: Request) {
  const user = await sessionUser(request.headers)
  return Response.json({ user }, { headers: { 'Cache-Control': 'private, no-store' } })
}

function sanitizeFullName(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.replace(/\s+/g, ' ').trim()
  if (trimmed.length < 1 || trimmed.length > 120) return null
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) return null
  return trimmed
}

export async function PATCH(req: NextRequest) {
  const limited = await applyRateLimit(req, {
    name: 'account:update',
    limit: 10,
    windowMs: 60 * 1000,
  })
  if (limited) return limited

  const user = await sessionUser(req.headers)
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (user.user_metadata?.account_type === 'researcher') {
    return NextResponse.json(
      {
        code: 'researcher_name_managed_by_protocol',
        error:
          'Researcher account names are tied to verified IRB protocol personnel records and cannot be edited here.',
      },
      { status: 403 }
    )
  }

  let body: { fullName?: unknown }
  try {
    body = (await req.json()) as { fullName?: unknown }
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 })
  }

  const fullName = sanitizeFullName(body?.fullName)
  if (!fullName) {
    return NextResponse.json(
      { error: 'Please enter a valid full name between 1 and 120 characters.' },
      { status: 400 }
    )
  }

  try {
    await transaction(async conn => {
      await rows(conn, 'SELECT id FROM auth_user WHERE id = ? FOR UPDATE', [user.id])
      const [certCount] = await rows(
        conn,
        'SELECT COUNT(*) AS n FROM course_certificates WHERE student_id = ? LOCK IN SHARE MODE',
        [user.id]
      )
      if (Number(certCount?.n ?? 0) > 0) {
        const lockErr = new Error(
          'Your name is locked to match your issued Course Completion Certificate.'
        ) as Error & { code?: string }
        lockErr.code = 'certificate_issued_name_locked'
        throw lockErr
      }

      await conn.execute(
        'UPDATE auth_user SET name = ?, updatedAt = UTC_TIMESTAMP(6) WHERE id = ?',
        [fullName, user.id]
      )
      await conn.execute(
        'INSERT INTO students (id, email, full_name) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE full_name = VALUES(full_name)',
        [user.id, user.email.toLowerCase().trim(), fullName]
      )
    })
  } catch (err) {
    const code = (err as { code?: string })?.code
    if (code === 'certificate_issued_name_locked') {
      return NextResponse.json(
        {
          code: 'certificate_issued_name_locked',
          error: 'Your name is locked to match your issued Course Completion Certificate.',
        },
        { status: 409 }
      )
    }
    return NextResponse.json({ error: 'Unable to update account name.' }, { status: 500 })
  }

  return NextResponse.json(
    {
      user: {
        ...user,
        user_metadata: {
          ...user.user_metadata,
          full_name: fullName,
        },
      },
    },
    { headers: { 'Cache-Control': 'private, no-store' } }
  )
}
