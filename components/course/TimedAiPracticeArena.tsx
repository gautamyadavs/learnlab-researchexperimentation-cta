'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { withBasePath } from '@/lib/base-path'
import { ProtectedResponseTextarea } from './ProtectedResponseTextarea'
import type { CompositionProvenanceMeta } from '@/lib/courses/ai-open-grader'
import type {
  ClientSafeActivity,
  TimedArenaUiConfig,
  WorkedRedesignCard,
} from '@/lib/courses/registry'
import type { AiArenaClientState, AiTurnClientRecord } from '@/lib/courses/engine'

const QUICK_AUDIT_PRINCIPLES = [
  {
    code: 'KC 9.1 · 2x2 Task Matrix & Forms',
    title: 'Construct Unconfounded 2x2 Contrasts & Latin-Square Forms',
    summary:
      'Vary only Factor A across rows and only Factor B down columns while holding numbers (whole vs. decimal), variables, operator count, unknown position, and visual aids constant. Rotate 4 matched stories across 4 Latin-square forms.',
  },
  {
    code: 'KC 9.2 · Error Table & Redesign',
    title: 'Diagnose Main Effects, Interactions & Bottleneck Instruction',
    summary:
      'Compute Marginal Main Effect A = (E10 + E11)/2 - (E00 + E01)/2, Main Effect B = (E01 + E11)/2 - (E00 + E10)/2, and Interaction = (E11 - E01) - (E10 - E00). Target practice at the empirical error driver, not near-zero intuitive factors.',
  },
]

function formatClockMs(ms: number): string {
  const clampedSec = Math.max(0, Math.ceil(ms / 1000))
  const mins = Math.floor(clampedSec / 60)
  const secs = clampedSec % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function TimedAiPracticeArena({
  participantId,
  pageSlug,
  scenarioIds,
  arenaConfig,
  activities,
  initialArenaState,
  getPageViewId,
  onPasteBlocked,
  onArenaStateChange,
  onProceedToPostQuiz,
}: {
  participantId: string
  pageSlug: string
  scenarioIds: string[]
  arenaConfig?: TimedArenaUiConfig
  activities: Record<string, ClientSafeActivity>
  initialArenaState: AiArenaClientState
  getPageViewId: () => string | null
  onPasteBlocked?: (activityId: string) => void
  onArenaStateChange: (next: AiArenaClientState) => void
  onProceedToPostQuiz: () => void
}) {
  const [arenaState, setArenaState] = useState<AiArenaClientState>(initialArenaState)
  const [elapsedMs, setElapsedMs] = useState<number>(initialArenaState.elapsedActiveMs)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [showChecklist, setShowChecklist] = useState(false)

  const currentScenarioId = scenarioIds[arenaState.currentScenarioIndex] ?? scenarioIds[0]
  const currentActivity = activities[currentScenarioId]
  const currentTurns: AiTurnClientRecord[] = arenaState.turnsByScenario[currentScenarioId] ?? []
  const lastTurn = currentTurns.length > 0 ? currentTurns[currentTurns.length - 1] : null
  const currentRedesign: WorkedRedesignCard | undefined =
    arenaState.resolvedRedesigns[currentScenarioId]
  const isCurrentResolved =
    arenaState.completedScenarioIds.includes(currentScenarioId) ||
    Boolean(lastTurn?.scenarioResolved) ||
    Boolean(currentRedesign)

  const [draftsByScenario, setDraftsByScenario] = useState<
    Record<string, { diagnosis: string; redesign: string }>
  >({})
  const compositionByFieldRef = useRef<Record<string, CompositionProvenanceMeta>>({})

  const diagnosisDraft =
    draftsByScenario[currentScenarioId]?.diagnosis ??
    (lastTurn && !isCurrentResolved ? lastTurn.learnerDiagnosisText : '')
  const redesignDraft =
    draftsByScenario[currentScenarioId]?.redesign ??
    (lastTurn && !isCurrentResolved ? lastTurn.learnerRedesignText : '')

  function updateCurrentDraft(patch: Partial<{ diagnosis: string; redesign: string }>) {
    setDraftsByScenario(prev => ({
      ...prev,
      [currentScenarioId]: {
        diagnosis: patch.diagnosis ?? diagnosisDraft,
        redesign: patch.redesign ?? redesignDraft,
      },
    }))
  }

  function combinedCompositionMetaForScenario(sid: string): CompositionProvenanceMeta {
    const d = compositionByFieldRef.current[`${sid}:diag`]
    const r = compositionByFieldRef.current[`${sid}:redesign`]
    return {
      typedCharCount: (d?.typedCharCount ?? 0) + (r?.typedCharCount ?? 0),
      backspaceCount: (d?.backspaceCount ?? 0) + (r?.backspaceCount ?? 0),
      pasteBlockedCount: (d?.pasteBlockedCount ?? 0) + (r?.pasteBlockedCount ?? 0),
      totalComposeMs: (d?.totalComposeMs ?? 0) + (r?.totalComposeMs ?? 0),
      maxBurstCharsPerSec: Math.max(d?.maxBurstCharsPerSec ?? 0, r?.maxBurstCharsPerSec ?? 0),
    }
  }

  const elapsedRef = useRef<number>(initialArenaState.elapsedActiveMs)
  const statusRef = useRef<'active' | 'completed'>(initialArenaState.status)
  const submittingRef = useRef<boolean>(false)
  const scenarioIdxRef = useRef<number>(initialArenaState.currentScenarioIndex)
  const arenaStateRef = useRef<AiArenaClientState>(initialArenaState)

  useEffect(() => {
    arenaStateRef.current = arenaState
    statusRef.current = arenaState.status
    scenarioIdxRef.current = arenaState.currentScenarioIndex
  }, [arenaState])

  useEffect(() => {
    submittingRef.current = submitting
  }, [submitting])

  const syncTimerToServer = useCallback(
    async (opts?: { nextIndex?: number; markExpired?: boolean }) => {
      try {
        const res = await fetch(withBasePath('/api/course-interaction'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            participantId,
            action: 'practice_timer_sync',
            pageSlug,
            pageViewId: getPageViewId(),
            elapsedActiveMs: Math.round(elapsedRef.current),
            currentScenarioIndex: opts?.nextIndex ?? scenarioIdxRef.current,
            markExpired: Boolean(opts?.markExpired),
          }),
        })
        if (!res.ok) return
        const data = (await res.json()) as {
          status: 'active' | 'completed'
          elapsedActiveMs: number
          currentScenarioIndex: number
        }
        elapsedRef.current = Math.max(elapsedRef.current, data.elapsedActiveMs)
        setElapsedMs(elapsedRef.current)
        if (data.status === 'completed' && statusRef.current !== 'completed') {
          const updated: AiArenaClientState = {
            ...arenaStateRef.current,
            status: 'completed',
            completedReason: 'timer_expired',
            elapsedActiveMs: data.elapsedActiveMs,
          }
          setArenaState(updated)
          onArenaStateChange(updated)
        }
      } catch {
        // Non-fatal network hiccup; next tick or submission retries
      }
    },
    [getPageViewId, onArenaStateChange, pageSlug, participantId]
  )

  // Latency-paused active practice countdown clock (pauses while awaiting Gemini response or tab hidden)
  useEffect(() => {
    if (arenaState.status === 'completed') return

    let lastWallMs = Date.now()
    let unsyncedAccumMs = 0

    const interval = window.setInterval(() => {
      const now = Date.now()
      const delta = now - lastWallMs
      lastWallMs = now

      const isVisible =
        typeof document === 'undefined' || document.visibilityState === 'visible'
      if (statusRef.current !== 'active' || submittingRef.current || !isVisible) {
        return
      }
      if (delta <= 0 || delta > 3000) return

      const nextMs = Math.min(arenaState.durationLimitMs, elapsedRef.current + delta)
      elapsedRef.current = nextMs
      setElapsedMs(nextMs)
      unsyncedAccumMs += delta

      if (nextMs >= arenaState.durationLimitMs) {
        statusRef.current = 'completed'
        const expiredState: AiArenaClientState = {
          ...arenaStateRef.current,
          status: 'completed',
          completedReason: 'timer_expired',
          elapsedActiveMs: arenaState.durationLimitMs,
        }
        setArenaState(expiredState)
        onArenaStateChange(expiredState)
        void syncTimerToServer({ markExpired: true })
        return
      }

      if (unsyncedAccumMs >= 15000) {
        unsyncedAccumMs = 0
        void syncTimerToServer()
      }
    }, 250)

    return () => {
      window.clearInterval(interval)
    }
  }, [arenaState.durationLimitMs, arenaState.status, onArenaStateChange, syncTimerToServer])

  async function handleSubmitTurn(e: React.FormEvent) {
    e.preventDefault()
    if (submitting || arenaState.status === 'completed' || isCurrentResolved) return

    if (diagnosisDraft.trim().length < 10) {
      setFormError('Please describe both the 2x2 task-contrast flaw and the error-table issue before submitting.')
      return
    }
    if (redesignDraft.trim().length < 10) {
      setFormError('Please specify your repaired DFA cell/form and targeted instructional fix before submitting.')
      return
    }

    setFormError('')
    setSubmitting(true)
    submittingRef.current = true

    try {
      const res = await fetch(withBasePath('/api/course-interaction'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          participantId,
          action: 'ai_tutor_turn',
          pageSlug,
          pageViewId: getPageViewId(),
          activityId: currentScenarioId,
          learnerDiagnosis: diagnosisDraft.trim(),
          learnerRedesign: redesignDraft.trim(),
          elapsedActiveMs: Math.round(elapsedRef.current),
          compositionMeta: combinedCompositionMetaForScenario(currentScenarioId),
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        if (typeof data.error === 'string' && data.error.includes('20-minute practice window')) {
          const expiredState: AiArenaClientState = {
            ...arenaStateRef.current,
            status: 'completed',
            completedReason: 'timer_expired',
            elapsedActiveMs: arenaState.durationLimitMs,
          }
          setArenaState(expiredState)
          onArenaStateChange(expiredState)
        }
        throw new Error(data.error || 'Could not evaluate response. Please try again.')
      }

      const returnedTurn = data.turn as AiTurnClientRecord
      const nextTurnsForScenario = [...currentTurns, returnedTurn]
      const nextResolvedRedesigns = { ...arenaState.resolvedRedesigns }
      if (data.workedRedesign) {
        nextResolvedRedesigns[currentScenarioId] = data.workedRedesign as WorkedRedesignCard
      }
      const nextElapsed = Math.max(elapsedRef.current, Number(data.elapsedActiveMs ?? 0))
      elapsedRef.current = nextElapsed
      setElapsedMs(nextElapsed)

      const updated: AiArenaClientState = {
        ...arenaState,
        status: data.timerStatus === 'completed' ? 'completed' : arenaState.status,
        completedReason:
          data.timerStatus === 'completed'
            ? 'all_scenarios_completed'
            : arenaState.completedReason,
        elapsedActiveMs: nextElapsed,
        completedScenarioIds: Array.isArray(data.completedScenarioIds)
          ? data.completedScenarioIds
          : arenaState.completedScenarioIds,
        turnsByScenario: {
          ...arenaState.turnsByScenario,
          [currentScenarioId]: nextTurnsForScenario,
        },
        resolvedRedesigns: nextResolvedRedesigns,
      }
      setArenaState(updated)
      onArenaStateChange(updated)
    } catch (err) {
      setFormError((err as Error).message)
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }
  }

  function selectScenarioIndex(nextIdx: number) {
    if (nextIdx < 0 || nextIdx >= scenarioIds.length) return
    setFormError('')
    const updated: AiArenaClientState = {
      ...arenaState,
      currentScenarioIndex: nextIdx,
    }
    setArenaState(updated)
    onArenaStateChange(updated)
    void syncTimerToServer({ nextIndex: nextIdx })
  }

  function advanceToNextScenario() {
    // Prefer next unresolved scenario after current index, wrapping if needed
    for (let offset = 1; offset <= scenarioIds.length; offset++) {
      const candidateIdx = (arenaState.currentScenarioIndex + offset) % scenarioIds.length
      const sid = scenarioIds[candidateIdx]
      if (!arenaState.completedScenarioIds.includes(sid)) {
        selectScenarioIndex(candidateIdx)
        return
      }
    }
  }

  const remainingMs = Math.max(0, arenaState.durationLimitMs - elapsedMs)
  const resolvedCount = arenaState.completedScenarioIds.length
  const maxSocraticTurns = currentActivity?.maxSocraticTurns ?? 3
  const nextTurnNum = currentTurns.length + 1

  return (
    <section id="timed-ai-practice-arena" className="space-y-5">
      {/* Sticky Timer & Progress Bar */}
      <div className="sticky top-2 z-20 rounded-2xl border border-slate-200 bg-white/95 backdrop-blur px-4 py-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-xs font-semibold text-blue-800">
              {arenaState.tutorMode === 'socratic'
                ? 'Socratic Tutor (Up to 3 Turns / Scenario)'
                : 'Diagnostic Tutor + Worked Redesign'}
            </span>
            <span className="text-xs font-semibold text-slate-700">
              Scenario {arenaState.currentScenarioIndex + 1} of {scenarioIds.length} ·{' '}
              {resolvedCount} Resolved
            </span>
          </div>
          <p className="text-xs text-slate-500">
            {arenaState.status === 'completed'
              ? 'Practice window complete! You may review worked redesigns or proceed directly to the Post-Quiz.'
              : submitting
                ? 'AI Tutor is reviewing your submission (your 20:00 timer is paused)...'
                : 'Every scenario practices the same 2 core KCs, so focus on thoughtful quality rather than rushing (timer pauses during AI replies).'}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowChecklist(prev => !prev)}
            className="rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors"
          >
            {showChecklist
              ? 'Hide Checklist'
              : (arenaConfig?.checklistButtonLabel ?? '2-KC Audit Checklist')}
          </button>

          <div
            aria-live="polite"
            className={`rounded-xl px-3.5 py-1.5 font-mono text-sm font-bold border ${
              arenaState.status === 'completed'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                : submitting
                  ? 'bg-amber-50 border-amber-300 text-amber-800'
                  : remainingMs <= 120_000
                    ? 'bg-red-50 border-red-300 text-red-700'
                    : 'bg-slate-900 border-slate-900 text-white'
            }`}
          >
            {arenaState.status === 'completed'
              ? 'DONE'
              : submitting
                ? `${formatClockMs(remainingMs)} (PAUSED)`
                : formatClockMs(remainingMs)}
          </div>
        </div>
      </div>

      {/* Collapsible 2-KC Quick Reference */}
      {showChecklist && (
        <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 grid gap-3 sm:grid-cols-2">
          {(arenaConfig?.principles ?? QUICK_AUDIT_PRINCIPLES).map(item => (
            <div key={item.code} className="rounded-lg bg-white border border-slate-200 p-3 space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
                {item.code}
              </span>
              <p className="text-xs font-semibold text-slate-900 leading-4">{item.title}</p>
              <p className="text-xs text-slate-600 leading-5">{item.summary}</p>
            </div>
          ))}
        </div>
      )}

      {/* Completion Banner when 20:00 expires or all 12 scenarios resolve */}
      {arenaState.status === 'completed' && (
        <div className="rounded-2xl border-2 border-emerald-500 bg-emerald-50/80 p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-emerald-950">
              {arenaState.completedReason === 'all_scenarios_completed'
                ? (arenaConfig?.allCompletedHeading ?? 'All 12 DFA Audit Scenarios Completed!')
                : '20-Minute Active Practice Session Complete!'}
            </h2>
            <p className="text-sm text-emerald-900">
              Great work practicing both core skills across scenarios. Continue to the 10-question Post-Quiz when ready.
            </p>
          </div>
          <button
            id="arena-proceed-post-quiz-btn"
            type="button"
            onClick={onProceedToPostQuiz}
            className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 text-sm font-semibold shadow-2xs transition-colors"
          >
            Proceed to Post-Quiz →
          </button>
        </div>
      )}

      {/* Scenario Progress Pills (1..12) */}
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Practice scenarios">
        {scenarioIds.map((sid, idx) => {
          const done = arenaState.completedScenarioIds.includes(sid)
          const active = idx === arenaState.currentScenarioIndex
          return (
            <button
              key={sid}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => selectScenarioIndex(idx)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold border transition-colors ${
                active
                  ? 'bg-blue-600 border-blue-600 text-white'
                  : done
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {done ? `✓ #${idx + 1}` : `#${idx + 1}`}
            </button>
          )
        })}
      </div>

      {/* Active Scenario Card */}
      {currentActivity && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs space-y-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="inline-flex items-center rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                {currentActivity.domainBadge ?? 'Study Vignette'}
              </span>
              {isCurrentResolved && (
                <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                  Scenario Resolved
                </span>
              )}
            </div>
            <h2 className="text-lg font-bold text-slate-950">{currentActivity.title}</h2>
            <p className="text-sm sm:text-[15px] leading-7 text-slate-800 bg-slate-50/90 border border-slate-200/90 rounded-xl p-4 whitespace-pre-wrap">
              {currentActivity.stem}
            </p>
          </div>

          {/* Prior Dialogue Turns on This Scenario */}
          {currentTurns.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Tutor Feedback History
              </h3>
              {currentTurns.map(turn => (
                <div
                  key={turn.turnNumber}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3"
                >
                  <div className="text-xs text-slate-600 space-y-1">
                    <p className="font-semibold text-slate-800">
                      Your Submission (Turn {turn.turnNumber}):
                    </p>
                    <p>
                      <span className="font-medium text-slate-700">Diagnosis:</span>{' '}
                      {turn.learnerDiagnosisText}
                    </p>
                    <p>
                      <span className="font-medium text-slate-700">Redesign:</span>{' '}
                      {turn.learnerRedesignText}
                    </p>
                  </div>

                  <div
                    className={`rounded-lg p-3.5 text-sm leading-6 border ${
                      turn.allCriteriaMet
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                        : turn.scenarioResolved
                          ? 'bg-blue-50 border-blue-200 text-slate-900'
                          : 'bg-amber-50/90 border-amber-200 text-slate-900'
                    }`}
                  >
                    <p className="text-xs font-bold uppercase tracking-wider mb-1 text-slate-700">
                      {turn.allCriteriaMet
                        ? (arenaConfig?.completeBannerTitle ?? 'AI Tutor — Complete DFA Audit & Redesign')
                        : turn.scenarioResolved
                          ? 'AI Tutor — Personalized Error Diagnosis'
                          : `AI Tutor — Socratic Probe (Turn ${turn.turnNumber} of ${maxSocraticTurns})`}
                    </p>
                    <p>{turn.tutorMessageText}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Response Form (Active when scenario is not yet resolved and 20:00 clock is active) */}
          {!isCurrentResolved && arenaState.status === 'active' && (
            <form onSubmit={e => void handleSubmitTurn(e)} className="space-y-4 pt-1">
              {arenaState.tutorMode === 'socratic' && currentTurns.length > 0 && (
                <p className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  Refine your diagnosis or redesign below to address the tutor&apos;s question (Turn{' '}
                  {nextTurnNum} of {maxSocraticTurns}). Your prior text is pre-filled so you can build on it.
                </p>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor={`diag-input-${currentScenarioId}`}
                  className="block text-sm font-semibold text-slate-900"
                >
                  {arenaConfig?.diagnosisLabel ??
                    '1. Diagnose the 2x2 Task Flaw & Error-Table Misinterpretation'}
                </label>
                <ProtectedResponseTextarea
                  id={`diag-input-${currentScenarioId}`}
                  rows={arenaConfig?.diagnosisRows ?? 3}
                  maxLength={2000}
                  disabled={submitting}
                  value={diagnosisDraft}
                  onChange={val => updateCurrentDraft({ diagnosis: val })}
                  onPasteBlocked={() => onPasteBlocked?.(currentScenarioId)}
                  onCompositionMetaChange={meta => {
                    compositionByFieldRef.current[`${currentScenarioId}:diag`] = meta
                  }}
                  ariaDescribedBy="dfa-effect-instructions"
                  placeholder={
                    arenaConfig?.diagnosisPlaceholder ??
                    'Identify the confound and interpret the error table.'
                  }
                />
                <p id="dfa-effect-instructions" className="text-xs text-slate-600">
                  {arenaConfig?.diagnosisHelperText ??
                    'Give both marginal main effects and the interaction in signed percentage points. You can write A = …, B = …, interaction = … using the cell-code order shown above.'}
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor={`redesign-input-${currentScenarioId}`}
                  className="block text-sm font-semibold text-slate-900"
                >
                  {arenaConfig?.redesignLabel ??
                    '2. Specify the Repaired Task/Form & Targeted Instructional Fix'}
                </label>
                <ProtectedResponseTextarea
                  id={`redesign-input-${currentScenarioId}`}
                  rows={arenaConfig?.redesignRows ?? 3}
                  maxLength={2000}
                  disabled={submitting}
                  value={redesignDraft}
                  onChange={val => updateCurrentDraft({ redesign: val })}
                  onPasteBlocked={() => onPasteBlocked?.(currentScenarioId)}
                  onCompositionMetaChange={meta => {
                    compositionByFieldRef.current[`${currentScenarioId}:redesign`] = meta
                  }}
                  placeholder={
                    arenaConfig?.redesignPlaceholder ??
                    'Write the clean matched cell/Latin-square fix AND the instructional practice/scaffolding targeting the true empirical bottleneck...'
                  }
                />
              </div>

              {formError && (
                <p role="alert" className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {formError}
                </p>
              )}

              <div className="flex items-center justify-between gap-3 flex-wrap">
                <span className="text-xs text-slate-500">
                  {arenaState.tutorMode === 'socratic'
                    ? `Turn ${nextTurnNum} of ${maxSocraticTurns} · Worked redesign unlocks once both flaws are fixed or after Turn ${maxSocraticTurns}.`
                    : 'Submit your best diagnosis and redesign to receive targeted feedback and unlock the Worked Redesign.'}
                </span>
                <button
                  id="submit-ai-turn-btn"
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-5 py-2.5 text-sm font-semibold shadow-2xs transition-colors"
                >
                  {submitting
                    ? 'Evaluating with AI Tutor...'
                    : currentTurns.length === 0
                      ? 'Submit Diagnosis & Redesign'
                      : `Submit Revised Response (Turn ${nextTurnNum}/${maxSocraticTurns})`}
                </button>
              </div>
            </form>
          )}

          {/* Worked Experimental Redesign Card (Server-revealed upon scenario resolution) */}
          {currentRedesign && (
            <div
              id={`worked-redesign-${currentScenarioId}`}
              className="rounded-2xl border-2 border-emerald-500/80 bg-emerald-50/50 p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h3 className="text-sm font-bold text-emerald-950">
                  {currentRedesign.summaryTitle}
                </h3>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                  Reference Solution
                </span>
              </div>
              <ul className="space-y-2 text-sm leading-6 text-slate-800 list-disc pl-5">
                <li>{currentRedesign.flaw1Fix}</li>
                <li>{currentRedesign.flaw2Fix}</li>
              </ul>
              <div className="rounded-xl bg-white border border-emerald-200 p-3.5 text-xs sm:text-sm leading-6 text-slate-800">
                <span className="font-semibold text-emerald-950">
                  {arenaConfig?.workedProtocolLabel ?? 'Clean Protocol Summary: '}
                </span>
                {currentRedesign.cleanDesignProtocol}
              </div>

              {resolvedCount < scenarioIds.length && arenaState.status === 'active' && (
                <div className="pt-1 flex justify-end">
                  <button
                    id="next-ai-scenario-btn"
                    type="button"
                    onClick={advanceToNextScenario}
                    className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 text-xs sm:text-sm font-semibold transition-colors"
                  >
                    Continue to Next Scenario →
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
