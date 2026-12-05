'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useQuizAnswerRecorder } from './useQuizAnswerRecorder'
import { withBasePath } from '@/lib/base-path'
import { TimedAiPracticeArena } from './TimedAiPracticeArena'
import { ProtectedResponseTextarea } from './ProtectedResponseTextarea'
import { ManualWorksheetQuizSection } from './ManualWorksheetQuizSection'
import type { CompositionProvenanceMeta } from '@/lib/courses/ai-open-grader'
import type {
  CarouselCardSpec,
  CarouselContextBlock,
  ClientSafeActivity,
  ComparisonGridRow,
  ConceptCardItem,
  CoursePageSpec,
  NativeRouteVariant,
  OpenEndedEvaluationMode,
  OptionalDrawerSpec,
  PageBlock,
  PostQuizMode,
  PracticeFeedbackMode,
  ReadabilityWorksheetSpec,
  SlideCard,
} from '@/lib/courses/registry'
import type {
  AiArenaClientState,
  CourseTelemetryEvent,
  EvaluatedQuizItemReview,
  PreTestClientView,
  QuizAttemptClientView,
} from '@/lib/courses/engine'

interface PrimarySequenceItem {
  slug: string
  title: string
  routeKind: string
}

interface TutorItemProgress {
  attempts: number
  lastSelectedChoiceIds: string[]
  lastLearnerInputText?: string
  isCorrect: boolean
  score?: number
  maxScore?: number
  evaluationMode?: OpenEndedEvaluationMode
  modelAnswer?: string
  selfCheckPoints?: string[]
  feedbackShownText: string
}

interface TutorSubmissionResult {
  attemptNumberOnItem: number
  isCorrect: boolean
  score?: number
  maxScore?: number
  evaluationMode?: OpenEndedEvaluationMode
  modelAnswer?: string
  selfCheckPoints?: string[]
  feedbackShownText: string
  learnerResponseText?: string
}

interface CourseSessionPayload {
  packageId: string
  courseTitle: string
  practiceFeedbackMode: PracticeFeedbackMode
  contactEmail: string
  masteryThresholdPct: number
  hasPreTest?: boolean
  requireAllPageActivitiesCompleted?: boolean
  postQuizMode?: PostQuizMode
  worksheetSpec?: ReadabilityWorksheetSpec | null
  variant: NativeRouteVariant
  routeLabel: string
  primarySequence: PrimarySequenceItem[]
  visitedSlugs: string[]
  completedTopicSlugs?: string[]
  isWithdrawn: boolean
  completedCourse: boolean
  preTestCompleted: boolean
  preTestAttempt: PreTestClientView | null
  evaluatedQuizCount: number
  pendingReviewQuizCount?: number
  bestQuizScorePct: number | null
  activePage: CoursePageSpec
  pageActivities: Record<string, ClientSafeActivity>
  aiArenaState?: AiArenaClientState | null
  tutorProgress: Record<string, TutorItemProgress>
  quizAttempts: QuizAttemptClientView[]
}

interface VideoProgressSnapshot {
  videoDurationS: number | null
  videoWatchMs: number
  watchedRanges: [number, number][]
  mediaPositionS: number
}

interface TelemetryExtras {
  targetSlug?: string | null
  navigationTrigger?: string
  activityId?: string | null
  quizAttemptId?: string | null
  mediaPositionS?: number | null
  videoDurationS?: number | null
  videoWatchMs?: number | null
  watchedRanges?: [number, number][] | null
  metadata?: Record<string, unknown> | null
}

function createBrowserSessionKey() {
  if (typeof window === 'undefined') return 'ssr'
  const storageKey = 'learnlab_course_session_key'
  const existing = window.sessionStorage.getItem(storageKey)
  if (existing) return existing
  const generated = `sess_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`
  window.sessionStorage.setItem(storageKey, generated)
  return generated
}

function broadcastActiveAttemptLock(active: boolean) {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent('learnlab:active-attempt', { detail: { active } }))
}

function watchedSecondsSetToRanges(secSet: Set<number>): [number, number][] {
  if (secSet.size === 0) return []
  const sorted = [...secSet].sort((a, b) => a - b)
  const ranges: [number, number][] = []
  let start = sorted[0]
  let end = start + 1
  for (let i = 1; i < sorted.length; i++) {
    const s = sorted[i]
    if (s <= end) {
      end = Math.max(end, s + 1)
    } else {
      ranges.push([start, end])
      start = s
      end = s + 1
    }
  }
  ranges.push([start, end])
  return ranges
}

export function NativeCoursePlayer({
  participantId,
  mode,
  initialTargetKind,
  onFinishCourse,
  submittingFinish = false,
  onQuizAttemptEvaluated,
}: {
  participantId: string
  mode: 'active_study' | 'revisit' | 'withdrawn'
  initialTargetKind?: 'lesson' | 'post_quiz'
  onFinishCourse?: () => void
  submittingFinish?: boolean
  onQuizAttemptEvaluated?: () => void
}) {
  const [sessionData, setSessionData] = useState<CourseSessionPayload | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [withinActiveAttempt, setWithinActiveAttempt] = useState(false)
  const [integrityStatusNotice, setIntegrityStatusNotice] = useState('')
  const [focusReturnReminder, setFocusReturnReminder] = useState(false)
  const sessionKeyRef = useRef<string>('')
  const integrityNoticeTimerRef = useRef<number | null>(null)
  const lastCopyTelemetryAtRef = useRef<number>(0)
  const lastPrintTelemetryAtRef = useRef<number>(0)
  const lastFocusLostTelemetryAtRef = useRef<number>(0)

  // Telemetry refs for current active page view
  const activePageViewIdRef = useRef<string | null>(null)
  const activeSlugRef = useRef<string | null>(null)
  const visibleAccumulatedMsRef = useRef<number>(0)
  const visibleStartAtRef = useRef<number | null>(null)
  const activeVideoSnapshotRef = useRef<VideoProgressSnapshot | null>(null)

  const showPoliteIntegrityNotice = useCallback((message: string) => {
    setIntegrityStatusNotice(message)
    if (typeof window !== 'undefined') {
      if (integrityNoticeTimerRef.current !== null) {
        window.clearTimeout(integrityNoticeTimerRef.current)
      }
      integrityNoticeTimerRef.current = window.setTimeout(() => {
        setIntegrityStatusNotice('')
      }, 5000)
    }
  }, [])

  const handleActiveAttemptStateChange = useCallback((active: boolean) => {
    setWithinActiveAttempt(active)
    if (!active) {
      setFocusReturnReminder(false)
    }
  }, [])

  useEffect(() => {
    broadcastActiveAttemptLock(withinActiveAttempt)
    return () => broadcastActiveAttemptLock(false)
  }, [withinActiveAttempt])

  const computeVisibleMs = useCallback(() => {
    let total = visibleAccumulatedMsRef.current
    if (
      visibleStartAtRef.current !== null &&
      typeof document !== 'undefined' &&
      document.visibilityState === 'visible'
    ) {
      total += Math.max(0, Date.now() - visibleStartAtRef.current)
    }
    return Math.floor(total)
  }, [])

  const sendTelemetryEvent = useCallback(
    async (event: CourseTelemetryEvent, extras?: TelemetryExtras, keepalive = false) => {
      const pvId = activePageViewIdRef.current
      const slug = activeSlugRef.current
      if (!pvId || !slug) return
      const ms = computeVisibleMs()
      const videoSnap = activeVideoSnapshotRef.current
      try {
        await fetch(withBasePath('/api/course-telemetry'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          keepalive,
          body: JSON.stringify({
            participantId,
            event,
            pageViewId: pvId,
            sessionKey: sessionKeyRef.current || 'default',
            pageSlug: slug,
            activeVisibleMs: ms,
            targetSlug: extras?.targetSlug ?? null,
            navigationTrigger: extras?.navigationTrigger ?? undefined,
            activityId: extras?.activityId ?? null,
            quizAttemptId: extras?.quizAttemptId ?? null,
            mediaPositionS: extras?.mediaPositionS ?? videoSnap?.mediaPositionS ?? null,
            videoDurationS: extras?.videoDurationS ?? videoSnap?.videoDurationS ?? null,
            videoWatchMs: extras?.videoWatchMs ?? videoSnap?.videoWatchMs ?? null,
            watchedRanges: extras?.watchedRanges ?? videoSnap?.watchedRanges ?? null,
            metadata: extras?.metadata ?? null,
          }),
        })
      } catch {
        // Non-blocking telemetry error
      }
    },
    [computeVisibleMs, participantId]
  )

  // Active assessment print-shield telemetry + tab/window focus-loss reminder
  useEffect(() => {
    if (!withinActiveAttempt) return

    const onBeforePrint = () => {
      showPoliteIntegrityNotice(
        'Printing or saving active assessment questions as PDF is disabled during this study. Earned certificates remain printable after course completion.'
      )
      const now = Date.now()
      if (now - lastPrintTelemetryAtRef.current >= 3000) {
        lastPrintTelemetryAtRef.current = now
        void sendTelemetryEvent('print_blocked', {
          metadata: { pageSlug: activeSlugRef.current },
        })
      }
    }

    const recordFocusLoss = (source: 'visibility_hidden' | 'window_blur') => {
      setFocusReturnReminder(true)
      const now = Date.now()
      if (now - lastFocusLostTelemetryAtRef.current >= 4000) {
        lastFocusLostTelemetryAtRef.current = now
        void sendTelemetryEvent('assessment_focus_lost', {
          metadata: { source, pageSlug: activeSlugRef.current },
        })
      }
    }

    const onVis = () => {
      if (document.visibilityState === 'hidden') {
        recordFocusLoss('visibility_hidden')
      }
    }
    const onBlur = () => {
      recordFocusLoss('window_blur')
    }

    window.addEventListener('beforeprint', onBeforePrint)
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('beforeprint', onBeforePrint)
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('blur', onBlur)
    }
  }, [sendTelemetryEvent, showPoliteIntegrityNotice, withinActiveAttempt])

  const flushActivePageExit = useCallback(() => {
    const pvId = activePageViewIdRef.current
    const slug = activeSlugRef.current
    if (!pvId || !slug) return
    const ms = computeVisibleMs()
    const videoSnap = activeVideoSnapshotRef.current
    activePageViewIdRef.current = null
    activeVideoSnapshotRef.current = null
    const body = JSON.stringify({
      participantId,
      event: 'page_exit',
      pageViewId: pvId,
      sessionKey: sessionKeyRef.current || 'default',
      pageSlug: slug,
      activeVisibleMs: ms,
      mediaPositionS: videoSnap?.mediaPositionS ?? null,
      videoDurationS: videoSnap?.videoDurationS ?? null,
      videoWatchMs: videoSnap?.videoWatchMs ?? null,
      watchedRanges: videoSnap?.watchedRanges ?? null,
    })
    void fetch(withBasePath('/api/course-telemetry'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => undefined)
  }, [computeVisibleMs, participantId])

  const enterPageTelemetry = useCallback(
    async (pageSlug: string, fromSlug: string | null, trigger: string, quizAttemptId?: string | null) => {
      if (!sessionKeyRef.current) {
        sessionKeyRef.current = createBrowserSessionKey()
      }
      activeSlugRef.current = pageSlug
      activeVideoSnapshotRef.current = null
      visibleAccumulatedMsRef.current = 0
      visibleStartAtRef.current =
        typeof document !== 'undefined' && document.visibilityState === 'visible'
          ? Date.now()
          : null

      try {
        const res = await fetch(withBasePath('/api/course-telemetry'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            participantId,
            event: 'page_enter',
            sessionKey: sessionKeyRef.current,
            pageSlug,
            navigationFromSlug: fromSlug,
            navigationTrigger: trigger,
            quizAttemptId: quizAttemptId ?? null,
          }),
        })
        if (res.ok) {
          const data = (await res.json()) as { pageViewId?: string | null }
          if (activeSlugRef.current === pageSlug) {
            activePageViewIdRef.current = data.pageViewId ?? null
          }
        }
      } catch {
        // Non-blocking telemetry error
      }
    },
    [participantId]
  )

  const navigateToPage = useCallback(
    async (
      targetSlug: string,
      trigger: string,
      options?: { exitEvent?: 'nav_continue_click' | 'nav_previous_click'; quizAttemptId?: string | null }
    ) => {
      const previousSlug = activeSlugRef.current
      if (previousSlug) {
        if (options?.exitEvent) {
          await sendTelemetryEvent(
            options.exitEvent,
            { targetSlug, navigationTrigger: trigger },
            true
          )
        }
        flushActivePageExit()
      }
      setWithinActiveAttempt(false)
      setLoading(true)
      setError('')
      try {
        const query = new URLSearchParams({ participantId, pageSlug: targetSlug })
        const res = await fetch(withBasePath(`/api/course-session?${query.toString()}`))
        const data = (await res.json()) as CourseSessionPayload & { error?: string }
        if (!res.ok) {
          throw new Error(data.error || 'Could not load course page.')
        }
        setSessionData(data)
        await enterPageTelemetry(
          data.activePage.slug,
          previousSlug,
          trigger,
          options?.quizAttemptId ?? null
        )
        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }
      } catch (e) {
        setError((e as Error).message)
      } finally {
        setLoading(false)
      }
    },
    [enterPageTelemetry, flushActivePageExit, participantId, sendTelemetryEvent]
  )

  // Initial session load
  useEffect(() => {
    let cancelled = false
    async function init() {
      sessionKeyRef.current = createBrowserSessionKey()
      setLoading(true)
      setError('')
      try {
        const query = new URLSearchParams({ participantId })
        const res = await fetch(withBasePath(`/api/course-session?${query.toString()}`))
        let data = (await res.json()) as CourseSessionPayload & { error?: string }
        if (!res.ok) throw new Error(data.error || 'Could not load assigned course.')
        if (cancelled) return

        if (mode === 'revisit' || mode === 'withdrawn' || data.completedCourse) {
          const firstLessonSlug = data.primarySequence.find(
            p =>
              p.routeKind !== 'welcome' &&
              p.routeKind !== 'pre_test' &&
              p.routeKind !== 'post_quiz'
          )?.slug
          const desiredSlug =
            initialTargetKind === 'post_quiz' && mode !== 'withdrawn'
              ? data.primarySequence.find(p => p.routeKind === 'post_quiz')?.slug
              : initialTargetKind === 'lesson' || mode === 'withdrawn'
                ? ['welcome', 'pre_test', 'post_quiz'].includes(data.activePage.routeKind)
                  ? firstLessonSlug
                  : undefined
                : data.activePage.routeKind === 'welcome' || data.activePage.routeKind === 'pre_test'
                  ? firstLessonSlug
                  : undefined

          if (desiredSlug && desiredSlug !== data.activePage.slug) {
            const targetQuery = new URLSearchParams({ participantId, pageSlug: desiredSlug })
            const targetRes = await fetch(
              withBasePath(`/api/course-session?${targetQuery.toString()}`)
            )
            const targetData = (await targetRes.json()) as CourseSessionPayload & { error?: string }
            if (targetRes.ok) {
              data = targetData
            }
          }
        }

        if (cancelled) return
        setSessionData(data)
        await enterPageTelemetry(data.activePage.slug, null, 'initial_entry', null)
      } catch (e) {
        if (!cancelled) setError((e as Error).message)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void init()
    return () => {
      cancelled = true
      flushActivePageExit()
    }
  }, [enterPageTelemetry, flushActivePageExit, initialTargetKind, mode, participantId])

  // Visibility & 15s heartbeat tracking for activeVisibleMs and active video progress
  useEffect(() => {
    function onVisibilityChange() {
      if (document.visibilityState === 'hidden') {
        if (visibleStartAtRef.current !== null) {
          visibleAccumulatedMsRef.current += Math.max(0, Date.now() - visibleStartAtRef.current)
          visibleStartAtRef.current = null
        }
      } else if (document.visibilityState === 'visible') {
        if (visibleStartAtRef.current === null) {
          visibleStartAtRef.current = Date.now()
        }
      }
    }

    function onPageHide() {
      flushActivePageExit()
    }

    const heartbeatId = window.setInterval(() => {
      const pvId = activePageViewIdRef.current
      const slug = activeSlugRef.current
      if (!pvId || !slug || document.visibilityState !== 'visible') return
      void sendTelemetryEvent('page_heartbeat')
    }, 15000)

    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('pagehide', onPageHide)
    return () => {
      window.clearInterval(heartbeatId)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('pagehide', onPageHide)
    }
  }, [flushActivePageExit, sendTelemetryEvent])

  const handleTutorAttemptSubmitted = useCallback(
    (activityId: string, selectedChoiceIds: string[], result: TutorSubmissionResult) => {
      setSessionData(prev => {
        if (!prev) return prev
        return {
          ...prev,
          tutorProgress: {
            ...prev.tutorProgress,
            [activityId]: {
              attempts: result.attemptNumberOnItem,
              lastSelectedChoiceIds: selectedChoiceIds,
              lastLearnerInputText:
                result.learnerResponseText ?? prev.tutorProgress[activityId]?.lastLearnerInputText,
              isCorrect: result.isCorrect,
              score: result.score ?? prev.tutorProgress[activityId]?.score,
              maxScore: result.maxScore ?? prev.tutorProgress[activityId]?.maxScore,
              evaluationMode: result.evaluationMode ?? prev.tutorProgress[activityId]?.evaluationMode,
              modelAnswer: result.modelAnswer ?? prev.tutorProgress[activityId]?.modelAnswer,
              selfCheckPoints:
                result.selfCheckPoints ?? prev.tutorProgress[activityId]?.selfCheckPoints,
              feedbackShownText: result.feedbackShownText,
            },
          },
        }
      })
    },
    []
  )

  const handlePreTestUpdated = useCallback((updatedPre: PreTestClientView) => {
    setSessionData(prev => {
      if (!prev) return prev
      return {
        ...prev,
        preTestAttempt: updatedPre,
        preTestCompleted: updatedPre.status === 'evaluated',
      }
    })
  }, [])

  const handleQuizAttemptUpdated = useCallback(
    (updatedAttempt: QuizAttemptClientView) => {
      setSessionData(prev => {
        if (!prev) return prev
        const exists = prev.quizAttempts.some(a => a.attemptNumber === updatedAttempt.attemptNumber)
        const nextAttempts = exists
          ? prev.quizAttempts.map(a =>
              a.attemptNumber === updatedAttempt.attemptNumber ? updatedAttempt : a
            )
          : [...prev.quizAttempts, updatedAttempt]
        const evaluated = nextAttempts.filter(a => a.status === 'evaluated')
        const bestPct =
          evaluated.length > 0 ? Math.max(...evaluated.map(a => a.scorePct ?? 0)) : null
        return {
          ...prev,
          quizAttempts: nextAttempts,
          evaluatedQuizCount: evaluated.length,
          bestQuizScorePct: bestPct,
        }
      })
      if (updatedAttempt.status === 'evaluated') {
        onQuizAttemptEvaluated?.()
      }
    },
    [onQuizAttemptEvaluated]
  )

  const handleFinishCourseWithTelemetry = useCallback(async () => {
    if (!onFinishCourse) return
    await sendTelemetryEvent(
      'course_finish_click',
      { navigationTrigger: 'finish_course' },
      true
    )
    flushActivePageExit()
    onFinishCourse()
  }, [flushActivePageExit, onFinishCourse, sendTelemetryEvent])

  const handleBlockedCopyOrCut = useCallback(
    (e: React.ClipboardEvent | React.DragEvent, method: 'copy' | 'cut' | 'dragstart') => {
      e.preventDefault()
      showPoliteIntegrityNotice(
        'Copying or dragging course and assessment text is disabled during this study so responses reflect your own reasoning.'
      )
      const now = Date.now()
      if (now - lastCopyTelemetryAtRef.current >= 3000) {
        lastCopyTelemetryAtRef.current = now
        void sendTelemetryEvent('copy_blocked', {
          metadata: { method, withinActiveAttempt },
        })
      }
    },
    [sendTelemetryEvent, showPoliteIntegrityNotice, withinActiveAttempt]
  )

  if (loading && !sessionData) {
    return (
      <div className="py-14 text-center text-slate-500 text-sm">
        Loading course module...
      </div>
    )
  }

  if (error && !sessionData) {
    return (
      <div role="alert" className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
        {error}
      </div>
    )
  }

  if (!sessionData) return null

  const { activePage } = sessionData
  const primaryIdx = sessionData.primarySequence.findIndex(item => item.slug === activePage.slug)
  const preTestLocked = Boolean(
    sessionData.preTestCompleted || sessionData.completedCourse || mode !== 'active_study'
  )
  const firstLessonSlug =
    sessionData.primarySequence.find(
      item => item.routeKind !== 'welcome' && item.routeKind !== 'pre_test'
    )?.slug ?? sessionData.primarySequence[0]?.slug

  const revisitSections =
    mode === 'revisit' || mode === 'withdrawn'
      ? sessionData.primarySequence.filter(
          item =>
            item.routeKind !== 'welcome' &&
            item.routeKind !== 'pre_test' &&
            (mode !== 'withdrawn' || item.routeKind !== 'post_quiz')
        )
      : []

  const previousTarget = (() => {
    if (withinActiveAttempt) return null
    if (primaryIdx <= 0) return null
    const prevItem = sessionData.primarySequence[primaryIdx - 1]
    // Once Pre-Test is completed (or in revisit/withdrawn mode), never step backward into Pre-Test or Welcome
    if (prevItem.routeKind === 'pre_test' && preTestLocked) {
      return null
    }
    if (prevItem.routeKind === 'welcome' && (mode === 'revisit' || mode === 'withdrawn')) {
      return null
    }
    return {
      slug: prevItem.slug,
      label: 'Previous',
      trigger: 'back_or_resume',
    }
  })()

  const hasActiveTimedArena =
    sessionData.aiArenaState != null &&
    sessionData.aiArenaState.status === 'active' &&
    mode === 'active_study' &&
    !sessionData.isWithdrawn

  const resolvedPrimaryAction = (() => {
    if (!activePage.primaryAction) return null
    const targetItem = sessionData.primarySequence.find(
      item => item.slug === activePage.primaryAction?.targetSlug
    )
    if (mode === 'withdrawn' && targetItem?.routeKind === 'post_quiz') {
      return null
    }
    if (preTestLocked && targetItem?.routeKind === 'pre_test' && firstLessonSlug) {
      return {
        targetSlug: firstLessonSlug,
        label: 'Continue to Course Lessons',
        trigger: activePage.primaryAction.trigger,
      }
    }
    return activePage.primaryAction
  })()

  const requiredPrimaryActivityIds: string[] = (() => {
    const ids: string[] = []
    for (const block of activePage.blocks) {
      if (block.kind === 'activity') {
        ids.push(block.activityId)
      } else if (block.kind === 'activity_carousel' && block.mode === 'primary') {
        for (const card of block.cards) {
          ids.push(card.activityId)
        }
      }
    }
    return ids
  })()

  const completedRequiredCount = requiredPrimaryActivityIds.filter(
    aid => (sessionData.tutorProgress[aid]?.attempts ?? 0) >= 1
  ).length

  const enforcePageActivityCompletion =
    Boolean(sessionData.requireAllPageActivitiesCompleted) &&
    activePage.routeKind === 'primary_topic' &&
    requiredPrimaryActivityIds.length > 0 &&
    mode === 'active_study' &&
    !sessionData.completedCourse &&
    !sessionData.isWithdrawn

  const pageRequirementsIncomplete =
    enforcePageActivityCompletion && completedRequiredCount < requiredPrimaryActivityIds.length

  const showPrimaryAction =
    !withinActiveAttempt &&
    !hasActiveTimedArena &&
    Boolean(resolvedPrimaryAction) &&
    activePage.routeKind !== 'pre_test' &&
    activePage.routeKind !== 'post_quiz'

  const showReferenceFinishButton =
    !withinActiveAttempt &&
    activePage.routeKind === 'reference_page' &&
    mode === 'active_study' &&
    !sessionData.completedCourse &&
    sessionData.evaluatedQuizCount > 0 &&
    Boolean(onFinishCourse)

  return (
    <div
      id="native-course-player"
      className="space-y-7 select-none"
      onCopy={e => handleBlockedCopyOrCut(e, 'copy')}
      onCut={e => handleBlockedCopyOrCut(e, 'cut')}
      onDragStart={e => handleBlockedCopyOrCut(e, 'dragstart')}
    >
      {mode === 'revisit' && !withinActiveAttempt && revisitSections.length > 0 && (
        <nav
          aria-label="Course sections"
          className="flex flex-wrap items-center gap-1.5 pb-2 border-b border-slate-100"
        >
          {revisitSections.map(sec => {
            const isCurrent = sec.slug === activePage.slug
            return (
              <button
                key={sec.slug}
                type="button"
                disabled={loading || isCurrent}
                onClick={() => void navigateToPage(sec.slug, 'revisit_section_jump')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  isCurrent
                    ? 'bg-blue-600 text-white'
                    : 'border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
                }`}
              >
                {sec.title}
              </button>
            )
          })}
        </nav>
      )}

      {/* Lesson Header */}
      <header className="border-b border-slate-200 pb-4 space-y-1">
        <p className="text-xs font-medium text-slate-500">{sessionData.courseTitle}</p>
        <h1 className="text-2xl font-bold text-slate-950 tracking-tight">{activePage.title}</h1>
      </header>

      {integrityStatusNotice && (
        <div
          id="course-integrity-status-banner"
          role="status"
          aria-live="polite"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-950"
        >
          {integrityStatusNotice}
        </div>
      )}

      {withinActiveAttempt && focusReturnReminder && (
        <div
          id="assessment-focus-return-banner"
          role="status"
          aria-live="polite"
          className="rounded-xl border border-blue-200 bg-blue-50/90 px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm text-slate-800"
        >
          <span>
            Welcome back. Please complete all assessment questions using your own reasoning without
            external AI tools or outside resources.
          </span>
          <button
            type="button"
            onClick={() => setFocusReturnReminder(false)}
            className="shrink-0 rounded-lg border border-blue-300 bg-white hover:bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-800"
          >
            Dismiss
          </button>
        </div>
      )}

      {withinActiveAttempt && (
        <div
          id="active-assessment-print-warning"
          className="active-assessment-print-notice rounded-xl border border-slate-300 p-6 text-sm text-slate-800"
        >
          <strong>Study Assessment Protection:</strong> Active Pre-Test and Quiz questions cannot be
          printed or saved as PDF during an attempt. Earned Course Completion Certificates remain
          printable after you complete the course and Post-Course Survey.
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
          {error}
        </p>
      )}

      {/* Primary Page Body Blocks */}
      {activePage.blocks.length > 0 && (
        <div className="space-y-6">
          {activePage.blocks.map((block, index) => (
            <CourseBlockRenderer
              key={`${activePage.slug}-block-${index}`}
              block={block}
              participantId={participantId}
              pageSlug={activePage.slug}
              practiceFeedbackMode={sessionData.practiceFeedbackMode}
              getPageViewId={() => activePageViewIdRef.current}
              onTelemetryEvent={sendTelemetryEvent}
              onVideoSnapshotUpdate={snap => {
                activeVideoSnapshotRef.current = snap
              }}
              activities={sessionData.pageActivities}
              aiArenaState={sessionData.aiArenaState ?? null}
              onArenaStateChange={nextArena => {
                setSessionData(prev => (prev ? { ...prev, aiArenaState: nextArena } : prev))
              }}
              onProceedToPostQuiz={() => {
                if (resolvedPrimaryAction) {
                  void navigateToPage(
                    resolvedPrimaryAction.targetSlug,
                    resolvedPrimaryAction.trigger,
                    { exitEvent: 'nav_continue_click' }
                  )
                }
              }}
              tutorProgress={sessionData.tutorProgress}
              onTutorSubmitted={handleTutorAttemptSubmitted}
            />
          ))}
        </div>
      )}

      {activePage.routeKind === 'welcome' &&
        !JSON.stringify(activePage.blocks).toLowerCase().includes('certificate') && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 text-xs sm:text-sm leading-6 text-emerald-950">
            <strong>Course Completion Certificate:</strong> Score <strong>80% or higher</strong> on
            the post-course Quiz and complete the <strong>Post-Course Survey</strong> at the end of
            the study to earn a downloadable Course Completion Certificate.
          </div>
        )}

      {/* Dedicated Baseline Pre-Test Engine (Form A, closed-book, 1-attempt max, no item feedback) */}
      {activePage.routeKind === 'pre_test' && (
        <PreTestSection
          participantId={participantId}
          preTestAttempt={sessionData.preTestAttempt}
          locked={preTestLocked}
          getPageViewId={() => activePageViewIdRef.current}
          onTelemetryEvent={sendTelemetryEvent}
          onActiveStateChange={handleActiveAttemptStateChange}
          onPreTestUpdated={handlePreTestUpdated}
          onAdvanceAfterSubmit={() =>
            void navigateToPage(
              activePage.primaryAction?.targetSlug ?? firstLessonSlug ?? 'what_is_cta',
              'pretest_completed'
            )
          }
        />
      )}

      {/* Dedicated Post-Test Engine (Auto-Scored Quiz Forms OR Manually Graded Readability Worksheet) */}
      {activePage.routeKind === 'post_quiz' &&
        (sessionData.postQuizMode === 'manual_worksheet' && sessionData.worksheetSpec ? (
          <ManualWorksheetQuizSection
            participantId={participantId}
            courseTitle={sessionData.courseTitle}
            mode={mode}
            contactEmail={sessionData.contactEmail}
            masteryThresholdPct={sessionData.masteryThresholdPct}
            worksheetSpec={sessionData.worksheetSpec}
            quizAttempts={sessionData.quizAttempts}
            completedCourse={sessionData.completedCourse}
            getPageViewId={() => activePageViewIdRef.current}
            onTelemetryEvent={sendTelemetryEvent}
            onActiveStateChange={handleActiveAttemptStateChange}
            onAttemptUpdated={handleQuizAttemptUpdated}
            onFinishCourse={
              onFinishCourse ? () => void handleFinishCourseWithTelemetry() : undefined
            }
            submittingFinish={submittingFinish}
          />
        ) : (
          <PostModuleQuizSection
            participantId={participantId}
            packageId={sessionData.packageId}
            courseTitle={sessionData.courseTitle}
            mode={mode}
            contactEmail={sessionData.contactEmail}
            masteryThresholdPct={sessionData.masteryThresholdPct}
            quizAttempts={sessionData.quizAttempts}
            completedCourse={sessionData.completedCourse}
            getPageViewId={() => activePageViewIdRef.current}
            onTelemetryEvent={sendTelemetryEvent}
            onActiveStateChange={handleActiveAttemptStateChange}
            onAttemptUpdated={handleQuizAttemptUpdated}
            onFinishCourse={
              onFinishCourse ? () => void handleFinishCourseWithTelemetry() : undefined
            }
            submittingFinish={submittingFinish}
          />
        ))}

      {/* Primary Navigation Bar (Positioned ABOVE Optional Drawer per Choice-Architecture Spec) */}
      {!withinActiveAttempt && (previousTarget || showPrimaryAction || showReferenceFinishButton) && (
        <div
          id="primary-navigation-bar"
          className="pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3"
        >
          {previousTarget ? (
            <button
              type="button"
              disabled={loading}
              onClick={() =>
                void navigateToPage(previousTarget.slug, previousTarget.trigger, {
                  exitEvent: 'nav_previous_click',
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-700 px-4 py-2.5 text-sm font-medium transition-colors"
            >
              ← {previousTarget.label}
            </button>
          ) : (
            <span />
          )}

          <div className="flex flex-wrap items-center gap-3">
            {enforcePageActivityCompletion && (
              <span
                id="page-required-progress-pill"
                className={`rounded-full px-3 py-1 text-xs font-semibold border ${
                  pageRequirementsIncomplete
                    ? 'bg-amber-50 border-amber-300 text-amber-900'
                    : 'bg-emerald-50 border-emerald-300 text-emerald-900'
                }`}
              >
                Page Progress: {completedRequiredCount} / {requiredPrimaryActivityIds.length}{' '}
                required assessments completed
              </span>
            )}

            {showPrimaryAction && resolvedPrimaryAction && (
              <button
                id="primary-continue-btn"
                type="button"
                disabled={loading || pageRequirementsIncomplete}
                onClick={() =>
                  void navigateToPage(
                    resolvedPrimaryAction.targetSlug,
                    resolvedPrimaryAction.trigger,
                    { exitEvent: 'nav_continue_click' }
                  )
                }
                title={
                  pageRequirementsIncomplete
                    ? `Complete all ${requiredPrimaryActivityIds.length} assessments on this page before advancing.`
                    : undefined
                }
                className="inline-flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl py-2.5 px-6 text-sm font-semibold shadow-2xs transition-colors"
              >
                {loading
                  ? 'Loading...'
                  : pageRequirementsIncomplete
                    ? `Complete All ${requiredPrimaryActivityIds.length} Assessments to Continue (${completedRequiredCount}/${requiredPrimaryActivityIds.length})`
                    : `${resolvedPrimaryAction.label} →`}
              </button>
            )}

            {showReferenceFinishButton && (
              <button
                id="reference-finish-course-btn"
                type="button"
                disabled={submittingFinish}
                onClick={() => void handleFinishCourseWithTelemetry()}
                className="inline-flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl py-2.5 px-5 text-sm font-semibold transition-colors"
              >
                {submittingFinish ? 'Saving...' : 'Finish course & continue to Post-Survey →'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Symmetric 1-Click Expandable Optional Modality BELOW Primary Continue Bar */}
      {!withinActiveAttempt && activePage.optionalDrawer && (
        <OptionalModalityDrawer
          key={`${activePage.slug}-${activePage.optionalDrawer.drawerId}`}
          drawer={activePage.optionalDrawer}
          participantId={participantId}
          pageSlug={activePage.slug}
          practiceFeedbackMode={sessionData.practiceFeedbackMode}
          getPageViewId={() => activePageViewIdRef.current}
          onTelemetryEvent={sendTelemetryEvent}
          onVideoSnapshotUpdate={snap => {
            activeVideoSnapshotRef.current = snap
          }}
          activities={sessionData.pageActivities}
          tutorProgress={sessionData.tutorProgress}
          onTutorSubmitted={handleTutorAttemptSubmitted}
        />
      )}
    </div>
  )
}

function OptionalModalityDrawer({
  drawer,
  participantId,
  pageSlug,
  practiceFeedbackMode,
  getPageViewId,
  onTelemetryEvent,
  onVideoSnapshotUpdate,
  activities,
  tutorProgress,
  onTutorSubmitted,
}: {
  drawer: OptionalDrawerSpec
  participantId: string
  pageSlug: string
  practiceFeedbackMode: PracticeFeedbackMode
  getPageViewId: () => string | null
  onTelemetryEvent: (event: CourseTelemetryEvent, extras?: TelemetryExtras) => Promise<void>
  onVideoSnapshotUpdate: (snap: VideoProgressSnapshot) => void
  activities: Record<string, ClientSafeActivity>
  tutorProgress: Record<string, TutorItemProgress>
  onTutorSubmitted: (
    activityId: string,
    selectedChoiceIds: string[],
    result: TutorSubmissionResult
  ) => void
}) {
  const [expanded, setExpanded] = useState(false)

  function toggleDrawer() {
    setExpanded(prev => {
      const next = !prev
      void onTelemetryEvent(next ? 'optional_open' : 'optional_close', {
        metadata: { drawerId: drawer.drawerId, kind: drawer.kind },
      })
      return next
    })
  }

  return (
    <section
      id={`optional-drawer-${drawer.drawerId}`}
      className="rounded-2xl border border-slate-200 bg-slate-50/70 overflow-hidden"
    >
      <button
        id={`optional-drawer-toggle-${drawer.drawerId}`}
        type="button"
        aria-expanded={expanded}
        onClick={toggleDrawer}
        className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-100/70 transition-colors"
      >
        <div className="space-y-0.5">
          <p className="text-sm font-semibold text-slate-800">{drawer.toggleLabel}</p>
          {drawer.description ? (
            <p className="text-xs text-slate-500">{drawer.description}</p>
          ) : null}
        </div>
        <span className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700">
          {expanded ? 'Hide' : 'Open'}
          <span aria-hidden="true">{expanded ? '▴' : '▾'}</span>
        </span>
      </button>

      {expanded && (
        <div className="border-t border-slate-200 bg-white p-5 space-y-5">
          {drawer.blocks.map((block, idx) => (
            <CourseBlockRenderer
              key={`${drawer.drawerId}-block-${idx}`}
              block={block}
              participantId={participantId}
              pageSlug={pageSlug}
              practiceFeedbackMode={practiceFeedbackMode}
              getPageViewId={getPageViewId}
              onTelemetryEvent={onTelemetryEvent}
              onVideoSnapshotUpdate={onVideoSnapshotUpdate}
              activities={activities}
              tutorProgress={tutorProgress}
              onTutorSubmitted={onTutorSubmitted}
            />
          ))}
        </div>
      )}
    </section>
  )
}

function ConceptCardsSection({
  title,
  cards,
}: {
  title?: string
  cards: ConceptCardItem[]
}) {
  return (
    <section className="space-y-3.5">
      {title && (
        <h2 className="text-sm font-bold text-slate-900 tracking-tight">{title}</h2>
      )}
      <div className="grid sm:grid-cols-2 gap-3.5">
        {cards.map((card, idx) => (
          <article
            key={`${card.title}-${idx}`}
            className={`rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs flex flex-col justify-between gap-3 ${
              cards.length % 2 === 1 && idx === cards.length - 1 ? 'sm:col-span-2' : ''
            }`}
          >
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-md bg-blue-50 border border-blue-200 px-2 py-0.5 text-[11px] font-semibold text-blue-800">
                  {card.badge}
                </span>
                <h3 className="text-sm font-bold text-slate-950">{card.title}</h3>
              </div>
              <p className="text-xs sm:text-sm leading-6 text-slate-700">{card.body}</p>
            </div>
            {card.example && (
              <div className="rounded-lg bg-slate-50 border border-slate-200/80 px-3 py-2 text-xs leading-5 text-slate-600">
                <span className="font-semibold text-slate-800">Example: </span>
                {card.example}
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  )
}

function ComparisonGridSection({
  title,
  columns,
  rows,
}: {
  title?: string
  columns: string[]
  rows: ComparisonGridRow[]
}) {
  const maxCells = Math.max(0, ...rows.map(r => r.cells.length))
  const headerCells = columns.length === maxCells ? ['', ...columns] : columns

  return (
    <section className="space-y-2.5">
      {title && <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">{title}</h3>}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-2xs">
        <table className="w-full border-collapse text-left text-xs sm:text-sm">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              {headerCells.map((col, idx) => (
                <th
                  key={idx}
                  scope="col"
                  className="px-3.5 py-2.5 text-xs font-semibold text-slate-700 align-top"
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {rows.map((r, rIdx) => (
              <tr key={`${r.label}-${rIdx}`} className="hover:bg-slate-50/50">
                <th
                  scope="row"
                  className="px-3.5 py-3 font-semibold text-slate-900 bg-slate-50/40 whitespace-nowrap align-top"
                >
                  {r.label}
                </th>
                {r.cells.map((cell, cIdx) => (
                  <td key={cIdx} className="px-3.5 py-3 text-slate-700 leading-6 align-top">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function parseWebVttTranscript(vttRaw: string): string {
  const lines = vttRaw.replace(/\r\n/g, '\n').split('\n')
  const blocks: string[] = []
  let currentTime = ''
  let currentText: string[] = []

  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed === 'WEBVTT' || /^\d+$/.test(trimmed)) {
      if (!trimmed && currentText.length > 0) {
        blocks.push(`[${currentTime}] ${currentText.join(' ')}`)
        currentTime = ''
        currentText = []
      }
      continue
    }
    if (trimmed.includes('-->')) {
      const start = trimmed.split('-->')[0].trim().replace(/\.\d+$/, '')
      currentTime = start.startsWith('00:') ? start.slice(3) : start
      continue
    }
    currentText.push(trimmed)
  }
  if (currentText.length > 0) {
    blocks.push(`[${currentTime}] ${currentText.join(' ')}`)
  }
  return blocks.join('\n\n')
}

function InstrumentedVideoBlock({
  title,
  durationLabel,
  videoPath,
  vttPath,
  onTelemetryEvent,
  onSnapshotUpdate,
}: {
  title: string
  durationLabel: string
  videoPath: string
  vttPath: string
  onTelemetryEvent: (event: CourseTelemetryEvent, extras?: TelemetryExtras) => Promise<void>
  onSnapshotUpdate: (snap: VideoProgressSnapshot) => void
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const durationRef = useRef<number | null>(null)
  const watchMsRef = useRef<number>(0)
  const lastReportedWatchMsRef = useRef<number>(0)
  const lastTickWallMsRef = useRef<number | null>(null)
  const watchedSecondsSetRef = useRef<Set<number>>(new Set())
  const seekFromPosRef = useRef<number | null>(null)
  const [transcriptText, setTranscriptText] = useState<string>('')
  const [transcriptLoading, setTranscriptLoading] = useState(false)

  const loadTranscriptIfNeeded = useCallback(async () => {
    if (transcriptText || transcriptLoading) return
    setTranscriptLoading(true)
    try {
      const resolvedUrl = withBasePath(vttPath)
      if (resolvedUrl.startsWith('data:text/vtt;base64,')) {
        const b64 = resolvedUrl.slice('data:text/vtt;base64,'.length)
        const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0))
        const decoded = new TextDecoder('utf-8').decode(bytes)
        setTranscriptText(parseWebVttTranscript(decoded))
      } else {
        const res = await fetch(resolvedUrl)
        if (res.ok) {
          const raw = await res.text()
          setTranscriptText(parseWebVttTranscript(raw))
        }
      }
    } catch {
      // Non-fatal fallback
    } finally {
      setTranscriptLoading(false)
    }
  }, [transcriptLoading, transcriptText, vttPath])

  const buildSnapshot = useCallback((el: HTMLVideoElement | null): VideoProgressSnapshot => {
    const dur =
      el && Number.isFinite(el.duration) && el.duration > 0
        ? Math.round(el.duration * 100) / 100
        : durationRef.current
    if (dur != null) durationRef.current = dur
    const pos =
      el && Number.isFinite(el.currentTime) && el.currentTime >= 0
        ? Math.round(el.currentTime * 100) / 100
        : 0
    const snap: VideoProgressSnapshot = {
      videoDurationS: dur,
      videoWatchMs: Math.round(watchMsRef.current),
      watchedRanges: watchedSecondsSetToRanges(watchedSecondsSetRef.current),
      mediaPositionS: pos,
    }
    onSnapshotUpdate(snap)
    return snap
  }, [onSnapshotUpdate])

  const accumulateActivePlayback = useCallback((el: HTMLVideoElement) => {
    const now = Date.now()
    if (
      lastTickWallMsRef.current !== null &&
      !el.paused &&
      !el.seeking &&
      (typeof document === 'undefined' || document.visibilityState === 'visible')
    ) {
      const delta = now - lastTickWallMsRef.current
      if (delta > 0 && delta <= 2500) {
        watchMsRef.current += delta
      }
    }
    lastTickWallMsRef.current = !el.paused && !el.seeking ? now : null
    if (Number.isFinite(el.currentTime) && el.currentTime >= 0) {
      const maxSec =
        Number.isFinite(el.duration) && el.duration > 0
          ? Math.max(0, Math.ceil(el.duration) - 1)
          : 7200
      const sec = Math.min(maxSec, Math.max(0, Math.floor(el.currentTime)))
      watchedSecondsSetRef.current.add(sec)
    }
    return buildSnapshot(el)
  }, [buildSnapshot])

  return (
    <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-950">
      <div className="bg-slate-900 px-4 py-2.5 flex items-center justify-between text-xs text-slate-200">
        <span className="font-medium">{title}</span>
        <span className="text-slate-400">{durationLabel} · Narrated video with captions</span>
      </div>
      <video
        ref={videoRef}
        controls
        preload="metadata"
        onLoadedMetadata={e => {
          buildSnapshot(e.currentTarget)
        }}
        onPlay={e => {
          lastTickWallMsRef.current = Date.now()
          const snap = accumulateActivePlayback(e.currentTarget)
          void onTelemetryEvent('video_play', snap)
        }}
        onTimeUpdate={e => {
          const el = e.currentTarget
          if (el.paused || el.seeking) return
          const snap = accumulateActivePlayback(el)
          if (snap.videoWatchMs - lastReportedWatchMsRef.current >= 10000) {
            lastReportedWatchMsRef.current = snap.videoWatchMs
            void onTelemetryEvent('video_progress', snap)
          }
        }}
        onPause={e => {
          const el = e.currentTarget
          const snap = accumulateActivePlayback(el)
          lastTickWallMsRef.current = null
          if (!el.ended && !el.seeking) {
            lastReportedWatchMsRef.current = snap.videoWatchMs
            void onTelemetryEvent('video_pause', snap)
          }
        }}
        onSeeking={e => {
          const el = e.currentTarget
          if (seekFromPosRef.current === null && Number.isFinite(el.currentTime)) {
            seekFromPosRef.current = Math.round(el.currentTime * 100) / 100
          }
          lastTickWallMsRef.current = null
        }}
        onSeeked={e => {
          const el = e.currentTarget
          const fromPos = seekFromPosRef.current
          seekFromPosRef.current = null
          lastTickWallMsRef.current = !el.paused ? Date.now() : null
          const snap = buildSnapshot(el)
          void onTelemetryEvent('video_seek', {
            ...snap,
            metadata: fromPos != null ? { fromPositionS: fromPos } : null,
          })
        }}
        onEnded={e => {
          const el = e.currentTarget
          if (Number.isFinite(el.duration) && el.duration > 0) {
            const finalSec = Math.max(0, Math.ceil(el.duration) - 1)
            watchedSecondsSetRef.current.add(finalSec)
          }
          const snap = accumulateActivePlayback(el)
          lastTickWallMsRef.current = null
          lastReportedWatchMsRef.current = snap.videoWatchMs
          void onTelemetryEvent('video_ended', snap)
        }}
        className="w-full aspect-video bg-black"
        src={withBasePath(videoPath)}
      >
        <track
          kind="captions"
          srcLang="en"
          label="English"
          src={withBasePath(vttPath)}
          default
        />
      </video>
      <details
        data-inline-vtt="true"
        onToggle={e => {
          const isOpen = (e.currentTarget as HTMLDetailsElement).open
          if (isOpen) {
            void loadTranscriptIfNeeded()
          }
          void onTelemetryEvent('transcript_toggle', {
            metadata: { open: isOpen, vttPath },
          })
        }}
        className="bg-slate-900 border-t border-slate-800 px-4 py-2.5 text-xs text-slate-300"
      >
        <summary className="cursor-pointer font-medium text-blue-300 hover:text-blue-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded">
          Show accessible video transcript ({durationLabel})
        </summary>
        <div
          role="region"
          aria-label={`Transcript for ${title}`}
          className="mt-2.5 max-h-56 overflow-y-auto whitespace-pre-wrap rounded-lg bg-slate-950/80 p-3 font-sans text-xs leading-6 text-slate-200 border border-slate-800"
        >
          {transcriptLoading
            ? 'Loading caption transcript...'
            : transcriptText || 'Captions are enabled directly in the video player above.'}
        </div>
      </details>
    </div>
  )
}

function CourseBlockRenderer({
  block,
  participantId,
  pageSlug,
  practiceFeedbackMode,
  getPageViewId,
  onTelemetryEvent,
  onVideoSnapshotUpdate,
  activities,
  aiArenaState,
  onArenaStateChange,
  onProceedToPostQuiz,
  tutorProgress,
  onTutorSubmitted,
}: {
  block: PageBlock
  participantId: string
  pageSlug: string
  practiceFeedbackMode: PracticeFeedbackMode
  getPageViewId: () => string | null
  onTelemetryEvent: (event: CourseTelemetryEvent, extras?: TelemetryExtras) => Promise<void>
  onVideoSnapshotUpdate: (snap: VideoProgressSnapshot) => void
  activities: Record<string, ClientSafeActivity>
  aiArenaState?: AiArenaClientState | null
  onArenaStateChange?: (next: AiArenaClientState) => void
  onProceedToPostQuiz?: () => void
  tutorProgress: Record<string, TutorItemProgress>
  onTutorSubmitted: (
    activityId: string,
    selectedChoiceIds: string[],
    result: TutorSubmissionResult
  ) => void
}) {
  if (block.kind === 'section_heading') {
    return <h2 className="text-base font-bold text-slate-900 pt-2">{block.text}</h2>
  }

  if (block.kind === 'reference_panel') {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 sm:p-5 space-y-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          {block.title}
        </h3>
        <div
          className={`space-y-1.5 text-sm leading-6 text-slate-800 ${
            block.mono ? 'font-mono text-xs sm:text-[13px]' : ''
          }`}
        >
          {block.lines.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </div>
      </div>
    )
  }

  if (block.kind === 'paragraph') {
    return <p className="text-sm leading-7 text-slate-700">{block.text}</p>
  }

  if (block.kind === 'ordered_list') {
    return (
      <ol className="list-decimal pl-5 space-y-2.5 text-sm leading-7 text-slate-700">
        {block.items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ol>
    )
  }

  if (block.kind === 'callout') {
    return (
      <div className="rounded-xl bg-slate-50 border-l-4 border-blue-600 border-y border-r border-y-slate-200 border-r-slate-200 p-4 space-y-2">
        {block.paragraphs.map((p, i) => (
          <p key={i} className="text-sm leading-6 text-slate-800">
            {p}
          </p>
        ))}
      </div>
    )
  }

  if (block.kind === 'concept_cards') {
    return <ConceptCardsSection title={block.title} cards={block.cards} />
  }

  if (block.kind === 'comparison_grid') {
    return (
      <ComparisonGridSection
        title={block.title}
        columns={block.columns}
        rows={block.rows}
      />
    )
  }

  if (block.kind === 'video') {
    return (
      <InstrumentedVideoBlock
        title={block.title}
        durationLabel={block.durationLabel}
        videoPath={block.videoPath}
        vttPath={block.vttPath}
        onTelemetryEvent={onTelemetryEvent}
        onSnapshotUpdate={onVideoSnapshotUpdate}
      />
    )
  }

  if (block.kind === 'slides') {
    return <StackedSlideCardsSection deckTitle={block.deckTitle} slides={block.slides} />
  }

  if (block.kind === 'activity_carousel') {
    return (
      <ActivityCarouselSection
        key={block.carouselId}
        carouselId={block.carouselId}
        mode={block.mode}
        cards={block.cards}
        practiceFeedbackMode={practiceFeedbackMode}
        participantId={participantId}
        pageSlug={pageSlug}
        getPageViewId={getPageViewId}
        onTelemetryEvent={onTelemetryEvent}
        activities={activities}
        tutorProgress={tutorProgress}
        onTutorSubmitted={onTutorSubmitted}
      />
    )
  }

  if (block.kind === 'activity') {
    const act = activities[block.activityId]
    if (!act) return null
    const saved = tutorProgress[block.activityId]
    if (act.subtype === 'oli_ordering') {
      return (
        <OrderingActivityCard
          activity={act}
          participantId={participantId}
          pageSlug={pageSlug}
          getPageViewId={getPageViewId}
          onReorder={aid => void onTelemetryEvent('ordering_reorder', { activityId: aid })}
          savedProgress={saved}
          hideFeedback={false}
          onSubmitted={onTutorSubmitted}
        />
      )
    }
    if (act.subtype === 'oli_short_answer') {
      return (
        <ShortAnswerTutorCard
          activity={act}
          participantId={participantId}
          pageSlug={pageSlug}
          getPageViewId={getPageViewId}
          onPasteBlocked={() =>
            void onTelemetryEvent('paste_blocked', { activityId: act.activityId })
          }
          savedProgress={saved}
          hideFeedback={false}
          onSubmitted={onTutorSubmitted}
        />
      )
    }
    return (
      <MultipleChoiceTutorCard
        activity={act}
        participantId={participantId}
        pageSlug={pageSlug}
        getPageViewId={getPageViewId}
        savedProgress={saved}
        hideFeedback={false}
        onSubmitted={onTutorSubmitted}
      />
    )
  }

  if (block.kind === 'timed_ai_arena' && aiArenaState) {
    return (
      <TimedAiPracticeArena
        key={`${pageSlug}-${block.arenaId}`}
        participantId={participantId}
        pageSlug={pageSlug}
        scenarioIds={block.scenarioIds}
        arenaConfig={block.arenaConfig}
        activities={activities}
        initialArenaState={aiArenaState}
        getPageViewId={getPageViewId}
        onPasteBlocked={aid => void onTelemetryEvent('paste_blocked', { activityId: aid })}
        onArenaStateChange={next => onArenaStateChange?.(next)}
        onProceedToPostQuiz={() => onProceedToPostQuiz?.()}
      />
    )
  }

  return null
}

function ActivityCarouselSection({
  carouselId,
  mode,
  cards,
  practiceFeedbackMode,
  participantId,
  pageSlug,
  getPageViewId,
  onTelemetryEvent,
  activities,
  tutorProgress,
  onTutorSubmitted,
}: {
  carouselId: string
  mode: 'primary' | 'optional'
  cards: CarouselCardSpec[]
  practiceFeedbackMode: PracticeFeedbackMode
  participantId: string
  pageSlug: string
  getPageViewId: () => string | null
  onTelemetryEvent: (event: CourseTelemetryEvent, extras?: TelemetryExtras) => Promise<void>
  activities: Record<string, ClientSafeActivity>
  tutorProgress: Record<string, TutorItemProgress>
  onTutorSubmitted: (
    activityId: string,
    selectedChoiceIds: string[],
    result: TutorSubmissionResult
  ) => void
}) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [topicRevealedInEaf, setTopicRevealedInEaf] = useState(false)

  if (cards.length === 0) return null
  const safeIndex = Math.min(currentIndex, cards.length - 1)
  const activeCard = cards[safeIndex]
  const activeActivity = activities[activeCard.activityId]
  const saved = tutorProgress[activeCard.activityId]
  const allAnswered = cards.every(c => Boolean(tutorProgress[c.activityId]))
  const hideFeedback = practiceFeedbackMode === 'end_of_topic' && !topicRevealedInEaf

  const refPanels = activeCard.contextBlocks.filter(
    (b): b is Extract<CarouselContextBlock, { kind: 'reference_panel' }> =>
      b.kind === 'reference_panel'
  )
  const nonRefContext = activeCard.contextBlocks.filter(b => b.kind !== 'reference_panel')

  function goToCardIndex(nextIdx: number, trigger: 'pill' | 'prev' | 'next') {
    const clamped = Math.max(0, Math.min(cards.length - 1, nextIdx))
    if (clamped === safeIndex) return
    setCurrentIndex(clamped)
    void onTelemetryEvent('carousel_nav_click', {
      activityId: cards[clamped]?.activityId ?? null,
      metadata: { carouselId, fromIndex: safeIndex, toIndex: clamped, trigger },
    })
  }

  return (
    <div
      id={`carousel-${carouselId}`}
      className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 sm:p-6 space-y-5"
    >
      {/* Top Stepper Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3.5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
            {mode === 'optional' ? 'Optional Practice' : 'Guided Practice'} · Activity {safeIndex + 1} of {cards.length}
          </p>
          {activeCard.sectionHeading && (
            <h2 className="text-base font-bold text-slate-900 mt-0.5">
              {activeCard.sectionHeading}
            </h2>
          )}
        </div>

        {/* Step Pills (no attempt counters shown to learner) */}
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Practice questions">
          {cards.map((c, idx) => {
            const itemProg = tutorProgress[c.activityId]
            const isCurrent = idx === safeIndex
            const isDone = Boolean(itemProg?.isCorrect) || (practiceFeedbackMode === 'end_of_topic' && Boolean(itemProg))
            return (
              <button
                key={c.activityId}
                type="button"
                onClick={() => goToCardIndex(idx, 'pill')}
                aria-label={`Activity ${idx + 1}${isDone ? ' (completed)' : ''}`}
                aria-current={isCurrent ? 'step' : undefined}
                className={`w-7 h-7 rounded-lg text-xs font-semibold transition-colors border ${
                  isCurrent
                    ? 'bg-slate-900 text-white border-slate-900'
                    : isDone
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:border-emerald-400'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                }`}
              >
                {idx + 1}
              </button>
            )
          })}
        </div>
      </div>

      {/* Shared Context Paragraphs / Callouts / Worked-Example Tables for Current Card */}
      {nonRefContext.length > 0 && (
        <div className="space-y-3">
          {nonRefContext.map((cb, idx) => {
            if (cb.kind === 'paragraph') {
              return (
                <p key={idx} className="text-sm leading-6 text-slate-700">
                  {cb.text}
                </p>
              )
            }
            if (cb.kind === 'callout') {
              return (
                <div
                  key={idx}
                  className="rounded-xl bg-white border-l-4 border-blue-600 border-y border-r border-y-slate-200 border-r-slate-200 p-3.5 space-y-1.5"
                >
                  {cb.paragraphs.map((p, pIdx) => (
                    <p key={pIdx} className="text-xs sm:text-sm leading-6 text-slate-800">
                      {p}
                    </p>
                  ))}
                </div>
              )
            }
            if (cb.kind === 'comparison_grid') {
              return (
                <ComparisonGridSection
                  key={idx}
                  title={cb.title}
                  columns={cb.columns}
                  rows={cb.rows}
                />
              )
            }
            return null
          })}
        </div>
      )}

      {/* Side-by-Side / Compact Reference Panels (e.g. Topic 2 Model + Think-Aloud Record) */}
      {refPanels.length > 0 && (
        <div className={`grid gap-3 ${refPanels.length > 1 ? 'lg:grid-cols-2' : 'grid-cols-1'}`}>
          {refPanels.map((panel, pIdx) => (
            <div
              key={pIdx}
              className="rounded-xl border border-slate-200 bg-white p-3.5 max-h-56 overflow-y-auto space-y-1.5"
            >
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 sticky top-0 bg-white pb-1">
                {panel.title}
              </h3>
              <div
                className={`space-y-0.5 text-xs leading-5 text-slate-800 ${
                  panel.mono ? 'font-mono' : ''
                }`}
              >
                {panel.lines.map((line, lIdx) => (
                  <p key={lIdx}>{line}</p>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Active Single Activity Card */}
      {activeActivity && (
        activeActivity.subtype === 'oli_ordering' ? (
          <OrderingActivityCard
            key={activeActivity.activityId}
            activity={activeActivity}
            participantId={participantId}
            pageSlug={pageSlug}
            getPageViewId={getPageViewId}
            onReorder={aid => void onTelemetryEvent('ordering_reorder', { activityId: aid })}
            savedProgress={saved}
            hideFeedback={hideFeedback}
            onSubmitted={onTutorSubmitted}
          />
        ) : activeActivity.subtype === 'oli_short_answer' ? (
          <ShortAnswerTutorCard
            key={activeActivity.activityId}
            activity={activeActivity}
            participantId={participantId}
            pageSlug={pageSlug}
            getPageViewId={getPageViewId}
            onPasteBlocked={() =>
              void onTelemetryEvent('paste_blocked', { activityId: activeActivity.activityId })
            }
            savedProgress={saved}
            hideFeedback={hideFeedback}
            onSubmitted={onTutorSubmitted}
          />
        ) : (
          <MultipleChoiceTutorCard
            key={activeActivity.activityId}
            activity={activeActivity}
            participantId={participantId}
            pageSlug={pageSlug}
            getPageViewId={getPageViewId}
            savedProgress={saved}
            hideFeedback={hideFeedback}
            onSubmitted={onTutorSubmitted}
          />
        )
      )}

      {/* End-of-Topic Feedback Reveal Button (only active if practiceFeedbackMode === 'end_of_topic') */}
      {practiceFeedbackMode === 'end_of_topic' && !topicRevealedInEaf && (
        <div className="pt-1">
          <button
            type="button"
            disabled={!allAnswered}
            onClick={() => setTopicRevealedInEaf(true)}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl py-2.5 px-4 text-xs font-semibold transition-colors"
          >
            {allAnswered
              ? 'Show Topic Practice Feedback for All Questions'
              : 'Answer each question above to unlock end-of-topic feedback'}
          </button>
        </div>
      )}

      {/* Carousel Previous / Next Controls */}
      <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-200">
        <button
          id={`${carouselId}-prev-btn`}
          type="button"
          disabled={safeIndex === 0}
          onClick={() => goToCardIndex(safeIndex - 1, 'prev')}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors"
        >
          ← Previous Question
        </button>

        <span className="text-xs text-slate-500">
          {safeIndex + 1} / {cards.length}
        </span>

        {safeIndex < cards.length - 1 ? (
          <button
            id={`${carouselId}-next-btn`}
            type="button"
            onClick={() => goToCardIndex(safeIndex + 1, 'next')}
            className={`inline-flex items-center gap-1 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              saved
                ? 'bg-slate-900 hover:bg-slate-800 text-white'
                : 'border border-slate-300 bg-white hover:bg-slate-50 text-slate-700'
            }`}
          >
            Next Question →
          </button>
        ) : (
          <span className="text-xs font-medium text-emerald-700">
            Last question in topic
          </span>
        )}
      </div>
    </div>
  )
}

function StackedSlideCardsSection({
  deckTitle,
  slides,
}: {
  deckTitle: string
  slides: SlideCard[]
}) {
  const [showTextTranscript, setShowTextTranscript] = useState(false)

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900">{deckTitle}</h3>
        <button
          type="button"
          onClick={() => setShowTextTranscript(v => !v)}
          className="text-xs text-blue-700 hover:underline font-medium"
        >
          {showTextTranscript ? 'Hide slide text transcript' : 'Show accessible slide text'}
        </button>
      </div>
      <div className="space-y-5">
        {slides.map(slide => (
          <figure
            key={slide.slideNumber}
            className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-2xs"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={withBasePath(slide.imagePath)}
              alt={slide.accessibleText}
              loading="lazy"
              className="w-full h-auto block"
            />
            {showTextTranscript && (
              <figcaption className="p-3.5 bg-slate-50 border-t border-slate-200 text-xs leading-6 text-slate-700">
                {slide.accessibleText}
              </figcaption>
            )}
          </figure>
        ))}
      </div>
    </section>
  )
}

function MultipleChoiceTutorCard({
  activity,
  participantId,
  pageSlug,
  getPageViewId,
  savedProgress,
  hideFeedback,
  onSubmitted,
}: {
  activity: ClientSafeActivity
  participantId: string
  pageSlug: string
  getPageViewId: () => string | null
  savedProgress?: TutorItemProgress
  hideFeedback: boolean
  onSubmitted: (
    activityId: string,
    selectedChoiceIds: string[],
    result: TutorSubmissionResult
  ) => void
}) {
  const [selectedId, setSelectedId] = useState<string>(
    savedProgress?.lastSelectedChoiceIds?.[0] ?? ''
  )
  const [submitting, setSubmitting] = useState(false)
  const [localError, setLocalError] = useState('')
  const [zoomedChoice, setZoomedChoice] = useState<{
    letter: string
    text: string
    imagePath: string
    imageAlt: string
  } | null>(null)

  const hasVisualChoices = activity.choices.some(c => Boolean(c.imagePath))
  const matchesLastSubmitted =
    Boolean(savedProgress) && savedProgress?.lastSelectedChoiceIds?.[0] === selectedId

  useEffect(() => {
    if (!zoomedChoice) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomedChoice(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [zoomedChoice])

  async function submitOptionImmediately(choiceId: string) {
    if (submitting) return
    setSelectedId(choiceId)
    setLocalError('')
    if (Boolean(savedProgress) && savedProgress?.lastSelectedChoiceIds?.[0] === choiceId) {
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch(withBasePath('/api/course-interaction'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          participantId,
          action: 'tutor_attempt',
          pageSlug,
          pageViewId: getPageViewId(),
          activityId: activity.activityId,
          selectedChoiceIds: [choiceId],
        }),
      })
      const data = (await res.json()) as TutorSubmissionResult & { error?: string }
      if (!res.ok) throw new Error(data.error || 'Could not evaluate answer.')
      onSubmitted(activity.activityId, [choiceId], data)
    } catch (e) {
      setLocalError((e as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 shadow-2xs">
      <p className="text-sm font-medium leading-6 text-slate-900 whitespace-pre-wrap">
        {activity.stem}
      </p>

      {hasVisualChoices ? (
        <div className="grid md:grid-cols-3 gap-3.5">
          {activity.choices.map((choice, idx) => {
            const letter = String.fromCharCode(65 + idx)
            const checked = selectedId === choice.id
            const evaluatedChecked = checked && matchesLastSubmitted && !hideFeedback
            return (
              <div
                key={choice.id}
                className={`rounded-xl border p-3 flex flex-col justify-between gap-2.5 transition-colors ${
                  evaluatedChecked
                    ? savedProgress?.isCorrect
                      ? 'border-emerald-500 bg-emerald-50/40 ring-1 ring-emerald-500'
                      : 'border-amber-500 bg-amber-50/40 ring-1 ring-amber-500'
                    : checked
                      ? 'border-blue-500 bg-blue-50/40 ring-1 ring-blue-500'
                      : 'border-slate-200 hover:border-slate-300 bg-slate-50/30'
                } ${submitting ? 'opacity-75 pointer-events-none' : ''}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-2 cursor-pointer text-xs sm:text-sm font-semibold text-slate-900">
                    <input
                      type="radio"
                      name={`mcq-${activity.activityId}`}
                      value={choice.id}
                      checked={checked}
                      disabled={submitting}
                      onChange={() => void submitOptionImmediately(choice.id)}
                    />
                    <span>
                      {letter}. {choice.text}
                    </span>
                  </label>
                  {choice.imagePath && (
                    <button
                      type="button"
                      onClick={() =>
                        setZoomedChoice({
                          letter,
                          text: choice.text,
                          imagePath: choice.imagePath!,
                          imageAlt: choice.imageAlt ?? choice.text,
                        })
                      }
                      className="rounded-md border border-slate-200 bg-white hover:bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                    >
                      Inspect
                    </button>
                  )}
                </div>

                {choice.imagePath && (
                  <button
                    type="button"
                    onClick={() => void submitOptionImmediately(choice.id)}
                    disabled={submitting}
                    className="w-full rounded-lg border border-slate-200 bg-white overflow-hidden cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={withBasePath(choice.imagePath)}
                      alt={choice.imageAlt ?? choice.text}
                      className="w-full h-auto block"
                    />
                  </button>
                )}
              </div>
            )
          })}
        </div>
      ) : (
        <div className="space-y-2.5">
          {activity.choices.map((choice, idx) => {
            const letter = String.fromCharCode(65 + idx)
            const checked = selectedId === choice.id
            const evaluatedChecked = checked && matchesLastSubmitted && !hideFeedback
            return (
              <label
                key={choice.id}
                className={`flex items-start gap-3 rounded-xl border p-3.5 cursor-pointer text-sm transition-colors ${
                  evaluatedChecked
                    ? savedProgress?.isCorrect
                      ? 'border-emerald-500 bg-emerald-50/40 text-slate-950'
                      : 'border-amber-500 bg-amber-50/40 text-slate-950'
                    : checked
                      ? 'border-blue-500 bg-blue-50/40 text-slate-900'
                      : 'border-slate-200 hover:border-slate-300 text-slate-700'
                } ${submitting ? 'opacity-75 pointer-events-none' : ''}`}
              >
                <input
                  type="radio"
                  name={`mcq-${activity.activityId}`}
                  value={choice.id}
                  checked={checked}
                  disabled={submitting}
                  onChange={() => void submitOptionImmediately(choice.id)}
                  className="mt-1"
                />
                <span>
                  <strong className="font-semibold mr-1.5">{letter}.</strong>
                  {choice.text}
                </span>
              </label>
            )
          })}
        </div>
      )}

      {zoomedChoice && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Enlarged preview of ${zoomedChoice.letter}. ${zoomedChoice.text}`}
          onClick={() => setZoomedChoice(null)}
          className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="max-w-2xl w-full rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-3 shadow-xl"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-bold text-slate-950">
                {zoomedChoice.letter}. {zoomedChoice.text} — High-Resolution Design Inspection
              </p>
              <button
                type="button"
                onClick={() => setZoomedChoice(null)}
                className="rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-800"
              >
                Close (Esc)
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={withBasePath(zoomedChoice.imagePath)}
              alt={zoomedChoice.imageAlt}
              className="w-full h-auto rounded-xl border border-slate-200 bg-white block"
            />
          </div>
        </div>
      )}

      {submitting && (
        <p className="text-xs text-slate-500">Checking your selection...</p>
      )}

      {localError && <p className="text-xs text-red-600">{localError}</p>}

      {!hideFeedback && matchesLastSubmitted && savedProgress?.feedbackShownText && (
        <div
          role="status"
          className={`rounded-xl p-3.5 text-xs leading-6 border whitespace-pre-wrap ${
            savedProgress.isCorrect
              ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
              : 'bg-amber-50 border-amber-200 text-amber-950'
          }`}
        >
          {savedProgress.feedbackShownText}
        </div>
      )}
    </div>
  )
}

function ShortAnswerTutorCard({
  activity,
  participantId,
  pageSlug,
  getPageViewId,
  onPasteBlocked,
  savedProgress,
  hideFeedback,
  onSubmitted,
}: {
  activity: ClientSafeActivity
  participantId: string
  pageSlug: string
  getPageViewId: () => string | null
  onPasteBlocked?: () => void
  savedProgress?: TutorItemProgress
  hideFeedback: boolean
  onSubmitted: (
    activityId: string,
    selectedChoiceIds: string[],
    result: TutorSubmissionResult
  ) => void
}) {
  const [responseText, setResponseText] = useState<string>(
    savedProgress?.lastLearnerInputText ?? ''
  )
  const [submitting, setSubmitting] = useState(false)
  const [localError, setLocalError] = useState('')
  const compositionMetaRef = useRef<CompositionProvenanceMeta | null>(null)

  const evalMode: OpenEndedEvaluationMode =
    activity.evaluationMode ?? (activity.tutorFlag === 'test' ? 'ai_rubric' : 'submit_and_compare')
  const minChars = activity.minChars ?? 15
  const maxChars = activity.maxChars ?? 1500
  const trimmedLen = responseText.trim().length
  const inputId = `short-answer-${activity.activityId}`
  const helperId = `${inputId}-helper`

  async function handleSubmitResponse() {
    const trimmed = responseText.trim()
    if (trimmed.length < minChars) {
      setLocalError(
        `Please write at least ${minChars} characters in your own words before submitting (${trimmed.length}/${minChars}).`
      )
      return
    }
    setSubmitting(true)
    setLocalError('')
    try {
      const res = await fetch(withBasePath('/api/course-interaction'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          participantId,
          action: 'tutor_attempt',
          pageSlug,
          pageViewId: getPageViewId(),
          activityId: activity.activityId,
          selectedChoiceIds: [],
          learnerResponseText: trimmed,
          compositionMeta: compositionMetaRef.current,
        }),
      })
      const data = (await res.json()) as TutorSubmissionResult & { error?: string }
      if (!res.ok) throw new Error(data.error || 'Could not evaluate open-ended response.')
      onSubmitted(activity.activityId, [], {
        ...data,
        learnerResponseText: trimmed,
      })
    } catch (e) {
      setLocalError((e as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-700 bg-blue-50 border border-blue-200 rounded-full px-2.5 py-0.5">
          {evalMode === 'ai_rubric' ? 'Open-Ended · AI Rubric Feedback' : 'Open-Ended · Submit & Compare'}
        </span>
        {savedProgress && !hideFeedback && evalMode === 'ai_rubric' && savedProgress.maxScore != null && (
          <span className="text-xs font-semibold text-slate-600">
            Score: {savedProgress.score ?? 0} / {savedProgress.maxScore}
          </span>
        )}
      </div>

      <label
        htmlFor={inputId}
        className="block text-sm font-medium leading-6 text-slate-900 whitespace-pre-wrap"
      >
        {activity.stem}
      </label>

      <ProtectedResponseTextarea
        id={inputId}
        value={responseText}
        onChange={val => {
          setResponseText(val)
          if (localError) setLocalError('')
        }}
        onPasteBlocked={onPasteBlocked}
        onCompositionMetaChange={meta => {
          compositionMetaRef.current = meta
        }}
        rows={4}
        disabled={submitting}
        maxLength={maxChars}
        ariaDescribedBy={helperId}
        placeholder={activity.inputPlaceholder ?? 'Type your explanation in your own words...'}
      />

      <div id={helperId} className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span>
          Minimum {minChars} characters · Type directly in your own words
        </span>
        <span>
          {trimmedLen} / {maxChars} chars
        </span>
      </div>

      {localError && (
        <p role="alert" className="text-xs text-red-600">
          {localError}
        </p>
      )}

      <div>
        <button
          type="button"
          onClick={() => void handleSubmitResponse()}
          disabled={submitting}
          className="bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-lg px-4 py-2 text-xs font-semibold transition-colors"
        >
          {submitting
            ? evalMode === 'ai_rubric'
              ? 'Evaluating response...'
              : 'Saving response...'
            : evalMode === 'ai_rubric'
              ? 'Submit for Feedback'
              : 'Submit & Compare'}
        </button>
      </div>

      {!hideFeedback && savedProgress && (
        <div role="status" className="space-y-3 pt-1">
          {savedProgress.feedbackShownText && (
            <div
              className={`rounded-xl p-3.5 text-xs leading-6 border whitespace-pre-wrap ${
                evalMode === 'submit_and_compare'
                  ? 'bg-blue-50/80 border-blue-200 text-slate-900'
                  : savedProgress.isCorrect
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                    : 'bg-amber-50 border-amber-200 text-amber-950'
              }`}
            >
              {savedProgress.feedbackShownText}
            </div>
          )}

          {savedProgress.selfCheckPoints && savedProgress.selfCheckPoints.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                Key Points to Check in Your Reasoning
              </p>
              <ul className="list-disc pl-4 space-y-1 text-xs leading-5 text-slate-800">
                {savedProgress.selfCheckPoints.map((pt, idx) => (
                  <li key={idx}>{pt}</li>
                ))}
              </ul>
            </div>
          )}

          {savedProgress.modelAnswer && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
                Expert Model Response
              </p>
              <p className="text-xs leading-6 text-slate-900 whitespace-pre-wrap">
                {savedProgress.modelAnswer}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function OrderingActivityCard({
  activity,
  participantId,
  pageSlug,
  getPageViewId,
  onReorder,
  savedProgress,
  hideFeedback,
  onSubmitted,
}: {
  activity: ClientSafeActivity
  participantId: string
  pageSlug: string
  getPageViewId: () => string | null
  onReorder?: (activityId: string) => void
  savedProgress?: TutorItemProgress
  hideFeedback: boolean
  onSubmitted: (
    activityId: string,
    selectedChoiceIds: string[],
    result: TutorSubmissionResult
  ) => void
}) {
  const initialIds = useMemo(() => {
    if (
      savedProgress?.lastSelectedChoiceIds &&
      savedProgress.lastSelectedChoiceIds.length === activity.choices.length
    ) {
      return savedProgress.lastSelectedChoiceIds
    }
    return activity.choices.map(c => c.id)
  }, [activity.choices, savedProgress])

  const [orderedIds, setOrderedIds] = useState<string[]>(initialIds)
  const [draggedId, setDraggedId] = useState<string | null>(null)
  const [keyboardGrabbedId, setKeyboardGrabbedId] = useState<string | null>(null)
  const [liveAnnouncement, setLiveAnnouncement] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [localError, setLocalError] = useState('')
  const rowRefs = useRef<Record<string, HTMLLIElement | null>>({})

  const choiceById = useMemo(
    () => new Map(activity.choices.map(c => [c.id, c.text])),
    [activity.choices]
  )

  const matchesLastSubmitted =
    Boolean(savedProgress) &&
    savedProgress?.lastSelectedChoiceIds?.length === orderedIds.length &&
    savedProgress.lastSelectedChoiceIds.every((id, idx) => id === orderedIds[idx])

  const moveItemToIndex = useCallback((itemId: string, targetIndex: number) => {
    setOrderedIds(prev => {
      const fromIndex = prev.indexOf(itemId)
      if (fromIndex === -1 || fromIndex === targetIndex) return prev
      if (targetIndex < 0 || targetIndex >= prev.length) return prev
      const next = [...prev]
      const [moved] = next.splice(fromIndex, 1)
      next.splice(targetIndex, 0, moved)
      return next
    })
  }, [])

  function handleRowPointerDown(e: React.PointerEvent<HTMLLIElement>, itemId: string) {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    e.preventDefault()
    e.currentTarget.focus()
    setKeyboardGrabbedId(null)
    setDraggedId(itemId)
    let didMove = false

    const onMove = (ev: PointerEvent) => {
      const el = document.elementFromPoint(ev.clientX, ev.clientY)
      const targetLi = el?.closest('[data-order-id]') as HTMLElement | null
      const targetId = targetLi?.dataset.orderId
      if (!targetId || targetId === itemId) return
      setOrderedIds(prev => {
        const fromIdx = prev.indexOf(itemId)
        const toIdx = prev.indexOf(targetId)
        if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return prev
        didMove = true
        const copy = [...prev]
        const [moved] = copy.splice(fromIdx, 1)
        copy.splice(toIdx, 0, moved)
        return copy
      })
    }

    const onUp = () => {
      setDraggedId(null)
      if (didMove) {
        onReorder?.(activity.activityId)
      }
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
  }

  function handleCardKeyDown(e: React.KeyboardEvent<HTMLLIElement>, id: string, index: number) {
    const label = choiceById.get(id) ?? 'Step'
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      if (keyboardGrabbedId === id) {
        setKeyboardGrabbedId(null)
        setLiveAnnouncement(`Dropped "${label}" at position ${index + 1} of ${orderedIds.length}.`)
      } else {
        setKeyboardGrabbedId(id)
        setLiveAnnouncement(
          `Picked up "${label}" at position ${index + 1}. Use Up and Down arrow keys to move, then Space to drop.`
        )
      }
      return
    }
    if (keyboardGrabbedId === id) {
      if (e.key === 'ArrowUp' && index > 0) {
        e.preventDefault()
        const nextIdx = index - 1
        moveItemToIndex(id, nextIdx)
        onReorder?.(activity.activityId)
        setLiveAnnouncement(`Moved "${label}" to position ${nextIdx + 1} of ${orderedIds.length}.`)
        window.requestAnimationFrame(() => rowRefs.current[id]?.focus())
      } else if (e.key === 'ArrowDown' && index < orderedIds.length - 1) {
        e.preventDefault()
        const nextIdx = index + 1
        moveItemToIndex(id, nextIdx)
        onReorder?.(activity.activityId)
        setLiveAnnouncement(`Moved "${label}" to position ${nextIdx + 1} of ${orderedIds.length}.`)
        window.requestAnimationFrame(() => rowRefs.current[id]?.focus())
      } else if (e.key === 'Escape') {
        e.preventDefault()
        setKeyboardGrabbedId(null)
        setLiveAnnouncement(`Cancelled moving "${label}".`)
      }
    }
  }

  async function handleCheckSequence() {
    setSubmitting(true)
    setLocalError('')
    try {
      const res = await fetch(withBasePath('/api/course-interaction'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          participantId,
          action: 'tutor_attempt',
          pageSlug,
          pageViewId: getPageViewId(),
          activityId: activity.activityId,
          selectedChoiceIds: orderedIds,
        }),
      })
      const data = (await res.json()) as TutorSubmissionResult & { error?: string }
      if (!res.ok) throw new Error(data.error || 'Could not check sequence.')
      onSubmitted(activity.activityId, orderedIds, data)
    } catch (e) {
      setLocalError((e as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 shadow-2xs">
      <p className="text-sm font-medium leading-6 text-slate-900 whitespace-pre-wrap">
        {activity.stem}
      </p>

      <div className="sr-only" aria-live="polite">
        {liveAnnouncement}
      </div>

      <ol className="space-y-2" aria-label="Draggable subgoal sequence">
        {orderedIds.map((cid, index) => {
          const isActive = draggedId === cid || keyboardGrabbedId === cid
          return (
            <li
              key={cid}
              ref={el => {
                rowRefs.current[cid] = el
              }}
              data-order-id={cid}
              tabIndex={0}
              aria-roledescription="Draggable step card"
              aria-label={`Position ${index + 1}: ${choiceById.get(cid) ?? ''}`}
              onPointerDown={e => handleRowPointerDown(e, cid)}
              onKeyDown={e => handleCardKeyDown(e, cid, index)}
              className={`group flex items-center gap-3 rounded-xl border px-3.5 py-3 text-sm select-none touch-none cursor-grab active:cursor-grabbing focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all ${
                isActive
                  ? 'border-blue-500 bg-blue-50/70 shadow-sm ring-2 ring-blue-500/20 text-slate-950'
                  : 'border-slate-200 bg-slate-50/60 hover:bg-white hover:border-slate-300 text-slate-800'
              }`}
            >
              <span
                aria-hidden="true"
                className="shrink-0 text-slate-400 group-hover:text-slate-600 px-0.5"
                title="Drag anywhere to reorder"
              >
                <svg width="14" height="18" viewBox="0 0 14 18" fill="currentColor">
                  <circle cx="4" cy="4" r="1.5" />
                  <circle cx="10" cy="4" r="1.5" />
                  <circle cx="4" cy="9" r="1.5" />
                  <circle cx="10" cy="9" r="1.5" />
                  <circle cx="4" cy="14" r="1.5" />
                  <circle cx="10" cy="14" r="1.5" />
                </svg>
              </span>
              <span className="w-6 h-6 shrink-0 rounded-full bg-white border border-slate-200 text-slate-600 text-xs font-bold flex items-center justify-center">
                {index + 1}
              </span>
              <span className="flex-1 leading-5">{choiceById.get(cid)}</span>
            </li>
          )
        })}
      </ol>

      {localError && <p className="text-xs text-red-600">{localError}</p>}

      <div>
        <button
          type="button"
          onClick={() => void handleCheckSequence()}
          disabled={submitting}
          className="bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-lg px-4 py-2 text-xs font-semibold transition-colors"
        >
          {submitting ? 'Checking sequence...' : 'Check Sequence'}
        </button>
      </div>

      {!hideFeedback && matchesLastSubmitted && savedProgress?.feedbackShownText && (
        <div
          role="status"
          className={`rounded-xl p-3.5 text-xs leading-6 border ${
            savedProgress.isCorrect
              ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
              : 'bg-amber-50 border-amber-200 text-amber-950'
          }`}
        >
          {savedProgress.feedbackShownText}
        </div>
      )}
    </div>
  )
}

function isAssessmentItemAnswered(q: ClientSafeActivity, rawValue: string | undefined): boolean {
  if (q.subtype === 'oli_short_answer') {
    const minChars = q.minChars ?? 15
    return (rawValue ?? '').trim().length >= minChars
  }
  return Boolean(rawValue)
}

function PreTestSection({
  participantId,
  preTestAttempt,
  locked = false,
  getPageViewId,
  onTelemetryEvent,
  onActiveStateChange,
  onPreTestUpdated,
  onAdvanceAfterSubmit,
}: {
  participantId: string
  preTestAttempt: PreTestClientView | null
  locked?: boolean
  getPageViewId: () => string | null
  onTelemetryEvent: (event: CourseTelemetryEvent, extras?: TelemetryExtras) => Promise<void>
  onActiveStateChange: (active: boolean) => void
  onPreTestUpdated: (updated: PreTestClientView) => void
  onAdvanceAfterSubmit: () => void
}) {
  const [activelyTaking, setActivelyTaking] = useState(false)
  const [pledgeChecked, setPledgeChecked] = useState(false)
  const [localAnswers, setLocalAnswers] = useState<Record<string, string>>(
    preTestAttempt?.status === 'in_progress' ? preTestAttempt.draftAnswers : {}
  )
  const [busy, setBusy] = useState(false)
  const [preError, setPreError] = useState('')
  const compositionMetaByActivityRef = useRef<Record<string, CompositionProvenanceMeta>>({})
  const draftTimersRef = useRef<Record<string, number>>({})
  const { resume, record, flush } = useQuizAnswerRecorder(participantId, setPreError)

  useEffect(() => {
    const isActive = activelyTaking && preTestAttempt?.status === 'in_progress' && !locked
    onActiveStateChange(Boolean(isActive))
    return () => onActiveStateChange(false)
  }, [activelyTaking, locked, onActiveStateChange, preTestAttempt?.status])

  useEffect(() => {
    const timers = draftTimersRef.current
    return () => {
      if (typeof window !== 'undefined') {
        for (const tId of Object.values(timers)) window.clearTimeout(tId)
      }
    }
  }, [])

  async function handleStartOrResume() {
    setBusy(true)
    setPreError('')
    try {
      const res = await fetch(withBasePath('/api/course-interaction'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          participantId,
          action: 'quiz_start',
          phase: 'pre_test',
          pageViewId: getPageViewId(),
        }),
      })
      const data = (await res.json()) as { error?: string; serverTime: number; preTest: PreTestClientView }
      if (!res.ok) throw new Error(data.error || 'Could not start Pre-Test.')
      onPreTestUpdated(data.preTest)
      setLocalAnswers(resume(data.serverTime, data.preTest.id, data.preTest.draftAnswers ?? {}))
      if (data.preTest.status === 'in_progress') {
        setActivelyTaking(true)
      }
    } catch (e) {
      setPreError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  function selectOption(attempt: PreTestClientView, activityId: string, choiceId: string) {
    setLocalAnswers(prev => ({ ...prev, [activityId]: choiceId }))
    setPreError('')
    record(attempt.id, getPageViewId(), activityId, choiceId)
  }

  function updateShortAnswer(attempt: PreTestClientView, activityId: string, textValue: string) {
    setLocalAnswers(prev => ({ ...prev, [activityId]: textValue }))
    if (preError) setPreError('')
    if (typeof window !== 'undefined') {
      if (draftTimersRef.current[activityId] != null) {
        window.clearTimeout(draftTimersRef.current[activityId])
      }
      draftTimersRef.current[activityId] = window.setTimeout(() => {
        delete draftTimersRef.current[activityId]
        record(attempt.id, getPageViewId(), activityId, textValue)
      }, 600)
    }
  }

  function flushDebouncedDrafts(attemptId: string) {
    if (typeof window === 'undefined') return
    for (const [aid, timerId] of Object.entries(draftTimersRef.current)) {
      window.clearTimeout(timerId)
      delete draftTimersRef.current[aid]
      record(attemptId, getPageViewId(), aid, localAnswers[aid] ?? '')
    }
  }

  async function handleSubmit(attempt: PreTestClientView) {
    const incomplete = attempt.questions.filter(
      q => !isAssessmentItemAnswered(q, localAnswers[q.activityId])
    )
    if (incomplete.length > 0) {
      const firstShort = incomplete.find(q => q.subtype === 'oli_short_answer')
      if (firstShort) {
        const minChars = firstShort.minChars ?? 15
        setPreError(
          `Please answer all ${attempt.questions.length} questions before submitting (${incomplete.length} remaining; open-ended responses require at least ${minChars} characters).`
        )
      } else {
        setPreError(
          `Please answer all ${attempt.questions.length} questions before submitting (${incomplete.length} remaining).`
        )
      }
      return
    }
    setBusy(true)
    setPreError('')
    try {
      flushDebouncedDrafts(attempt.id)
      await flush()
      const res = await fetch(withBasePath('/api/course-interaction'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          participantId,
          action: 'quiz_submit',
          requireSavedAnswers: true,
          quizAttemptId: attempt.id,
          pageViewId: getPageViewId(),
          answers: localAnswers,
          compositionMetaByActivity: compositionMetaByActivityRef.current,
        }),
      })
      const data = (await res.json()) as { error?: string; preTest: PreTestClientView }
      if (!res.ok) throw new Error(data.error || 'Could not submit Pre-Test.')
      setActivelyTaking(false)
      onPreTestUpdated(data.preTest)
      onAdvanceAfterSubmit()
    } catch (e) {
      setPreError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  if (preTestAttempt?.status === 'evaluated' || locked) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 space-y-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
          Pre-Test Completed · 1 of 1 Attempt Used
        </p>
        <p className="text-sm text-slate-800 leading-6">
          Your single baseline Pre-Test attempt is complete. Continue to the course lessons.
        </p>
        <button
          type="button"
          onClick={onAdvanceAfterSubmit}
          className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl py-2.5 px-5 text-sm font-semibold transition-colors"
        >
          Continue to Course Lessons →
        </button>
      </div>
    )
  }

  // Reopened tab with an in-progress Pre-Test
  if (preTestAttempt?.status === 'in_progress' && !activelyTaking) {
    const savedCount = Object.keys(preTestAttempt.draftAnswers ?? {}).length
    return (
      <div
        id="pretest-resume-card"
        className="rounded-2xl border border-blue-200 bg-blue-50/60 p-6 space-y-4"
      >
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
            Unfinished Pre-Test
          </p>
          <h2 className="text-lg font-bold text-slate-900">
            Resume your Pre-Test where you left off
          </h2>
          <p className="text-sm text-slate-700">
            {savedCount} of {preTestAttempt.questions.length} questions saved so far.
          </p>
        </div>
        <button
          id="resume-pretest-btn"
          type="button"
          disabled={busy}
          onClick={() => void handleStartOrResume()}
          className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl py-3 px-6 text-sm font-semibold transition-colors"
        >
          Resume Where You Left Off →
        </button>
      </div>
    )
  }

  // Initial Pre-Test Intro Card before starting
  if (!preTestAttempt) {
    return (
      <div
        id="pretest-intro-card"
        className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5 shadow-2xs"
      >
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
            Baseline Check · 10 Questions
          </p>
          <h2 className="text-lg font-bold text-slate-950">
            Before starting the lessons, answer 10 short baseline questions
          </h2>
        </div>

        <ul className="list-disc pl-5 space-y-2 text-sm leading-6 text-slate-700">
          <li>
            No prior background is expected, so simply respond based on what makes the most sense to you right now.
          </li>
          <li>
            Scores and answer explanations are withheld on this baseline Pre-Test. As soon as you submit, you will advance directly into the course.
          </li>
        </ul>

        <label
          htmlFor="pretest-own-reasoning-pledge"
          className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 cursor-pointer text-xs sm:text-sm text-slate-800"
        >
          <input
            id="pretest-own-reasoning-pledge"
            type="checkbox"
            checked={pledgeChecked}
            onChange={e => setPledgeChecked(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          <span>
            I will complete this baseline check using my own reasoning without external AI tools or outside assistance.
          </span>
        </label>

        {preError && (
          <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
            {preError}
          </p>
        )}

        <button
          id="start-pretest-btn"
          type="button"
          disabled={busy || !pledgeChecked}
          onClick={() => void handleStartOrResume()}
          className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl py-3 px-6 text-sm font-semibold transition-colors"
        >
          {busy ? 'Starting Pre-Test...' : 'Start Pre-Test →'}
        </button>
      </div>
    )
  }

  // Actively answering Pre-Test (locked distraction-free view)
  const answeredCount = preTestAttempt.questions.filter(q =>
    isAssessmentItemAnswered(q, localAnswers[q.activityId])
  ).length

  return (
    <div id="pretest-active-form" className="space-y-5">
      {preTestAttempt.questions.map((q, qIdx) => {
        const currentVal = localAnswers[q.activityId] ?? ''
        const inputId = `pretest-${preTestAttempt.id}-${q.activityId}`
        return (
          <div
            key={q.activityId}
            className="rounded-xl border border-slate-200 bg-white p-5 space-y-3.5 shadow-2xs"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Question {qIdx + 1} of {preTestAttempt.questions.length}
            </p>
            {q.subtype === 'oli_short_answer' ? (
              <div className="space-y-2.5">
                <label
                  htmlFor={inputId}
                  className="block text-sm font-medium leading-6 text-slate-900 whitespace-pre-wrap"
                >
                  {q.stem}
                </label>
                <ProtectedResponseTextarea
                  id={inputId}
                  value={currentVal}
                  onChange={val => updateShortAnswer(preTestAttempt, q.activityId, val)}
                  onPasteBlocked={() =>
                    void onTelemetryEvent('paste_blocked', {
                      activityId: q.activityId,
                      quizAttemptId: preTestAttempt.id,
                    })
                  }
                  onCompositionMetaChange={meta => {
                    compositionMetaByActivityRef.current[q.activityId] = meta
                  }}
                  rows={(q.maxChars ?? 1500) <= 400 ? 2 : 4}
                  disabled={busy}
                  maxLength={q.maxChars ?? 1500}
                  placeholder={q.inputPlaceholder ?? 'Type your answer directly in your own words...'}
                />
                <p className="text-xs text-slate-500">
                  Minimum {q.minChars ?? 15} characters ({currentVal.trim().length} typed)
                </p>
              </div>
            ) : (
              <>
                <p className="text-sm font-medium leading-6 text-slate-900 whitespace-pre-wrap">
                  {q.stem}
                </p>
                <div className="space-y-2">
                  {q.choices.map((choice, cIdx) => {
                    const letter = String.fromCharCode(65 + cIdx)
                    const checked = currentVal === choice.id
                    return (
                      <label
                        key={choice.id}
                        className={`flex items-start gap-3 rounded-xl border p-3.5 cursor-pointer text-sm transition-colors ${
                          checked
                            ? 'border-blue-500 bg-blue-50/50 text-slate-900'
                            : 'border-slate-200 hover:border-slate-300 text-slate-700'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`pretest-${preTestAttempt.id}-${q.activityId}`}
                          value={choice.id}
                          checked={checked}
                          disabled={busy}
                          onChange={() => selectOption(preTestAttempt, q.activityId, choice.id)}
                          className="mt-1"
                        />
                        <span>
                          <strong className="font-semibold mr-1.5">{letter}.</strong>
                          {choice.text}
                        </span>
                      </label>
                    )
                  })}
                </div>
              </>
            )}
          </div>
        )
      })}

      {preError && (
        <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
          {preError}
        </p>
      )}

      <button
        id="submit-pretest-btn"
        type="button"
        disabled={busy}
        onClick={() => void handleSubmit(preTestAttempt)}
        className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl py-3.5 px-5 text-sm font-semibold transition-colors"
      >
        {busy
          ? 'Saving Pre-Test...'
          : `Submit Pre-Test & Continue (${answeredCount}/${preTestAttempt.questions.length} answered)`}
      </button>
    </div>
  )
}

function PostModuleQuizSection({
  participantId,
  packageId,
  courseTitle,
  mode,
  contactEmail,
  masteryThresholdPct,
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
  packageId?: string
  courseTitle?: string
  mode: 'active_study' | 'revisit' | 'withdrawn'
  contactEmail: string
  masteryThresholdPct: number
  quizAttempts: QuizAttemptClientView[]
  completedCourse: boolean
  getPageViewId: () => string | null
  onTelemetryEvent: (event: CourseTelemetryEvent, extras?: TelemetryExtras) => Promise<void>
  onActiveStateChange: (active: boolean) => void
  onAttemptUpdated: (attempt: QuizAttemptClientView) => void
  onFinishCourse?: () => void
  submittingFinish?: boolean
}) {
  const latestAttempt = quizAttempts[quizAttempts.length - 1] ?? null
  // Tracks which attempt was explicitly started or resumed in this browser view
  const [activeAttemptId, setActiveAttemptId] = useState<string | null>(null)
  const [pledgeChecked, setPledgeChecked] = useState(false)
  const [selectedViewAttemptNum, setSelectedViewAttemptNum] = useState<number | null>(
    latestAttempt?.attemptNumber ?? null
  )
  const [localAnswers, setLocalAnswers] = useState<Record<string, string>>(
    latestAttempt?.status === 'in_progress' ? latestAttempt.draftAnswers : {}
  )
  const [busy, setBusy] = useState(false)
  const [quizError, setQuizError] = useState('')
  const compositionMetaByActivityRef = useRef<Record<string, CompositionProvenanceMeta>>({})
  const draftTimersRef = useRef<Record<string, number>>({})
  const { resume, record, flush } = useQuizAnswerRecorder(participantId, setQuizError)

  const inProgressAttempt = quizAttempts.find(a => a.status === 'in_progress') ?? null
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
      const data = (await res.json()) as { error?: string; serverTime: number; attempt: QuizAttemptClientView }
      if (!res.ok) throw new Error(data.error || 'Could not start quiz attempt.')
      onAttemptUpdated(data.attempt)
      compositionMetaByActivityRef.current = {}
      setLocalAnswers(resume(data.serverTime, data.attempt.id, data.attempt.draftAnswers ?? {}))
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

  function selectOption(attempt: QuizAttemptClientView, activityId: string, choiceId: string) {
    setLocalAnswers(prev => ({ ...prev, [activityId]: choiceId }))
    setQuizError('')
    record(attempt.id, getPageViewId(), activityId, choiceId)
  }

  function updateShortAnswer(attempt: QuizAttemptClientView, activityId: string, textValue: string) {
    setLocalAnswers(prev => ({ ...prev, [activityId]: textValue }))
    if (quizError) setQuizError('')
    if (typeof window !== 'undefined') {
      if (draftTimersRef.current[activityId] != null) {
        window.clearTimeout(draftTimersRef.current[activityId])
      }
      draftTimersRef.current[activityId] = window.setTimeout(() => {
        delete draftTimersRef.current[activityId]
        record(attempt.id, getPageViewId(), activityId, textValue)
      }, 600)
    }
  }

  function flushDebouncedDrafts(attemptId: string) {
    if (typeof window === 'undefined') return
    for (const [aid, timerId] of Object.entries(draftTimersRef.current)) {
      window.clearTimeout(timerId)
      delete draftTimersRef.current[aid]
      record(attemptId, getPageViewId(), aid, localAnswers[aid] ?? '')
    }
  }

  async function handleSubmitQuiz(attempt: QuizAttemptClientView) {
    const incomplete = attempt.questions.filter(
      q => !isAssessmentItemAnswered(q, localAnswers[q.activityId])
    )
    if (incomplete.length > 0) {
      const firstShort = incomplete.find(q => q.subtype === 'oli_short_answer')
      if (firstShort) {
        const minChars = firstShort.minChars ?? 15
        setQuizError(
          `Please answer all ${attempt.questions.length} questions before submitting (${incomplete.length} remaining; open-ended responses require at least ${minChars} characters).`
        )
      } else {
        setQuizError(
          `Please answer all ${attempt.questions.length} questions before submitting (${incomplete.length} remaining).`
        )
      }
      return
    }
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
          requireSavedAnswers: true,
          quizAttemptId: attempt.id,
          pageViewId: getPageViewId(),
          answers: localAnswers,
          compositionMetaByActivity: compositionMetaByActivityRef.current,
        }),
      })
      const data = (await res.json()) as { error?: string; attempt: QuizAttemptClientView }
      if (!res.ok) throw new Error(data.error || 'Could not submit quiz.')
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

  // 1. Landing state before Attempt 1 is started
  if (quizAttempts.length === 0) {
    const masteryTopic =
      packageId && packageId !== 'theoretical_cta_v1' && courseTitle
        ? courseTitle
        : 'Theoretical Cognitive Task Analysis'
    return (
      <div
        id="post-quiz-intro-card"
        className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 space-y-5 shadow-2xs"
      >
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
            Quiz · 10 Questions per Attempt
          </p>
          <h2 className="text-lg font-bold text-slate-950">
            Check your mastery of {masteryTopic}
          </h2>
        </div>

        <ul className="list-disc pl-5 space-y-2.5 text-sm leading-6 text-slate-700">
          <li>
            You can take this quiz <strong>as many times as you want</strong>. Successful learners often complete more than one attempt to solidify mastery.
          </li>
          <li>
            Questions are drawn from our <strong>question bank pool</strong>, so you will receive a <strong>new set of 10 questions on every attempt</strong>.
          </li>
          <li>
            Score <strong>80% or higher</strong> on any attempt and complete the <strong>Post-Course Survey</strong> afterward to receive your downloadable <strong>Course Completion Certificate</strong>.
          </li>
          <li>
            You will receive <strong>feedback and explanations for every question at the end</strong> of each attempt, and if you still have questions afterward, you can reach out to us via email at{' '}
            <a href={`mailto:${contactEmail}`} className="text-blue-700 underline underline-offset-2">
              {contactEmail}
            </a>
            .
          </li>
        </ul>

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
            I will complete this quiz using my own reasoning without external AI tools or outside assistance.
          </span>
        </label>

        {quizError && (
          <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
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
          {busy ? 'Starting Quiz...' : 'Start Quiz →'}
        </button>
      </div>
    )
  }

  // 2. Actively inside an in-progress attempt (zero back/exit/switching links anywhere)
  if (inProgressAttempt && isActivelyInsideAttempt) {
    const answeredCount = inProgressAttempt.questions.filter(q =>
      isAssessmentItemAnswered(q, localAnswers[q.activityId])
    ).length
    const submitLabel =
      inProgressAttempt.attemptNumber === 1
        ? `Submit Quiz (${answeredCount}/${inProgressAttempt.questions.length} answered)`
        : `Submit Quiz Attempt ${inProgressAttempt.attemptNumber} (${answeredCount}/${inProgressAttempt.questions.length} answered)`

    return (
      <div id="post-quiz-active-attempt" className="space-y-5">
        {inProgressAttempt.questions.map((q, qIdx) => {
          const currentVal = localAnswers[q.activityId] ?? ''
          const inputId = `quiz-${inProgressAttempt.id}-${q.activityId}`
          return (
            <div
              key={q.activityId}
              className="rounded-xl border border-slate-200 bg-white p-5 space-y-3.5 shadow-2xs"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Question {qIdx + 1} of {inProgressAttempt.questions.length}
              </p>
              {q.subtype === 'oli_short_answer' ? (
                <div className="space-y-2.5">
                  <label
                    htmlFor={inputId}
                    className="block text-sm font-medium leading-6 text-slate-900 whitespace-pre-wrap"
                  >
                    {q.stem}
                  </label>
                  <ProtectedResponseTextarea
                    id={inputId}
                    value={currentVal}
                    onChange={val => updateShortAnswer(inProgressAttempt, q.activityId, val)}
                    onPasteBlocked={() =>
                      void onTelemetryEvent('paste_blocked', {
                        activityId: q.activityId,
                        quizAttemptId: inProgressAttempt.id,
                      })
                    }
                    onCompositionMetaChange={meta => {
                      compositionMetaByActivityRef.current[q.activityId] = meta
                    }}
                    rows={(q.maxChars ?? 1500) <= 400 ? 2 : 4}
                    disabled={busy}
                    maxLength={q.maxChars ?? 1500}
                    placeholder={q.inputPlaceholder ?? 'Type your answer directly in your own words...'}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span>
                      Minimum {q.minChars ?? 15} characters ({currentVal.trim().length} typed)
                    </span>
                    {q.maxPoints != null && (
                      <span>Up to {q.maxPoints} pts (AI-graded rubric)</span>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  <p className="text-sm font-medium leading-6 text-slate-900 whitespace-pre-wrap">
                    {q.stem}
                  </p>
                  <div className="space-y-2">
                    {q.choices.map((choice, cIdx) => {
                      const letter = String.fromCharCode(65 + cIdx)
                      const checked = currentVal === choice.id
                      return (
                        <label
                          key={choice.id}
                          className={`flex items-start gap-3 rounded-xl border p-3.5 cursor-pointer text-sm transition-colors ${
                            checked
                              ? 'border-blue-500 bg-blue-50/50 text-slate-900'
                              : 'border-slate-200 hover:border-slate-300 text-slate-700'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`quiz-${inProgressAttempt.id}-${q.activityId}`}
                            value={choice.id}
                            checked={checked}
                            disabled={busy}
                            onChange={() => selectOption(inProgressAttempt, q.activityId, choice.id)}
                            className="mt-1"
                          />
                          <span>
                            <strong className="font-semibold mr-1.5">{letter}.</strong>
                            {choice.text}
                          </span>
                        </label>
                      )
                    })}
                  </div>
                </>
              )}
            </div>
          )
        })}

        {quizError && (
          <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
            {quizError}
          </p>
        )}

        <button
          id="submit-post-quiz-btn"
          type="button"
          disabled={busy}
          onClick={() => void handleSubmitQuiz(inProgressAttempt)}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl py-3.5 px-5 text-sm font-semibold transition-colors"
        >
          {busy ? 'Submitting & scoring quiz...' : submitLabel}
        </button>
      </div>
    )
  }

  // 3. Tab reopened / returned while an attempt is still in_progress
  if (inProgressAttempt && !isActivelyInsideAttempt) {
    const savedCount = Object.keys(inProgressAttempt.draftAnswers ?? {}).length
    return (
      <div
        id="post-quiz-resume-card"
        className="rounded-2xl border border-blue-200 bg-blue-50/70 p-6 space-y-4"
      >
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
            Unfinished Quiz{inProgressAttempt.attemptNumber > 1 ? ` Attempt ${inProgressAttempt.attemptNumber}` : ''}
          </p>
          <h2 className="text-lg font-bold text-slate-950">
            Resume where you left off to finish
          </h2>
          <p className="text-sm text-slate-700">
            {savedCount} of {inProgressAttempt.questions.length} questions answered so far.
          </p>
        </div>

        <button
          id="resume-post-quiz-btn"
          type="button"
          disabled={busy}
          onClick={() => void startNewOrResumeAttempt()}
          className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl py-3 px-6 text-sm font-semibold transition-colors"
        >
          Resume Quiz{inProgressAttempt.attemptNumber > 1 ? ` Attempt ${inProgressAttempt.attemptNumber}` : ''} →
        </button>
      </div>
    )
  }

  // 4. Evaluated Attempts View (Feedback-First Scroll Layout + Decision Card at Bottom)
  const evaluatedAttempts = quizAttempts.filter(a => a.status === 'evaluated')
  const displayedAttempt =
    evaluatedAttempts.find(a => a.attemptNumber === selectedViewAttemptNum) ??
    evaluatedAttempts[evaluatedAttempts.length - 1]!
  const latestEvaluated = evaluatedAttempts[evaluatedAttempts.length - 1]!
  const bestEvaluatedPct = Math.max(...evaluatedAttempts.map(a => a.scorePct ?? 0))
  const nextAttemptNumber = latestEvaluated.attemptNumber + 1
  const encourageRetry = latestEvaluated.nudgeMode !== 'equal_emphasis'
  const totalReviewItems = (displayedAttempt.evaluatedItems ?? []).length

  return (
    <div className="space-y-6">
      {/* Attempt History Selector when >1 attempt completed */}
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

      {/* Top Compact Score Summary Header (Prompts feedback review BEFORE choosing next step) */}
      <div
        id="post-quiz-score-banner"
        className={`rounded-2xl border p-5 sm:p-6 space-y-2 ${
          (displayedAttempt.scorePct ?? 0) >= 80
            ? 'bg-emerald-50/70 border-emerald-200'
            : 'bg-blue-50/80 border-blue-200'
        }`}
      >
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Quiz Attempt {displayedAttempt.attemptNumber} Results
        </span>
        <h3 className="text-2xl font-bold text-slate-950">
          Score: {displayedAttempt.rawScore} / {displayedAttempt.maxScore} ({displayedAttempt.scorePct}%)
        </h3>
        <p className="text-xs sm:text-sm text-slate-700">
          {bestEvaluatedPct >= 80
            ? mode === 'revisit'
              ? `Certificate score requirement met (${bestEvaluatedPct}% >= 80%). Return to the completion summary above to view and download your Course Completion Certificate.`
              : `Certificate score requirement met (${bestEvaluatedPct}% >= 80%): complete the Post-Course Survey after finishing the course to receive your Course Completion Certificate.`
            : `Certificate progress: highest score so far is ${bestEvaluatedPct}%. Score 80% or higher on any attempt and complete the Post-Course Survey to receive a Course Completion Certificate.`}
        </p>
        <p className="text-sm font-medium text-slate-800 pt-1">
          Review the feedback and explanation for every question below before deciding on your next step ↓
        </p>
      </div>

      {/* Item-by-Item Feedback & Explanations */}
      <div className="space-y-4">
        <h4 className="text-sm font-bold text-slate-900">
          Question-by-Question Feedback (Attempt {displayedAttempt.attemptNumber})
        </h4>
        {(displayedAttempt.evaluatedItems ?? []).map((item: EvaluatedQuizItemReview, idx: number) => {
          const isShortAnswer = item.subtype === 'oli_short_answer'
          const itemScore = item.score ?? (item.isCorrect ? 1 : 0)
          const itemMax = item.maxScore ?? 1
          const badgeLabel = isShortAnswer
            ? item.isCorrect
              ? `Full Credit (${itemScore}/${itemMax})`
              : itemScore > 0
                ? `Partial Credit (${itemScore}/${itemMax})`
                : `Needs Revision (${itemScore}/${itemMax})`
            : item.isCorrect
              ? 'Correct (1/1)'
              : 'Incorrect (0/1)'

          return (
            <div
              key={item.activityId}
              className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Question {idx + 1} of {totalReviewItems}
                </span>
                <span
                  className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                    item.isCorrect
                      ? 'bg-emerald-100 text-emerald-800'
                      : itemScore > 0
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {badgeLabel}
                </span>
              </div>
              <p className="text-sm font-medium leading-6 text-slate-900 whitespace-pre-wrap">
                {item.stem}
              </p>
              {isShortAnswer ? (
                <div className="space-y-2.5">
                  <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Your Submitted Response
                    </p>
                    <p className="text-xs leading-6 text-slate-900 whitespace-pre-wrap">
                      {item.learnerResponseText || '(No response recorded)'}
                    </p>
                  </div>
                  {item.modelAnswer && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3.5 space-y-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
                        Expert Model Response
                      </p>
                      <p className="text-xs leading-6 text-slate-900 whitespace-pre-wrap">
                        {item.modelAnswer}
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  {item.choices.map((c, cIdx) => {
                    const letter = String.fromCharCode(65 + cIdx)
                    const isSelected = c.id === item.selectedChoiceId
                    const isKey = c.id === item.correctChoiceId
                    return (
                      <div
                        key={c.id}
                        className={`rounded-lg border px-3.5 py-2.5 text-sm ${
                          isKey
                            ? 'border-emerald-300 bg-emerald-50/60 text-emerald-950'
                            : isSelected
                              ? 'border-amber-300 bg-amber-50/60 text-amber-950'
                              : 'border-slate-200 text-slate-600'
                        }`}
                      >
                        <strong className="font-semibold mr-1.5">{letter}.</strong>
                        {c.text}
                        {isKey && (
                          <span className="ml-2 text-xs font-semibold text-emerald-700">
                            [Correct Answer]
                          </span>
                        )}
                        {isSelected && !isKey && (
                          <span className="ml-2 text-xs font-semibold text-amber-800">
                            [Your Answer]
                          </span>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5 text-xs leading-6 text-slate-800 space-y-2">
                <p>
                  <strong>Feedback: </strong>
                  {item.feedbackShownText}
                </p>
                {item.explanationText && !item.feedbackShownText.includes(item.explanationText) && (
                  <p className="whitespace-pre-wrap text-slate-600 border-t border-slate-200 pt-2">
                    {item.explanationText}
                  </p>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Bottom Decision Card (Placed AFTER Question 10 so Learners Review Feedback First) */}
      <div
        id="post-quiz-decision-card"
        className={`rounded-2xl border p-6 space-y-4 ${
          encourageRetry
            ? 'bg-blue-50/80 border-blue-200'
            : 'bg-emerald-50/70 border-emerald-200'
        }`}
      >
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
            Next Step After Reviewing Your Feedback
          </p>
          <h4 className="text-lg font-bold text-slate-950">
            {encourageRetry
              ? evaluatedAttempts.length === 1 && (latestEvaluated.scorePct ?? 0) > masteryThresholdPct
                ? `Strong Attempt 1 (${latestEvaluated.scorePct}%): Take Attempt 2 to solidify mastery`
                : 'Ready to practice a fresh 10-question set?'
              : `Great work across ${evaluatedAttempts.length} attempts!`}
          </h4>
        </div>

        {encourageRetry ? (
          <div className="space-y-4">
            <p className="text-sm text-slate-700 leading-6">
              {evaluatedAttempts.length === 1 && (latestEvaluated.scorePct ?? 0) > masteryThresholdPct
                ? 'Successful learners take more than 1 attempt on fresh questions from our pool to lock in transfer across new scenarios. Start Attempt 2 below to test yourself on 10 new questions.'
                : 'Now that you have reviewed the explanations above, take another attempt with 10 new questions from our question bank pool to strengthen mastery and improve your score.'}
            </p>
            <div className="space-y-3">
              <button
                id="quiz-retry-primary-btn"
                type="button"
                disabled={busy}
                onClick={() => void startNewOrResumeAttempt()}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl py-3.5 px-5 text-sm font-semibold shadow-xs transition-colors"
              >
                {busy
                  ? 'Loading new question set...'
                  : `Start Quiz Attempt ${nextAttemptNumber} (10 New Questions) →`}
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
                    {submittingFinish ? 'Saving...' : 'Finish course & continue to Post-Survey'}
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-slate-800 leading-6">
              You have scored above {masteryThresholdPct}% and practiced multiple sets. You can either take another fresh 10-question set or finish the course and continue to the Post-Survey.
            </p>
            <div className="grid sm:grid-cols-2 gap-3">
              <button
                id="quiz-retry-equal-btn"
                type="button"
                disabled={busy}
                onClick={() => void startNewOrResumeAttempt()}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl py-3 px-4 text-sm font-semibold transition-colors"
              >
                {busy ? 'Loading...' : `Start Quiz Attempt ${nextAttemptNumber} (10 New Questions)`}
              </button>
              {mode === 'active_study' && !completedCourse && onFinishCourse && (
                <button
                  id="quiz-finish-equal-btn"
                  type="button"
                  disabled={submittingFinish}
                  onClick={onFinishCourse}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl py-3 px-4 text-sm font-semibold transition-colors"
                >
                  {submittingFinish ? 'Saving...' : 'Finish course & continue to Post-Survey'}
                </button>
              )}
            </div>
          </div>
        )}

        <p className="text-xs text-slate-500 pt-1">
          Still have questions about any item above? Email us at{' '}
          <a href={`mailto:${contactEmail}`} className="text-blue-700 underline underline-offset-2">
            {contactEmail}
          </a>
          .
        </p>
      </div>
    </div>
  )
}
