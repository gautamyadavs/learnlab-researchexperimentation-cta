'use client'

import { useEffect, useRef, useState } from 'react'
import { withBasePath } from '@/lib/base-path'
import { useQuizAnswerRecorder } from './useQuizAnswerRecorder'
import { ProtectedResponseTextarea } from './ProtectedResponseTextarea'
import type { ReadabilityWorksheetSpec } from '@/lib/courses/registry'
import type {
  CourseTelemetryEvent,
  EvaluatedQuizItemReview,
  QuizAttemptClientView,
} from '@/lib/courses/engine'

function isValidClientHttpsUrl(raw: string): boolean {
  const trimmed = raw.trim()
  if (trimmed.length < 12 || trimmed.length > 1000 || /\s/.test(trimmed)) return false
  try {
    const u = new URL(trimmed)
    return u.protocol === 'https:' && u.hostname.includes('.') && u.hostname.length >= 4
  } catch {
    return false
  }
}

function normalizeUrlHref(raw: string): string {
  try {
    return new URL(raw.trim()).href
  } catch {
    return raw.trim()
  }
}

export function ManualWorksheetQuizSection({
  participantId,
  courseTitle,
  mode,
  contactEmail,
  masteryThresholdPct,
  worksheetSpec,
  quizAttempts,
  completedCourse,
  getPageViewId,
  onTelemetryEvent,
  onActiveStateChange,
  onAttemptUpdated,
  onFinishCourse,
  submittingFinish,
}: {
  participantId: string
  courseTitle: string
  mode: 'active_study' | 'revisit' | 'withdrawn'
  contactEmail: string
  masteryThresholdPct: number
  worksheetSpec: ReadabilityWorksheetSpec
  quizAttempts: QuizAttemptClientView[]
  completedCourse: boolean
  getPageViewId: () => string | null
  onTelemetryEvent: (
    event: CourseTelemetryEvent,
    extras?: {
      activityId?: string | null
      quizAttemptId?: string | null
      metadata?: Record<string, unknown> | null
    }
  ) => Promise<void>
  onActiveStateChange: (active: boolean) => void
  onAttemptUpdated: (attempt: QuizAttemptClientView) => void
  onFinishCourse?: () => void
  submittingFinish?: boolean
}) {
  const latestAttempt = quizAttempts[quizAttempts.length - 1] ?? null
  const [activeAttemptId, setActiveAttemptId] = useState<string | null>(null)
  const [pledgeChecked, setPledgeChecked] = useState(false)
  const [selectedViewAttemptNum, setSelectedViewAttemptNum] = useState<number | null>(
    latestAttempt?.attemptNumber ?? null
  )
  const [localAnswers, setLocalAnswers] = useState<Record<string, string>>(
    latestAttempt?.status === 'in_progress'
      ? { __genai_used: 'no', ...latestAttempt.draftAnswers }
      : { __genai_used: 'no' }
  )
  const [busy, setBusy] = useState(false)
  const [quizError, setQuizError] = useState('')
  const draftTimersRef = useRef<Record<string, number>>({})
  const { resume, record, flush } = useQuizAnswerRecorder(participantId, setQuizError)

  const inProgressAttempt = quizAttempts.find(a => a.status === 'in_progress') ?? null
  const pendingAttempt = quizAttempts.find(a => a.status === 'pending_review') ?? null
  const isActivelyInsideAttempt =
    Boolean(inProgressAttempt) && activeAttemptId === inProgressAttempt?.id

  useEffect(() => {
    onActiveStateChange(isActivelyInsideAttempt)
    return () => onActiveStateChange(false)
  }, [isActivelyInsideAttempt, onActiveStateChange])

  useEffect(() => {
    const timers = draftTimersRef.current
    return () => {
      if (typeof window !== 'undefined') {
        for (const tId of Object.values(timers)) window.clearTimeout(tId)
      }
    }
  }, [])

  async function startNewOrResumeAttempt() {
    setBusy(true)
    setQuizError('')
    try {
      const res = await fetch(withBasePath('/api/course-interaction'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          participantId,
          action: 'quiz_start',
          phase: 'post_test',
          pageViewId: getPageViewId(),
        }),
      })
      const data = (await res.json()) as {
        error?: string
        serverTime: number
        attempt: QuizAttemptClientView
      }
      if (!res.ok) throw new Error(data.error || 'Could not start worksheet evaluation.')
      onAttemptUpdated(data.attempt)
      const resumed = resume(data.serverTime, data.attempt.id, {
        __genai_used: 'no',
        ...(data.attempt.draftAnswers ?? {}),
      })
      if (!resumed.__genai_used) resumed.__genai_used = 'no'
      setLocalAnswers(resumed)
      setSelectedViewAttemptNum(data.attempt.attemptNumber)
      setActiveAttemptId(data.attempt.id)
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    } catch (e) {
      setQuizError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  function updateFieldDebounced(attemptId: string, fieldKey: string, value: string, immediate = false) {
    setLocalAnswers(prev => ({ ...prev, [fieldKey]: value }))
    if (quizError) setQuizError('')
    if (immediate || typeof window === 'undefined') {
      record(attemptId, getPageViewId(), fieldKey, value)
      return
    }
    if (draftTimersRef.current[fieldKey] != null) {
      window.clearTimeout(draftTimersRef.current[fieldKey])
    }
    draftTimersRef.current[fieldKey] = window.setTimeout(() => {
      delete draftTimersRef.current[fieldKey]
      record(attemptId, getPageViewId(), fieldKey, value)
    }, 500)
  }

  function flushDebouncedDrafts(attemptId: string) {
    if (typeof window === 'undefined') return
    for (const [key, timerId] of Object.entries(draftTimersRef.current)) {
      window.clearTimeout(timerId)
      delete draftTimersRef.current[key]
      record(attemptId, getPageViewId(), key, localAnswers[key] ?? '')
    }
  }

  async function handleSubmitWorksheet(attempt: QuizAttemptClientView) {
    setBusy(true)
    setQuizError('')
    try {
      flushDebouncedDrafts(attempt.id)
      await flush()
      const res = await fetch(withBasePath('/api/course-interaction'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          participantId,
          action: 'quiz_submit',
          requireSavedAnswers: false,
          quizAttemptId: attempt.id,
          pageViewId: getPageViewId(),
          answers: localAnswers,
        }),
      })
      const data = (await res.json()) as { error?: string; attempt: QuizAttemptClientView }
      if (!res.ok) throw new Error(data.error || 'Could not submit worksheet evaluation.')
      setActiveAttemptId(null)
      onAttemptUpdated(data.attempt)
      setSelectedViewAttemptNum(data.attempt.attemptNumber)
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    } catch (e) {
      setQuizError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  // Group cells into 8 rows (criterionNumber 1..8), each with designNumber 1 & 2
  const criteriaRows = Array.from({ length: 8 }, (_, idx) => {
    const criterionNumber = idx + 1
    const d1 = worksheetSpec.cells.find(
      c => c.criterionNumber === criterionNumber && c.designNumber === 1
    )
    const d2 = worksheetSpec.cells.find(
      c => c.criterionNumber === criterionNumber && c.designNumber === 2
    )
    return {
      criterionNumber,
      criterionTitle: d1?.criterionTitle ?? `Criterion ${criterionNumber}`,
      criterionPrompt: d1?.criterionPrompt ?? '',
      d1,
      d2,
    }
  })

  function renderGenAiPolicyBox() {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 sm:p-5 space-y-3 text-xs sm:text-sm leading-6 text-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-950">
            Generative AI Policy — Appropriate Use of Generative AI Tools
          </h3>
          <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
            CMU 05-660 Policy
          </span>
        </div>
        <p>
          You are welcome to use generative AI programs (ChatGPT, Gemini, etc.) in this class.
          These programs can be powerful tools for learning and other productive pursuits, including
          completion of some assignments in less time, helping you generate new ideas, or serving as
          a personalized learning tool.
        </p>
        <p>
          However, your responsibilities as a student remain the same. You must follow the academic
          integrity guidelines of the university and of this class. If you use one of these
          generative AI tools to develop content for an assignment, you are required to cite the
          tool’s contribution to your work. In practice, cutting and pasting content from any source
          without citation is plagiarism. Likewise, paraphrasing content from a generative AI
          without citation is plagiarism. Similarly, using any generative AI tool without
          appropriate acknowledgement will be treated as plagiarism. The{' '}
          <a
            href={worksheetSpec.generativeAiPolicy.academicIntegrityUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-700 underline underline-offset-2 font-medium"
          >
            university’s policy on plagiarism
          </a>{' '}
          applies to all uncited or improperly cited use of work, whether that work is created by
          human beings alone or in collaboration with a generative AI.
        </p>
        <div className="grid sm:grid-cols-2 gap-3 pt-1">
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3 space-y-1">
            <p className="text-xs font-bold text-emerald-900">
              When you CAN use generative AI programs:
            </p>
            <ul className="list-disc pl-4 space-y-0.5 text-xs text-emerald-950">
              <li>to augment your completed project research</li>
              <li>to augment your completed individual or group ideation output</li>
              <li>to create prototypes</li>
            </ul>
          </div>
          <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 space-y-1">
            <p className="text-xs font-bold text-amber-900">
              When you CANNOT use generative AI programs:
            </p>
            <ul className="list-disc pl-4 space-y-0.5 text-xs text-amber-950">
              <li>
                Perform the requirements of assignments (e.g., evaluate products and interfaces,
                organize information, design visual solutions, synthesize readings, etc.)
              </li>
            </ul>
          </div>
        </div>
        <p className="text-xs text-slate-700">
          When you use Generative AI, you must{' '}
          <a
            href={worksheetSpec.generativeAiPolicy.mlaCitationUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-700 underline underline-offset-2 font-medium"
          >
            cite your use following the MLA guidelines here
          </a>
          . If you’re unsure of whether you’re using Generative AI in an appropriate way, ask an
          instructor ({contactEmail}) before submitting the assignment.
        </p>
      </div>
    )
  }

  // 1. Landing Card (before Attempt 1 is started)
  if (quizAttempts.length === 0) {
    return (
      <div
        id="post-quiz-intro-card"
        className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 space-y-5 shadow-2xs"
      >
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
            Post-Test · Manually Graded Readability Worksheet (16 Points Max)
          </p>
          <h2 className="text-xl font-bold text-slate-950">{worksheetSpec.title}</h2>
          <p className="text-xs sm:text-sm text-slate-600">{courseTitle}</p>
        </div>

        <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4 space-y-2 text-sm text-slate-800">
          <p className="font-bold text-slate-950">Instructions</p>
          <ol className="list-decimal pl-5 space-y-1.5 leading-6">
            {worksheetSpec.instructions.map((inst, idx) => (
              <li key={idx}>{inst}</li>
            ))}
          </ol>
          <p className="text-xs text-slate-700 pt-1">
            <strong>Grading Criteria &amp; Certificate Eligibility:</strong>{' '}
            {worksheetSpec.gradingCriteriaSummary}
          </p>
        </div>

        {renderGenAiPolicyBox()}

        <label
          htmlFor="post-quiz-own-reasoning-pledge"
          className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 cursor-pointer text-xs sm:text-sm text-slate-800"
        >
          <input
            id="post-quiz-own-reasoning-pledge"
            type="checkbox"
            checked={pledgeChecked}
            onChange={e => setPledgeChecked(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          <span>
            I have read the instructions and CMU Generative AI Policy above, and I will evaluate my
            two chosen mobile apps using my own analysis (and cite any permitted Generative AI tool
            in MLA format).
          </span>
        </label>

        {quizError && (
          <p
            role="alert"
            className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-3"
          >
            {quizError}
          </p>
        )}

        <button
          id="start-post-quiz-attempt-1-btn"
          type="button"
          disabled={busy || !pledgeChecked}
          onClick={() => void startNewOrResumeAttempt()}
          className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl py-3 px-6 text-sm font-semibold shadow-2xs transition-colors"
        >
          {busy ? 'Starting Evaluation Worksheet...' : 'Start Mobile App Readability Evaluation →'}
        </button>
      </div>
    )
  }

  // 2. Active Worksheet Form
  if (inProgressAttempt && isActivelyInsideAttempt) {
    const app1Name = (localAnswers.__app1_name ?? '').trim()
    const app2Name = (localAnswers.__app2_name ?? '').trim()
    const app1Url = (localAnswers.__app1_screenshot_url ?? '').trim()
    const app2Url = (localAnswers.__app2_screenshot_url ?? '').trim()
    const genaiUsed = (localAnswers.__genai_used ?? 'no').trim().toLowerCase()
    const genaiCitation = (localAnswers.__genai_mla_citation ?? '').trim()

    const app1UrlValid = isValidClientHttpsUrl(app1Url)
    const app2UrlValid = isValidClientHttpsUrl(app2Url)
    const urlsDistinct =
      !app1UrlValid || !app2UrlValid || normalizeUrlHref(app1Url) !== normalizeUrlHref(app2Url)
    const linksReady =
      app1Name.length >= 2 &&
      app2Name.length >= 2 &&
      app1UrlValid &&
      app2UrlValid &&
      urlsDistinct
    const genaiReady =
      genaiUsed === 'no' || (genaiUsed === 'yes' && genaiCitation.length >= 10)

    const completedCellsCount = inProgressAttempt.questions.filter(q => {
      const minC = q.minChars ?? 20
      return (localAnswers[q.activityId] ?? '').trim().length >= minC
    }).length
    const allCellsReady = completedCellsCount === inProgressAttempt.questions.length
    const canSubmit = linksReady && genaiReady && allCellsReady && !busy

    return (
      <div id="post-quiz-active-attempt" className="space-y-6">
        {/* Progress & Supporting Course Reference Summary */}
        <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-800">
                {worksheetSpec.title} · Attempt {inProgressAttempt.attemptNumber}
              </p>
              <h2 className="text-base sm:text-lg font-bold text-slate-950">
                Evaluate Two Mobile Apps Across All 8 Readability Criteria (16 Points Total)
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span
                className={`rounded-full px-2.5 py-1 border ${
                  linksReady
                    ? 'bg-emerald-100 border-emerald-300 text-emerald-900'
                    : 'bg-white border-amber-300 text-amber-900'
                }`}
              >
                Screenshots: {(app1UrlValid ? 1 : 0) + (app2UrlValid && urlsDistinct ? 1 : 0)}/2
                links (0 pts · required)
              </span>
              <span
                className={`rounded-full px-2.5 py-1 border ${
                  allCellsReady
                    ? 'bg-emerald-100 border-emerald-300 text-emerald-900'
                    : 'bg-white border-slate-300 text-slate-800'
                }`}
              >
                Worksheet Cells: {completedCellsCount}/{inProgressAttempt.questions.length} (16 pts)
              </span>
            </div>
          </div>

          <details className="rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-xs text-slate-700">
            <summary className="cursor-pointer font-semibold text-blue-800">
              Open 7-LO Course Reference Checklist (Typography, Hierarchy &amp; Grid Systems)
            </summary>
            <ul className="mt-2.5 list-disc pl-5 space-y-1 leading-5 text-slate-700">
              <li>
                <strong>LO 1 — Typographic Systems:</strong> 1–2 contrasting typefaces; consistent
                sizes, weights, capitalization, and italic/bold roles across headers, body, and
                metadata; reserve underlines strictly for links.
              </li>
              <li>
                <strong>LO 2 — Horizontal Alignment &amp; Line Length:</strong> Flush-left for
                multi-line prose; centered reserved for short labels/titles; comfortable measure
                (~35–70 chars); avoid unhyphenated justified rivers on narrow viewports.
              </li>
              <li>
                <strong>LO 3 — Vertical Line Spacing (Leading), Tracking &amp; Kerning:</strong>{' '}
                ~120%–145% body leading, tighter display leading (~105%–115%), slight positive
                tracking on ALL-CAPS labels.
              </li>
              <li>
                <strong>LO 4 — Grouping, Proximity &amp; Visual Hierarchy:</strong> Tighter
                intra-group spacing than inter-group whitespace; coordinated size, weight, spacing,
                and alignment signals that create an unambiguous focal scan path.
              </li>
              <li>
                <strong>LO 5 — Grid Types &amp; Structural Elements:</strong> Identify manuscript,
                column, modular, or baseline/hierarchical grid; margins, columns, gutters,
                flowlines, and spatial zones.
              </li>
              <li>
                <strong>LO 6 — Responsive Mobile Grids &amp; Flow:</strong> Multi-column
                card/module spans (e.g., 4-col mobile grid) that reflow cleanly down the viewport
                without horizontal clipping.
              </li>
              <li>
                <strong>LO 7 — Alignment within the Grid:</strong> Shared column edges and
                horizontal flowlines across related text blocks, icons, thumbnails, and badges.
              </li>
            </ul>
          </details>
        </div>

        {/* Step 1: 2 Mobile App Names + Cloud Screenshot Share Links (0 pts, blocks submit) */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-2xs">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm sm:text-base font-bold text-slate-950">
                Step 1: Mobile App Names &amp; Cloud Screenshot Share Links
              </h3>
              <span className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-full px-2.5 py-0.5">
                0 Points · Required to Enable Submit
              </span>
            </div>
            <p className="text-xs leading-5 text-slate-600">
              Upload one screenshot of each mobile app to Google Drive, Dropbox, OneDrive, iCloud,
              or Imgur, set link permissions so <strong>anyone with the link can view</strong>, and
              paste the two distinct <code>https://</code> share URLs below so the grader can view
              your screenshots alongside your analysis.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {/* App #1 */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-blue-800">
                Mobile App Design #1
              </p>
              <div className="space-y-1">
                <label
                  htmlFor="worksheet-app1-name"
                  className="block text-xs font-semibold text-slate-800"
                >
                  Mobile App #1 Name (required)
                </label>
                <input
                  id="worksheet-app1-name"
                  type="text"
                  value={localAnswers.__app1_name ?? ''}
                  disabled={busy}
                  maxLength={160}
                  onChange={e =>
                    updateFieldDebounced(inProgressAttempt.id, '__app1_name', e.target.value)
                  }
                  placeholder="e.g., Spotify Mobile — Home Feed"
                  className="w-full select-text rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="worksheet-app1-url"
                  className="block text-xs font-semibold text-slate-800"
                >
                  Screenshot #1 Share Link (<code>https://...</code>, 0 pts, required)
                </label>
                <input
                  id="worksheet-app1-url"
                  type="url"
                  value={localAnswers.__app1_screenshot_url ?? ''}
                  disabled={busy}
                  maxLength={1000}
                  onChange={e =>
                    updateFieldDebounced(
                      inProgressAttempt.id,
                      '__app1_screenshot_url',
                      e.target.value
                    )
                  }
                  placeholder="https://drive.google.com/file/d/.../view?usp=sharing"
                  className="w-full select-text rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-mono text-slate-900 focus:border-blue-500 focus:outline-none"
                />
                <p
                  className={`text-[11px] ${
                    !app1Url
                      ? 'text-slate-500'
                      : app1UrlValid
                        ? 'text-emerald-700 font-medium'
                        : 'text-amber-700 font-medium'
                  }`}
                >
                  {!app1Url
                    ? 'Paste a public/viewable https:// share URL for App #1.'
                    : app1UrlValid
                      ? '✓ Valid https:// share URL recorded.'
                      : 'Enter a complete https:// URL (e.g., https://drive.google.com/...).'}
                </p>
              </div>
            </div>

            {/* App #2 */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-indigo-800">
                Mobile App Design #2
              </p>
              <div className="space-y-1">
                <label
                  htmlFor="worksheet-app2-name"
                  className="block text-xs font-semibold text-slate-800"
                >
                  Mobile App #2 Name (required)
                </label>
                <input
                  id="worksheet-app2-name"
                  type="text"
                  value={localAnswers.__app2_name ?? ''}
                  disabled={busy}
                  maxLength={160}
                  onChange={e =>
                    updateFieldDebounced(inProgressAttempt.id, '__app2_name', e.target.value)
                  }
                  placeholder="e.g., NYT Cooking — Recipe Screen"
                  className="w-full select-text rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="worksheet-app2-url"
                  className="block text-xs font-semibold text-slate-800"
                >
                  Screenshot #2 Share Link (<code>https://...</code>, 0 pts, required)
                </label>
                <input
                  id="worksheet-app2-url"
                  type="url"
                  value={localAnswers.__app2_screenshot_url ?? ''}
                  disabled={busy}
                  maxLength={1000}
                  onChange={e =>
                    updateFieldDebounced(
                      inProgressAttempt.id,
                      '__app2_screenshot_url',
                      e.target.value
                    )
                  }
                  placeholder="https://drive.google.com/file/d/.../view?usp=sharing"
                  className="w-full select-text rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-mono text-slate-900 focus:border-blue-500 focus:outline-none"
                />
                <p
                  className={`text-[11px] ${
                    !app2Url
                      ? 'text-slate-500'
                      : app2UrlValid && urlsDistinct
                        ? 'text-emerald-700 font-medium'
                        : 'text-amber-700 font-medium'
                  }`}
                >
                  {!app2Url
                    ? 'Paste a public/viewable https:// share URL for App #2.'
                    : !app2UrlValid
                      ? 'Enter a complete https:// URL (e.g., https://drive.google.com/...).'
                      : !urlsDistinct
                        ? 'App #2 screenshot link must be distinct from App #1.'
                        : '✓ Valid https:// share URL recorded.'}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Step 2: 8 Criteria x 2 Mobile Apps = 16 Open-Ended Worksheet Cells */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm sm:text-base font-bold text-slate-950">
              Step 2: Readability Evaluation Worksheet (8 Criteria × 2 Apps × 1.0 pt = 16.0 pts)
            </h3>
            <span className="text-xs text-slate-500">
              Drafts auto-save as you type · Minimum 20 characters per cell
            </span>
          </div>

          {criteriaRows.map(row => (
            <div
              key={row.criterionNumber}
              className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-2xs"
            >
              <div className="border-b border-slate-100 pb-3 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-slate-950">{row.criterionTitle}</h4>
                  <span className="text-xs font-semibold text-slate-500">
                    2.0 pts total (1.0 pt per app)
                  </span>
                </div>
                <p className="text-xs sm:text-sm leading-6 text-slate-700">{row.criterionPrompt}</p>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                {[row.d1, row.d2].map(cell => {
                  if (!cell) return null
                  const qSpec = inProgressAttempt.questions.find(
                    q => q.activityId === cell.activityId
                  )
                  const val = localAnswers[cell.activityId] ?? ''
                  const minChars = qSpec?.minChars ?? 20
                  const maxChars = qSpec?.maxChars ?? 2000
                  const trimmedLen = val.trim().length
                  const inputId = `ws-cell-${inProgressAttempt.id}-${cell.activityId}`
                  const appHeading =
                    cell.designNumber === 1
                      ? app1Name
                        ? `Design #1 Findings (${app1Name})`
                        : 'Design #1 Findings (Mobile App #1)'
                      : app2Name
                        ? `Design #2 Findings (${app2Name})`
                        : 'Design #2 Findings (Mobile App #2)'

                  return (
                    <div key={cell.activityId} className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor={inputId}
                          className="text-xs font-bold text-slate-800"
                        >
                          {appHeading}
                        </label>
                        <span
                          className={`text-[11px] font-semibold ${
                            trimmedLen >= minChars ? 'text-emerald-700' : 'text-slate-400'
                          }`}
                        >
                          {trimmedLen >= minChars ? '✓ Ready (1.0 pt)' : `${trimmedLen}/${minChars} min`}
                        </span>
                      </div>
                      <ProtectedResponseTextarea
                        id={inputId}
                        value={val}
                        onChange={nextVal =>
                          updateFieldDebounced(inProgressAttempt.id, cell.activityId, nextVal)
                        }
                        onPasteBlocked={() =>
                          void onTelemetryEvent('paste_blocked', {
                            activityId: cell.activityId,
                            quizAttemptId: inProgressAttempt.id,
                          })
                        }
                        rows={4}
                        disabled={busy}
                        maxLength={maxChars}
                        placeholder={
                          qSpec?.inputPlaceholder ??
                          `Evaluate Design #${cell.designNumber} on ${row.criterionTitle}...`
                        }
                      />
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </section>

        {/* Step 3: Generative AI Policy & MLA Citation Declaration */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-2xs">
          {renderGenAiPolicyBox()}

          <div className="space-y-3 pt-1">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Required Generative AI Disclosure
            </p>
            <div className="space-y-2">
              <label className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-800 cursor-pointer">
                <input
                  type="radio"
                  name={`genai-used-${inProgressAttempt.id}`}
                  checked={genaiUsed === 'no'}
                  disabled={busy}
                  onChange={() =>
                    updateFieldDebounced(inProgressAttempt.id, '__genai_used', 'no', true)
                  }
                  className="mt-1"
                />
                <span>
                  I did <strong>not</strong> use any Generative AI tools for this assignment; all
                  interface evaluations are strictly my own work.
                </span>
              </label>
              <label className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-800 cursor-pointer">
                <input
                  type="radio"
                  name={`genai-used-${inProgressAttempt.id}`}
                  checked={genaiUsed === 'yes'}
                  disabled={busy}
                  onChange={() =>
                    updateFieldDebounced(inProgressAttempt.id, '__genai_used', 'yes', true)
                  }
                  className="mt-1"
                />
                <span>
                  I used a Generative AI tool strictly within permitted course policy and am
                  providing an MLA citation below (note: AI cannot perform product/interface
                  evaluations on your behalf).
                </span>
              </label>
            </div>

            {genaiUsed === 'yes' && (
              <div className="space-y-1 pl-6">
                <label
                  htmlFor="worksheet-genai-citation"
                  className="block text-xs font-semibold text-slate-800"
                >
                  MLA Generative AI Citation (required when Generative AI is used)
                </label>
                <input
                  id="worksheet-genai-citation"
                  type="text"
                  value={localAnswers.__genai_mla_citation ?? ''}
                  disabled={busy}
                  maxLength={1500}
                  onChange={e =>
                    updateFieldDebounced(
                      inProgressAttempt.id,
                      '__genai_mla_citation',
                      e.target.value
                    )
                  }
                  placeholder='e.g., "Prompt text" prompt. ChatGPT, version, OpenAI, Date, chat.openai.com.'
                  className="w-full select-text rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
            )}
          </div>
        </section>

        {quizError && (
          <p
            role="alert"
            className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-3"
          >
            {quizError}
          </p>
        )}

        {!canSubmit && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-950">
            <strong>Before submitting, complete all required items:</strong>{' '}
            {!linksReady &&
              'Provide both Mobile App names and 2 distinct valid https:// screenshot share links. '}
            {!allCellsReady &&
              `Complete all 16 worksheet cells (${completedCellsCount}/16 completed, >= 20 chars each). `}
            {!genaiReady && 'Provide your MLA citation for Generative AI usage.'}
          </div>
        )}

        <button
          id="submit-post-quiz-btn"
          type="button"
          disabled={!canSubmit}
          onClick={() => void handleSubmitWorksheet(inProgressAttempt)}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl py-3.5 px-5 text-sm font-semibold transition-colors"
        >
          {busy
            ? 'Submitting worksheet for manual review...'
            : `Submit Mobile App Readability Evaluation for Manual Grading (${completedCellsCount}/16 cells + 2 screenshot links)`}
        </button>
      </div>
    )
  }

  // 3. Resume Unfinished In-Progress Attempt
  if (inProgressAttempt && !isActivelyInsideAttempt) {
    const completedCellsCount = inProgressAttempt.questions.filter(q => {
      const minC = q.minChars ?? 20
      return (inProgressAttempt.draftAnswers?.[q.activityId] ?? '').trim().length >= minC
    }).length

    return (
      <div
        id="post-quiz-resume-card"
        className="rounded-2xl border border-blue-200 bg-blue-50/70 p-6 space-y-4"
      >
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
            Unfinished Worksheet Evaluation
            {inProgressAttempt.attemptNumber > 1
              ? ` · Attempt ${inProgressAttempt.attemptNumber}`
              : ''}
          </p>
          <h2 className="text-lg font-bold text-slate-950">
            Resume your Mobile App Readability Evaluation
          </h2>
          <p className="text-sm text-slate-700">
            {completedCellsCount} of {inProgressAttempt.questions.length} worksheet cells drafted so
            far.
          </p>
        </div>

        <button
          id="resume-post-quiz-btn"
          type="button"
          disabled={busy}
          onClick={() => void startNewOrResumeAttempt()}
          className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl py-3 px-6 text-sm font-semibold transition-colors"
        >
          {busy
            ? 'Opening worksheet...'
            : `Resume Evaluation${
                inProgressAttempt.attemptNumber > 1
                  ? ` Attempt ${inProgressAttempt.attemptNumber}`
                  : ''
              } →`}
        </button>
      </div>
    )
  }

  // 4. Submitted & Pending Manual Review (Holds Post-Survey until graded)
  if (pendingAttempt) {
    const draft = pendingAttempt.draftAnswers ?? {}
    return (
      <div id="post-quiz-pending-review-card" className="space-y-5">
        <div className="rounded-2xl border border-amber-300 bg-amber-50/80 p-6 space-y-3">
          <span className="inline-flex items-center rounded-full bg-amber-200/80 px-3 py-0.5 text-xs font-bold text-amber-950">
            Awaiting Manual Instructor Grading · Attempt {pendingAttempt.attemptNumber}
          </span>
          <h2 className="text-xl font-bold text-slate-950">
            Your Mobile App Readability Evaluation Has Been Submitted
          </h2>
          <p className="text-sm leading-6 text-slate-800">
            Our instructional team will grade your 16 worksheet criteria (up to{' '}
            <strong>16.0 points</strong>) alongside your two screenshot links. As soon as your
            submission is graded, <strong>you will receive an automated email notification</strong>.
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-slate-700">
            <li>
              <strong>Post-Course Survey Hold:</strong> The Post-Course Survey unlocks automatically
              once your evaluation is graded.
            </li>
            <li>
              <strong>If you score 80% or higher (&ge; 12.8 / 16.0):</strong> Complete the brief
              Post-Course Survey to download your Course Completion Certificate.
            </li>
            <li>
              <strong>If you score below 80%:</strong> Your email notification will invite you back
              to review your criterion-by-criterion feedback and retake/revise your evaluation to
              reach &ge; 80%.
            </li>
          </ul>
          <p className="text-xs text-slate-600 pt-1">
            Submitted{' '}
            {pendingAttempt.submittedAt
              ? new Date(pendingAttempt.submittedAt).toLocaleString()
              : 'just now'}{' '}
            · Questions? Contact{' '}
            <a
              href={`mailto:${contactEmail}`}
              className="text-blue-700 underline underline-offset-2"
            >
              {contactEmail}
            </a>
            .
          </p>
        </div>

        <details className="rounded-2xl border border-slate-200 bg-white p-5">
          <summary className="cursor-pointer text-sm font-semibold text-slate-900">
            View your submitted worksheet responses &amp; screenshot links (Attempt{' '}
            {pendingAttempt.attemptNumber})
          </summary>
          <div className="mt-4 space-y-4 text-xs sm:text-sm">
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1">
                <p className="font-bold text-slate-900">
                  App #1: {draft.__app1_name || 'Mobile App #1'}
                </p>
                {draft.__app1_screenshot_url && (
                  <a
                    href={draft.__app1_screenshot_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-blue-700 underline break-all"
                  >
                    {draft.__app1_screenshot_url}
                  </a>
                )}
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1">
                <p className="font-bold text-slate-900">
                  App #2: {draft.__app2_name || 'Mobile App #2'}
                </p>
                {draft.__app2_screenshot_url && (
                  <a
                    href={draft.__app2_screenshot_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-blue-700 underline break-all"
                  >
                    {draft.__app2_screenshot_url}
                  </a>
                )}
              </div>
            </div>
            {criteriaRows.map(row => (
              <div
                key={row.criterionNumber}
                className="rounded-xl border border-slate-200 p-3.5 space-y-2"
              >
                <p className="font-bold text-slate-900">{row.criterionTitle}</p>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <p className="text-[11px] font-semibold text-slate-500">Design #1</p>
                    <p className="whitespace-pre-wrap text-slate-800 mt-1">
                      {row.d1 ? draft[row.d1.activityId] : ''}
                    </p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <p className="text-[11px] font-semibold text-slate-500">Design #2</p>
                    <p className="whitespace-pre-wrap text-slate-800 mt-1">
                      {row.d2 ? draft[row.d2.activityId] : ''}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </details>
      </div>
    )
  }

  // 5. Evaluated Attempts View (Manual Rubric Scores + Retake or Continue to Post-Survey)
  const evaluatedAttempts = quizAttempts.filter(a => a.status === 'evaluated')
  const displayedAttempt =
    evaluatedAttempts.find(a => a.attemptNumber === selectedViewAttemptNum) ??
    evaluatedAttempts[evaluatedAttempts.length - 1]!
  const latestEvaluated = evaluatedAttempts[evaluatedAttempts.length - 1]!
  const bestEvaluatedPct = Math.max(...evaluatedAttempts.map(a => a.scorePct ?? 0))
  const qualifiesForCert = bestEvaluatedPct >= masteryThresholdPct
  const evalByActivityId = new Map<string, EvaluatedQuizItemReview>(
    (displayedAttempt.evaluatedItems ?? []).map(item => [item.activityId, item])
  )
  const displayedDraft = displayedAttempt.draftAnswers ?? {}

  return (
    <div className="space-y-6">
      {evaluatedAttempts.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          {evaluatedAttempts.map(a => (
            <button
              key={a.attemptNumber}
              type="button"
              onClick={() => {
                setSelectedViewAttemptNum(a.attemptNumber)
                void onTelemetryEvent('quiz_attempt_review_switch', {
                  quizAttemptId: a.id,
                  metadata: { attemptNumber: a.attemptNumber },
                })
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                a.attemptNumber === displayedAttempt.attemptNumber
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
              }`}
            >
              Attempt {a.attemptNumber} · {a.scorePct}%
            </button>
          ))}
        </div>
      )}

      {/* Score & Overall Feedback Banner */}
      <div
        id="post-quiz-score-banner"
        className={`rounded-2xl border p-5 sm:p-6 space-y-3 ${
          qualifiesForCert
            ? 'bg-emerald-50/80 border-emerald-200'
            : 'bg-amber-50/80 border-amber-300'
        }`}
      >
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
          Manually Graded Worksheet · Attempt {displayedAttempt.attemptNumber}
        </span>
        <h3 className="text-2xl font-bold text-slate-950">
          Score: {displayedAttempt.rawScore} / {displayedAttempt.maxScore} ({displayedAttempt.scorePct}%)
        </h3>
        <p className="text-xs sm:text-sm text-slate-800 leading-6">
          {qualifiesForCert
            ? mode === 'revisit'
              ? `Certificate score requirement met (${bestEvaluatedPct}% >= ${masteryThresholdPct}%). Return to the completion summary above to download your Course Completion Certificate.`
              : `Congratulations! Your score meets the ${masteryThresholdPct}% certificate threshold (${bestEvaluatedPct}% >= ${masteryThresholdPct}%). Click "Finish course & continue to Post-Survey" below to complete the brief Post-Course Survey and download your Course Completion Certificate.`
            : `Your highest score so far is ${bestEvaluatedPct}% (${masteryThresholdPct}% or higher — at least 12.8 / 16.0 — is required for the Course Completion Certificate). Review your criterion-by-criterion feedback below and click "Retake & Revise Evaluation" to improve your score!`}
        </p>

        {displayedAttempt.overallFeedbackText && (
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Instructor Summary Feedback
            </p>
            <p className="text-xs sm:text-sm leading-6 text-slate-900 whitespace-pre-wrap">
              {displayedAttempt.overallFeedbackText}
            </p>
          </div>
        )}
      </div>

      {/* Criterion-by-Criterion Feedback */}
      <div className="space-y-4">
        <h4 className="text-sm font-bold text-slate-900">
          Criterion-by-Criterion Instructor Feedback (Attempt {displayedAttempt.attemptNumber})
        </h4>
        {criteriaRows.map(row => (
          <div
            key={row.criterionNumber}
            className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3"
          >
            <p className="text-sm font-bold text-slate-950">{row.criterionTitle}</p>
            <div className="grid md:grid-cols-2 gap-4">
              {[row.d1, row.d2].map(cell => {
                if (!cell) return null
                const rev = evalByActivityId.get(cell.activityId)
                const score = rev?.score ?? 0
                const maxScore = rev?.maxScore ?? 1
                const appLabel =
                  cell.designNumber === 1
                    ? displayedDraft.__app1_name || 'Mobile App #1'
                    : displayedDraft.__app2_name || 'Mobile App #2'

                return (
                  <div
                    key={cell.activityId}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-800">
                        Design #{cell.designNumber}: {appLabel}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          score >= maxScore
                            ? 'bg-emerald-100 text-emerald-800'
                            : score > 0
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {score} / {maxScore} pt
                      </span>
                    </div>
                    <p className="text-xs leading-5 text-slate-800 whitespace-pre-wrap bg-white rounded-lg border border-slate-200 p-2.5">
                      {rev?.learnerResponseText || displayedDraft[cell.activityId] || '—'}
                    </p>
                    {rev?.feedbackShownText && (
                      <p className="text-xs leading-5 text-slate-700">
                        <strong>Feedback: </strong>
                        {rev.feedbackShownText}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Action Card */}
      <div
        id="post-quiz-decision-card"
        className={`rounded-2xl border p-6 space-y-4 ${
          qualifiesForCert
            ? 'bg-emerald-50/70 border-emerald-200'
            : 'bg-blue-50/80 border-blue-200'
        }`}
      >
        {quizError && (
          <p
            role="alert"
            className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-3"
          >
            {quizError}
          </p>
        )}

        {qualifiesForCert ? (
          <div className="space-y-3">
            <h4 className="text-lg font-bold text-slate-950">
              Next Step: Complete the Post-Course Survey to Claim Your Certificate
            </h4>
            <div className="grid sm:grid-cols-2 gap-3">
              {mode === 'active_study' && !completedCourse && onFinishCourse && (
                <button
                  id="quiz-finish-equal-btn"
                  type="button"
                  disabled={submittingFinish}
                  onClick={onFinishCourse}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl py-3.5 px-5 text-sm font-semibold transition-colors"
                >
                  {submittingFinish
                    ? 'Saving...'
                    : 'Finish course & continue to Post-Survey →'}
                </button>
              )}
              <button
                id="quiz-retry-equal-btn"
                type="button"
                disabled={busy}
                onClick={() => void startNewOrResumeAttempt()}
                className="w-full border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-800 rounded-xl py-3.5 px-5 text-sm font-semibold transition-colors"
              >
                {busy
                  ? 'Opening worksheet...'
                  : `Optional: Submit Attempt ${latestEvaluated.attemptNumber + 1}`}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <h4 className="text-lg font-bold text-slate-950">
              Revise &amp; Retake to Reach {masteryThresholdPct}% for Your Certificate
            </h4>
            <p className="text-sm text-slate-700 leading-6">
              Starting Attempt {latestEvaluated.attemptNumber + 1} pre-fills your previous
              responses so you can revise the criteria flagged above and resubmit for manual
              grading.
            </p>
            <button
              id="quiz-retry-primary-btn"
              type="button"
              disabled={busy}
              onClick={() => void startNewOrResumeAttempt()}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl py-3.5 px-5 text-sm font-semibold shadow-2xs transition-colors"
            >
              {busy
                ? 'Preparing revision attempt...'
                : `Retake & Revise Evaluation (Attempt ${latestEvaluated.attemptNumber + 1}) →`}
            </button>
            {mode === 'active_study' && !completedCourse && onFinishCourse && (
              <div className="text-center pt-1">
                <button
                  id="quiz-finish-deemphasized-btn"
                  type="button"
                  disabled={submittingFinish}
                  onClick={onFinishCourse}
                  className="text-xs text-slate-500 hover:text-slate-700 underline underline-offset-4 py-1 transition-colors"
                >
                  {submittingFinish
                    ? 'Saving...'
                    : 'Finish course & continue to Post-Survey without retaking'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
