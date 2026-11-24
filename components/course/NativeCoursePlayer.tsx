'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { withBasePath } from '@/lib/base-path'
import type {
  CarouselCardSpec,
  CarouselContextBlock,
  ClientSafeActivity,
  CoursePageSpec,
  OptionalDrawerSpec,
  PageBlock,
  PracticeFeedbackMode,
  SlideCard,
} from '@/lib/courses/registry'
import type {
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
  isCorrect: boolean
  feedbackShownText: string
}

interface CourseSessionPayload {
  packageId: string
  courseTitle: string
  practiceFeedbackMode: PracticeFeedbackMode
  contactEmail: string
  masteryThresholdPct: number
  variant: 'passive_emphasis' | 'active_emphasis'
  routeLabel: string
  primarySequence: PrimarySequenceItem[]
  visitedSlugs: string[]
  isWithdrawn: boolean
  completedCourse: boolean
  preTestCompleted: boolean
  preTestAttempt: PreTestClientView | null
  evaluatedQuizCount: number
  bestQuizScorePct: number | null
  activePage: CoursePageSpec
  pageActivities: Record<string, ClientSafeActivity>
  tutorProgress: Record<string, TutorItemProgress>
  quizAttempts: QuizAttemptClientView[]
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

export function NativeCoursePlayer({
  participantId,
  mode,
  onFinishCourse,
  submittingFinish = false,
}: {
  participantId: string
  mode: 'active_study' | 'revisit' | 'withdrawn'
  onFinishCourse?: () => void
  submittingFinish?: boolean
}) {
  const [sessionData, setSessionData] = useState<CourseSessionPayload | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [withinActiveAttempt, setWithinActiveAttempt] = useState(false)
  const sessionKeyRef = useRef<string>('')

  // Telemetry refs for current active page view
  const activePageViewIdRef = useRef<string | null>(null)
  const activeSlugRef = useRef<string | null>(null)
  const visibleAccumulatedMsRef = useRef<number>(0)
  const visibleStartAtRef = useRef<number | null>(null)
  const videoPlayedSentRef = useRef<boolean>(false)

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
    (event: 'optional_open' | 'video_play') => {
      const pvId = activePageViewIdRef.current
      const slug = activeSlugRef.current
      if (!pvId || !slug) return
      if (event === 'video_play') {
        if (videoPlayedSentRef.current) return
        videoPlayedSentRef.current = true
      }
      void fetch(withBasePath('/api/course-telemetry'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          participantId,
          event,
          pageViewId: pvId,
          sessionKey: sessionKeyRef.current || 'default',
          pageSlug: slug,
        }),
      }).catch(() => undefined)
    },
    [participantId]
  )

  const flushActivePageExit = useCallback(() => {
    const pvId = activePageViewIdRef.current
    const slug = activeSlugRef.current
    if (!pvId || !slug) return
    const ms = computeVisibleMs()
    activePageViewIdRef.current = null
    const body = JSON.stringify({
      participantId,
      event: 'page_exit',
      pageViewId: pvId,
      sessionKey: sessionKeyRef.current || 'default',
      pageSlug: slug,
      activeVisibleMs: ms,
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
      videoPlayedSentRef.current = false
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
    async (targetSlug: string, trigger: string, quizAttemptId?: string | null) => {
      const previousSlug = activeSlugRef.current
      if (previousSlug) {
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
        await enterPageTelemetry(data.activePage.slug, previousSlug, trigger, quizAttemptId)
        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }
      } catch (e) {
        setError((e as Error).message)
      } finally {
        setLoading(false)
      }
    },
    [enterPageTelemetry, flushActivePageExit, participantId]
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
        const data = (await res.json()) as CourseSessionPayload & { error?: string }
        if (!res.ok) throw new Error(data.error || 'Could not load assigned course.')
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
  }, [enterPageTelemetry, flushActivePageExit, participantId])

  // Visibility & 15s heartbeat tracking for activeVisibleMs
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
      const ms = computeVisibleMs()
      void fetch(withBasePath('/api/course-telemetry'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          participantId,
          event: 'page_heartbeat',
          pageViewId: pvId,
          sessionKey: sessionKeyRef.current || 'default',
          pageSlug: slug,
          activeVisibleMs: ms,
        }),
      }).catch(() => undefined)
    }, 15000)

    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('pagehide', onPageHide)
    return () => {
      window.clearInterval(heartbeatId)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('pagehide', onPageHide)
    }
  }, [computeVisibleMs, flushActivePageExit, participantId])

  const handleTutorAttemptSubmitted = useCallback(
    (
      activityId: string,
      selectedChoiceIds: string[],
      result: { attemptNumberOnItem: number; isCorrect: boolean; feedbackShownText: string }
    ) => {
      setSessionData(prev => {
        if (!prev) return prev
        return {
          ...prev,
          tutorProgress: {
            ...prev.tutorProgress,
            [activityId]: {
              attempts: result.attemptNumberOnItem,
              lastSelectedChoiceIds: selectedChoiceIds,
              isCorrect: result.isCorrect,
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

  const handleQuizAttemptUpdated = useCallback((updatedAttempt: QuizAttemptClientView) => {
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
  }, [])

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

  const previousTarget = (() => {
    if (withinActiveAttempt) return null
    if (primaryIdx <= 0) return null
    const prevItem = sessionData.primarySequence[primaryIdx - 1]
    // Once Pre-Test is completed, do not offer a Previous button back into Pre-Test
    if (prevItem.slug === 'pre_test' && sessionData.preTestCompleted) {
      return null
    }
    return {
      slug: prevItem.slug,
      label: 'Previous',
      trigger: 'back_or_resume',
    }
  })()

  const showPrimaryAction =
    !withinActiveAttempt &&
    Boolean(activePage.primaryAction) &&
    activePage.routeKind !== 'pre_test' &&
    activePage.routeKind !== 'post_quiz'

  return (
    <div id="native-course-player" className="space-y-7">
      {/* Lesson Header */}
      <header className="border-b border-slate-200 pb-4 space-y-1">
        <p className="text-xs font-medium text-slate-500">{sessionData.courseTitle}</p>
        <h1 className="text-2xl font-bold text-slate-950 tracking-tight">{activePage.title}</h1>
      </header>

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
              onVideoPlay={() => sendTelemetryEvent('video_play')}
              activities={sessionData.pageActivities}
              tutorProgress={sessionData.tutorProgress}
              onTutorSubmitted={handleTutorAttemptSubmitted}
            />
          ))}
        </div>
      )}

      {/* Dedicated Baseline Pre-Test Engine (Form A, closed-book, no item feedback) */}
      {activePage.routeKind === 'pre_test' && (
        <PreTestSection
          participantId={participantId}
          preTestAttempt={sessionData.preTestAttempt}
          getPageViewId={() => activePageViewIdRef.current}
          onActiveStateChange={setWithinActiveAttempt}
          onPreTestUpdated={handlePreTestUpdated}
          onAdvanceAfterSubmit={() =>
            void navigateToPage(
              activePage.primaryAction?.targetSlug ?? 'what_is_cta',
              'pretest_completed'
            )
          }
        />
      )}

      {/* Dedicated Post-Test Engine (Form B..F, unlimited attempts, feedback-first review) */}
      {activePage.routeKind === 'post_quiz' && (
        <PostModuleQuizSection
          participantId={participantId}
          mode={mode}
          contactEmail={sessionData.contactEmail}
          masteryThresholdPct={sessionData.masteryThresholdPct}
          quizAttempts={sessionData.quizAttempts}
          completedCourse={sessionData.completedCourse}
          getPageViewId={() => activePageViewIdRef.current}
          onActiveStateChange={setWithinActiveAttempt}
          onAttemptUpdated={handleQuizAttemptUpdated}
          onFinishCourse={onFinishCourse}
          submittingFinish={submittingFinish}
        />
      )}

      {/* Primary Navigation Bar (Positioned ABOVE Optional Drawer per Choice-Architecture Spec) */}
      {!withinActiveAttempt && (previousTarget || showPrimaryAction) && (
        <div
          id="primary-navigation-bar"
          className="pt-5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3"
        >
          {previousTarget ? (
            <button
              type="button"
              disabled={loading}
              onClick={() => void navigateToPage(previousTarget.slug, previousTarget.trigger)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-700 px-4 py-2.5 text-sm font-medium transition-colors"
            >
              ← {previousTarget.label}
            </button>
          ) : (
            <span />
          )}

          {showPrimaryAction && activePage.primaryAction && (
            <button
              id="primary-continue-btn"
              type="button"
              disabled={loading}
              onClick={() =>
                void navigateToPage(
                  activePage.primaryAction!.targetSlug,
                  activePage.primaryAction!.trigger
                )
              }
              className="inline-flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl py-2.5 px-6 text-sm font-semibold shadow-2xs transition-colors"
            >
              {loading ? 'Loading...' : `${activePage.primaryAction.label} →`}
            </button>
          )}
        </div>
      )}

      {/* Option 2B Symmetric 1-Click Expandable Optional Modality BELOW Primary Continue Bar */}
      {!withinActiveAttempt && activePage.optionalDrawer && (
        <OptionalModalityDrawer
          key={`${activePage.slug}-${activePage.optionalDrawer.drawerId}`}
          drawer={activePage.optionalDrawer}
          participantId={participantId}
          pageSlug={activePage.slug}
          practiceFeedbackMode={sessionData.practiceFeedbackMode}
          getPageViewId={() => activePageViewIdRef.current}
          onFirstOpen={() => sendTelemetryEvent('optional_open')}
          onVideoPlay={() => sendTelemetryEvent('video_play')}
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
  onFirstOpen,
  onVideoPlay,
  activities,
  tutorProgress,
  onTutorSubmitted,
}: {
  drawer: OptionalDrawerSpec
  participantId: string
  pageSlug: string
  practiceFeedbackMode: PracticeFeedbackMode
  getPageViewId: () => string | null
  onFirstOpen: () => void
  onVideoPlay: () => void
  activities: Record<string, ClientSafeActivity>
  tutorProgress: Record<string, TutorItemProgress>
  onTutorSubmitted: (
    activityId: string,
    selectedChoiceIds: string[],
    result: { attemptNumberOnItem: number; isCorrect: boolean; feedbackShownText: string }
  ) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const openedOnceRef = useRef(false)

  function toggleDrawer() {
    setExpanded(prev => {
      const next = !prev
      if (next && !openedOnceRef.current) {
        openedOnceRef.current = true
        onFirstOpen()
      }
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
          <p className="text-xs text-slate-500">{drawer.description}</p>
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
              onVideoPlay={onVideoPlay}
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

function CourseBlockRenderer({
  block,
  participantId,
  pageSlug,
  practiceFeedbackMode,
  getPageViewId,
  onVideoPlay,
  activities,
  tutorProgress,
  onTutorSubmitted,
}: {
  block: PageBlock
  participantId: string
  pageSlug: string
  practiceFeedbackMode: PracticeFeedbackMode
  getPageViewId: () => string | null
  onVideoPlay: () => void
  activities: Record<string, ClientSafeActivity>
  tutorProgress: Record<string, TutorItemProgress>
  onTutorSubmitted: (
    activityId: string,
    selectedChoiceIds: string[],
    result: { attemptNumberOnItem: number; isCorrect: boolean; feedbackShownText: string }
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

  if (block.kind === 'video') {
    return (
      <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-950">
        <div className="bg-slate-900 px-4 py-2.5 flex items-center justify-between text-xs text-slate-200">
          <span className="font-medium">{block.title}</span>
          <span className="text-slate-400">{block.durationLabel} · Captions included</span>
        </div>
        <video
          controls
          preload="metadata"
          onPlay={onVideoPlay}
          className="w-full aspect-video bg-black"
          src={withBasePath(block.videoPath)}
        >
          <track
            kind="captions"
            srcLang="en"
            label="English"
            src={withBasePath(block.vttPath)}
            default
          />
        </video>
      </div>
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
  activities: Record<string, ClientSafeActivity>
  tutorProgress: Record<string, TutorItemProgress>
  onTutorSubmitted: (
    activityId: string,
    selectedChoiceIds: string[],
    result: { attemptNumberOnItem: number; isCorrect: boolean; feedbackShownText: string }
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
                onClick={() => setCurrentIndex(idx)}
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

      {/* Shared Context Paragraphs / Callouts for Current Card */}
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
              : `Submit each question above to unlock end-of-topic feedback`}
          </button>
        </div>
      )}

      {/* Carousel Previous / Next Controls */}
      <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-200">
        <button
          id={`${carouselId}-prev-btn`}
          type="button"
          disabled={safeIndex === 0}
          onClick={() => setCurrentIndex(i => Math.max(0, i - 1))}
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
            onClick={() => setCurrentIndex(i => Math.min(cards.length - 1, i + 1))}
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
    result: { attemptNumberOnItem: number; isCorrect: boolean; feedbackShownText: string }
  ) => void
}) {
  const [selectedId, setSelectedId] = useState<string>(
    savedProgress?.lastSelectedChoiceIds?.[0] ?? ''
  )
  const [submitting, setSubmitting] = useState(false)
  const [localError, setLocalError] = useState('')

  const matchesLastSubmitted =
    Boolean(savedProgress) && savedProgress?.lastSelectedChoiceIds?.[0] === selectedId

  async function handleCheck() {
    if (!selectedId) {
      setLocalError('Select an answer option first.')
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
          selectedChoiceIds: [selectedId],
        }),
      })
      const data = (await res.json()) as {
        error?: string
        attemptNumberOnItem: number
        isCorrect: boolean
        feedbackShownText: string
      }
      if (!res.ok) throw new Error(data.error || 'Could not check answer.')
      onSubmitted(activity.activityId, [selectedId], data)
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

      <div className="space-y-2.5">
        {activity.choices.map((choice, idx) => {
          const letter = String.fromCharCode(65 + idx)
          const checked = selectedId === choice.id
          return (
            <label
              key={choice.id}
              className={`flex items-start gap-3 rounded-xl border p-3.5 cursor-pointer text-sm transition-colors ${
                checked
                  ? 'border-blue-500 bg-blue-50/40 text-slate-900'
                  : 'border-slate-200 hover:border-slate-300 text-slate-700'
              }`}
            >
              <input
                type="radio"
                name={`mcq-${activity.activityId}`}
                value={choice.id}
                checked={checked}
                onChange={() => {
                  setSelectedId(choice.id)
                  setLocalError('')
                }}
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

      {localError && <p className="text-xs text-red-600">{localError}</p>}

      <div>
        <button
          type="button"
          onClick={() => void handleCheck()}
          disabled={submitting || !selectedId}
          className="bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-lg px-4 py-2 text-xs font-semibold transition-colors"
        >
          {submitting ? 'Checking...' : 'Check Answer'}
        </button>
      </div>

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

function OrderingActivityCard({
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
    result: { attemptNumberOnItem: number; isCorrect: boolean; feedbackShownText: string }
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

    const onMove = (ev: PointerEvent) => {
      const el = document.elementFromPoint(ev.clientX, ev.clientY)
      const targetLi = el?.closest('[data-order-id]') as HTMLElement | null
      const targetId = targetLi?.dataset.orderId
      if (!targetId || targetId === itemId) return
      setOrderedIds(prev => {
        const fromIdx = prev.indexOf(itemId)
        const toIdx = prev.indexOf(targetId)
        if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return prev
        const copy = [...prev]
        const [moved] = copy.splice(fromIdx, 1)
        copy.splice(toIdx, 0, moved)
        return copy
      })
    }

    const onUp = () => {
      setDraggedId(null)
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
        setLiveAnnouncement(`Moved "${label}" to position ${nextIdx + 1} of ${orderedIds.length}.`)
        window.requestAnimationFrame(() => rowRefs.current[id]?.focus())
      } else if (e.key === 'ArrowDown' && index < orderedIds.length - 1) {
        e.preventDefault()
        const nextIdx = index + 1
        moveItemToIndex(id, nextIdx)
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
      const data = (await res.json()) as {
        error?: string
        attemptNumberOnItem: number
        isCorrect: boolean
        feedbackShownText: string
      }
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
          {submitting ? 'Checking...' : 'Check Answer'}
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

function PreTestSection({
  participantId,
  preTestAttempt,
  getPageViewId,
  onActiveStateChange,
  onPreTestUpdated,
  onAdvanceAfterSubmit,
}: {
  participantId: string
  preTestAttempt: PreTestClientView | null
  getPageViewId: () => string | null
  onActiveStateChange: (active: boolean) => void
  onPreTestUpdated: (updated: PreTestClientView) => void
  onAdvanceAfterSubmit: () => void
}) {
  const [activelyTaking, setActivelyTaking] = useState(false)
  const [localAnswers, setLocalAnswers] = useState<Record<string, string>>(
    preTestAttempt?.status === 'in_progress' ? preTestAttempt.draftAnswers : {}
  )
  const [busy, setBusy] = useState(false)
  const [preError, setPreError] = useState('')

  useEffect(() => {
    const isActive = activelyTaking && preTestAttempt?.status === 'in_progress'
    onActiveStateChange(Boolean(isActive))
    return () => onActiveStateChange(false)
  }, [activelyTaking, onActiveStateChange, preTestAttempt?.status])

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
        }),
      })
      const data = (await res.json()) as { error?: string; preTest: PreTestClientView }
      if (!res.ok) throw new Error(data.error || 'Could not start Pre-Test.')
      onPreTestUpdated(data.preTest)
      setLocalAnswers(data.preTest.draftAnswers ?? {})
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
    void fetch(withBasePath('/api/course-interaction'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        participantId,
        action: 'quiz_draft',
        quizAttemptId: attempt.id,
        answers: { [activityId]: choiceId },
      }),
    }).catch(() => undefined)
  }

  async function handleSubmit(attempt: PreTestClientView) {
    const unanswered = attempt.questions.filter(q => !localAnswers[q.activityId])
    if (unanswered.length > 0) {
      setPreError(`Please answer all 10 questions before submitting (${unanswered.length} remaining).`)
      return
    }
    setBusy(true)
    setPreError('')
    try {
      const res = await fetch(withBasePath('/api/course-interaction'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          participantId,
          action: 'quiz_submit',
          quizAttemptId: attempt.id,
          pageViewId: getPageViewId(),
          answers: localAnswers,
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

  if (preTestAttempt?.status === 'evaluated') {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 space-y-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
          Pre-Test Completed
        </p>
        <p className="text-sm text-slate-800 leading-6">
          Your baseline responses have been recorded. Continue to the brief introduction to Cognitive Task Analysis.
        </p>
        <button
          type="button"
          onClick={onAdvanceAfterSubmit}
          className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl py-2.5 px-5 text-sm font-semibold transition-colors"
        >
          Continue to What is Cognitive Task Analysis? →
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
            {savedCount} of {preTestAttempt.maxScore} questions answered so far.
          </p>
        </div>
        <button
          id="resume-pretest-btn"
          type="button"
          disabled={busy}
          onClick={() => {
            setLocalAnswers(preTestAttempt.draftAnswers ?? {})
            setActivelyTaking(true)
          }}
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
            No prior background in Cognitive Task Analysis is expected—simply choose the option that makes the most sense to you right now.
          </li>
          <li>
            Please <strong>do not use external aids such as AI tools</strong>; we want to measure your natural starting intuition.
          </li>
          <li>
            Scores and answer explanations are withheld on this baseline Pre-Test; as soon as you submit, you will advance directly into the course.
          </li>
        </ul>

        {preError && (
          <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
            {preError}
          </p>
        )}

        <button
          id="start-pretest-btn"
          type="button"
          disabled={busy}
          onClick={() => void handleStartOrResume()}
          className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl py-3 px-6 text-sm font-semibold transition-colors"
        >
          {busy ? 'Starting Pre-Test...' : 'Start Pre-Test →'}
        </button>
      </div>
    )
  }

  // Actively answering Pre-Test (locked distraction-free view)
  const answeredCount = preTestAttempt.questions.filter(q => Boolean(localAnswers[q.activityId])).length

  return (
    <div id="pretest-active-form" className="space-y-5">
      <div className="flex items-center justify-between text-xs text-slate-600 bg-slate-100 rounded-lg px-3.5 py-2">
        <span className="font-semibold">Baseline Pre-Test</span>
        <span>
          Answered {answeredCount} of {preTestAttempt.questions.length}
        </span>
      </div>

      {preTestAttempt.questions.map((q, qIdx) => {
        const currentVal = localAnswers[q.activityId] ?? ''
        return (
          <div
            key={q.activityId}
            className="rounded-xl border border-slate-200 bg-white p-5 space-y-3.5 shadow-2xs"
          >
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Question {qIdx + 1} of {preTestAttempt.questions.length}
            </p>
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
  mode,
  contactEmail,
  masteryThresholdPct,
  quizAttempts,
  completedCourse,
  getPageViewId,
  onActiveStateChange,
  onAttemptUpdated,
  onFinishCourse,
  submittingFinish,
}: {
  participantId: string
  mode: 'active_study' | 'revisit' | 'withdrawn'
  contactEmail: string
  masteryThresholdPct: number
  quizAttempts: QuizAttemptClientView[]
  completedCourse: boolean
  getPageViewId: () => string | null
  onActiveStateChange: (active: boolean) => void
  onAttemptUpdated: (attempt: QuizAttemptClientView) => void
  onFinishCourse?: () => void
  submittingFinish?: boolean
}) {
  const latestAttempt = quizAttempts[quizAttempts.length - 1] ?? null
  // Tracks which attempt was explicitly started or resumed in this browser view
  const [activeAttemptId, setActiveAttemptId] = useState<string | null>(null)
  const [selectedViewAttemptNum, setSelectedViewAttemptNum] = useState<number | null>(
    latestAttempt?.attemptNumber ?? null
  )
  const [localAnswers, setLocalAnswers] = useState<Record<string, string>>(
    latestAttempt?.status === 'in_progress' ? latestAttempt.draftAnswers : {}
  )
  const [busy, setBusy] = useState(false)
  const [quizError, setQuizError] = useState('')

  const inProgressAttempt = quizAttempts.find(a => a.status === 'in_progress') ?? null
  const isActivelyInsideAttempt =
    Boolean(inProgressAttempt) && activeAttemptId === inProgressAttempt?.id

  useEffect(() => {
    onActiveStateChange(isActivelyInsideAttempt)
    return () => onActiveStateChange(false)
  }, [isActivelyInsideAttempt, onActiveStateChange])

  const startNewOrResumeAttempt = useCallback(async () => {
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
        }),
      })
      const data = (await res.json()) as { error?: string; attempt: QuizAttemptClientView }
      if (!res.ok) throw new Error(data.error || 'Could not start quiz attempt.')
      onAttemptUpdated(data.attempt)
      setLocalAnswers(data.attempt.draftAnswers ?? {})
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
  }, [onAttemptUpdated, participantId])

  function selectOption(attempt: QuizAttemptClientView, activityId: string, choiceId: string) {
    setLocalAnswers(prev => ({ ...prev, [activityId]: choiceId }))
    setQuizError('')
    void fetch(withBasePath('/api/course-interaction'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        participantId,
        action: 'quiz_draft',
        quizAttemptId: attempt.id,
        answers: { [activityId]: choiceId },
      }),
    }).catch(() => undefined)
  }

  async function handleSubmitQuiz(attempt: QuizAttemptClientView) {
    const unanswered = attempt.questions.filter(q => !localAnswers[q.activityId])
    if (unanswered.length > 0) {
      setQuizError(`Please answer all 10 questions before submitting (${unanswered.length} remaining).`)
      return
    }
    setBusy(true)
    setQuizError('')
    try {
      const res = await fetch(withBasePath('/api/course-interaction'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          participantId,
          action: 'quiz_submit',
          quizAttemptId: attempt.id,
          pageViewId: getPageViewId(),
          answers: localAnswers,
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
    return (
      <div
        id="post-quiz-intro-card"
        className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 space-y-5 shadow-2xs"
      >
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
            Post-Test · 10 Questions per Attempt
          </p>
          <h2 className="text-lg font-bold text-slate-950">
            Check your mastery of Theoretical Cognitive Task Analysis
          </h2>
        </div>

        <ul className="list-disc pl-5 space-y-2.5 text-sm leading-6 text-slate-700">
          <li>
            You can take this post-test <strong>as many times as you want</strong>—successful learners often complete more than one attempt to solidify mastery.
          </li>
          <li>
            Questions are drawn from our <strong>question bank pool</strong>, so you will receive a <strong>new set of 10 questions on every attempt</strong>.
          </li>
          <li>
            We request that you <strong>do not use external aids such as AI tools</strong> to answer these questions, as the goal is to learn by doing.
          </li>
          <li>
            You will receive <strong>feedback and explanations for every question at the end</strong> of each attempt, and if you still have questions afterward, you can reach out to us via email at{' '}
            <a href={`mailto:${contactEmail}`} className="text-blue-700 underline underline-offset-2">
              {contactEmail}
            </a>
            .
          </li>
        </ul>

        {quizError && (
          <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
            {quizError}
          </p>
        )}

        <button
          id="start-post-quiz-attempt-1-btn"
          type="button"
          disabled={busy}
          onClick={() => void startNewOrResumeAttempt()}
          className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl py-3 px-6 text-sm font-semibold shadow-2xs transition-colors"
        >
          {busy ? 'Starting Quiz Attempt 1...' : 'Start Post-Test (Quiz Attempt 1) →'}
        </button>
      </div>
    )
  }

  // 2. Actively inside an in-progress attempt (zero back/exit/switching links anywhere)
  if (inProgressAttempt && isActivelyInsideAttempt) {
    const answeredCount = inProgressAttempt.questions.filter(
      q => Boolean(localAnswers[q.activityId])
    ).length

    return (
      <div id="post-quiz-active-attempt" className="space-y-5">
        <div className="flex items-center justify-between text-xs text-slate-600 bg-slate-100 rounded-lg px-3.5 py-2">
          <span className="font-semibold">Quiz Attempt {inProgressAttempt.attemptNumber}</span>
          <span>
            Answered {answeredCount} of {inProgressAttempt.questions.length}
          </span>
        </div>

        {inProgressAttempt.questions.map((q, qIdx) => {
          const currentVal = localAnswers[q.activityId] ?? ''
          return (
            <div
              key={q.activityId}
              className="rounded-xl border border-slate-200 bg-white p-5 space-y-3.5 shadow-2xs"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Question {qIdx + 1} of {inProgressAttempt.questions.length}
              </p>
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
          {busy
            ? 'Submitting & scoring attempt...'
            : `Submit Quiz Attempt ${inProgressAttempt.attemptNumber} (${answeredCount}/${inProgressAttempt.questions.length} answered)`}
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
            Unfinished Quiz Attempt {inProgressAttempt.attemptNumber}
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
          onClick={() => {
            setLocalAnswers(inProgressAttempt.draftAnswers ?? {})
            setSelectedViewAttemptNum(inProgressAttempt.attemptNumber)
            setActiveAttemptId(inProgressAttempt.id)
          }}
          className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl py-3 px-6 text-sm font-semibold transition-colors"
        >
          Resume Quiz Attempt {inProgressAttempt.attemptNumber} →
        </button>
      </div>
    )
  }

  // 4. Evaluated Attempts View — Feedback-First Scroll Layout + Decision Card at Bottom
  const evaluatedAttempts = quizAttempts.filter(a => a.status === 'evaluated')
  const displayedAttempt =
    evaluatedAttempts.find(a => a.attemptNumber === selectedViewAttemptNum) ??
    evaluatedAttempts[evaluatedAttempts.length - 1]!
  const latestEvaluated = evaluatedAttempts[evaluatedAttempts.length - 1]!
  const nextAttemptNumber = latestEvaluated.attemptNumber + 1
  const encourageRetry = latestEvaluated.nudgeMode !== 'equal_emphasis'

  return (
    <div className="space-y-6">
      {/* Attempt History Selector when >1 attempt completed */}
      {evaluatedAttempts.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          {evaluatedAttempts.map(a => (
            <button
              key={a.attemptNumber}
              type="button"
              onClick={() => setSelectedViewAttemptNum(a.attemptNumber)}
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
          (displayedAttempt.scorePct ?? 0) > masteryThresholdPct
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
        <p className="text-sm font-medium text-slate-800 pt-1">
          Review the feedback and explanation for every question below before deciding on your next attempt ↓
        </p>
      </div>

      {/* Item-by-Item Feedback & Explanations (Questions 1..10) */}
      <div className="space-y-4">
        <h4 className="text-sm font-bold text-slate-900">
          Question-by-Question Feedback (Attempt {displayedAttempt.attemptNumber})
        </h4>
        {(displayedAttempt.evaluatedItems ?? []).map((item: EvaluatedQuizItemReview, idx: number) => (
          <div
            key={item.activityId}
            className="rounded-xl border border-slate-200 bg-white p-5 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Question {idx + 1} of 10
              </span>
              <span
                className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                  item.isCorrect
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {item.isCorrect ? 'Correct (1/1)' : 'Incorrect (0/1)'}
              </span>
            </div>
            <p className="text-sm font-medium leading-6 text-slate-900 whitespace-pre-wrap">
              {item.stem}
            </p>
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
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5 text-xs leading-6 text-slate-800 space-y-2">
              <p>
                <strong>Feedback: </strong>
                {item.feedbackShownText}
              </p>
              {item.explanationText && (
                <p className="whitespace-pre-wrap text-slate-600 border-t border-slate-200 pt-2">
                  {item.explanationText}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Decision Card — Placed AFTER Question 10 so Learners Review Feedback First */}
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
                ? `Strong Attempt 1 (${latestEvaluated.scorePct}%) — Take Attempt 2 to solidify mastery`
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
