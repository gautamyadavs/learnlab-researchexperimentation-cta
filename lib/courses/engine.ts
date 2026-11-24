import { randomBytes, randomUUID } from 'node:crypto'
import { insert, rows, sqlValue, transaction, type Connection, type Row } from '@/lib/mysql/pool'
import { StudyError } from '@/lib/mysql/operations'
import { hasMaterialAccess } from '@/lib/irb'
import { researchCollectionEnabled } from '@/lib/deployment'
import {
  collectPageActivityIds,
  computePostQuizNudgeMode,
  getCoursePackage,
  isSlugAllowedForVariant,
  resolvePageForVariant,
  resolvePreTestForm,
  resolveQuizFormForAttempt,
  sanitizeActivityForClient,
  stripFirstTryAnswerReveal,
  type AssessmentPhase,
  type ClientSafeActivity,
  type CourseActivitySpec,
  type CoursePackageSpec,
  type CoursePageSpec,
  type NativeRouteVariant,
} from './registry'
import {
  buildAllowedCatalogSets,
  serializeDataShopTutorMessageXmlV4,
  type DataShopInteractionRecord,
} from './datashop-xml'

function shortToken(len = 8): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  const bytes = randomBytes(len)
  let out = ''
  for (let i = 0; i < len; i++) out += alphabet[bytes[i] % alphabet.length]
  return out
}

function csvCell(val: unknown): string {
  const raw = String(val ?? '')
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

interface VerifiedCourseContext {
  participant: Row
  condition: Row
  pkg: CoursePackageSpec
  variant: NativeRouteVariant
  isWithdrawn: boolean
}

async function loadVerifiedParticipantContext(
  db: Connection,
  participantId: string,
  userId: string,
  userEmail: string,
  forUpdate = false
): Promise<VerifiedCourseContext> {
  const lockSql = forUpdate ? ' FOR UPDATE' : ''
  const [participant] = await rows(
    db,
    `SELECT * FROM participants WHERE id=?${lockSql}`,
    [participantId]
  )
  if (!participant) throw new StudyError('Enrollment not found.')

  const owns =
    participant.student_auth_id === userId ||
    (!participant.student_auth_id &&
      String(participant.email).toLowerCase() === String(userEmail).toLowerCase())
  if (!owns) throw new StudyError('Forbidden.')

  if (!hasMaterialAccess(participant.access_expires_at)) {
    throw new StudyError('Materials access has ended.')
  }
  if (!participant.condition_id) {
    throw new StudyError('No condition assigned.')
  }

  const [condition] = await rows(
    db,
    'SELECT * FROM conditions WHERE id=? AND study_id=?',
    [participant.condition_id, participant.study_id]
  )
  if (!condition || condition.delivery_mode !== 'native_course') {
    throw new StudyError('This condition does not use a native LearnLab course.')
  }

  const pkg = getCoursePackage(condition.course_package_id)
  const variant = condition.route_variant as NativeRouteVariant
  if (!pkg || !Object.hasOwn(pkg.routes, variant)) {
    throw new StudyError('Native course package configuration is invalid.')
  }

  if (!participant.withdrawn_at && !participant.completed_pre_survey) {
    const preQs = await rows(
      db,
      "SELECT id FROM survey_questions WHERE condition_id=? AND survey_type='pre' LIMIT 1",
      [condition.id]
    )
    if (preQs.length > 0) {
      throw new StudyError('Complete the pre-survey before starting the course.')
    }
  }

  return {
    participant,
    condition,
    pkg,
    variant,
    isWithdrawn: Boolean(participant.withdrawn_at),
  }
}

export function evaluateActivitySubmission(
  act: CourseActivitySpec,
  selectedChoiceIds: string[],
  options?: { isFirstTutorAttempt?: boolean }
): {
  isCorrect: boolean
  score: number
  learnerInputText: string
  feedbackShownText: string
  explanationText: string
} {
  if (act.subtype === 'oli_multiple_choice') {
    if (!Array.isArray(selectedChoiceIds) || selectedChoiceIds.length !== 1) {
      throw new StudyError('Select one answer choice.')
    }
    const chosen = act.choices.find(c => c.id === selectedChoiceIds[0])
    if (!chosen) throw new StudyError('Invalid answer choice.')
    const feedbackShownText =
      !chosen.isCorrect && options?.isFirstTutorAttempt
        ? stripFirstTryAnswerReveal(chosen.feedback)
        : chosen.feedback
    return {
      isCorrect: chosen.isCorrect,
      score: chosen.isCorrect ? 1 : 0,
      learnerInputText: chosen.text,
      feedbackShownText,
      explanationText: act.explanation,
    }
  }

  // oli_ordering (T04 / T04_opt)
  if (
    !Array.isArray(selectedChoiceIds) ||
    selectedChoiceIds.length !== act.correctOrderIds.length ||
    new Set(selectedChoiceIds).size !== act.correctOrderIds.length
  ) {
    throw new StudyError('Provide a complete ordering of all steps.')
  }
  const byId = new Map(act.choices.map(c => [c.id, c.text]))
  for (const id of selectedChoiceIds) {
    if (!byId.has(id)) throw new StudyError('Invalid ordering item.')
  }
  const isCorrect = selectedChoiceIds.every((id, idx) => id === act.correctOrderIds[idx])
  const learnerInputText = selectedChoiceIds.map(id => byId.get(id)!).join(' → ')
  const matchedPositions = selectedChoiceIds.filter(
    (id, idx) => id === act.correctOrderIds[idx]
  ).length
  const feedbackShownText = isCorrect
    ? act.correctFeedback
    : options?.isFirstTutorAttempt
      ? `Not quite — ${matchedPositions} of ${act.correctOrderIds.length} subgoals are in the proposed position. Adjust the sequence and check again.`
      : act.incorrectFeedback

  return {
    isCorrect,
    score: isCorrect ? 1 : 0,
    learnerInputText,
    feedbackShownText,
    explanationText: act.explanation,
  }
}

export interface EvaluatedQuizItemReview {
  activityId: string
  stem: string
  choices: { id: string; text: string }[]
  selectedChoiceId: string
  correctChoiceId: string
  isCorrect: boolean
  feedbackShownText: string
  explanationText: string
  kcLabels: string[]
}

export interface PreTestClientView {
  id: string
  phase: 'pre_test'
  attemptNumber: 1
  status: 'in_progress' | 'evaluated'
  startedAt: string
  submittedAt: string | null
  maxScore: number
  draftAnswers: Record<string, string>
  questions: ClientSafeActivity[]
}

export interface QuizAttemptClientView {
  id: string
  phase: 'post_test'
  attemptNumber: number
  formId: string
  formLabel: string
  status: 'in_progress' | 'evaluated'
  startedAt: string
  submittedAt: string | null
  rawScore: number | null
  maxScore: number
  scorePct: number | null
  referenceVisited: boolean
  nudgeMode: 'encourage_retry' | 'equal_emphasis' | null
  nextRetryFormLabel: string
  draftAnswers: Record<string, string>
  questions: ClientSafeActivity[]
  evaluatedItems: EvaluatedQuizItemReview[] | null
}

function buildEvaluatedQuizItems(
  pkg: CoursePackageSpec,
  itemIds: string[],
  answersMap: Record<string, string>
): EvaluatedQuizItemReview[] {
  return itemIds.map(aid => {
    const act = pkg.activities[aid]
    if (!act || act.subtype !== 'oli_multiple_choice') {
      throw new Error(`Invalid quiz item ${aid}`)
    }
    const selectedId = answersMap[aid] ?? ''
    const selectedChoice = act.choices.find(c => c.id === selectedId)
    const correctChoice = act.choices.find(c => c.isCorrect)!
    return {
      activityId: act.activityId,
      stem: act.stem,
      choices: act.choices.map(c => ({ id: c.id, text: c.text })),
      selectedChoiceId: selectedId,
      correctChoiceId: correctChoice.id,
      isCorrect: Boolean(selectedChoice?.isCorrect),
      feedbackShownText: selectedChoice?.feedback ?? '',
      explanationText: act.explanation,
      kcLabels: act.kcLabels,
    }
  })
}

function formatPreTestRowForClient(pkg: CoursePackageSpec, q: Row): PreTestClientView {
  const itemIds: string[] = Array.isArray(q.item_order_json) ? q.item_order_json : []
  const status = q.status as 'in_progress' | 'evaluated'
  const draftAnswers: Record<string, string> =
    status === 'in_progress' && q.draft_answers_json && typeof q.draft_answers_json === 'object'
      ? q.draft_answers_json
      : {}
  return {
    id: String(q.id),
    phase: 'pre_test',
    attemptNumber: 1,
    status,
    startedAt: String(q.started_at),
    submittedAt: q.submitted_at ? String(q.submitted_at) : null,
    maxScore: Number(q.max_score ?? itemIds.length),
    draftAnswers,
    questions: status === 'in_progress'
      ? itemIds.map(aid => sanitizeActivityForClient(pkg.activities[aid]))
      : [],
  }
}

function formatPostQuizRowsForClient(pkg: CoursePackageSpec, postRows: Row[]): QuizAttemptClientView[] {
  let runningBest = 0
  let runningEvalCount = 0

  return postRows.map(q => {
    const itemIds: string[] = Array.isArray(q.item_order_json) ? q.item_order_json : []
    const draftAnswers: Record<string, string> =
      q.draft_answers_json && typeof q.draft_answers_json === 'object' ? q.draft_answers_json : {}
    const status = q.status as 'in_progress' | 'evaluated'
    const scorePct = q.score_pct != null ? Number(q.score_pct) : null
    const attemptNumber = Number(q.attempt_number)
    const nextForm = resolveQuizFormForAttempt(pkg, attemptNumber + 1)
    const currentForm = resolveQuizFormForAttempt(pkg, attemptNumber)

    let nudgeMode: 'encourage_retry' | 'equal_emphasis' | null = null
    if (status === 'evaluated' && scorePct != null) {
      runningEvalCount += 1
      runningBest = Math.max(runningBest, scorePct)
      nudgeMode = computePostQuizNudgeMode({
        evaluatedPostAttemptCount: runningEvalCount,
        currentScorePct: scorePct,
        bestScorePct: runningBest,
        masteryThresholdPct: pkg.masteryThresholdPct,
      })
    }

    return {
      id: String(q.id),
      phase: 'post_test',
      attemptNumber,
      formId: String(q.form_id),
      formLabel: currentForm.label,
      status,
      startedAt: String(q.started_at),
      submittedAt: q.submitted_at ? String(q.submitted_at) : null,
      rawScore: q.raw_score != null ? Number(q.raw_score) : null,
      maxScore: Number(q.max_score ?? 10),
      scorePct,
      referenceVisited: Boolean(q.reference_visited),
      nudgeMode,
      nextRetryFormLabel: nextForm.label,
      draftAnswers,
      questions: itemIds.map(aid => sanitizeActivityForClient(pkg.activities[aid])),
      evaluatedItems:
        status === 'evaluated' ? buildEvaluatedQuizItems(pkg, itemIds, draftAnswers) : null,
    }
  })
}

export async function loadNativeCourseSession(params: {
  participantId: string
  userId: string
  userEmail: string
  requestedSlug?: string | null
}) {
  return transaction(async db => {
    const ctx = await loadVerifiedParticipantContext(
      db,
      params.participantId,
      params.userId,
      params.userEmail,
      false
    )
    const routeSpec = ctx.pkg.routes[ctx.variant]

    // Load all Pre-Test and Post-Test rows first so routing guards know Pre-Test status
    const allQuizRows = await rows(
      db,
      'SELECT * FROM course_quiz_attempts WHERE participant_id=? ORDER BY attempt_number ASC',
      [ctx.participant.id]
    )
    const preTestRow = allQuizRows.find(r => (r.assessment_phase ?? 'post_test') === 'pre_test')
    const postQuizRows = allQuizRows.filter(r => (r.assessment_phase ?? 'post_test') === 'post_test')

    // Determine active page slug
    let activeSlug = routeSpec.entryPageSlug
    if (params.requestedSlug && isSlugAllowedForVariant(ctx.pkg, ctx.variant, params.requestedSlug)) {
      activeSlug = params.requestedSlug
    } else if (!ctx.isWithdrawn) {
      const [lastView] = await rows(
        db,
        'SELECT page_slug FROM course_page_views WHERE participant_id=? ORDER BY entered_at DESC LIMIT 1',
        [ctx.participant.id]
      )
      if (lastView?.page_slug && isSlugAllowedForVariant(ctx.pkg, ctx.variant, lastView.page_slug)) {
        activeSlug = lastView.page_slug
      }
    }

    const pageSpec: CoursePageSpec = resolvePageForVariant(ctx.pkg, ctx.variant, activeSlug)
    const { primaryIds, optionalIds } = collectPageActivityIds(pageSpec)
    const pageActivities: Record<string, ClientSafeActivity> = {}
    for (const aid of [...primaryIds, ...optionalIds]) {
      const act = ctx.pkg.activities[aid]
      if (act) pageActivities[aid] = sanitizeActivityForClient(act)
    }

    // Load saved tutor item state so returning to a topic page preserves progress
    const savedTutorRows = await rows(
      db,
      `SELECT activity_id, selected_choice_ids, is_correct, feedback_shown_text, attempt_number_on_item
       FROM course_item_interactions
       WHERE participant_id=? AND tutor_flag='tutor'
       ORDER BY occurred_at ASC`,
      [ctx.participant.id]
    )
    const tutorProgress: Record<
      string,
      {
        attempts: number
        lastSelectedChoiceIds: string[]
        isCorrect: boolean
        feedbackShownText: string
      }
    > = {}
    for (const r of savedTutorRows) {
      tutorProgress[r.activity_id] = {
        attempts: Number(r.attempt_number_on_item),
        lastSelectedChoiceIds: Array.isArray(r.selected_choice_ids) ? r.selected_choice_ids : [],
        isCorrect: Boolean(r.is_correct),
        feedbackShownText: String(r.feedback_shown_text ?? ''),
      }
    }

    const visitedRows = await rows(
      db,
      'SELECT DISTINCT page_slug FROM course_page_views WHERE participant_id=?',
      [ctx.participant.id]
    )
    const visitedSlugs = visitedRows.map(r => String(r.page_slug))

    const preTestAttempt = preTestRow ? formatPreTestRowForClient(ctx.pkg, preTestRow) : null
    const quizAttempts = formatPostQuizRowsForClient(ctx.pkg, postQuizRows)

    const evaluatedQuizCount = quizAttempts.filter(a => a.status === 'evaluated').length
    const bestQuizScorePct =
      evaluatedQuizCount > 0
        ? Math.max(...quizAttempts.filter(a => a.status === 'evaluated').map(a => a.scorePct ?? 0))
        : null

    return {
      packageId: ctx.pkg.packageId,
      courseTitle: ctx.pkg.title,
      practiceFeedbackMode: ctx.pkg.practiceFeedbackMode ?? 'end_of_question',
      contactEmail: ctx.pkg.contactEmail ?? 'gyadav@andrew.cmu.edu',
      masteryThresholdPct: ctx.pkg.masteryThresholdPct,
      variant: ctx.variant,
      routeLabel: routeSpec.label,
      primarySequence: routeSpec.primarySequence.map(slug => ({
        slug,
        title: ctx.pkg.pages[slug].title,
        routeKind: ctx.pkg.pages[slug].routeKind,
      })),
      visitedSlugs,
      isWithdrawn: ctx.isWithdrawn,
      completedCourse: Boolean(ctx.participant.completed_course),
      preTestCompleted: preTestAttempt?.status === 'evaluated',
      preTestAttempt,
      evaluatedQuizCount,
      bestQuizScorePct,
      activePage: pageSpec,
      pageActivities,
      tutorProgress,
      quizAttempts,
    }
  })
}

export async function recordPageTelemetry(params: {
  participantId: string
  userId: string
  userEmail: string
  event: 'page_enter' | 'page_heartbeat' | 'page_exit' | 'optional_open' | 'video_play'
  pageViewId?: string | null
  sessionKey: string
  pageSlug: string
  navigationFromSlug?: string | null
  navigationTrigger?: string
  activeVisibleMs?: number
  quizAttemptId?: string | null
}) {
  return transaction(async db => {
    const ctx = await loadVerifiedParticipantContext(
      db,
      params.participantId,
      params.userId,
      params.userEmail,
      false
    )

    if (!isSlugAllowedForVariant(ctx.pkg, ctx.variant, params.pageSlug)) {
      throw new StudyError('Page is not part of this assigned course route.')
    }

    if (ctx.isWithdrawn) {
      return { ok: true, pageViewId: params.pageViewId ?? null, operationalOnly: true }
    }
    if (!researchCollectionEnabled()) {
      throw new StudyError('Studies are not currently accepting research participation.')
    }

    const nowIso = new Date().toISOString()
    const pageSpec = resolvePageForVariant(ctx.pkg, ctx.variant, params.pageSlug)
    const safeVisibleMs = Math.max(
      0,
      Math.min(24 * 60 * 60 * 1000, Math.floor(Number(params.activeVisibleMs ?? 0)))
    )

    if (params.event === 'page_enter') {
      const id = randomUUID()
      const linkedQuizAttemptId = params.quizAttemptId ?? null

      await insert(db, 'course_page_views', {
        id,
        study_id: ctx.participant.study_id,
        participant_id: ctx.participant.id,
        condition_id: ctx.condition.id,
        session_key: String(params.sessionKey || 'default').slice(0, 64),
        page_slug: pageSpec.slug,
        page_title: pageSpec.title,
        route_kind: pageSpec.routeKind,
        navigation_from_slug: params.navigationFromSlug
          ? String(params.navigationFromSlug).slice(0, 64)
          : null,
        navigation_trigger: String(params.navigationTrigger || 'initial_entry').slice(0, 40),
        quiz_attempt_id: linkedQuizAttemptId,
        optional_section_opened: false,
        optional_section_opened_at: null,
        video_played: false,
        entered_at: nowIso,
        last_heartbeat_at: nowIso,
        exited_at: null,
        active_visible_ms: 0,
      })

      return { ok: true, pageViewId: id, operationalOnly: false }
    }

    if (!params.pageViewId) {
      return { ok: true, pageViewId: null, operationalOnly: false }
    }

    if (params.event === 'optional_open') {
      await db.query(
        'UPDATE course_page_views SET optional_section_opened=TRUE, optional_section_opened_at=COALESCE(optional_section_opened_at, ?), last_heartbeat_at=? WHERE id=? AND participant_id=?',
        [
          sqlValue('optional_section_opened_at', nowIso),
          sqlValue('last_heartbeat_at', nowIso),
          params.pageViewId,
          ctx.participant.id,
        ]
      )
      return { ok: true, pageViewId: params.pageViewId, operationalOnly: false }
    }

    if (params.event === 'video_play') {
      await db.query(
        'UPDATE course_page_views SET video_played=TRUE, last_heartbeat_at=? WHERE id=? AND participant_id=?',
        [sqlValue('last_heartbeat_at', nowIso), params.pageViewId, ctx.participant.id]
      )
      return { ok: true, pageViewId: params.pageViewId, operationalOnly: false }
    }

    if (params.event === 'page_heartbeat') {
      await db.query(
        'UPDATE course_page_views SET last_heartbeat_at=?, active_visible_ms=GREATEST(active_visible_ms, ?) WHERE id=? AND participant_id=?',
        [sqlValue('last_heartbeat_at', nowIso), safeVisibleMs, params.pageViewId, ctx.participant.id]
      )
      return { ok: true, pageViewId: params.pageViewId, operationalOnly: false }
    }

    // page_exit
    await db.query(
      'UPDATE course_page_views SET last_heartbeat_at=?, exited_at=COALESCE(exited_at, ?), active_visible_ms=GREATEST(active_visible_ms, ?) WHERE id=? AND participant_id=?',
      [
        sqlValue('last_heartbeat_at', nowIso),
        sqlValue('exited_at', nowIso),
        safeVisibleMs,
        params.pageViewId,
        ctx.participant.id,
      ]
    )
    return { ok: true, pageViewId: params.pageViewId, operationalOnly: false }
  })
}

export async function submitTutorInteraction(params: {
  participantId: string
  userId: string
  userEmail: string
  pageSlug: string
  pageViewId?: string | null
  activityId: string
  selectedChoiceIds: string[]
}) {
  return transaction(async db => {
    const ctx = await loadVerifiedParticipantContext(
      db,
      params.participantId,
      params.userId,
      params.userEmail,
      true
    )

    if (!isSlugAllowedForVariant(ctx.pkg, ctx.variant, params.pageSlug)) {
      throw new StudyError('Page is not part of this assigned course route.')
    }
    const pageSpec = resolvePageForVariant(ctx.pkg, ctx.variant, params.pageSlug)
    const { primaryIds, optionalIds } = collectPageActivityIds(pageSpec)
    const isPrimary = primaryIds.has(params.activityId)
    const isOptional = optionalIds.has(params.activityId)
    if (!isPrimary && !isOptional) {
      throw new StudyError('Activity does not belong to this page.')
    }

    const act = ctx.pkg.activities[params.activityId]
    if (!act || act.tutorFlag !== 'tutor') {
      throw new StudyError('Invalid formative/practice activity.')
    }

    if (ctx.isWithdrawn) {
      const evaluated = evaluateActivitySubmission(act, params.selectedChoiceIds, {
        isFirstTutorAttempt: true,
      })
      return {
        operationalOnly: true,
        activityId: act.activityId,
        attemptNumberOnItem: 1,
        isCorrect: evaluated.isCorrect,
        feedbackShownText: evaluated.feedbackShownText,
      }
    }
    if (!researchCollectionEnabled()) {
      throw new StudyError('Studies are not currently accepting research participation.')
    }

    const priorRows = await rows(
      db,
      'SELECT context_message_id, attempt_number_on_item FROM course_item_interactions WHERE participant_id=? AND activity_id=? ORDER BY attempt_number_on_item DESC LIMIT 1',
      [ctx.participant.id, act.activityId]
    )
    const attemptNumberOnItem =
      priorRows.length > 0 ? Number(priorRows[0].attempt_number_on_item) + 1 : 1

    const evaluated = evaluateActivitySubmission(act, params.selectedChoiceIds, {
      isFirstTutorAttempt: attemptNumberOnItem === 1,
    })

    const contextMessageId =
      priorRows.length > 0
        ? String(priorRows[0].context_message_id)
        : `${act.activityId}-part1-${shortToken(8)}`
    const transactionId = `${act.activityId}-part1-${shortToken(8)}`
    const nowIso = new Date().toISOString()
    const containerLabel =
      isOptional && pageSpec.optionalDrawer
        ? pageSpec.optionalDrawer.containerLabel
        : pageSpec.containerLabel

    await insert(db, 'course_item_interactions', {
      id: randomUUID(),
      study_id: ctx.participant.study_id,
      participant_id: ctx.participant.id,
      condition_id: ctx.condition.id,
      page_view_id: params.pageViewId ?? null,
      quiz_attempt_id: null,
      page_slug: pageSpec.slug,
      container_label: containerLabel,
      page_label: pageSpec.title,
      activity_id: act.activityId,
      part_id: '1',
      activity_subtype: act.subtype,
      tutor_flag: 'tutor',
      context_message_id: contextMessageId,
      transaction_id: transactionId,
      attempt_number_on_item: attemptNumberOnItem,
      selected_choice_ids: params.selectedChoiceIds,
      learner_input_text: evaluated.learnerInputText,
      is_correct: evaluated.isCorrect,
      score: evaluated.score,
      max_score: 1,
      feedback_shown_text: evaluated.feedbackShownText,
      kc_labels_json: act.kcLabels,
      occurred_at: nowIso,
    })

    return {
      operationalOnly: false,
      activityId: act.activityId,
      attemptNumberOnItem,
      isCorrect: evaluated.isCorrect,
      feedbackShownText: evaluated.feedbackShownText,
    }
  })
}

export async function startOrResumePostQuizAttempt(params: {
  participantId: string
  userId: string
  userEmail: string
  phase?: AssessmentPhase
}) {
  const phase: AssessmentPhase = params.phase === 'pre_test' ? 'pre_test' : 'post_test'

  return transaction(async db => {
    const ctx = await loadVerifiedParticipantContext(
      db,
      params.participantId,
      params.userId,
      params.userEmail,
      true
    )

    if (phase === 'pre_test') {
      const formSpec = resolvePreTestForm(ctx.pkg)
      if (ctx.isWithdrawn) {
        return {
          operationalOnly: true,
          preTest: {
            id: 'withdrawn-pretest',
            phase: 'pre_test' as const,
            attemptNumber: 1 as const,
            status: 'in_progress' as const,
            startedAt: new Date().toISOString(),
            submittedAt: null,
            maxScore: formSpec.activityIds.length,
            draftAnswers: {},
            questions: formSpec.activityIds.map(aid => sanitizeActivityForClient(ctx.pkg.activities[aid])),
          },
        }
      }
      if (!researchCollectionEnabled()) {
        throw new StudyError('Studies are not currently accepting research participation.')
      }

      const [existingPre] = await rows(
        db,
        "SELECT * FROM course_quiz_attempts WHERE participant_id=? AND assessment_phase='pre_test' LIMIT 1",
        [ctx.participant.id]
      )
      if (existingPre) {
        return {
          operationalOnly: false,
          preTest: formatPreTestRowForClient(ctx.pkg, existingPre),
        }
      }

      const id = randomUUID()
      const nowIso = new Date().toISOString()
      await insert(db, 'course_quiz_attempts', {
        id,
        study_id: ctx.participant.study_id,
        participant_id: ctx.participant.id,
        condition_id: ctx.condition.id,
        assessment_phase: 'pre_test',
        attempt_number: 1,
        form_id: formSpec.formId,
        item_order_json: formSpec.activityIds,
        status: 'in_progress',
        draft_answers_json: {},
        raw_score: null,
        max_score: formSpec.activityIds.length,
        score_pct: null,
        reference_visited: false,
        started_at: nowIso,
        submitted_at: null,
      })

      return {
        operationalOnly: false,
        preTest: {
          id,
          phase: 'pre_test' as const,
          attemptNumber: 1 as const,
          status: 'in_progress' as const,
          startedAt: nowIso,
          submittedAt: null,
          maxScore: formSpec.activityIds.length,
          draftAnswers: {},
          questions: formSpec.activityIds.map(aid => sanitizeActivityForClient(ctx.pkg.activities[aid])),
        },
      }
    }

    // post_test phase
    if (ctx.isWithdrawn) {
      const formSpec = resolveQuizFormForAttempt(ctx.pkg, 1)
      return {
        operationalOnly: true,
        attempt: {
          id: 'withdrawn-preview',
          phase: 'post_test' as const,
          attemptNumber: 1,
          formId: formSpec.formId,
          formLabel: formSpec.label,
          status: 'in_progress' as const,
          startedAt: new Date().toISOString(),
          submittedAt: null,
          rawScore: null,
          maxScore: formSpec.activityIds.length,
          scorePct: null,
          referenceVisited: false,
          nudgeMode: null,
          nextRetryFormLabel: resolveQuizFormForAttempt(ctx.pkg, 2).label,
          draftAnswers: {},
          questions: formSpec.activityIds.map(aid => sanitizeActivityForClient(ctx.pkg.activities[aid])),
          evaluatedItems: null,
        },
      }
    }
    if (!researchCollectionEnabled()) {
      throw new StudyError('Studies are not currently accepting research participation.')
    }

    const existing = await rows(
      db,
      "SELECT * FROM course_quiz_attempts WHERE participant_id=? AND assessment_phase='post_test' ORDER BY attempt_number DESC LIMIT 1",
      [ctx.participant.id]
    )
    if (existing.length > 0 && existing[0].status === 'in_progress') {
      const q = existing[0]
      const itemIds: string[] = q.item_order_json
      const currentForm = resolveQuizFormForAttempt(ctx.pkg, Number(q.attempt_number))
      return {
        operationalOnly: false,
        attempt: {
          id: String(q.id),
          phase: 'post_test' as const,
          attemptNumber: Number(q.attempt_number),
          formId: String(q.form_id),
          formLabel: currentForm.label,
          status: 'in_progress' as const,
          startedAt: String(q.started_at),
          submittedAt: null,
          rawScore: null,
          maxScore: Number(q.max_score ?? 10),
          scorePct: null,
          referenceVisited: Boolean(q.reference_visited),
          nudgeMode: null,
          nextRetryFormLabel: resolveQuizFormForAttempt(ctx.pkg, Number(q.attempt_number) + 1).label,
          draftAnswers: q.draft_answers_json ?? {},
          questions: itemIds.map(aid => sanitizeActivityForClient(ctx.pkg.activities[aid])),
          evaluatedItems: null,
        },
      }
    }

    const nextAttemptNumber = existing.length > 0 ? Number(existing[0].attempt_number) + 1 : 1
    const formSpec = resolveQuizFormForAttempt(ctx.pkg, nextAttemptNumber)
    const id = randomUUID()
    const nowIso = new Date().toISOString()

    await insert(db, 'course_quiz_attempts', {
      id,
      study_id: ctx.participant.study_id,
      participant_id: ctx.participant.id,
      condition_id: ctx.condition.id,
      assessment_phase: 'post_test',
      attempt_number: nextAttemptNumber,
      form_id: formSpec.formId,
      item_order_json: formSpec.activityIds,
      status: 'in_progress',
      draft_answers_json: {},
      raw_score: null,
      max_score: formSpec.activityIds.length,
      score_pct: null,
      reference_visited: false,
      started_at: nowIso,
      submitted_at: null,
    })

    return {
      operationalOnly: false,
      attempt: {
        id,
        phase: 'post_test' as const,
        attemptNumber: nextAttemptNumber,
        formId: formSpec.formId,
        formLabel: formSpec.label,
        status: 'in_progress' as const,
        startedAt: nowIso,
        submittedAt: null,
        rawScore: null,
        maxScore: formSpec.activityIds.length,
        scorePct: null,
        referenceVisited: false,
        nudgeMode: null,
        nextRetryFormLabel: resolveQuizFormForAttempt(ctx.pkg, nextAttemptNumber + 1).label,
        draftAnswers: {},
        questions: formSpec.activityIds.map(aid => sanitizeActivityForClient(ctx.pkg.activities[aid])),
        evaluatedItems: null,
      },
    }
  })
}

export async function savePostQuizDraft(params: {
  participantId: string
  userId: string
  userEmail: string
  quizAttemptId: string
  draftAnswers: Record<string, string>
}) {
  return transaction(async db => {
    const ctx = await loadVerifiedParticipantContext(
      db,
      params.participantId,
      params.userId,
      params.userEmail,
      true
    )
    if (ctx.isWithdrawn) return { ok: true, operationalOnly: true }
    if (!researchCollectionEnabled()) {
      throw new StudyError('Studies are not currently accepting research participation.')
    }

    const [attempt] = await rows(
      db,
      'SELECT * FROM course_quiz_attempts WHERE id=? AND participant_id=? FOR UPDATE',
      [params.quizAttemptId, ctx.participant.id]
    )
    if (!attempt || attempt.status !== 'in_progress') {
      throw new StudyError('Active quiz attempt not found.')
    }

    const itemIds: string[] = attempt.item_order_json
    const merged: Record<string, string> = { ...(attempt.draft_answers_json ?? {}) }
    for (const [aid, cid] of Object.entries(params.draftAnswers ?? {})) {
      if (!itemIds.includes(aid)) continue
      const act = ctx.pkg.activities[aid]
      if (!act || act.subtype !== 'oli_multiple_choice') continue
      if (act.choices.some(c => c.id === cid)) {
        merged[aid] = cid
      }
    }

    await db.query(
      'UPDATE course_quiz_attempts SET draft_answers_json=? WHERE id=? AND participant_id=?',
      [sqlValue('draft_answers_json', merged), attempt.id, ctx.participant.id]
    )

    return { ok: true, draftAnswers: merged }
  })
}

export async function submitPostQuizAttempt(params: {
  participantId: string
  userId: string
  userEmail: string
  quizAttemptId: string
  pageViewId?: string | null
  answers: Record<string, string>
}) {
  return transaction(async db => {
    const ctx = await loadVerifiedParticipantContext(
      db,
      params.participantId,
      params.userId,
      params.userEmail,
      true
    )

    if (ctx.isWithdrawn) {
      const formSpec = resolveQuizFormForAttempt(ctx.pkg, 1)
      const evaluatedItems = buildEvaluatedQuizItems(ctx.pkg, formSpec.activityIds, params.answers)
      const rawScore = evaluatedItems.filter(i => i.isCorrect).length
      const scorePct = Math.round((rawScore / formSpec.activityIds.length) * 10000) / 100
      return {
        operationalOnly: true,
        attempt: {
          id: 'withdrawn-preview',
          phase: 'post_test' as const,
          attemptNumber: 1,
          formId: formSpec.formId,
          formLabel: formSpec.label,
          status: 'evaluated' as const,
          startedAt: new Date().toISOString(),
          submittedAt: new Date().toISOString(),
          rawScore,
          maxScore: formSpec.activityIds.length,
          scorePct,
          referenceVisited: false,
          nudgeMode: 'encourage_retry' as const,
          nextRetryFormLabel: resolveQuizFormForAttempt(ctx.pkg, 2).label,
          draftAnswers: params.answers,
          questions: formSpec.activityIds.map(aid => sanitizeActivityForClient(ctx.pkg.activities[aid])),
          evaluatedItems,
        },
      }
    }
    if (!researchCollectionEnabled()) {
      throw new StudyError('Studies are not currently accepting research participation.')
    }

    const [attempt] = await rows(
      db,
      'SELECT * FROM course_quiz_attempts WHERE id=? AND participant_id=? FOR UPDATE',
      [params.quizAttemptId, ctx.participant.id]
    )
    if (!attempt) throw new StudyError('Quiz attempt not found.')
    if (attempt.status === 'evaluated') {
      throw new StudyError('This attempt has already been submitted.')
    }

    const phase: AssessmentPhase =
      attempt.assessment_phase === 'pre_test' ? 'pre_test' : 'post_test'
    const itemIds: string[] = attempt.item_order_json
    const finalAnswers: Record<string, string> = {
      ...(attempt.draft_answers_json ?? {}),
      ...(params.answers ?? {}),
    }

    for (const aid of itemIds) {
      const act = ctx.pkg.activities[aid]
      if (!act || act.subtype !== 'oli_multiple_choice') {
        throw new StudyError(`Invalid assessment item ${aid}.`)
      }
      const cid = finalAnswers[aid]
      if (!cid || !act.choices.some(c => c.id === cid)) {
        throw new StudyError('Please answer all 10 questions before submitting.')
      }
    }

    const submittedIso = new Date().toISOString()
    const baseMs = Date.parse(submittedIso)
    let rawScore = 0
    const attemptNumber = Number(attempt.attempt_number)
    const formSpec =
      phase === 'pre_test'
        ? resolvePreTestForm(ctx.pkg)
        : resolveQuizFormForAttempt(ctx.pkg, attemptNumber)

    for (let idx = 0; idx < itemIds.length; idx++) {
      const aid = itemIds[idx]
      const act = ctx.pkg.activities[aid]
      const cid = finalAnswers[aid]
      const evaluated = evaluateActivitySubmission(act, [cid])
      if (evaluated.isCorrect) rawScore += 1

      const priorItemRows = await rows(
        db,
        'SELECT attempt_number_on_item FROM course_item_interactions WHERE participant_id=? AND activity_id=? ORDER BY attempt_number_on_item DESC LIMIT 1',
        [ctx.participant.id, aid]
      )
      const itemAttemptNum =
        priorItemRows.length > 0 ? Number(priorItemRows[0].attempt_number_on_item) + 1 : 1
      const itemTimestamp = new Date(baseMs + idx).toISOString()

      await insert(db, 'course_item_interactions', {
        id: randomUUID(),
        study_id: ctx.participant.study_id,
        participant_id: ctx.participant.id,
        condition_id: ctx.condition.id,
        page_view_id: params.pageViewId ?? null,
        quiz_attempt_id: attempt.id,
        page_slug: phase === 'pre_test' ? 'pre_test' : 'post_quiz',
        container_label: ctx.pkg.routes[ctx.variant].label,
        page_label:
          phase === 'pre_test'
            ? `Pre-Test (${formSpec.label})`
            : `Post-Test (${formSpec.label}, Attempt ${attemptNumber})`,
        activity_id: aid,
        part_id: '1',
        activity_subtype: 'oli_multiple_choice',
        tutor_flag: 'test',
        context_message_id: `${aid}-part1-${shortToken(8)}`,
        transaction_id: `${aid}-part1-${shortToken(8)}`,
        attempt_number_on_item: itemAttemptNum,
        selected_choice_ids: [cid],
        learner_input_text: evaluated.learnerInputText,
        is_correct: evaluated.isCorrect,
        score: evaluated.score,
        max_score: 1,
        // Pre-Test withholds all item-level correctness and explanations from the learner
        feedback_shown_text: phase === 'pre_test' ? '' : evaluated.feedbackShownText,
        kc_labels_json: act.kcLabels,
        occurred_at: itemTimestamp,
      })
    }

    const scorePct = Math.round((rawScore / itemIds.length) * 10000) / 100

    await db.query(
      "UPDATE course_quiz_attempts SET status='evaluated', draft_answers_json=?, raw_score=?, score_pct=?, submitted_at=? WHERE id=?",
      [
        sqlValue('draft_answers_json', finalAnswers),
        rawScore,
        scorePct,
        sqlValue('submitted_at', submittedIso),
        attempt.id,
      ]
    )

    if (phase === 'pre_test') {
      // Never expose Pre-Test scores, keys, or feedback to the learner browser
      return {
        operationalOnly: false,
        preTest: {
          id: String(attempt.id),
          phase: 'pre_test' as const,
          attemptNumber: 1 as const,
          status: 'evaluated' as const,
          startedAt: String(attempt.started_at),
          submittedAt: submittedIso,
          maxScore: itemIds.length,
          draftAnswers: {},
          questions: [],
        },
      }
    }

    const postRows = await rows(
      db,
      "SELECT * FROM course_quiz_attempts WHERE participant_id=? AND assessment_phase='post_test' ORDER BY attempt_number ASC",
      [ctx.participant.id]
    )
    const formattedAll = formatPostQuizRowsForClient(ctx.pkg, postRows)
    const updatedView = formattedAll.find(a => a.id === String(attempt.id))!

    return {
      operationalOnly: false,
      attempt: updatedView,
    }
  })
}

async function getOrCreateAnonMap(db: Connection, participantIds: string[]): Promise<Map<string, string>> {
  const map = new Map<string, string>()
  if (participantIds.length === 0) return map

  const placeholders = participantIds.map(() => '?').join(',')
  const existing = await rows(
    db,
    `SELECT participant_id, anon_student_id FROM datashop_anon_map WHERE participant_id IN (${placeholders})`,
    participantIds
  )
  for (const r of existing) {
    map.set(String(r.participant_id), String(r.anon_student_id))
  }

  for (const pid of participantIds) {
    if (!map.has(pid)) {
      const anonId = `Stu_${randomBytes(5).toString('hex')}`
      await db.query(
        'INSERT IGNORE INTO datashop_anon_map (participant_id, anon_student_id, created_at) VALUES (?, ?, UTC_TIMESTAMP(6))',
        [pid, anonId]
      )
      const [saved] = await rows(
        db,
        'SELECT anon_student_id FROM datashop_anon_map WHERE participant_id=?',
        [pid]
      )
      map.set(pid, String(saved.anon_student_id))
    }
  }
  return map
}

export async function exportStudyDataShopXml(params: {
  studyId: string
  mode: 'datashop_anon' | 'restricted_research'
  includeCustomFields?: boolean
}) {
  return transaction(async db => {
    const conditions = await rows(db, 'SELECT * FROM conditions WHERE study_id=?', [params.studyId])
    const nativeCondition = conditions.find(c => c.delivery_mode === 'native_course')
    const pkg = getCoursePackage(nativeCondition?.course_package_id ?? 'theoretical_cta_v1')
    if (!pkg) throw new StudyError('Course package not found for DataShop export.')

    const interactions = await rows(
      db,
      `SELECT i.*, p.student_id AS research_student_code, c.route_variant, q.assessment_phase, q.attempt_number AS quiz_attempt_number, q.form_id AS quiz_form_id
       FROM research_course_item_interactions i
       JOIN participants p ON p.id = i.participant_id
       JOIN conditions c ON c.id = i.condition_id
       LEFT JOIN course_quiz_attempts q ON q.id = i.quiz_attempt_id
       WHERE i.study_id = ?
       ORDER BY i.occurred_at ASC, i.id ASC`,
      [params.studyId]
    )

    const participantIds = [...new Set(interactions.map(r => String(r.participant_id)))]
    const anonMap =
      params.mode === 'datashop_anon'
        ? await getOrCreateAnonMap(db, participantIds)
        : new Map<string, string>()

    const { allowedActivityIds, allowedSkillLabels } = buildAllowedCatalogSets(pkg)

    const records: DataShopInteractionRecord[] = interactions.map(r => ({
      userId:
        params.mode === 'datashop_anon'
          ? anonMap.get(String(r.participant_id))!
          : String(r.research_student_code),
      occurredAt: String(r.occurred_at),
      containerLabel: String(r.container_label),
      pageLabel: String(r.page_label),
      activityId: String(r.activity_id),
      partId: String(r.part_id),
      activitySubtype: r.activity_subtype as 'oli_multiple_choice' | 'oli_ordering',
      tutorFlag: r.tutor_flag as 'tutor' | 'test',
      contextMessageId: String(r.context_message_id),
      transactionId: String(r.transaction_id),
      attemptNumberOnItem: Number(r.attempt_number_on_item),
      learnerInputText: String(r.learner_input_text),
      isCorrect: Boolean(r.is_correct),
      feedbackShownText: String(r.feedback_shown_text),
      kcLabels: Array.isArray(r.kc_labels_json) ? r.kc_labels_json : [],
      conditionVariant: r.route_variant ? String(r.route_variant) : undefined,
      routeKind: String(r.page_slug),
      assessmentPhase: r.assessment_phase ? String(r.assessment_phase) : null,
      quizAttemptNumber: r.quiz_attempt_number != null ? Number(r.quiz_attempt_number) : null,
      quizFormId: r.quiz_form_id ? String(r.quiz_form_id) : null,
    }))

    return serializeDataShopTutorMessageXmlV4(records, {
      datasetName: pkg.datasetName,
      includeCustomFields: Boolean(params.includeCustomFields),
      allowedActivityIds,
      allowedSkillLabels,
    })
  })
}

export async function exportStudyCourseTelemetry(params: {
  studyId: string
  kind: 'page_views' | 'quiz_attempts' | 'item_interactions'
}) {
  return transaction(async db => {
    if (params.kind === 'item_interactions') {
      const interactions = await rows(
        db,
        `SELECT i.*, p.student_id AS research_student_code, c.label AS condition_label, c.route_variant,
                q.assessment_phase, q.attempt_number AS quiz_attempt_number, q.form_id AS quiz_form_id
         FROM research_course_item_interactions i
         JOIN participants p ON p.id = i.participant_id
         JOIN conditions c ON c.id = i.condition_id
         LEFT JOIN course_quiz_attempts q ON q.id = i.quiz_attempt_id
         WHERE i.study_id = ?
         ORDER BY i.occurred_at ASC, i.id ASC`,
        [params.studyId]
      )
      const participantIds = [...new Set(interactions.map(r => String(r.participant_id)))]
      const anonMap = await getOrCreateAnonMap(db, participantIds)

      const records = interactions.map(i => ({
        interaction_id: String(i.id),
        student_id: String(i.research_student_code),
        anon_student_id: anonMap.get(String(i.participant_id)) ?? '',
        condition_label: String(i.condition_label),
        route_variant: String(vOrEmpty(i.route_variant)),
        page_slug: String(i.page_slug),
        container_label: String(i.container_label),
        page_label: String(i.page_label),
        activity_id: String(i.activity_id),
        part_id: String(i.part_id),
        activity_subtype: String(i.activity_subtype),
        tutor_flag: String(i.tutor_flag),
        assessment_phase: i.assessment_phase ? String(i.assessment_phase) : '',
        quiz_attempt_number: i.quiz_attempt_number != null ? Number(i.quiz_attempt_number) : '',
        quiz_form_id: i.quiz_form_id ? String(i.quiz_form_id) : '',
        context_message_id: String(i.context_message_id),
        transaction_id: String(i.transaction_id),
        attempt_number_on_item: Number(i.attempt_number_on_item),
        learner_input_text: String(i.learner_input_text),
        is_correct: Boolean(i.is_correct),
        score: Number(i.score),
        max_score: Number(i.max_score),
        kc_labels: Array.isArray(i.kc_labels_json) ? i.kc_labels_json.join(' | ') : '',
        occurred_at: String(i.occurred_at),
      }))

      const headers = [
        'interaction_id',
        'student_id',
        'anon_student_id',
        'condition_label',
        'route_variant',
        'page_slug',
        'container_label',
        'page_label',
        'activity_id',
        'part_id',
        'activity_subtype',
        'tutor_flag',
        'assessment_phase',
        'quiz_attempt_number',
        'quiz_form_id',
        'context_message_id',
        'transaction_id',
        'attempt_number_on_item',
        'learner_input_text',
        'is_correct',
        'score',
        'max_score',
        'kc_labels',
        'occurred_at',
      ]
      const csvLines = [
        headers.join(','),
        ...records.map(r => headers.map(h => csvCell((r as Record<string, unknown>)[h])).join(',')),
      ]
      return { records, csv: csvLines.join('\n') + '\n' }
    }

    if (params.kind === 'page_views') {
      const pageViews = await rows(
        db,
        `SELECT v.*, p.student_id AS research_student_code, c.label AS condition_label, c.route_variant
         FROM research_course_page_views v
         JOIN participants p ON p.id = v.participant_id
         JOIN conditions c ON c.id = v.condition_id
         WHERE v.study_id = ?
         ORDER BY v.entered_at ASC, v.id ASC`,
        [params.studyId]
      )

      const records = pageViews.map(v => ({
        page_view_id: String(v.id),
        student_id: String(v.research_student_code),
        condition_label: String(v.condition_label),
        route_variant: String(v.route_variant ?? ''),
        session_key: String(v.session_key),
        page_slug: String(v.page_slug),
        page_title: String(v.page_title),
        route_kind: String(v.route_kind),
        navigation_from_slug: v.navigation_from_slug ? String(v.navigation_from_slug) : '',
        navigation_trigger: String(v.navigation_trigger),
        quiz_attempt_id: v.quiz_attempt_id ? String(v.quiz_attempt_id) : '',
        optional_section_opened: Boolean(v.optional_section_opened),
        optional_section_opened_at: v.optional_section_opened_at
          ? String(v.optional_section_opened_at)
          : '',
        video_played: Boolean(v.video_played),
        entered_at: String(v.entered_at),
        last_heartbeat_at: String(v.last_heartbeat_at),
        exited_at: v.exited_at ? String(v.exited_at) : '',
        active_visible_ms: Number(v.active_visible_ms),
      }))

      const headers = [
        'page_view_id',
        'student_id',
        'condition_label',
        'route_variant',
        'session_key',
        'page_slug',
        'page_title',
        'route_kind',
        'navigation_from_slug',
        'navigation_trigger',
        'quiz_attempt_id',
        'optional_section_opened',
        'optional_section_opened_at',
        'video_played',
        'entered_at',
        'last_heartbeat_at',
        'exited_at',
        'active_visible_ms',
      ]
      const csvLines = [
        headers.join(','),
        ...records.map(r => headers.map(h => csvCell((r as Record<string, unknown>)[h])).join(',')),
      ]
      return { records, csv: csvLines.join('\n') + '\n' }
    }

    const attempts = await rows(
      db,
      `SELECT a.*, p.student_id AS research_student_code, c.label AS condition_label, c.route_variant
       FROM research_course_quiz_attempts a
       JOIN participants p ON p.id = a.participant_id
       JOIN conditions c ON c.id = a.condition_id
       WHERE a.study_id = ?
       ORDER BY p.student_id ASC, a.assessment_phase ASC, a.attempt_number ASC`,
      [params.studyId]
    )

    // Primary unconfounded post-test outcome is each participant's first evaluated post_test attempt (Form_B)
    const firstEvaluatedPostByParticipant = new Map<string, number>()
    for (const a of attempts) {
      const phase = String(a.assessment_phase ?? 'post_test')
      if (
        phase === 'post_test' &&
        a.status === 'evaluated' &&
        !firstEvaluatedPostByParticipant.has(String(a.participant_id))
      ) {
        firstEvaluatedPostByParticipant.set(String(a.participant_id), Number(a.attempt_number))
      }
    }

    const records = attempts.map(a => {
      const phase = String(a.assessment_phase ?? 'post_test')
      const isPrimary =
        phase === 'post_test' &&
        a.status === 'evaluated' &&
        firstEvaluatedPostByParticipant.get(String(a.participant_id)) === Number(a.attempt_number)
      return {
        quiz_attempt_id: String(a.id),
        student_id: String(a.research_student_code),
        condition_label: String(a.condition_label),
        route_variant: String(vOrEmpty(a.route_variant)),
        assessment_phase: phase,
        attempt_number: Number(a.attempt_number),
        form_id: String(a.form_id),
        status: String(a.status),
        is_primary_study_outcome: isPrimary,
        raw_score: a.raw_score != null ? Number(a.raw_score) : '',
        max_score: Number(a.max_score ?? 10),
        score_pct: a.score_pct != null ? Number(a.score_pct) : '',
        reference_visited: Boolean(a.reference_visited),
        started_at: String(a.started_at),
        submitted_at: a.submitted_at ? String(a.submitted_at) : '',
      }
    })

    const headers = [
      'quiz_attempt_id',
      'student_id',
      'condition_label',
      'route_variant',
      'assessment_phase',
      'attempt_number',
      'form_id',
      'status',
      'is_primary_study_outcome',
      'raw_score',
      'max_score',
      'score_pct',
      'reference_visited',
      'started_at',
      'submitted_at',
    ]
    const csvLines = [
      headers.join(','),
      ...records.map(r => headers.map(h => csvCell((r as Record<string, unknown>)[h])).join(',')),
    ]
    return { records, csv: csvLines.join('\n') + '\n' }
  })
}

function vOrEmpty(val: unknown): string {
  return val ? String(val) : ''
}
