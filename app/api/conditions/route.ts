import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/database'
import { getUserFromRequest, isApprovedStudyResearcher } from '@/lib/server-auth'
import { applyRateLimit } from '@/lib/rate-limit'
import { isValidCourseCondition, normalizeCourseConditionFields } from '@/lib/oli-course'

// POST /api/conditions
// Body: { studyId, label, course_url, delivery_mode, course_package_id, route_variant, internal_notes, max_enrollments, display_order }
export async function POST(req: NextRequest) {
  const limited = await applyRateLimit(req, { name: 'conditions:create', limit: 60, windowMs: 60 * 60 * 1000 })
  if (limited) return limited

  const db = createServiceClient()
  const { user, error: authError } = await getUserFromRequest(req, db)
  if (!user) return NextResponse.json({ error: authError }, { status: 401 })

  const { studyId, label, course_url, delivery_mode, course_package_id, route_variant, internal_notes, max_enrollments, display_order } = await req.json()
  const candidate = { delivery_mode, course_url, course_package_id, route_variant }
  if (!studyId || !label || !isValidCourseCondition(candidate)) {
    return NextResponse.json({ error: 'Missing or invalid condition destination' }, { status: 400 })
  }
  const normalized = normalizeCourseConditionFields(candidate)

  // Verify the study exists
  const { data: study } = await db
    .from('studies')
    .select('id')
    .eq('id', studyId)
    .single()

  if (!study) return NextResponse.json({ error: 'Study not found' }, { status: 404 })

  const access = await isApprovedStudyResearcher(db, studyId, user)
  if (!access.allowed) {
    const code = access.status === 'approved' ? 'forbidden' : 'researcher_not_approved'
    return NextResponse.json({ code, status: access.status, error: 'Forbidden' }, { status: 403 })
  }

  const { data: condition, error } = await db
    .from('conditions')
    .insert({
      study_id: studyId,
      label: String(label).trim(),
      course_url: normalized.course_url,
      delivery_mode: normalized.delivery_mode,
      course_package_id: normalized.course_package_id,
      route_variant: normalized.route_variant,
      internal_notes: String(internal_notes ?? '').trim(),
      max_enrollments: max_enrollments ? Number(max_enrollments) : null,
      display_order
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: error.code === 'P0001' ? 409 : 500 })

  return NextResponse.json({ condition })
}

// DELETE /api/conditions?id=xxx
export async function DELETE(req: NextRequest) {
  const limited = await applyRateLimit(req, { name: 'conditions:delete', limit: 60, windowMs: 60 * 60 * 1000 })
  if (limited) return limited

  const db = createServiceClient()
  const { user, error: authError } = await getUserFromRequest(req, db)
  if (!user) return NextResponse.json({ error: authError }, { status: 401 })

  const conditionId = req.nextUrl.searchParams.get('id')
  if (!conditionId) return NextResponse.json({ error: 'Missing id' }, { status: 400 })

  // Verify ownership via study_researchers
  const { data: condition } = await db
    .from('conditions')
    .select('study_id')
    .eq('id', conditionId)
    .single()

  if (!condition) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const access = await isApprovedStudyResearcher(db, condition.study_id, user)
  if (!access.allowed) {
    const code = access.status === 'approved' ? 'forbidden' : 'researcher_not_approved'
    return NextResponse.json({ code, status: access.status, error: 'Forbidden' }, { status: 403 })
  }

  const { error } = await db.from('conditions').delete().eq('id', conditionId)
  if (error) return NextResponse.json({ error: error.message }, { status: error.code === 'P0001' ? 409 : 500 })

  return NextResponse.json({ ok: true })
}

// PATCH /api/conditions
// Body: { id, max_enrollments }
export async function PATCH(req: NextRequest) {
  const limited = await applyRateLimit(req, { name: 'conditions:update', limit: 60, windowMs: 60 * 60 * 1000 })
  if (limited) return limited

  const db = createServiceClient()
  const { user, error: authError } = await getUserFromRequest(req, db)
  if (!user) return NextResponse.json({ error: authError }, { status: 401 })

  const body = (await req.json()) as { id?: string; max_enrollments?: number }
  const conditionId = body.id
  const nextCap = Number(body.max_enrollments)
  if (!conditionId || !Number.isInteger(nextCap) || nextCap < 1 || nextCap > 50000) {
    return NextResponse.json({ error: 'Seat cap must be an integer between 1 and 50,000.' }, { status: 400 })
  }

  const { data: condition } = await db
    .from('conditions')
    .select('id, study_id')
    .eq('id', conditionId)
    .single()
  if (!condition) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const access = await isApprovedStudyResearcher(db, condition.study_id, user)
  if (!access.allowed) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { data: updated, error } = await db
    .from('conditions')
    .update({ max_enrollments: nextCap })
    .eq('id', conditionId)
    .select()
    .single()
  if (error) return NextResponse.json({ error: error.message }, { status: error.code === 'P0001' ? 409 : 500 })

  return NextResponse.json({ condition: updated })
}
