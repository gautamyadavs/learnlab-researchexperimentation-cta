import {
  CONSENT_REVISION,
  CONSENT_TEXT,
  IRB_PROTOCOL,
  preConsentText,
  validateStudyInfo,
} from '@/lib/irb'
import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/database'
import { getUserFromRequest } from '@/lib/server-auth'
import { normalizeEmail } from '@/lib/enrollment'
import { StudyStatus } from '@/lib/types'
import { applyRateLimit } from '@/lib/rate-limit'

type ConsentBody = {
  studyId?: string
  consentVersion?: number
  affirmations?: unknown
  preConsentSnapshot?: string
}

type ConsentStudyRow = {
  id: string
  status: StudyStatus
  course_domain: string
  learning_topic: string
  estimated_minutes: number
  session_count: number
  access_window: string
  consent_text: string
  consent_version: number
  irb_protocol: string | null
  enrollment_opens_at: string | null
  enrollment_closes_at: string | null
  eligibility_rules: unknown
}

export async function POST(req: NextRequest) {
  const limited = await applyRateLimit(req, {
    name: 'student:consent',
    limit: 10,
    windowMs: 60 * 1000,
  })
  if (limited) return limited

  const db = createServiceClient()
  const { user, error: authError } = await getUserFromRequest(req, db)
  if (!user?.email)
    return NextResponse.json({ error: authError }, { status: 401 })
  if (user.user_metadata?.account_type === 'researcher') {
    return NextResponse.json(
      {
        error:
          'Researcher accounts are in read-only preview mode and cannot submit live learner consent. Sign in with a separate learner account to test enrollment.',
        code: 'researcher_preview_only',
      },
      { status: 403 }
    )
  }

  const body = (await req.json()) as ConsentBody
  if (
    !body.studyId ||
    !Array.isArray(body.affirmations) ||
    body.affirmations.length !== 3 ||
    !body.affirmations.every((value) => ['Yes', 'No', ''].includes(value)) ||
    (!body.affirmations.includes('No') &&
      !body.affirmations.every((value) => value === 'Yes')) ||
    !Number.isInteger(body.consentVersion)
  ) {
    return NextResponse.json(
      { error: 'Study, consent version, and agreement are required.' },
      { status: 400 }
    )
  }

  const email = normalizeEmail(user.email)
  await db
    .from('students')
    .upsert(
      { id: user.id, email, full_name: user.user_metadata?.full_name ?? '' },
      { onConflict: 'id' }
    )

  const { data: studyData, error: studyError } = await db
    .from('studies')
    .select(
      `
      id, status, consent_text, consent_version, irb_protocol,
      enrollment_opens_at, enrollment_closes_at, eligibility_rules, course_domain, learning_topic, estimated_minutes, session_count, access_window
    `
    )
    .eq('id', body.studyId)
    .maybeSingle()

  if (studyError)
    return NextResponse.json({ error: studyError.message }, { status: 500 })
  if (!studyData)
    return NextResponse.json({ error: 'Study not found' }, { status: 404 })
  const study = studyData as ConsentStudyRow

  if (
    !validateStudyInfo(study) ||
    study.consent_text !== CONSENT_TEXT ||
    study.consent_version !== CONSENT_REVISION ||
    study.irb_protocol !== IRB_PROTOCOL
  ) {
    return NextResponse.json(
      { error: 'This study requires IRB configuration review.' },
      { status: 409 }
    )
  }
  const snapshot = preConsentText(study)
  if (body.preConsentSnapshot !== snapshot) {
    return NextResponse.json(
      {
        code: 'consent_version_mismatch',
        error: 'Study information changed. Review it again before consent.',
      },
      { status: 409 }
    )
  }

  if (study.status !== 'active') {
    return NextResponse.json(
      {
        code: 'closed',
        error: 'This study is not accepting new participants.',
      },
      { status: 409 }
    )
  }
  if (body.consentVersion !== study.consent_version) {
    return NextResponse.json(
      {
        code: 'consent_version_mismatch',
        error: 'Consent changed. Please review it again.',
      },
      { status: 409 }
    )
  }

  const now = new Date()
  if (study.enrollment_opens_at && now < new Date(study.enrollment_opens_at)) {
    return NextResponse.json(
      { code: 'scheduled', error: 'Enrollment has not opened yet.' },
      { status: 409 }
    )
  }
  if (
    study.enrollment_closes_at &&
    now > new Date(study.enrollment_closes_at)
  ) {
    return NextResponse.json(
      { code: 'closed', error: 'The enrollment window has ended.' },
      { status: 409 }
    )
  }

  if (body.affirmations.includes('No')) {
    const { error } = await db.from('study_consent_declines').insert({
      study_id: study.id,
      student_id: user.id,
      consent_version: study.consent_version,
      affirmations: body.affirmations,
      pre_consent_snapshot: snapshot,
      consent_text_snapshot: CONSENT_TEXT,
    })
    if (error)
      return NextResponse.json(
        {
          error:
            'Research activities have stopped. Your consent response could not be saved.',
        },
        { status: 503 }
      )
    return NextResponse.json({ declined: true })
  }

  const { data: existingConsent, error: existingConsentError } = await db
    .from('study_consents')
    .select('id, consent_version, consented_at, withdrawn_at')
    .eq('study_id', study.id)
    .eq('student_id', user.id)
    .eq('consent_version', study.consent_version)
    .maybeSingle()
  if (existingConsentError)
    return NextResponse.json(
      { error: existingConsentError.message },
      { status: 500 }
    )
  if (existingConsent?.withdrawn_at)
    return NextResponse.json(
      {
        error:
          'This consent was withdrawn. Contact the study team about further participation.',
      },
      { status: 409 }
    )
  if (existingConsent) return NextResponse.json({ consent: existingConsent })

  const { data: disqualification } = await db
    .from('study_disqualifications')
    .select('id')
    .eq('study_id', study.id)
    .eq('student_email', email)
    .maybeSingle()
  if (disqualification) {
    return NextResponse.json(
      { code: 'ineligible', error: 'Study not found.' },
      { status: 404 }
    )
  }

  const { data: consent, error: consentError } = await db
    .from('study_consents')
    .upsert(
      {
        study_id: study.id,
        student_id: user.id,
        student_email: email,
        consent_version: study.consent_version,
        consent_text_snapshot: study.consent_text,
        irb_protocol_snapshot: study.irb_protocol ?? '',
        consented_at: new Date().toISOString(),
        affirmations: body.affirmations,
        pre_consent_snapshot: snapshot,
      },
      {
        onConflict: 'study_id,student_id,consent_version',
        ignoreDuplicates: true,
      }
    )
    .select('id, consent_version, consented_at')
    .maybeSingle()

  if (consentError)
    return NextResponse.json({ error: consentError.message }, { status: 409 })
  return NextResponse.json({ consent })
}
