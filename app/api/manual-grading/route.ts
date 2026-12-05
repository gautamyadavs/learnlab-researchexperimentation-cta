import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/database'
import { getUserFromRequest, isApprovedStudyResearcher } from '@/lib/server-auth'
import { applyRateLimit } from '@/lib/rate-limit'
import { StudyError } from '@/lib/mysql/operations'
import { gradeManualWorksheetAttempt, listManualGradingQueue } from '@/lib/courses/engine'

export async function GET(req: NextRequest) {
  const limited = await applyRateLimit(req, {
    name: 'researcher:manual-grading:get',
    limit: 120,
    windowMs: 60 * 1000,
  })
  if (limited) return limited

  const studyId = req.nextUrl.searchParams.get('studyId')
  if (!studyId) {
    return NextResponse.json({ error: 'Missing studyId.' }, { status: 400 })
  }

  const db = createServiceClient()
  const { user, error: authError } = await getUserFromRequest(req, db)
  if (!user) return NextResponse.json({ error: authError }, { status: 401 })

  const access = await isApprovedStudyResearcher(db, studyId, user)
  if (!access.allowed) {
    return NextResponse.json({ error: 'Forbidden.' }, { status: 403 })
  }

  const blindParam = req.nextUrl.searchParams.get('blind')
  const blind = blindParam === 'false' ? false : true

  try {
    const data = await listManualGradingQueue({ studyId, blind })
    return NextResponse.json(data, {
      headers: { 'Cache-Control': 'private, no-store' },
    })
  } catch (err) {
    if (err instanceof StudyError) {
      return NextResponse.json({ error: err.message }, { status: 400 })
    }
    return NextResponse.json(
      { error: 'Could not load manual grading queue.' },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  const limited = await applyRateLimit(req, {
    name: 'researcher:manual-grading:post',
    limit: 60,
    windowMs: 60 * 1000,
  })
  if (limited) return limited

  const db = createServiceClient()
  const { user, error: authError } = await getUserFromRequest(req, db)
  if (!user) return NextResponse.json({ error: authError }, { status: 401 })

  let body: Record<string, unknown>
  try {
    body = (await req.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 })
  }

  const studyId = typeof body.studyId === 'string' ? body.studyId.trim() : ''
  const quizAttemptId = typeof body.quizAttemptId === 'string' ? body.quizAttemptId.trim() : ''
  if (!studyId || !quizAttemptId) {
    return NextResponse.json(
      { error: 'studyId and quizAttemptId are required.' },
      { status: 400 }
    )
  }

  const access = await isApprovedStudyResearcher(db, studyId, user)
  if (!access.allowed) {
    return NextResponse.json({ error: 'Forbidden.' }, { status: 403 })
  }

  const cellScores =
    body.cellScores && typeof body.cellScores === 'object' && !Array.isArray(body.cellScores)
      ? (body.cellScores as Record<string, number>)
      : {}
  const cellFeedback =
    body.cellFeedback && typeof body.cellFeedback === 'object' && !Array.isArray(body.cellFeedback)
      ? (body.cellFeedback as Record<string, string>)
      : {}
  const overallFeedbackText =
    typeof body.overallFeedbackText === 'string' ? body.overallFeedbackText : ''
  const blindGraded = body.blindGraded !== false
  const sendEmailNotification = body.sendEmailNotification !== false

  try {
    const result = await gradeManualWorksheetAttempt({
      studyId,
      quizAttemptId,
      reviewerUserId: user.id,
      blindGraded,
      cellScores,
      cellFeedback,
      overallFeedbackText,
      sendEmailNotification,
      publicOrigin: req.nextUrl.origin,
    })
    return NextResponse.json(result, {
      headers: { 'Cache-Control': 'private, no-store' },
    })
  } catch (err) {
    if (err instanceof StudyError) {
      return NextResponse.json({ error: err.message }, { status: 400 })
    }
    return NextResponse.json(
      { error: 'Could not save manual grade review.' },
      { status: 500 }
    )
  }
}
