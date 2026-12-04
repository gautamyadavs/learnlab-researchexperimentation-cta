import { timingSafeEqual } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { applyRateLimit } from '@/lib/rate-limit'
import { getCoursePackage, type AiTutorActivitySpec } from '@/lib/courses/registry'
import {
  evaluateWithGeminiTutor,
  type AiTutorMode,
  type PriorAiTurnContext,
} from '@/lib/courses/gemini-tutor'

function safeEqual(aRaw: string, bRaw: string): boolean {
  const a = Buffer.from(aRaw)
  const b = Buffer.from(bRaw)
  if (a.length === 0 || a.length !== b.length) return false
  return timingSafeEqual(a, b)
}

/**
 * Bounded, passcode-gated, zero-DB-write Socratic/Early-Worked tutor evaluator
 * for researcher think-alouds and automated Socratic prompt evaluation.
 * Never writes participant/consent/telemetry rows and never exposes GEMINI_API_KEY.
 */
export async function POST(req: NextRequest) {
  if (process.env.DFA_THINK_ALOUD_ENABLED === 'false') {
    return NextResponse.json({ error: 'Think-aloud tutor endpoint is disabled.' }, { status: 403 })
  }

  const limited = await applyRateLimit(req, {
    name: 'course:think-aloud-tutor',
    limit: 40,
    windowMs: 60 * 1000,
  })
  if (limited) return limited

  const expectedCode = (
    process.env.DFA_THINK_ALOUD_PASSCODE || 'CMU-DFA-ThinkAloud-2026'
  ).trim()
  const providedCode = (req.headers.get('x-think-aloud-passcode') || '').trim()
  if (!safeEqual(providedCode, expectedCode)) {
    return NextResponse.json({ error: 'Invalid think-aloud passcode.' }, { status: 401 })
  }

  const body = (await req.json()) as {
    packageId?: string
    activityId?: string
    tutorMode?: string
    turnNumber?: number
    learnerDiagnosis?: string
    learnerRedesign?: string
    priorTurns?: PriorAiTurnContext[]
  }

  const requestedActivityId = String(body.activityId ?? '')
  const candidatePackages = body.packageId
    ? [getCoursePackage(String(body.packageId))]
    : [getCoursePackage('dfa_ai01_v1'), getCoursePackage('writing_los_v1')]
  const act = candidatePackages
    .map(p => p?.activities[requestedActivityId] as AiTutorActivitySpec | undefined)
    .find(a => a && a.subtype === 'oli_ai_tutor')
  if (!act) {
    return NextResponse.json({ error: 'Invalid AI tutor scenario ID.' }, { status: 400 })
  }

  const tutorMode: AiTutorMode = body.tutorMode === 'early_worked' ? 'early_worked' : 'socratic'
  const turnNumber = Math.max(1, Math.min(3, Math.round(Number(body.turnNumber ?? 1))))
  const learnerDiagnosis = String(body.learnerDiagnosis ?? '').trim()
  const learnerRedesign = String(body.learnerRedesign ?? '').trim()
  if (learnerDiagnosis.length < 4 || learnerRedesign.length < 2) {
    return NextResponse.json({ error: 'Diagnosis and redesign text are required.' }, { status: 400 })
  }

  const priorTurns = Array.isArray(body.priorTurns)
    ? body.priorTurns.slice(0, 3).map((t, idx) => ({
        turnNumber: Number(t.turnNumber || idx + 1),
        learnerDiagnosis: String(t.learnerDiagnosis ?? '').slice(0, 800),
        learnerRedesign: String(t.learnerRedesign ?? '').slice(0, 800),
        tutorMessage: String(t.tutorMessage ?? '').slice(0, 600),
      }))
    : []

  const evaluation = await evaluateWithGeminiTutor({
    activity: act,
    tutorMode,
    turnNumber,
    learnerDiagnosis,
    learnerRedesign,
    priorTurns,
  })

  return NextResponse.json({
    ok: true,
    evaluation,
    workedRedesign: evaluation.workedSolutionShown ? act.workedRedesign : null,
  })
}
