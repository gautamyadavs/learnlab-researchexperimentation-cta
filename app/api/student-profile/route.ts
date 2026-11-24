import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/database'
import { getUserFromRequest } from '@/lib/server-auth'

export async function GET(req: NextRequest) {
  const { user, error } = await getUserFromRequest(req, createServiceClient())
  if (!user) return NextResponse.json({ error }, { status: 401 })
  return NextResponse.json({ isComplete: true })
}
export async function POST() {
  return NextResponse.json({ error: 'Demographic profile collection is disabled under the current protocol.' }, { status: 410 })
}
