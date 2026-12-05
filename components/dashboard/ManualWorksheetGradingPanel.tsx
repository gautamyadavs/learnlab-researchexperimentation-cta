'use client'

import { useCallback, useEffect, useState } from 'react'
import { withBasePath } from '@/lib/base-path'
import type { ReadabilityWorksheetSpec } from '@/lib/courses/registry'
import type { ManualGradingQueueItem } from '@/lib/courses/engine'

interface QueueResponse {
  enabled: boolean
  blind: boolean
  masteryThresholdPct: number
  worksheetSpec: ReadabilityWorksheetSpec | null
  queue: ManualGradingQueueItem[]
  error?: string
}

export function ManualWorksheetGradingPanel({
  studyId,
  onGraded,
  onDownloadCsv,
}: {
  studyId: string
  onGraded?: () => void
  onDownloadCsv?: () => void
}) {
  const [blind, setBlind] = useState(true)
  const [data, setData] = useState<QueueResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [selectedAttemptId, setSelectedAttemptId] = useState<string | null>(null)
  const [cellScores, setCellScores] = useState<Record<string, number>>({})
  const [cellFeedback, setCellFeedback] = useState<Record<string, string>>({})
  const [overallFeedbackText, setOverallFeedbackText] = useState('')
  const [sendEmailNotification, setSendEmailNotification] = useState(true)
  const [saving, setSaving] = useState(false)

  const hydrateEditorForItem = useCallback(
    (item: ManualGradingQueueItem | null, spec: ReadabilityWorksheetSpec | null) => {
      if (!item || !spec) return
      if (item.review) {
        setCellScores(item.review.cellScores ?? {})
        setCellFeedback(item.review.cellFeedback ?? {})
        setOverallFeedbackText(item.review.overallFeedbackText ?? '')
      } else {
        const defaults: Record<string, number> = {}
        for (const c of spec.cells) {
          defaults[c.activityId] = 1
        }
        setCellScores(defaults)
        setCellFeedback({})
        setOverallFeedbackText('')
      }
    },
    []
  )

  const applyQueuePayload = useCallback(
    (payload: QueueResponse, preserveAttemptId?: string | null) => {
      setData(payload)
      if (payload.queue.length > 0) {
        const existing = preserveAttemptId
          ? payload.queue.find(q => q.quizAttemptId === preserveAttemptId)
          : undefined
        const firstPending = payload.queue.find(q => q.status === 'pending_review')
        const chosen = existing ?? firstPending ?? payload.queue[0]
        setSelectedAttemptId(chosen.quizAttemptId)
        hydrateEditorForItem(chosen, payload.worksheetSpec)
      } else {
        setSelectedAttemptId(null)
      }
    },
    [hydrateEditorForItem]
  )

  const loadQueue = useCallback(
    async (nextBlind: boolean, preserveAttemptId?: string | null) => {
      setLoading(true)
      setError('')
      try {
        const res = await fetch(
          withBasePath(
            `/api/manual-grading?studyId=${encodeURIComponent(studyId)}&blind=${
              nextBlind ? 'true' : 'false'
            }`
          )
        )
        const payload = (await res.json()) as QueueResponse
        if (!res.ok) throw new Error(payload.error || 'Could not load manual grading queue.')
        applyQueuePayload(payload, preserveAttemptId)
      } catch (e) {
        setError((e as Error).message)
      } finally {
        setLoading(false)
      }
    },
    [studyId, applyQueuePayload]
  )

  useEffect(() => {
    let cancelled = false
    async function fetchInitialQueue() {
      try {
        const res = await fetch(
          withBasePath(`/api/manual-grading?studyId=${encodeURIComponent(studyId)}&blind=true`)
        )
        const payload = (await res.json()) as QueueResponse
        if (cancelled) return
        if (!res.ok) throw new Error(payload.error || 'Could not load manual grading queue.')
        applyQueuePayload(payload, null)
      } catch (e) {
        if (!cancelled) setError((e as Error).message)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void fetchInitialQueue()
    return () => {
      cancelled = true
    }
  }, [studyId, applyQueuePayload])

  const selectedItem =
    data?.queue.find(q => q.quizAttemptId === selectedAttemptId) ?? data?.queue[0] ?? null

  if (!loading && (!data || !data.enabled || !data.worksheetSpec)) {
    return null
  }

  const pendingItems = (data?.queue ?? []).filter(q => q.status === 'pending_review')
  const gradedItems = (data?.queue ?? []).filter(q => q.status === 'evaluated')
  const thresholdPct = data?.masteryThresholdPct ?? 80
  const worksheetSpec = data?.worksheetSpec

  const criteriaRows = worksheetSpec
    ? Array.from({ length: 8 }, (_, idx) => {
        const criterionNumber = idx + 1
        return {
          criterionNumber,
          d1: worksheetSpec.cells.find(
            c => c.criterionNumber === criterionNumber && c.designNumber === 1
          ),
          d2: worksheetSpec.cells.find(
            c => c.criterionNumber === criterionNumber && c.designNumber === 2
          ),
        }
      })
    : []

  const liveRawScore = worksheetSpec
    ? Math.round(
        worksheetSpec.cells.reduce((sum, c) => sum + (Number(cellScores[c.activityId]) || 0), 0) *
          100
      ) / 100
    : 0
  const liveMaxScore = worksheetSpec?.cells.length ?? 16
  const livePct = liveMaxScore > 0 ? Math.round((liveRawScore / liveMaxScore) * 10000) / 100 : 0

  async function handleSaveGrade() {
    if (!selectedItem || selectedItem.status !== 'pending_review') return
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const res = await fetch(withBasePath('/api/manual-grading'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studyId,
          quizAttemptId: selectedItem.quizAttemptId,
          blindGraded: blind,
          cellScores,
          cellFeedback,
          overallFeedbackText,
          sendEmailNotification,
        }),
      })
      const out = (await res.json()) as {
        error?: string
        rawScore: number
        maxScore: number
        scorePct: number
        notificationQueued: boolean
      }
      if (!res.ok) throw new Error(out.error || 'Could not save manual grade.')
      setNotice(
        `Saved grade for ${selectedItem.studentCode} (Attempt #${selectedItem.attemptNumber}): ${out.rawScore} / ${out.maxScore} (${out.scorePct}%). ${
          sendEmailNotification
            ? out.notificationQueued
              ? 'Automated learner email queued in auth_mail_outbox.'
              : 'Grade saved (email outbox skipped because MAIL_ENCRYPTION_KEY is not configured in this environment).'
            : 'Email notification unchecked.'
        }`
      )
      await loadQueue(blind)
      onGraded?.()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  function applyBulkScore(val: number) {
    if (!worksheetSpec) return
    const next: Record<string, number> = {}
    for (const c of worksheetSpec.cells) {
      next[c.activityId] = val
    }
    setCellScores(next)
  }

  return (
    <section
      id="manual-grading-queue-panel"
      className="bg-white border-2 border-indigo-200 rounded-2xl p-5 sm:p-6 mb-6 space-y-5 shadow-2xs"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base sm:text-lg font-bold text-slate-950">
              Manual Post-Test Grading Queue — Mobile App Readability Evaluation
            </h2>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                pendingItems.length > 0
                  ? 'bg-amber-100 text-amber-900 border border-amber-300'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {pendingItems.length} Pending · {gradedItems.length} Graded
            </span>
          </div>
          <p className="text-xs text-slate-600">
            Grades are recorded immutably in <code>course_manual_grade_reviews</code> and{' '}
            <code>course_item_interactions</code> (DataShop v4). Saving a grade unlocks the
            learner’s held Post-Course Survey and queues an automated email notification.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const next = !blind
              setBlind(next)
              void loadQueue(next, selectedItem?.quizAttemptId ?? null)
            }}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold border transition-colors ${
              blind
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : 'bg-amber-50 border-amber-300 text-amber-900'
            }`}
          >
            {blind ? 'Blind Condition Mode: ON (Recommended)' : 'Blind Condition Mode: OFF'}
          </button>
          {onDownloadCsv && (
            <button
              type="button"
              onClick={onDownloadCsv}
              className="rounded-xl border border-indigo-300 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 text-xs font-semibold text-indigo-900"
            >
              Manual Grade Reviews CSV
            </button>
          )}
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadQueue(blind, selectedItem?.quizAttemptId ?? null)}
            className="rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700"
          >
            Refresh Queue
          </button>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs sm:text-sm text-emerald-950"
        >
          {notice}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {loading && !data ? (
        <p className="text-xs text-slate-500 py-4">Loading manual grading queue...</p>
      ) : (data?.queue.length ?? 0) === 0 ? (
        <p className="text-xs text-slate-500 py-3">
          No submitted Mobile App Readability Evaluations yet. Submissions awaiting manual grading
          will appear here automatically.
        </p>
      ) : (
        <div className="grid lg:grid-cols-[260px_1fr] gap-5">
          {/* Left Queue Selector */}
          <div className="space-y-2 max-h-[640px] overflow-y-auto pr-1">
            {data!.queue.map(item => {
              const isSelected = item.quizAttemptId === selectedItem?.quizAttemptId
              return (
                <button
                  key={item.quizAttemptId}
                  type="button"
                  onClick={() => {
                    setSelectedAttemptId(item.quizAttemptId)
                    hydrateEditorForItem(item, data?.worksheetSpec ?? null)
                    setNotice('')
                  }}
                  className={`w-full text-left rounded-xl border p-3 space-y-1 transition-colors ${
                    isSelected
                      ? 'border-indigo-600 bg-indigo-50/60 ring-1 ring-indigo-600'
                      : 'border-slate-200 bg-slate-50/40 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-slate-900">
                      {item.studentCode.slice(0, 12)} · Att #{item.attemptNumber}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        item.status === 'pending_review'
                          ? 'bg-amber-100 text-amber-900'
                          : (item.scorePct ?? 0) >= thresholdPct
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-800'
                      }`}
                    >
                      {item.status === 'pending_review' ? 'Pending' : `${item.scorePct}%`}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 truncate">
                    {item.app1Name || 'App #1'} &amp; {item.app2Name || 'App #2'}
                  </p>
                  {!blind && item.conditionLabel && (
                    <p className="text-[10px] text-amber-800 font-medium truncate">
                      {item.conditionLabel}
                    </p>
                  )}
                </button>
              )
            })}
          </div>

          {/* Right Grading Workspace */}
          {selectedItem && worksheetSpec && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/40 p-4 sm:p-5 space-y-4">
              {/* Metadata & Screenshot Links */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3">
                <div className="space-y-0.5">
                  <p className="text-sm font-bold text-slate-950">
                    Learner <span className="font-mono">{selectedItem.studentCode}</span> · Attempt
                    #{selectedItem.attemptNumber}
                  </p>
                  <p className="text-xs text-slate-500">
                    Submitted:{' '}
                    {selectedItem.submittedAt
                      ? new Date(selectedItem.submittedAt).toLocaleString()
                      : '—'}
                    {!blind && selectedItem.conditionLabel
                      ? ` · Arm: ${selectedItem.conditionLabel}`
                      : ' · Condition hidden (Blind Mode)'}
                  </p>
                </div>

                {selectedItem.status === 'pending_review' ? (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-semibold text-slate-600 mr-1">Quick fill:</span>
                    {[1, 0.5, 0].map(v => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => applyBulkScore(v)}
                        className="rounded-lg border border-slate-300 bg-white hover:bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700"
                      >
                        All {v.toFixed(1)}
                      </button>
                    ))}
                  </div>
                ) : (
                  <span className="rounded-full bg-emerald-100 text-emerald-900 px-3 py-1 text-xs font-bold">
                    Graded: {selectedItem.rawScore} / {selectedItem.maxScore} (
                    {selectedItem.scorePct}%)
                  </span>
                )}
              </div>

              {/* Screenshot Links & GenAI Disclosure */}
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-1">
                  <p className="text-xs font-bold text-blue-900">
                    Design #1: {selectedItem.app1Name || 'Mobile App #1'} (0 pts · required link)
                  </p>
                  {selectedItem.app1ScreenshotUrl ? (
                    <a
                      href={selectedItem.app1ScreenshotUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block text-xs font-mono text-blue-700 underline break-all"
                    >
                      Open Screenshot #1 ↗ ({selectedItem.app1ScreenshotUrl})
                    </a>
                  ) : (
                    <p className="text-xs text-red-600">Missing link</p>
                  )}
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-1">
                  <p className="text-xs font-bold text-indigo-900">
                    Design #2: {selectedItem.app2Name || 'Mobile App #2'} (0 pts · required link)
                  </p>
                  {selectedItem.app2ScreenshotUrl ? (
                    <a
                      href={selectedItem.app2ScreenshotUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block text-xs font-mono text-blue-700 underline break-all"
                    >
                      Open Screenshot #2 ↗ ({selectedItem.app2ScreenshotUrl})
                    </a>
                  ) : (
                    <p className="text-xs text-red-600">Missing link</p>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-700">
                <strong>GenAI Disclosure:</strong>{' '}
                {selectedItem.genaiUsed === 'yes'
                  ? `Used GenAI — MLA Citation: ${selectedItem.genaiMlaCitation || '(none provided)'}`
                  : 'No Generative AI tools used (own analysis declared).'}
              </div>

              {/* 8 Criteria x 2 Mobile Apps */}
              <div className="space-y-3">
                {criteriaRows.map(row => (
                  <div
                    key={row.criterionNumber}
                    className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
                  >
                    <div>
                      <p className="text-xs sm:text-sm font-bold text-slate-950">
                        {row.d1?.criterionTitle}
                      </p>
                      <p className="text-[11px] text-slate-500">{row.d1?.criterionPrompt}</p>
                    </div>

                    <div className="grid md:grid-cols-2 gap-3">
                      {[row.d1, row.d2].map(cell => {
                        if (!cell) return null
                        const aid = cell.activityId
                        const curScore = Number(cellScores[aid] ?? 0)
                        const readOnly = selectedItem.status !== 'pending_review'
                        return (
                          <div
                            key={aid}
                            className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-2"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-bold text-slate-800">
                                Design #{cell.designNumber} (
                                {cell.designNumber === 1
                                  ? selectedItem.app1Name || 'App #1'
                                  : selectedItem.app2Name || 'App #2'}
                                )
                              </span>
                              <div className="flex items-center gap-1">
                                {[0, 0.5, 1].map(pt => (
                                  <button
                                    key={pt}
                                    type="button"
                                    disabled={readOnly || saving}
                                    onClick={() =>
                                      setCellScores(prev => ({ ...prev, [aid]: pt }))
                                    }
                                    className={`rounded px-2 py-0.5 text-[11px] font-bold border ${
                                      curScore === pt
                                        ? 'bg-slate-900 text-white border-slate-900'
                                        : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                                    } disabled:opacity-60`}
                                  >
                                    {pt.toFixed(1)}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <p className="text-xs leading-5 text-slate-900 whitespace-pre-wrap bg-white rounded border border-slate-200 p-2.5 max-h-40 overflow-y-auto">
                              {selectedItem.cellResponses[aid] || '(empty)'}
                            </p>

                            <input
                              type="text"
                              disabled={readOnly || saving}
                              value={cellFeedback[aid] ?? ''}
                              onChange={e =>
                                setCellFeedback(prev => ({ ...prev, [aid]: e.target.value }))
                              }
                              placeholder="Optional criterion note for learner..."
                              className="w-full rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                            />
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {/* Overall Feedback & Save Action */}
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-bold text-slate-950">
                    Total Score: {liveRawScore} / {liveMaxScore} ({livePct}%)
                  </p>
                  <span
                    className={`rounded-full px-3 py-0.5 text-xs font-bold ${
                      livePct >= thresholdPct
                        ? 'bg-emerald-100 text-emerald-900'
                        : 'bg-amber-100 text-amber-950'
                    }`}
                  >
                    {livePct >= thresholdPct
                      ? `>= ${thresholdPct}% — Unlocks Certificate After Post-Survey`
                      : `< ${thresholdPct}% — Learner Will Be Invited to Retake`}
                  </span>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-800">
                    Overall Instructor Feedback (included in learner course view &amp; email)
                  </label>
                  <textarea
                    rows={3}
                    disabled={selectedItem.status !== 'pending_review' || saving}
                    value={overallFeedbackText}
                    onChange={e => setOverallFeedbackText(e.target.value)}
                    placeholder="Summarize key strengths in their typography/grid analysis and any specific criteria to revise if scoring below 80%..."
                    className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs sm:text-sm text-slate-900"
                  />
                </div>

                {selectedItem.status === 'pending_review' && (
                  <>
                    <label className="flex items-center gap-2 text-xs font-medium text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sendEmailNotification}
                        disabled={saving}
                        onChange={e => setSendEmailNotification(e.target.checked)}
                      />
                      <span>
                        Send automated email notification to learner when grade is saved (unlocks
                        held Post-Course Survey &amp; explains certificate/retake status)
                      </span>
                    </label>

                    <button
                      id="save-manual-grade-btn"
                      type="button"
                      disabled={saving}
                      onClick={() => void handleSaveGrade()}
                      className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl py-3 px-5 text-sm font-semibold transition-colors"
                    >
                      {saving
                        ? 'Saving grade & queueing learner email...'
                        : `Save Manual Grade (${liveRawScore}/${liveMaxScore} · ${livePct}%) & Unlock Post-Survey`}
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
