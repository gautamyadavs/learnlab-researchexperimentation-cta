import { NextResponse } from 'next/server'

// POST /api/enroll
// Deprecated unauthenticated enrollment endpoint.
export async function POST() {
  return NextResponse.json(
    {
      code: 'deprecated',
      error: 'Use the authenticated /api/student-enroll endpoint.',
    },
    { status: 410 }
  )
}
