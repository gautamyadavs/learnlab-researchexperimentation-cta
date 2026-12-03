import { hasMaterialAccess } from '@/lib/irb'
import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/database'
import { getUserFromRequest } from '@/lib/server-auth'


type ParticipantCourseRow = {
  id: string
  study_id: string
  condition_id: string | null
  consent_given_at: string | null
  withdrawn_at?: string | null
  completed_pre_survey: boolean
  completed_course: boolean
  completed_post_survey: boolean
  access_expires_at: string | null
  created_at: string
  studies:
    | {
        id: string
        title: string
        description: string | null
        status: string
        course_domain: string | null
        incentive_summary: string | null
      }
    | {
        id: string
        title: string
        description: string | null
        status: string
        course_domain: string | null
        incentive_summary: string | null
      }[]
    | null
  conditions: { survey_questions: { survey_type: string }[] } | { survey_questions: { survey_type: string }[] }[] | null
}

function firstRelation<T>(value: T | T[] | null): T | null {
  if (Array.isArray(value)) return value[0] ?? null
  return value
}

// GET /api/student
// Returns enrollments for the authenticated student.
export async function GET(req: NextRequest) {
  const db = createServiceClient()
  const { user, error: authError } = await getUserFromRequest(req, db)
  if (!user?.email) return NextResponse.json({ error: authError }, { status: 401 })


  const { data: participants, error } = await db
    .from('participants')
    .select(`
      id,
      study_id,
      condition_id,
      consent_given_at,
      withdrawn_at,
      completed_pre_survey,
      completed_course,
      completed_post_survey,
      access_expires_at,
      created_at,
      studies(id, title, description, status, course_domain, incentive_summary),
      conditions(survey_questions(survey_type))
    `)
    .eq('email', user.email.toLowerCase().trim())
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const courses = ((participants || []) as unknown as ParticipantCourseRow[]).map(p => {
    const study = firstRelation(p.studies)
    const condition = firstRelation(p.conditions)
    return {
    participantId: p.id,
    studyId: p.study_id,
      studyTitle: study?.title || '',
      studyDescription: study?.description || '',
      studyStatus: study?.status || '',
      courseDomain: study?.course_domain || 'General',
      incentiveSummary: study?.incentive_summary || 'Voluntary research · No compensation',
    consentGiven: !!p.consent_given_at,
    withdrawn: !!p.withdrawn_at,
    completedPreSurvey: p.completed_pre_survey || !condition?.survey_questions.some(q => q.survey_type === 'pre'),
    completedCourse: p.completed_course,
    completedPostSurvey: p.completed_post_survey || !condition?.survey_questions.some(q => q.survey_type === 'post'),
    accessExpiresAt: p.access_expires_at,
    accessExpired: !hasMaterialAccess(p.access_expires_at),
    enrolledAt: p.created_at,
    }
  })

  return NextResponse.json({ courses })
}
