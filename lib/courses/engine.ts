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
  packageHasPreTest,
  resolveOpenEndedEvaluationMode,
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
  type OpenEndedEvaluationMode,
  type ReadabilityWorksheetSpec,
  type ShortAnswerActivitySpec,
  type WorkedRedesignCard,
} from './registry'
import {
  buildAllowedCatalogSets,
  serializeDataShopTutorMessageXmlV4,
  type DataShopInteractionRecord,
} from './datashop-xml'
import { evaluateWithGeminiTutor } from './gemini-tutor'
import {
  gradeOpenEndedActivity,
  sanitizeCompositionMeta,
  type CompositionProvenanceMeta,
} from './ai-open-grader'
import { diagnoseOrderingSubmission } from './ordering-feedback'
import { ensureParticipantCertificateInTx } from '@/lib/certificates'
import { queueManualGradeNotificationEmailInTx } from '@/lib/mysql/mail'

export const WORKSHEET_META_KEYS = new Set<string>([
  '__app1_name',
  '__app1_screenshot_url',
  '__app2_name',
  '__app2_screenshot_url',
  '__genai_used',
  '__genai_mla_citation',
])

export function isValidHttpsShareUrl(raw: unknown): boolean {
  if (typeof raw !== 'string') return false
  const trimmed = raw.trim()
  if (trimmed.length < 12 || trimmed.length > 1000 || /\s/.test(trimmed)) return false
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:' && parsed.hostname.includes('.') && parsed.hostname.length >= 4
  } catch {
    return false
  }
}

export interface AiTurnClientRecord {
  turnNumber: number
  learnerDiagnosisText: string
  learnerRedesignText: string
  allCriteriaMet: boolean
  errorLabel: string
  tutorMessageText: string
  workedSolutionShown: boolean
  scenarioResolved: boolean
  occurredAt: string
}

export interface AiArenaClientState {
  arenaId: string
  tutorMode: 'early_worked' | 'socratic'
  durationLimitMs: number
  elapsedActiveMs: number
  status: 'active' | 'completed'
  completedReason: string | null
  currentScenarioIndex: number
  completedScenarioIds: string[]
  turnsByScenario: Record<string, AiTurnClientRecord[]>
  resolvedRedesigns: Record<string, WorkedRedesignCard>
}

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

function resolveShortAnswerMaxPoints(act: ShortAnswerActivitySpec): number {
  if (act.maxPoints && act.maxPoints > 0) return Math.round(act.maxPoints * 100) / 100
  const criteriaSum = (act.rubricCriteria ?? []).reduce(
    (acc, c) => acc + Math.max(0, Number(c.points) || 0),
    0
  )
  return criteriaSum > 0 ? Math.round(criteriaSum * 100) / 100 : 1
}

function computeFormMaxScore(pkg: CoursePackageSpec, activityIds: string[]): number {
  let total = 0
  for (const aid of activityIds) {
    const act = pkg.activities[aid]
    if (act?.subtype === 'oli_short_answer') {
      total += resolveShortAnswerMaxPoints(act)
    } else {
      total += 1
    }
  }
  return Math.round(total * 100) / 100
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

  if (act.subtype === 'oli_ai_tutor') {
    throw new StudyError('AI tutor activities must be submitted via ai_tutor_turn.')
  }

  if (act.subtype === 'oli_short_answer') {
    throw new StudyError('Short-answer activities must be evaluated via gradeOpenEndedActivity.')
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
  const feedbackShownText = isCorrect
    ? act.correctFeedback
    : diagnoseOrderingSubmission(act, selectedChoiceIds, options)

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
  subtype?: 'oli_multiple_choice' | 'oli_short_answer'
  stem: string
  choices: { id: string; text: string }[]
  selectedChoiceId: string
  correctChoiceId: string
  learnerResponseText?: string
  modelAnswer?: string
  score?: number
  maxScore?: number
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
  status: 'in_progress' | 'pending_review' | 'evaluated'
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
  overallFeedbackText?: string | null
  gradedAt?: string | null
}

function buildEvaluatedQuizItems(
  pkg: CoursePackageSpec,
  itemIds: string[],
  answersMap: Record<string, string>,
  savedInteractionsByActivity?: Map<string, Row>
): EvaluatedQuizItemReview[] {
  return itemIds.map(aid => {
    const act = pkg.activities[aid]
    if (!act || (act.subtype !== 'oli_multiple_choice' && act.subtype !== 'oli_short_answer')) {
      throw new Error(`Invalid quiz item ${aid}`)
    }
    if (act.subtype === 'oli_short_answer') {
      const saved = savedInteractionsByActivity?.get(aid)
      const maxScore = saved?.max_score != null ? Number(saved.max_score) : resolveShortAnswerMaxPoints(act)
      const score = saved?.score != null ? Number(saved.score) : 0
      return {
        activityId: act.activityId,
        subtype: 'oli_short_answer',
        stem: act.stem,
        choices: [],
        selectedChoiceId: '',
        correctChoiceId: '',
        learnerResponseText: String(saved?.learner_input_text ?? answersMap[aid] ?? ''),
        modelAnswer: act.modelAnswer,
        score,
        maxScore,
        isCorrect: Boolean(saved?.is_correct),
        feedbackShownText: String(saved?.feedback_shown_text ?? ''),
        explanationText: act.explanation,
        kcLabels: act.kcLabels,
      }
    }
    const selectedId = answersMap[aid] ?? ''
    const selectedChoice = act.choices.find(c => c.id === selectedId)
    const correctChoice = act.choices.find(c => c.isCorrect)!
    const isCorrect = Boolean(selectedChoice?.isCorrect)
    return {
      activityId: act.activityId,
      subtype: 'oli_multiple_choice',
      stem: act.stem,
      choices: act.choices.map(c => ({ id: c.id, text: c.text })),
      selectedChoiceId: selectedId,
      correctChoiceId: correctChoice.id,
      score: isCorrect ? 1 : 0,
      maxScore: 1,
      isCorrect,
      feedbackShownText: selectedChoice?.feedback ?? '',
      explanationText: act.explanation,
      kcLabels: act.kcLabels,
    }
  })
}

async function loadQuizInteractionsByAttemptMap(
  db: Connection,
  participantId: string
): Promise<Map<string, Map<string, Row>>> {
  const itemRows = await rows(
    db,
    `SELECT quiz_attempt_id, activity_id, learner_input_text, is_correct, score, max_score, feedback_shown_text
     FROM course_item_interactions
     WHERE participant_id=? AND tutor_flag='test' AND quiz_attempt_id IS NOT NULL
     ORDER BY occurred_at ASC`,
    [participantId]
  )
  const map = new Map<string, Map<string, Row>>()
  for (const r of itemRows) {
    const qid = String(r.quiz_attempt_id)
    let inner = map.get(qid)
    if (!inner) {
      inner = new Map<string, Row>()
      map.set(qid, inner)
    }
    inner.set(String(r.activity_id), r)
  }
  return map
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
    maxScore: Number(q.max_score ?? computeFormMaxScore(pkg, itemIds)),
    draftAnswers,
    questions: status === 'in_progress'
      ? itemIds.map(aid => sanitizeActivityForClient(pkg.activities[aid]))
      : [],
  }
}

async function loadManualReviewsByAttemptMap(
  db: Connection,
  participantId: string
): Promise<Map<string, Row>> {
  const reviewRows = await rows(
    db,
    `SELECT quiz_attempt_id, overall_feedback_text, graded_at
     FROM course_manual_grade_reviews
     WHERE participant_id=?
     ORDER BY graded_at ASC`,
    [participantId]
  )
  const map = new Map<string, Row>()
  for (const r of reviewRows) {
    map.set(String(r.quiz_attempt_id), r)
  }
  return map
}

function formatPostQuizRowsForClient(
  pkg: CoursePackageSpec,
  postRows: Row[],
  quizInteractionsByAttempt?: Map<string, Map<string, Row>>,
  manualReviewsByAttempt?: Map<string, Row>
): QuizAttemptClientView[] {
  let runningBest = 0
  let runningEvalCount = 0

  return postRows.map(q => {
    const itemIds: string[] = Array.isArray(q.item_order_json) ? q.item_order_json : []
    const draftAnswers: Record<string, string> =
      q.draft_answers_json && typeof q.draft_answers_json === 'object' ? q.draft_answers_json : {}
    const status = q.status as 'in_progress' | 'pending_review' | 'evaluated'
    const scorePct = q.score_pct != null ? Number(q.score_pct) : null
    const attemptNumber = Number(q.attempt_number)
    const nextForm = resolveQuizFormForAttempt(pkg, attemptNumber + 1)
    const currentForm = resolveQuizFormForAttempt(pkg, attemptNumber)
    const manualReview = manualReviewsByAttempt?.get(String(q.id))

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
      maxScore: Number(q.max_score ?? computeFormMaxScore(pkg, itemIds)),
      scorePct,
      referenceVisited: Boolean(q.reference_visited),
      nudgeMode,
      nextRetryFormLabel: nextForm.label,
      draftAnswers,
      questions: itemIds.map(aid => sanitizeActivityForClient(pkg.activities[aid])),
      evaluatedItems:
        status === 'evaluated'
          ? buildEvaluatedQuizItems(
              pkg,
              itemIds,
              draftAnswers,
              quizInteractionsByAttempt?.get(String(q.id))
            )
          : null,
      overallFeedbackText: manualReview?.overall_feedback_text
        ? String(manualReview.overall_feedback_text)
        : null,
      gradedAt: manualReview?.graded_at ? String(manualReview.graded_at) : null,
    }
  })
}

async function loadOrInitializeAiArenaState(
  db: Connection,
  ctx: VerifiedCourseContext,
  pageSpec: CoursePageSpec
): Promise<AiArenaClientState | null> {
  const arenaBlock = pageSpec.blocks.find(b => b.kind === 'timed_ai_arena')
  if (!arenaBlock || arenaBlock.kind !== 'timed_ai_arena') return null

  const tutorMode: 'early_worked' | 'socratic' =
    ctx.variant === 'socratic' ? 'socratic' : 'early_worked'
  const durationLimitMs = Math.max(1000, Math.round(arenaBlock.durationSeconds * 1000))

  if (ctx.isWithdrawn || !researchCollectionEnabled()) {
    return {
      arenaId: arenaBlock.arenaId,
      tutorMode,
      durationLimitMs,
      elapsedActiveMs: 0,
      status: 'active',
      completedReason: null,
      currentScenarioIndex: 0,
      completedScenarioIds: [],
      turnsByScenario: {},
      resolvedRedesigns: {},
    }
  }

  const nowIso = new Date().toISOString()
  await db.query(
    `INSERT IGNORE INTO course_practice_timers
     (id, study_id, participant_id, condition_id, page_slug, duration_limit_ms, elapsed_active_ms,
      current_scenario_index, completed_scenario_ids_json, status, completed_reason, started_at, last_synced_at, completed_at)
     VALUES (?, ?, ?, ?, ?, ?, 0, 0, ?, 'active', NULL, ?, ?, NULL)`,
    [
      randomUUID(),
      ctx.participant.study_id,
      ctx.participant.id,
      ctx.condition.id,
      pageSpec.slug,
      durationLimitMs,
      sqlValue('completed_scenario_ids_json', []),
      sqlValue('started_at', nowIso),
      sqlValue('last_synced_at', nowIso),
    ]
  )

  const [timerRow] = await rows(
    db,
    'SELECT * FROM course_practice_timers WHERE participant_id=? AND page_slug=? LIMIT 1',
    [ctx.participant.id, pageSpec.slug]
  )

  const turnRows = await rows(
    db,
    `SELECT * FROM course_ai_tutor_turns
     WHERE participant_id=? AND page_slug=?
     ORDER BY turn_number ASC, occurred_at ASC`,
    [ctx.participant.id, pageSpec.slug]
  )

  const turnsByScenario: Record<string, AiTurnClientRecord[]> = {}
  const resolvedSet = new Set<string>(
    Array.isArray(timerRow?.completed_scenario_ids_json)
      ? timerRow.completed_scenario_ids_json.map(String)
      : []
  )

  for (const tr of turnRows) {
    const aid = String(tr.activity_id)
    if (!turnsByScenario[aid]) turnsByScenario[aid] = []
    const scenarioResolved = Boolean(tr.scenario_resolved)
    const workedSolutionShown = Boolean(tr.worked_solution_shown)
    if (scenarioResolved || workedSolutionShown) resolvedSet.add(aid)
    turnsByScenario[aid].push({
      turnNumber: Number(tr.turn_number),
      learnerDiagnosisText: String(tr.learner_diagnosis_text),
      learnerRedesignText: String(tr.learner_redesign_text),
      allCriteriaMet: Boolean(tr.all_criteria_met),
      errorLabel: String(tr.error_label),
      tutorMessageText: String(tr.tutor_message_text),
      workedSolutionShown,
      scenarioResolved,
      occurredAt: String(tr.occurred_at),
    })
  }

  // Only reveal workedRedesign for scenarios that have been resolved on the server
  const resolvedRedesigns: Record<string, WorkedRedesignCard> = {}
  for (const sid of resolvedSet) {
    const act = ctx.pkg.activities[sid]
    if (act && act.subtype === 'oli_ai_tutor') {
      resolvedRedesigns[sid] = act.workedRedesign
    }
  }

  return {
    arenaId: arenaBlock.arenaId,
    tutorMode,
    durationLimitMs: Number(timerRow?.duration_limit_ms ?? durationLimitMs),
    elapsedActiveMs: Number(timerRow?.elapsed_active_ms ?? 0),
    status: (timerRow?.status === 'completed' ? 'completed' : 'active') as 'active' | 'completed',
    completedReason: timerRow?.completed_reason ? String(timerRow.completed_reason) : null,
    currentScenarioIndex: Math.max(
      0,
      Math.min(
        arenaBlock.scenarioIds.length - 1,
        Number(timerRow?.current_scenario_index ?? 0)
      )
    ),
    completedScenarioIds: [...resolvedSet],
    turnsByScenario,
    resolvedRedesigns,
  }
}

function computeSequentialCourseProgress(
  pkg: CoursePackageSpec,
  variant: NativeRouteVariant,
  attemptedActivityIds: Set<string>
): {
  completedTopicSlugs: string[]
  allTopicsCompleted: boolean
  frontierSlug: string | null
  isSlugUnlocked: (slug: string) => boolean
} {
  const routeSpec = pkg.routes[variant]
  const topicSlugs = routeSpec.primarySequence.filter(
    slug => pkg.pages[slug]?.routeKind === 'primary_topic'
  )
  const completedTopicSlugs: string[] = []
  let frontierSlug: string | null = null

  for (const slug of topicSlugs) {
    const { primaryIds } = collectPageActivityIds(pkg.pages[slug])
    const allAttempted = [...primaryIds].every(aid => attemptedActivityIds.has(aid))
    if (allAttempted) {
      completedTopicSlugs.push(slug)
    } else if (frontierSlug === null) {
      frontierSlug = slug
    }
  }

  const allTopicsCompleted = frontierSlug === null
  const frontierIdx =
    frontierSlug !== null ? routeSpec.primarySequence.indexOf(frontierSlug) : Number.MAX_SAFE_INTEGER

  const isSlugUnlocked = (slug: string): boolean => {
    if (!pkg.requireAllPageActivitiesCompleted) return true
    const targetPage = pkg.pages[slug]
    if (!targetPage) return false
    if (
      targetPage.routeKind === 'welcome' ||
      targetPage.routeKind === 'pre_test' ||
      targetPage.routeKind === 'pretraining'
    ) {
      return true
    }
    if (allTopicsCompleted) return true
    if (targetPage.routeKind === 'post_quiz' || targetPage.routeKind === 'reference_page') {
      return false
    }
    if (targetPage.routeKind === 'primary_topic') {
      const idx = routeSpec.primarySequence.indexOf(slug)
      return idx !== -1 && idx <= frontierIdx
    }
    return true
  }

  return {
    completedTopicSlugs,
    allTopicsCompleted,
    frontierSlug,
    isSlugUnlocked,
  }
}

async function loadAttemptedTutorActivityIds(
  db: Connection,
  participantId: string
): Promise<Set<string>> {
  const attemptedRows = await rows(
    db,
    "SELECT DISTINCT activity_id FROM course_item_interactions WHERE participant_id=? AND tutor_flag='tutor'",
    [participantId]
  )
  return new Set(attemptedRows.map(r => String(r.activity_id)))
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
    const hasPreTest = packageHasPreTest(ctx.pkg)

    // Load all Pre-Test and Post-Test rows first so routing guards know Pre-Test status
    const allQuizRows = await rows(
      db,
      'SELECT * FROM course_quiz_attempts WHERE participant_id=? ORDER BY attempt_number ASC',
      [ctx.participant.id]
    )
    const preTestRow = allQuizRows.find(r => (r.assessment_phase ?? 'post_test') === 'pre_test')
    const postQuizRows = allQuizRows.filter(r => (r.assessment_phase ?? 'post_test') === 'post_test')

    // Load saved tutor item state up-front so sequential LO gating & page progress are authoritative
    const savedTutorRows = await rows(
      db,
      `SELECT activity_id, selected_choice_ids, learner_input_text, is_correct, score, max_score,
              feedback_shown_text, attempt_number_on_item, evaluation_mode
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
        lastLearnerInputText?: string
        isCorrect: boolean
        score?: number
        maxScore?: number
        evaluationMode?: OpenEndedEvaluationMode
        modelAnswer?: string
        selfCheckPoints?: string[]
        feedbackShownText: string
      }
    > = {}
    for (const r of savedTutorRows) {
      const act = ctx.pkg.activities[r.activity_id]
      tutorProgress[r.activity_id] = {
        attempts: Number(r.attempt_number_on_item),
        lastSelectedChoiceIds: Array.isArray(r.selected_choice_ids) ? r.selected_choice_ids : [],
        ...(act?.subtype === 'oli_short_answer' && {
          lastLearnerInputText: String(r.learner_input_text ?? ''),
          score: r.score != null ? Number(r.score) : undefined,
          maxScore: r.max_score != null ? Number(r.max_score) : resolveShortAnswerMaxPoints(act),
          evaluationMode:
            (r.evaluation_mode as OpenEndedEvaluationMode | null) ?? resolveOpenEndedEvaluationMode(act),
          modelAnswer: act.modelAnswer,
          selfCheckPoints: Array.isArray(act.selfCheckPoints) ? act.selfCheckPoints : [],
        }),
        isCorrect: Boolean(r.is_correct),
        feedbackShownText: String(r.feedback_shown_text ?? ''),
      }
    }

    const seqProgress = computeSequentialCourseProgress(
      ctx.pkg,
      ctx.variant,
      new Set(Object.keys(tutorProgress))
    )

    // Determine active page slug
    const firstLessonSlug =
      routeSpec.primarySequence.find(slug => {
        const rk = ctx.pkg.pages[slug]?.routeKind
        return rk !== 'welcome' && rk !== 'pre_test'
      }) ?? routeSpec.entryPageSlug

    let activeSlug = Boolean(ctx.participant.completed_course)
      ? firstLessonSlug
      : routeSpec.entryPageSlug
    if (params.requestedSlug && isSlugAllowedForVariant(ctx.pkg, ctx.variant, params.requestedSlug)) {
      activeSlug = params.requestedSlug
    } else if (!ctx.isWithdrawn) {
      const [lastView] = await rows(
        db,
        'SELECT page_slug FROM course_page_views WHERE participant_id=? ORDER BY entered_at DESC LIMIT 1',
        [ctx.participant.id]
      )
      if (lastView?.page_slug && isSlugAllowedForVariant(ctx.pkg, ctx.variant, lastView.page_slug)) {
        const lastKind = ctx.pkg.pages[String(lastView.page_slug)]?.routeKind
        if (
          Boolean(ctx.participant.completed_course) &&
          (lastKind === 'welcome' || lastKind === 'pre_test')
        ) {
          activeSlug = firstLessonSlug
        } else if (lastKind === 'pre_test' && preTestRow?.status === 'evaluated') {
          activeSlug = firstLessonSlug
        } else {
          activeSlug = String(lastView.page_slug)
        }
      }
    }

    if (
      ctx.pkg.requireAllPageActivitiesCompleted &&
      !ctx.isWithdrawn &&
      !ctx.participant.completed_course &&
      !seqProgress.isSlugUnlocked(activeSlug) &&
      seqProgress.frontierSlug
    ) {
      activeSlug = seqProgress.frontierSlug
    }

    const pageSpec: CoursePageSpec = resolvePageForVariant(ctx.pkg, ctx.variant, activeSlug)
    const { primaryIds, optionalIds } = collectPageActivityIds(pageSpec)
    const pageActivities: Record<string, ClientSafeActivity> = {}
    for (const aid of [...primaryIds, ...optionalIds]) {
      const act = ctx.pkg.activities[aid]
      if (act) pageActivities[aid] = sanitizeActivityForClient(act)
    }

    const aiArenaState = await loadOrInitializeAiArenaState(db, ctx, pageSpec)

    const visitedRows = await rows(
      db,
      'SELECT DISTINCT page_slug FROM course_page_views WHERE participant_id=?',
      [ctx.participant.id]
    )
    const visitedSlugs = visitedRows.map(r => String(r.page_slug))

    const quizInteractionsByAttempt =
      postQuizRows.length > 0
        ? await loadQuizInteractionsByAttemptMap(db, String(ctx.participant.id))
        : undefined
    const manualReviewsByAttempt =
      postQuizRows.length > 0
        ? await loadManualReviewsByAttemptMap(db, String(ctx.participant.id))
        : undefined
    const preTestAttempt = preTestRow ? formatPreTestRowForClient(ctx.pkg, preTestRow) : null
    const quizAttempts = formatPostQuizRowsForClient(
      ctx.pkg,
      postQuizRows,
      quizInteractionsByAttempt,
      manualReviewsByAttempt
    )

    const evaluatedQuizCount = quizAttempts.filter(a => a.status === 'evaluated').length
    const pendingReviewQuizCount = quizAttempts.filter(a => a.status === 'pending_review').length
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
      hasPreTest,
      requireAllPageActivitiesCompleted: Boolean(ctx.pkg.requireAllPageActivitiesCompleted),
      postQuizMode: ctx.pkg.postQuizMode ?? 'standard_auto',
      worksheetSpec: ctx.pkg.worksheetSpec ?? null,
      variant: ctx.variant,
      routeLabel: routeSpec.label,
      primarySequence: routeSpec.primarySequence.map(slug => ({
        slug,
        title: ctx.pkg.pages[slug].title,
        routeKind: ctx.pkg.pages[slug].routeKind,
      })),
      visitedSlugs,
      completedTopicSlugs: seqProgress.completedTopicSlugs,
      isWithdrawn: ctx.isWithdrawn,
      completedCourse: Boolean(ctx.participant.completed_course),
      preTestCompleted: !hasPreTest || preTestAttempt?.status === 'evaluated',
      preTestAttempt,
      evaluatedQuizCount,
      pendingReviewQuizCount,
      bestQuizScorePct,
      activePage: pageSpec,
      pageActivities,
      aiArenaState,
      tutorProgress,
      quizAttempts,
    }
  })
}

export type CourseTelemetryEvent =
  | 'page_enter'
  | 'page_heartbeat'
  | 'page_exit'
  | 'nav_continue_click'
  | 'nav_previous_click'
  | 'course_finish_click'
  | 'optional_open'
  | 'optional_close'
  | 'carousel_nav_click'
  | 'ordering_reorder'
  | 'quiz_attempt_review_switch'
  | 'copy_blocked'
  | 'paste_blocked'
  | 'print_blocked'
  | 'assessment_focus_lost'
  | 'transcript_toggle'
  | 'video_play'
  | 'video_pause'
  | 'video_seek'
  | 'video_progress'
  | 'video_ended'

export function mergeWatchedSecondRanges(
  existing: unknown,
  incoming: unknown,
  durationCapS?: number | null
): [number, number][] {
  const maxCap =
    durationCapS != null && Number.isFinite(durationCapS) && durationCapS > 0
      ? Math.max(1, Math.ceil(durationCapS))
      : 7200
  const rawPairs: [number, number][] = []

  const collect = (src: unknown) => {
    if (!Array.isArray(src)) return
    for (const entry of src) {
      if (!Array.isArray(entry) || entry.length < 2) continue
      const s = Math.max(0, Math.floor(Number(entry[0])))
      const e = Math.min(maxCap, Math.ceil(Number(entry[1])))
      if (Number.isFinite(s) && Number.isFinite(e) && e > s) {
        rawPairs.push([s, e])
      }
    }
  }

  collect(existing)
  collect(incoming)
  if (rawPairs.length === 0) return []

  rawPairs.sort((a, b) => (a[0] !== b[0] ? a[0] - b[0] : a[1] - b[1]))
  const merged: [number, number][] = [rawPairs[0]]
  for (let i = 1; i < rawPairs.length; i++) {
    const cur = merged[merged.length - 1]
    const next = rawPairs[i]
    if (next[0] <= cur[1]) {
      cur[1] = Math.max(cur[1], next[1])
    } else {
      merged.push([next[0], next[1]])
    }
  }
  return merged
}

export function sumWatchedRangesSeconds(ranges: [number, number][]): number {
  let total = 0
  for (const [s, e] of ranges) {
    if (e > s) total += e - s
  }
  return total
}

function computeViewInteractionSpanMs(v: Row): {
  spanMs: number
  boundarySource: 'exit_button' | 'last_interaction' | 'none'
} {
  const startMs = v.entered_at ? Date.parse(String(v.entered_at)) : NaN
  if (!Number.isFinite(startMs)) return { spanMs: 0, boundarySource: 'none' }
  if (v.exit_button_clicked_at) {
    const endMs = Date.parse(String(v.exit_button_clicked_at))
    if (Number.isFinite(endMs) && endMs >= startMs) {
      return { spanMs: Math.round(endMs - startMs), boundarySource: 'exit_button' }
    }
  }
  if (v.last_interaction_at) {
    const endMs = Date.parse(String(v.last_interaction_at))
    if (Number.isFinite(endMs) && endMs >= startMs) {
      return { spanMs: Math.round(endMs - startMs), boundarySource: 'last_interaction' }
    }
  }
  return { spanMs: 0, boundarySource: 'none' }
}

async function resolvePageViewSessionMeta(
  db: Connection,
  participantId: string,
  pageViewId?: string | null,
  fallbackSessionKey?: string | null,
  fallbackSlug?: string | null
): Promise<{ validPageViewId: string | null; sessionKey: string; pageSlug: string }> {
  const cleanFallbackKey = String(fallbackSessionKey || 'default').slice(0, 64)
  const cleanFallbackSlug = String(fallbackSlug || 'unknown').slice(0, 64)
  if (!pageViewId) {
    return { validPageViewId: null, sessionKey: cleanFallbackKey, pageSlug: cleanFallbackSlug }
  }
  const [pv] = await rows(
    db,
    'SELECT id, session_key, page_slug FROM course_page_views WHERE id=? AND participant_id=? LIMIT 1',
    [pageViewId, participantId]
  )
  if (!pv) {
    return { validPageViewId: null, sessionKey: cleanFallbackKey, pageSlug: cleanFallbackSlug }
  }
  return {
    validPageViewId: String(pv.id),
    sessionKey: String(pv.session_key || cleanFallbackKey).slice(0, 64),
    pageSlug: String(pv.page_slug || cleanFallbackSlug).slice(0, 64),
  }
}

async function appendCourseEventAndTouchView(
  db: Connection,
  params: {
    studyId: string
    participantId: string
    conditionId: string
    pageViewId?: string | null
    fallbackSessionKey?: string | null
    id?: string
    pageSlug: string
    eventType: string
    activityId?: string | null
    quizAttemptId?: string | null
    mediaPositionS?: number | null
    metadata?: Record<string, unknown> | null
    occurredIso: string
    touchInteraction?: boolean
    stampExitTrigger?: string | null
  }
) {
  const pvMeta = await resolvePageViewSessionMeta(
    db,
    params.participantId,
    params.pageViewId,
    params.fallbackSessionKey,
    params.pageSlug
  )

  await insert(db, 'course_events', {
    id: params.id ?? randomUUID(),
    study_id: params.studyId,
    participant_id: params.participantId,
    condition_id: params.conditionId,
    session_key: pvMeta.sessionKey,
    page_view_id: pvMeta.validPageViewId,
    page_slug: String(params.pageSlug || pvMeta.pageSlug).slice(0, 64),
    event_type: String(params.eventType).slice(0, 48),
    activity_id: params.activityId ? String(params.activityId).slice(0, 64) : null,
    quiz_attempt_id: params.quizAttemptId ? String(params.quizAttemptId).slice(0, 36) : null,
    media_position_s:
      params.mediaPositionS != null && Number.isFinite(Number(params.mediaPositionS))
        ? Math.max(0, Math.round(Number(params.mediaPositionS) * 100) / 100)
        : null,
    metadata_json: params.metadata ?? null,
    occurred_at: params.occurredIso,
  })

  if (pvMeta.validPageViewId && (params.touchInteraction || params.stampExitTrigger)) {
    if (params.stampExitTrigger) {
      await db.query(
        `UPDATE course_page_views
         SET last_interaction_at = GREATEST(COALESCE(last_interaction_at, entered_at), ?),
             exit_button_clicked_at = ?,
             exit_trigger = ?,
             last_heartbeat_at = GREATEST(COALESCE(last_heartbeat_at, entered_at), ?)
         WHERE id = ? AND participant_id = ?`,
        [
          sqlValue('last_interaction_at', params.occurredIso),
          sqlValue('exit_button_clicked_at', params.occurredIso),
          String(params.stampExitTrigger).slice(0, 48),
          sqlValue('last_heartbeat_at', params.occurredIso),
          pvMeta.validPageViewId,
          params.participantId,
        ]
      )
    } else {
      await db.query(
        `UPDATE course_page_views
         SET last_interaction_at = GREATEST(COALESCE(last_interaction_at, entered_at), ?),
             last_heartbeat_at = GREATEST(COALESCE(last_heartbeat_at, entered_at), ?)
         WHERE id = ? AND participant_id = ?`,
        [
          sqlValue('last_interaction_at', params.occurredIso),
          sqlValue('last_heartbeat_at', params.occurredIso),
          pvMeta.validPageViewId,
          params.participantId,
        ]
      )
    }
  }
}

export async function recordPageTelemetry(params: {
  participantId: string
  userId: string
  userEmail: string
  event: CourseTelemetryEvent
  pageViewId?: string | null
  sessionKey: string
  pageSlug: string
  navigationFromSlug?: string | null
  navigationTrigger?: string
  targetSlug?: string | null
  activeVisibleMs?: number
  quizAttemptId?: string | null
  activityId?: string | null
  mediaPositionS?: number | null
  videoDurationS?: number | null
  videoWatchMs?: number | null
  watchedRanges?: [number, number][] | null
  metadata?: Record<string, unknown> | null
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
    const safeSessionKey = String(params.sessionKey || 'default').slice(0, 64)
    const safeVisibleMs = Math.max(
      0,
      Math.min(24 * 60 * 60 * 1000, Math.floor(Number(params.activeVisibleMs ?? 0)))
    )

    if (params.event === 'page_enter') {
      if (ctx.pkg.requireAllPageActivitiesCompleted && !ctx.participant.completed_course) {
        const attemptedIds = await loadAttemptedTutorActivityIds(db, String(ctx.participant.id))
        const seqProgress = computeSequentialCourseProgress(ctx.pkg, ctx.variant, attemptedIds)
        if (!seqProgress.isSlugUnlocked(pageSpec.slug)) {
          throw new StudyError(
            'Complete all required assessments on earlier Learning Objective pages before advancing.'
          )
        }
      }
      const id = randomUUID()
      const linkedQuizAttemptId = params.quizAttemptId ?? null
      const navFrom = params.navigationFromSlug
        ? String(params.navigationFromSlug).slice(0, 64)
        : null
      const navTrigger = String(params.navigationTrigger || 'initial_entry').slice(0, 40)

      await insert(db, 'course_page_views', {
        id,
        study_id: ctx.participant.study_id,
        participant_id: ctx.participant.id,
        condition_id: ctx.condition.id,
        session_key: safeSessionKey,
        page_slug: pageSpec.slug,
        page_title: pageSpec.title,
        route_kind: pageSpec.routeKind,
        navigation_from_slug: navFrom,
        navigation_trigger: navTrigger,
        quiz_attempt_id: linkedQuizAttemptId,
        optional_section_opened: false,
        optional_section_opened_at: null,
        video_played: false,
        entered_at: nowIso,
        last_heartbeat_at: nowIso,
        exited_at: null,
        active_visible_ms: 0,
        last_interaction_at: null,
        exit_button_clicked_at: null,
        exit_trigger: null,
        video_duration_s: null,
        video_watch_ms: 0,
        video_unique_seconds: 0,
        video_coverage_pct: 0,
        video_max_position_s: 0,
        video_watched_ranges_json: [],
        video_play_count: 0,
        video_pause_count: 0,
        video_seek_count: 0,
        video_completed: false,
      })

      await insert(db, 'course_events', {
        id: randomUUID(),
        study_id: ctx.participant.study_id,
        participant_id: ctx.participant.id,
        condition_id: ctx.condition.id,
        session_key: safeSessionKey,
        page_view_id: id,
        page_slug: pageSpec.slug,
        event_type: 'page_open',
        activity_id: null,
        quiz_attempt_id: linkedQuizAttemptId,
        media_position_s: null,
        metadata_json: {
          navigationFromSlug: navFrom,
          navigationTrigger: navTrigger,
        },
        occurred_at: nowIso,
      })

      return { ok: true, pageViewId: id, operationalOnly: false }
    }

    if (!params.pageViewId) {
      return { ok: true, pageViewId: null, operationalOnly: false }
    }

    // Helper to merge any supplied video metrics onto course_page_views
    const applyVideoMetricsUpdate = async (
      videoEvent: 'video_play' | 'video_pause' | 'video_seek' | 'video_progress' | 'video_ended' | null
    ) => {
      const [pv] = await rows(
        db,
        `SELECT id, video_played, video_duration_s, video_watch_ms, video_max_position_s,
                video_watched_ranges_json, video_play_count, video_pause_count, video_seek_count, video_completed
         FROM course_page_views
         WHERE id = ? AND participant_id = ? FOR UPDATE`,
        [params.pageViewId, ctx.participant.id]
      )
      if (!pv) return null

      const prevDuration = pv.video_duration_s != null ? Number(pv.video_duration_s) : null
      const incomingDuration =
        params.videoDurationS != null && Number.isFinite(Number(params.videoDurationS)) && Number(params.videoDurationS) > 0
          ? Math.round(Number(params.videoDurationS) * 100) / 100
          : null
      const durationS = incomingDuration ?? prevDuration

      const mergedRanges = mergeWatchedSecondRanges(
        pv.video_watched_ranges_json,
        params.watchedRanges,
        durationS
      )
      const uniqueSeconds = sumWatchedRangesSeconds(mergedRanges)
      const coveragePct =
        durationS && durationS > 0
          ? Math.min(100, Math.round((uniqueSeconds / durationS) * 10000) / 100)
          : 0

      const incomingWatchMs = Math.max(
        0,
        Math.min(24 * 60 * 60 * 1000, Math.floor(Number(params.videoWatchMs ?? 0)))
      )
      const nextWatchMs = Math.max(Number(pv.video_watch_ms ?? 0), incomingWatchMs)

      const posS =
        params.mediaPositionS != null && Number.isFinite(Number(params.mediaPositionS))
          ? Math.max(0, Math.round(Number(params.mediaPositionS) * 100) / 100)
          : 0
      const maxRangeEnd = mergedRanges.length > 0 ? mergedRanges[mergedRanges.length - 1][1] : 0
      const nextMaxPos = Math.max(Number(pv.video_max_position_s ?? 0), posS, maxRangeEnd)

      const nextPlayCount =
        Number(pv.video_play_count ?? 0) + (videoEvent === 'video_play' ? 1 : 0)
      const nextPauseCount =
        Number(pv.video_pause_count ?? 0) + (videoEvent === 'video_pause' ? 1 : 0)
      const nextSeekCount =
        Number(pv.video_seek_count ?? 0) + (videoEvent === 'video_seek' ? 1 : 0)
      const nextPlayed =
        Boolean(pv.video_played) || videoEvent === 'video_play' || nextWatchMs > 0 || uniqueSeconds > 0
      const nextCompleted =
        Boolean(pv.video_completed) || videoEvent === 'video_ended' || coveragePct >= 95

      const touchInteractionSql =
        videoEvent !== null
          ? 'last_interaction_at = GREATEST(COALESCE(last_interaction_at, entered_at), ?),'
          : ''
      const queryArgs: unknown[] = []
      if (videoEvent !== null) {
        queryArgs.push(sqlValue('last_interaction_at', nowIso))
      }
      queryArgs.push(
        nextPlayed,
        durationS,
        nextWatchMs,
        uniqueSeconds,
        coveragePct,
        nextMaxPos,
        sqlValue('video_watched_ranges_json', mergedRanges),
        nextPlayCount,
        nextPauseCount,
        nextSeekCount,
        nextCompleted,
        sqlValue('last_heartbeat_at', nowIso),
        safeVisibleMs,
        params.pageViewId,
        ctx.participant.id
      )

      await db.query(
        `UPDATE course_page_views
         SET ${touchInteractionSql}
             video_played = ?,
             video_duration_s = ?,
             video_watch_ms = ?,
             video_unique_seconds = ?,
             video_coverage_pct = ?,
             video_max_position_s = ?,
             video_watched_ranges_json = ?,
             video_play_count = ?,
             video_pause_count = ?,
             video_seek_count = ?,
             video_completed = ?,
             last_heartbeat_at = ?,
             active_visible_ms = GREATEST(active_visible_ms, ?)
         WHERE id = ? AND participant_id = ?`,
        queryArgs
      )

      return {
        posS,
        durationS,
        nextWatchMs,
        uniqueSeconds,
        coveragePct,
        nextPlayCount,
        nextPauseCount,
        nextSeekCount,
        nextCompleted,
      }
    }

    if (
      params.event === 'video_play' ||
      params.event === 'video_pause' ||
      params.event === 'video_seek' ||
      params.event === 'video_progress' ||
      params.event === 'video_ended'
    ) {
      const snap = await applyVideoMetricsUpdate(params.event)
      if (snap) {
        await insert(db, 'course_events', {
          id: randomUUID(),
          study_id: ctx.participant.study_id,
          participant_id: ctx.participant.id,
          condition_id: ctx.condition.id,
          session_key: safeSessionKey,
          page_view_id: params.pageViewId,
          page_slug: pageSpec.slug,
          event_type: params.event,
          activity_id: null,
          quiz_attempt_id: params.quizAttemptId ?? null,
          media_position_s: snap.posS,
          metadata_json: {
            videoDurationS: snap.durationS,
            videoWatchMs: snap.nextWatchMs,
            videoUniqueSeconds: snap.uniqueSeconds,
            videoCoveragePct: snap.coveragePct,
            ...(params.metadata ?? {}),
          },
          occurred_at: nowIso,
        })
      }
      return { ok: true, pageViewId: params.pageViewId, operationalOnly: false }
    }

    if (
      params.event === 'nav_continue_click' ||
      params.event === 'nav_previous_click' ||
      params.event === 'course_finish_click'
    ) {
      if (params.videoWatchMs != null || params.watchedRanges != null) {
        await applyVideoMetricsUpdate(null)
      }
      await db.query(
        'UPDATE course_page_views SET active_visible_ms=GREATEST(active_visible_ms, ?) WHERE id=? AND participant_id=?',
        [safeVisibleMs, params.pageViewId, ctx.participant.id]
      )
      await appendCourseEventAndTouchView(db, {
        studyId: ctx.participant.study_id,
        participantId: ctx.participant.id,
        conditionId: ctx.condition.id,
        pageViewId: params.pageViewId,
        fallbackSessionKey: safeSessionKey,
        pageSlug: pageSpec.slug,
        eventType: params.event,
        quizAttemptId: params.quizAttemptId ?? null,
        metadata: {
          targetSlug: params.targetSlug ?? null,
          navigationTrigger: params.navigationTrigger ?? null,
          activeVisibleMs: safeVisibleMs,
          ...(params.metadata ?? {}),
        },
        occurredIso: nowIso,
        touchInteraction: true,
        stampExitTrigger: params.event,
      })
      return { ok: true, pageViewId: params.pageViewId, operationalOnly: false }
    }

    if (params.event === 'optional_open') {
      await db.query(
        `UPDATE course_page_views
         SET optional_section_opened = TRUE,
             optional_section_opened_at = COALESCE(optional_section_opened_at, ?),
             active_visible_ms = GREATEST(active_visible_ms, ?)
         WHERE id = ? AND participant_id = ?`,
        [sqlValue('optional_section_opened_at', nowIso), safeVisibleMs, params.pageViewId, ctx.participant.id]
      )
      await appendCourseEventAndTouchView(db, {
        studyId: ctx.participant.study_id,
        participantId: ctx.participant.id,
        conditionId: ctx.condition.id,
        pageViewId: params.pageViewId,
        fallbackSessionKey: safeSessionKey,
        pageSlug: pageSpec.slug,
        eventType: 'optional_open',
        metadata: params.metadata ?? null,
        occurredIso: nowIso,
        touchInteraction: true,
      })
      return { ok: true, pageViewId: params.pageViewId, operationalOnly: false }
    }

    if (
      params.event === 'optional_close' ||
      params.event === 'carousel_nav_click' ||
      params.event === 'ordering_reorder' ||
      params.event === 'quiz_attempt_review_switch' ||
      params.event === 'copy_blocked' ||
      params.event === 'paste_blocked' ||
      params.event === 'print_blocked' ||
      params.event === 'assessment_focus_lost' ||
      params.event === 'transcript_toggle'
    ) {
      await db.query(
        'UPDATE course_page_views SET active_visible_ms=GREATEST(active_visible_ms, ?) WHERE id=? AND participant_id=?',
        [safeVisibleMs, params.pageViewId, ctx.participant.id]
      )
      await appendCourseEventAndTouchView(db, {
        studyId: ctx.participant.study_id,
        participantId: ctx.participant.id,
        conditionId: ctx.condition.id,
        pageViewId: params.pageViewId,
        fallbackSessionKey: safeSessionKey,
        pageSlug: pageSpec.slug,
        eventType: params.event,
        activityId: params.activityId ?? null,
        quizAttemptId: params.quizAttemptId ?? null,
        metadata: params.metadata ?? null,
        occurredIso: nowIso,
        touchInteraction: true,
      })
      return { ok: true, pageViewId: params.pageViewId, operationalOnly: false }
    }

    if (params.event === 'page_heartbeat') {
      if (params.videoWatchMs != null || params.watchedRanges != null) {
        await applyVideoMetricsUpdate(null)
      } else {
        await db.query(
          'UPDATE course_page_views SET last_heartbeat_at=?, active_visible_ms=GREATEST(active_visible_ms, ?) WHERE id=? AND participant_id=?',
          [sqlValue('last_heartbeat_at', nowIso), safeVisibleMs, params.pageViewId, ctx.participant.id]
        )
      }
      return { ok: true, pageViewId: params.pageViewId, operationalOnly: false }
    }

    // page_exit (flushes final visible/video state without mutating last_interaction_at or exit_button_clicked_at)
    if (params.videoWatchMs != null || params.watchedRanges != null) {
      await applyVideoMetricsUpdate(null)
    }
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
    const pvMeta = await resolvePageViewSessionMeta(
      db,
      ctx.participant.id,
      params.pageViewId,
      safeSessionKey,
      pageSpec.slug
    )
    if (pvMeta.validPageViewId) {
      await insert(db, 'course_events', {
        id: randomUUID(),
        study_id: ctx.participant.study_id,
        participant_id: ctx.participant.id,
        condition_id: ctx.condition.id,
        session_key: pvMeta.sessionKey,
        page_view_id: pvMeta.validPageViewId,
        page_slug: pageSpec.slug,
        event_type: 'page_exit',
        activity_id: null,
        quiz_attempt_id: params.quizAttemptId ?? null,
        media_position_s: null,
        metadata_json: { activeVisibleMs: safeVisibleMs },
        occurred_at: nowIso,
      })
    }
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
  learnerResponseText?: string
  compositionMeta?: Record<string, unknown> | CompositionProvenanceMeta | null
}) {
  // Fast lock-free check whether this formative activity is an open-ended item needing evaluation
  const openEndedCheck = await transaction(async db => {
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
    if (
      ctx.pkg.requireAllPageActivitiesCompleted &&
      !ctx.isWithdrawn &&
      !ctx.participant.completed_course
    ) {
      const attemptedIds = await loadAttemptedTutorActivityIds(db, String(ctx.participant.id))
      const seqProgress = computeSequentialCourseProgress(ctx.pkg, ctx.variant, attemptedIds)
      if (!seqProgress.isSlugUnlocked(pageSpec.slug)) {
        throw new StudyError(
          'Complete all required assessments on earlier Learning Objective pages before advancing.'
        )
      }
    }
    if (act.subtype !== 'oli_short_answer') {
      return null
    }
    const minChars = act.minChars ?? 15
    const maxChars = act.maxChars ?? 1500
    const rawText = String(params.learnerResponseText ?? '').trim().slice(0, maxChars)
    if (rawText.length < minChars) {
      throw new StudyError(`Please write at least ${minChars} characters explaining your reasoning before submitting.`)
    }
    return { act, rawText, isWithdrawn: ctx.isWithdrawn }
  })

  if (openEndedCheck) {
    const graded = await gradeOpenEndedActivity({
      activity: openEndedCheck.act,
      learnerResponse: openEndedCheck.rawText,
      compositionMeta: sanitizeCompositionMeta(params.compositionMeta),
    })

    if (openEndedCheck.isWithdrawn) {
      return {
        operationalOnly: true,
        activityId: openEndedCheck.act.activityId,
        attemptNumberOnItem: 1,
        isCorrect: graded.isCorrect,
        score: graded.score,
        maxScore: graded.maxScore,
        evaluationMode: graded.evaluationMode,
        modelAnswer: graded.modelAnswer,
        selfCheckPoints: graded.selfCheckPoints,
        feedbackShownText: graded.feedbackText,
      }
    }

    return transaction(async db => {
      const ctx = await loadVerifiedParticipantContext(
        db,
        params.participantId,
        params.userId,
        params.userEmail,
        true
      )
      if (!researchCollectionEnabled()) {
        throw new StudyError('Studies are not currently accepting research participation.')
      }
      const pageSpec = resolvePageForVariant(ctx.pkg, ctx.variant, params.pageSlug)
      const { optionalIds } = collectPageActivityIds(pageSpec)
      const isOptional = optionalIds.has(params.activityId)
      const act = openEndedCheck.act

      const priorRows = await rows(
        db,
        'SELECT context_message_id, attempt_number_on_item FROM course_item_interactions WHERE participant_id=? AND activity_id=? ORDER BY attempt_number_on_item DESC LIMIT 1',
        [ctx.participant.id, act.activityId]
      )
      const attemptNumberOnItem =
        priorRows.length > 0 ? Number(priorRows[0].attempt_number_on_item) + 1 : 1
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
        activity_subtype: 'oli_short_answer',
        tutor_flag: 'tutor',
        context_message_id: contextMessageId,
        transaction_id: transactionId,
        attempt_number_on_item: attemptNumberOnItem,
        selected_choice_ids: [],
        learner_input_text: openEndedCheck.rawText,
        is_correct: graded.isCorrect,
        score: graded.score,
        max_score: graded.maxScore,
        evaluation_mode: graded.evaluationMode,
        grading_metadata_json: graded.gradingMetadata,
        feedback_shown_text: graded.feedbackText,
        kc_labels_json: act.kcLabels,
        occurred_at: nowIso,
      })

      await appendCourseEventAndTouchView(db, {
        studyId: ctx.participant.study_id,
        participantId: ctx.participant.id,
        conditionId: ctx.condition.id,
        pageViewId: params.pageViewId ?? null,
        pageSlug: pageSpec.slug,
        eventType: 'short_answer_submit',
        activityId: act.activityId,
        metadata: {
          attemptNumberOnItem,
          evaluationMode: graded.evaluationMode,
          isCorrect: graded.isCorrect,
          score: graded.score,
          maxScore: graded.maxScore,
          isOptional,
        },
        occurredIso: nowIso,
        touchInteraction: true,
      })

      return {
        operationalOnly: false,
        activityId: act.activityId,
        attemptNumberOnItem,
        isCorrect: graded.isCorrect,
        score: graded.score,
        maxScore: graded.maxScore,
        evaluationMode: graded.evaluationMode,
        modelAnswer: graded.modelAnswer,
        selfCheckPoints: graded.selfCheckPoints,
        feedbackShownText: graded.feedbackText,
      }
    })
  }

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

    if (ctx.pkg.requireAllPageActivitiesCompleted && !ctx.participant.completed_course) {
      const attemptedIds = await loadAttemptedTutorActivityIds(db, String(ctx.participant.id))
      const seqProgress = computeSequentialCourseProgress(ctx.pkg, ctx.variant, attemptedIds)
      if (!seqProgress.isSlugUnlocked(pageSpec.slug)) {
        throw new StudyError(
          'Complete all required assessments on earlier Learning Objective pages before advancing.'
        )
      }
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
      evaluation_mode: act.subtype === 'oli_ordering' ? 'ordering' : 'mcq',
      grading_metadata_json: null,
      feedback_shown_text: evaluated.feedbackShownText,
      kc_labels_json: act.kcLabels,
      occurred_at: nowIso,
    })

    await appendCourseEventAndTouchView(db, {
      studyId: ctx.participant.study_id,
      participantId: ctx.participant.id,
      conditionId: ctx.condition.id,
      pageViewId: params.pageViewId ?? null,
      pageSlug: pageSpec.slug,
      eventType: act.subtype === 'oli_ordering' ? 'ordering_check_click' : 'practice_option_select',
      activityId: act.activityId,
      metadata: {
        attemptNumberOnItem,
        isCorrect: evaluated.isCorrect,
        isOptional,
      },
      occurredIso: nowIso,
      touchInteraction: true,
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
  pageViewId?: string | null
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
      if (!packageHasPreTest(ctx.pkg)) {
        throw new StudyError('This course does not include a pre-test.')
      }
      const formSpec = resolvePreTestForm(ctx.pkg)
      const formMaxScore = computeFormMaxScore(ctx.pkg, formSpec.activityIds)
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
            maxScore: formMaxScore,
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
      const nowIso = new Date().toISOString()
      if (existingPre) {
        if (String(existingPre.status) === 'evaluated') {
          return {
            operationalOnly: true,
            preTest: formatPreTestRowForClient(ctx.pkg, existingPre),
          }
        }
        await appendCourseEventAndTouchView(db, {
          studyId: ctx.participant.study_id,
          participantId: ctx.participant.id,
          conditionId: ctx.condition.id,
          pageViewId: params.pageViewId ?? null,
          pageSlug: 'pre_test',
          eventType: 'pretest_start_click',
          quizAttemptId: String(existingPre.id),
          metadata: { resumed: true },
          occurredIso: nowIso,
          touchInteraction: true,
        })
        return {
          operationalOnly: false,
          preTest: formatPreTestRowForClient(ctx.pkg, existingPre),
        }
      }

      if (Boolean(ctx.participant.completed_course)) {
        throw new StudyError(
          'Baseline Pre-Test is limited to 1 attempt prior to completing the course.'
        )
      }

      const id = randomUUID()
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
        max_score: formMaxScore,
        score_pct: null,
        reference_visited: false,
        started_at: nowIso,
        submitted_at: null,
      })

      await appendCourseEventAndTouchView(db, {
        studyId: ctx.participant.study_id,
        participantId: ctx.participant.id,
        conditionId: ctx.condition.id,
        pageViewId: params.pageViewId ?? null,
        pageSlug: 'pre_test',
        eventType: 'pretest_start_click',
        quizAttemptId: id,
        metadata: { formId: formSpec.formId, resumed: false },
        occurredIso: nowIso,
        touchInteraction: true,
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
          maxScore: formMaxScore,
          draftAnswers: {},
          questions: formSpec.activityIds.map(aid => sanitizeActivityForClient(ctx.pkg.activities[aid])),
        },
      }
    }

    // post_test phase
    if (ctx.isWithdrawn) {
      const formSpec = resolveQuizFormForAttempt(ctx.pkg, 1)
      const formMaxScore = computeFormMaxScore(ctx.pkg, formSpec.activityIds)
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
          maxScore: formMaxScore,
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

    if (ctx.pkg.requireAllPageActivitiesCompleted && !ctx.participant.completed_course) {
      const attemptedIds = await loadAttemptedTutorActivityIds(db, String(ctx.participant.id))
      const seqProgress = computeSequentialCourseProgress(ctx.pkg, ctx.variant, attemptedIds)
      if (!seqProgress.allTopicsCompleted) {
        throw new StudyError(
          'Complete all 7 assessments on every Learning Objective page before starting the Post-Test.'
        )
      }
    }

    const existing = await rows(
      db,
      "SELECT * FROM course_quiz_attempts WHERE participant_id=? AND assessment_phase='post_test' ORDER BY attempt_number DESC LIMIT 1",
      [ctx.participant.id]
    )
    const nowIso = new Date().toISOString()
    if (existing.length > 0 && existing[0].status === 'pending_review') {
      throw new StudyError(
        'Your submitted evaluation is awaiting manual grading. You will receive an email notification once feedback is ready.'
      )
    }
    if (existing.length > 0 && existing[0].status === 'in_progress') {
      const q = existing[0]
      const itemIds: string[] = q.item_order_json
      const currentForm = resolveQuizFormForAttempt(ctx.pkg, Number(q.attempt_number))
      await appendCourseEventAndTouchView(db, {
        studyId: ctx.participant.study_id,
        participantId: ctx.participant.id,
        conditionId: ctx.condition.id,
        pageViewId: params.pageViewId ?? null,
        pageSlug: 'post_quiz',
        eventType: 'quiz_start_click',
        quizAttemptId: String(q.id),
        metadata: { attemptNumber: Number(q.attempt_number), formId: String(q.form_id), resumed: true },
        occurredIso: nowIso,
        touchInteraction: true,
      })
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
          maxScore: Number(q.max_score ?? computeFormMaxScore(ctx.pkg, itemIds)),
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
    const formMaxScore = computeFormMaxScore(ctx.pkg, formSpec.activityIds)
    const id = randomUUID()
    const initialDraftAnswers: Record<string, string> =
      nextAttemptNumber > 1 &&
      ctx.pkg.postQuizMode === 'manual_worksheet' &&
      existing[0]?.draft_answers_json &&
      typeof existing[0].draft_answers_json === 'object'
        ? { ...(existing[0].draft_answers_json as Record<string, string>) }
        : {}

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
      draft_answers_json: initialDraftAnswers,
      raw_score: null,
      max_score: formMaxScore,
      score_pct: null,
      reference_visited: false,
      started_at: nowIso,
      submitted_at: null,
    })

    await appendCourseEventAndTouchView(db, {
      studyId: ctx.participant.study_id,
      participantId: ctx.participant.id,
      conditionId: ctx.condition.id,
      pageViewId: params.pageViewId ?? null,
      pageSlug: 'post_quiz',
      eventType: 'quiz_start_click',
      quizAttemptId: id,
      metadata: { attemptNumber: nextAttemptNumber, formId: formSpec.formId, resumed: false },
      occurredIso: nowIso,
      touchInteraction: true,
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
        maxScore: formMaxScore,
        scorePct: null,
        referenceVisited: false,
        nudgeMode: null,
        nextRetryFormLabel: resolveQuizFormForAttempt(ctx.pkg, nextAttemptNumber + 1).label,
        draftAnswers: initialDraftAnswers,
        questions: formSpec.activityIds.map(aid => sanitizeActivityForClient(ctx.pkg.activities[aid])),
        evaluatedItems: null,
      },
    }
  })
}

interface AnswerTiming {
  at: string
  sequence: number | null
  source: 'selection' | 'draft_received' | 'batch_received'
}

interface QuizAnswerTimes {
  lastSequence: number
  items: Record<string, AnswerTiming>
}

function validateAndSanitizeManualWorksheetAnswers(
  pkg: CoursePackageSpec,
  itemIds: string[],
  rawAnswers: Record<string, string>
): Record<string, string> {
  const app1Name = String(rawAnswers.__app1_name ?? '').trim().slice(0, 160)
  const app2Name = String(rawAnswers.__app2_name ?? '').trim().slice(0, 160)
  const app1Url = String(rawAnswers.__app1_screenshot_url ?? '').trim()
  const app2Url = String(rawAnswers.__app2_screenshot_url ?? '').trim()
  const genaiRaw = String(rawAnswers.__genai_used ?? '').trim().toLowerCase()
  const genaiCitation = String(rawAnswers.__genai_mla_citation ?? '').trim().slice(0, 1500)

  if (app1Name.length < 2) {
    throw new StudyError('Enter the name of Mobile App #1 before submitting.')
  }
  if (!isValidHttpsShareUrl(app1Url)) {
    throw new StudyError(
      'Provide a valid https:// cloud share link (e.g., Google Drive) for the Mobile App #1 screenshot before submitting.'
    )
  }
  if (app2Name.length < 2) {
    throw new StudyError('Enter the name of Mobile App #2 before submitting.')
  }
  if (!isValidHttpsShareUrl(app2Url)) {
    throw new StudyError(
      'Provide a valid https:// cloud share link (e.g., Google Drive) for the Mobile App #2 screenshot before submitting.'
    )
  }
  if (new URL(app1Url).href === new URL(app2Url).href) {
    throw new StudyError(
      'Provide two distinct screenshot share links (one for Mobile App #1 and one for Mobile App #2).'
    )
  }
  if (genaiRaw !== 'no' && genaiRaw !== 'yes') {
    throw new StudyError(
      'Confirm your Generative AI Policy declaration before submitting.'
    )
  }
  if (genaiRaw === 'yes' && genaiCitation.length < 10) {
    throw new StudyError(
      'Provide an MLA citation for your Generative AI tool usage before submitting.'
    )
  }

  const sanitized: Record<string, string> = {
    __app1_name: app1Name,
    __app1_screenshot_url: app1Url,
    __app2_name: app2Name,
    __app2_screenshot_url: app2Url,
    __genai_used: genaiRaw,
    __genai_mla_citation: genaiRaw === 'yes' ? genaiCitation : '',
  }

  for (const aid of itemIds) {
    const act = pkg.activities[aid]
    if (!act || act.subtype !== 'oli_short_answer') {
      throw new StudyError(`Invalid worksheet evaluation item ${aid}.`)
    }
    const minChars = act.minChars ?? 20
    const maxChars = act.maxChars ?? 2000
    const val = String(rawAnswers[aid] ?? '').trim().slice(0, maxChars)
    if (val.length < minChars) {
      throw new StudyError(
        `Complete "${act.title}" (at least ${minChars} characters) before submitting.`
      )
    }
    sanitized[aid] = val
  }

  return sanitized
}

export async function savePostQuizDraft(params: {
  participantId: string
  userId: string
  userEmail: string
  quizAttemptId: string
  pageViewId?: string | null
  draftAnswers: Record<string, string>
  selection?: { id: string; at: string }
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
    const timing: QuizAnswerTimes = attempt.answer_timing_json ?? { lastSequence: 0, items: {} }
    const entries = Object.entries(params.draftAnswers)
    const selection = params.selection
    const receivedAt = new Date().toISOString()
    if (selection !== undefined) {
      const ms = Date.parse(selection?.at)
      if (!selection || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(selection.id) ||
          entries.length !== 1 || !Number.isFinite(ms) || new Date(ms).toISOString() !== selection.at ||
          ms < Date.parse(attempt.started_at) || ms > Date.parse(receivedAt)) {
        throw new StudyError('Invalid answer selection or timestamp. Resume the attempt and try again.')
      }
      const [prior] = await rows(db, 'SELECT quiz_attempt_id, activity_id, metadata_json FROM course_events WHERE id=?', [selection.id])
      if (prior) {
        const [aid, cid] = entries[0]
        if (prior.quiz_attempt_id !== attempt.id || prior.activity_id !== aid ||
            prior.metadata_json?.choiceId !== cid || prior.metadata_json?.selectedAt !== selection.at) {
          throw new StudyError('Answer selection does not match the saved event.')
        }
        return { ok: true, draftAnswers: merged }
      }
    }
    const phase: AssessmentPhase = attempt.assessment_phase === 'pre_test' ? 'pre_test' : 'post_test'
    for (const [aid, rawVal] of entries) {
      if (
        phase === 'post_test' &&
        ctx.pkg.postQuizMode === 'manual_worksheet' &&
        WORKSHEET_META_KEYS.has(aid) &&
        typeof rawVal === 'string'
      ) {
        const normalizedMeta = rawVal.slice(0, 1500)
        if (merged[aid] === normalizedMeta) continue
        merged[aid] = normalizedMeta
        await appendCourseEventAndTouchView(db, {
          studyId: ctx.participant.study_id,
          participantId: ctx.participant.id,
          conditionId: ctx.condition.id,
          pageViewId: params.pageViewId ?? null,
          pageSlug: 'post_quiz',
          eventType: 'quiz_worksheet_meta_draft',
          quizAttemptId: String(attempt.id),
          metadata: {
            field: aid,
            charCount: normalizedMeta.trim().length,
            receivedAt,
          },
          occurredIso: receivedAt,
          touchInteraction: true,
        })
        continue
      }

      const act = ctx.pkg.activities[aid]
      const isValidMcq =
        act?.subtype === 'oli_multiple_choice' && act.choices.some(c => c.id === rawVal)
      const isValidShortAnswer =
        act?.subtype === 'oli_short_answer' &&
        typeof rawVal === 'string' &&
        rawVal.length <= (act.maxChars ?? 1500)
      if (!itemIds.includes(aid) || (!isValidMcq && !isValidShortAnswer)) {
        if (selection) throw new StudyError('Invalid answer for this attempt.')
        continue
      }
      const normalizedVal =
        act?.subtype === 'oli_short_answer' ? rawVal.slice(0, act.maxChars ?? 1500) : rawVal
      if (!selection && merged[aid] === normalizedVal) continue
      const at = selection?.at ?? receivedAt
      // A bulk draft tells us only when the batch arrived. Its key order has no timing meaning.
      const sequence = selection ? ++timing.lastSequence : null
      const source = selection ? 'selection' : entries.length === 1 ? 'draft_received' : 'batch_received'
      if (!timing.items[aid] || at >= timing.items[aid].at) {
        merged[aid] = normalizedVal
        timing.items[aid] = { at, sequence, source }
      }
      await appendCourseEventAndTouchView(db, {
        id: selection?.id,
        studyId: ctx.participant.study_id,
        participantId: ctx.participant.id,
        conditionId: ctx.condition.id,
        pageViewId: params.pageViewId ?? null,
        pageSlug: phase === 'pre_test' ? 'pre_test' : 'post_quiz',
        eventType:
          act?.subtype === 'oli_short_answer'
            ? phase === 'pre_test'
              ? 'pretest_text_draft'
              : 'quiz_text_draft'
            : phase === 'pre_test'
              ? 'pretest_option_select'
              : 'quiz_option_select',
        activityId: aid,
        quizAttemptId: String(attempt.id),
        metadata:
          act?.subtype === 'oli_short_answer'
            ? {
                charCount: normalizedVal.trim().length,
                selectedAt: selection?.at ?? null,
                sequence,
                source,
                receivedAt,
                answeredCount: Object.keys(merged).length,
              }
            : {
                choiceId: normalizedVal,
                selectedAt: selection?.at ?? null,
                sequence,
                source,
                receivedAt,
                answeredCount: Object.keys(merged).length,
              },
        occurredIso: at,
        touchInteraction: true,
      })
    }
    await db.query(
      'UPDATE course_quiz_attempts SET draft_answers_json=?, answer_timing_json=? WHERE id=? AND participant_id=?',
      [sqlValue('draft_answers_json', merged), sqlValue('answer_timing_json', timing), attempt.id, ctx.participant.id]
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
  requireSavedAnswers?: boolean
  compositionMetaByActivity?: Record<string, Record<string, unknown> | CompositionProvenanceMeta> | null
}) {
  // Phase 1: Lock-free validation & detection of any open-ended items so outbound Gemini calls never hold DB locks
  const precheck = await transaction(async db => {
    const ctx = await loadVerifiedParticipantContext(
      db,
      params.participantId,
      params.userId,
      params.userEmail,
      false
    )

    if (ctx.isWithdrawn) {
      const formSpec = resolveQuizFormForAttempt(ctx.pkg, 1)
      const isManualWorksheet = ctx.pkg.postQuizMode === 'manual_worksheet'
      const rawMerged = { ...(params.answers ?? {}) }
      const sanitizedManual = isManualWorksheet
        ? validateAndSanitizeManualWorksheetAnswers(ctx.pkg, formSpec.activityIds, rawMerged)
        : null
      return {
        isWithdrawn: true as const,
        isManualWorksheet,
        ctx,
        formSpec,
        itemIds: formSpec.activityIds,
        finalAnswers: sanitizedManual ?? rawMerged,
        shortAnswerItems: isManualWorksheet
          ? []
          : formSpec.activityIds
              .map(aid => ctx.pkg.activities[aid])
              .filter((a): a is ShortAnswerActivitySpec => a?.subtype === 'oli_short_answer'),
      }
    }

    if (!researchCollectionEnabled()) {
      throw new StudyError('Studies are not currently accepting research participation.')
    }

    const [attempt] = await rows(
      db,
      'SELECT * FROM course_quiz_attempts WHERE id=? AND participant_id=?',
      [params.quizAttemptId, ctx.participant.id]
    )
    if (!attempt) throw new StudyError('Quiz attempt not found.')
    if (attempt.status === 'evaluated' || attempt.status === 'pending_review') {
      throw new StudyError('This attempt has already been submitted.')
    }

    const phase: AssessmentPhase =
      attempt.assessment_phase === 'pre_test' ? 'pre_test' : 'post_test'
    const isManualWorksheet =
      phase === 'post_test' && ctx.pkg.postQuizMode === 'manual_worksheet'
    const itemIds: string[] = attempt.item_order_json
    const finalAnswers: Record<string, string> = {
      ...(attempt.draft_answers_json ?? {}),
      ...(params.answers ?? {}),
    }

    if (isManualWorksheet) {
      const sanitizedManual = validateAndSanitizeManualWorksheetAnswers(
        ctx.pkg,
        itemIds,
        finalAnswers
      )
      return {
        isWithdrawn: false as const,
        isManualWorksheet: true,
        ctx,
        itemIds,
        finalAnswers: sanitizedManual,
        shortAnswerItems: [] as ShortAnswerActivitySpec[],
      }
    }

    const shortAnswerItems: ShortAnswerActivitySpec[] = []
    for (const aid of itemIds) {
      const act = ctx.pkg.activities[aid]
      if (!act || (act.subtype !== 'oli_multiple_choice' && act.subtype !== 'oli_short_answer')) {
        throw new StudyError(`Invalid assessment item ${aid}.`)
      }
      const val = finalAnswers[aid]
      if (act.subtype === 'oli_multiple_choice') {
        if (!val || !act.choices.some(c => c.id === val)) {
          throw new StudyError(`Please answer all ${itemIds.length} questions before submitting.`)
        }
      } else {
        const minChars = act.minChars ?? 15
        if (typeof val !== 'string' || val.trim().length < minChars) {
          throw new StudyError(
            `Please complete all open-ended responses (at least ${minChars} characters) before submitting.`
          )
        }
        shortAnswerItems.push(act)
      }
      if (params.requireSavedAnswers && attempt.draft_answers_json?.[aid] !== val) {
        throw new StudyError('Your saved answers changed. Reopen the attempt to review them before submitting.')
      }
    }

    return {
      isWithdrawn: false as const,
      isManualWorksheet: false,
      ctx,
      itemIds,
      finalAnswers,
      shortAnswerItems,
    }
  })

  // Phase 2: Grade any auto-evaluated open-ended items outside DB locks (0ms no-op for MCQ or manual_worksheet)
  const gradedShortAnswers = new Map<string, Awaited<ReturnType<typeof gradeOpenEndedActivity>>>()
  if (precheck.shortAnswerItems.length > 0) {
    const results = await Promise.all(
      precheck.shortAnswerItems.map(async act => {
        const res = await gradeOpenEndedActivity({
          activity: act,
          learnerResponse: precheck.finalAnswers[act.activityId] ?? '',
          compositionMeta: sanitizeCompositionMeta(
            params.compositionMetaByActivity?.[act.activityId]
          ),
        })
        return [act.activityId, res] as const
      })
    )
    for (const [aid, res] of results) {
      gradedShortAnswers.set(aid, res)
    }
  }

  if (precheck.isWithdrawn) {
    const maxScore = computeFormMaxScore(precheck.ctx.pkg, precheck.formSpec.activityIds)
    if (precheck.isManualWorksheet) {
      return {
        operationalOnly: true,
        attempt: {
          id: 'withdrawn-preview',
          phase: 'post_test' as const,
          attemptNumber: 1,
          formId: precheck.formSpec.formId,
          formLabel: precheck.formSpec.label,
          status: 'pending_review' as const,
          startedAt: new Date().toISOString(),
          submittedAt: new Date().toISOString(),
          rawScore: null,
          maxScore,
          scorePct: null,
          referenceVisited: false,
          nudgeMode: null,
          nextRetryFormLabel: resolveQuizFormForAttempt(precheck.ctx.pkg, 2).label,
          draftAnswers: precheck.finalAnswers,
          questions: precheck.formSpec.activityIds.map(aid =>
            sanitizeActivityForClient(precheck.ctx.pkg.activities[aid])
          ),
          evaluatedItems: null,
          overallFeedbackText: null,
          gradedAt: null,
        },
      }
    }

    const withdrawnSavedMap = new Map<string, Row>()
    for (const [aid, g] of gradedShortAnswers.entries()) {
      withdrawnSavedMap.set(aid, {
        activity_id: aid,
        learner_input_text: precheck.finalAnswers[aid] ?? '',
        is_correct: g.isCorrect,
        score: g.score,
        max_score: g.maxScore,
        feedback_shown_text: g.feedbackText,
      })
    }
    const evaluatedItems = buildEvaluatedQuizItems(
      precheck.ctx.pkg,
      precheck.formSpec.activityIds,
      precheck.finalAnswers,
      withdrawnSavedMap
    )
    const rawScore =
      Math.round(evaluatedItems.reduce((acc, i) => acc + (i.score ?? (i.isCorrect ? 1 : 0)), 0) * 100) /
      100
    const scorePct = maxScore > 0 ? Math.round((rawScore / maxScore) * 10000) / 100 : 0
    return {
      operationalOnly: true,
      attempt: {
        id: 'withdrawn-preview',
        phase: 'post_test' as const,
        attemptNumber: 1,
        formId: precheck.formSpec.formId,
        formLabel: precheck.formSpec.label,
        status: 'evaluated' as const,
        startedAt: new Date().toISOString(),
        submittedAt: new Date().toISOString(),
        rawScore,
        maxScore,
        scorePct,
        referenceVisited: false,
        nudgeMode: 'encourage_retry' as const,
        nextRetryFormLabel: resolveQuizFormForAttempt(precheck.ctx.pkg, 2).label,
        draftAnswers: precheck.finalAnswers,
        questions: precheck.formSpec.activityIds.map(aid =>
          sanitizeActivityForClient(precheck.ctx.pkg.activities[aid])
        ),
        evaluatedItems,
      },
    }
  }

  // Phase 3: Short atomic FOR UPDATE write transaction
  return transaction(async db => {
    const ctx = await loadVerifiedParticipantContext(
      db,
      params.participantId,
      params.userId,
      params.userEmail,
      true
    )
    if (!researchCollectionEnabled()) {
      throw new StudyError('Studies are not currently accepting research participation.')
    }

    const [attempt] = await rows(
      db,
      'SELECT * FROM course_quiz_attempts WHERE id=? AND participant_id=? FOR UPDATE',
      [params.quizAttemptId, ctx.participant.id]
    )
    if (!attempt) throw new StudyError('Quiz attempt not found.')
    if (attempt.status === 'evaluated' || attempt.status === 'pending_review') {
      throw new StudyError('This attempt has already been submitted.')
    }

    const phase: AssessmentPhase =
      attempt.assessment_phase === 'pre_test' ? 'pre_test' : 'post_test'
    const itemIds: string[] = attempt.item_order_json
    const mergedRaw: Record<string, string> = {
      ...(attempt.draft_answers_json ?? {}),
      ...(params.answers ?? {}),
    }

    const submittedIso = new Date().toISOString()
    const attemptNumber = Number(attempt.attempt_number)
    const formSpec =
      phase === 'pre_test'
        ? resolvePreTestForm(ctx.pkg)
        : resolveQuizFormForAttempt(ctx.pkg, attemptNumber)

    if (phase === 'post_test' && ctx.pkg.postQuizMode === 'manual_worksheet') {
      const sanitizedManual = validateAndSanitizeManualWorksheetAnswers(
        ctx.pkg,
        itemIds,
        mergedRaw
      )
      const maxScore = computeFormMaxScore(ctx.pkg, itemIds)

      await db.query(
        "UPDATE course_quiz_attempts SET status='pending_review', draft_answers_json=?, raw_score=NULL, max_score=?, score_pct=NULL, submitted_at=? WHERE id=?",
        [
          sqlValue('draft_answers_json', sanitizedManual),
          maxScore,
          sqlValue('submitted_at', submittedIso),
          attempt.id,
        ]
      )

      await appendCourseEventAndTouchView(db, {
        studyId: ctx.participant.study_id,
        participantId: ctx.participant.id,
        conditionId: ctx.condition.id,
        pageViewId: params.pageViewId ?? null,
        pageSlug: 'post_quiz',
        eventType: 'quiz_submit_pending_review',
        quizAttemptId: String(attempt.id),
        metadata: {
          attemptNumber,
          formId: formSpec.formId,
          maxScore,
          genaiUsed: sanitizedManual.__genai_used,
        },
        occurredIso: submittedIso,
        touchInteraction: true,
      })

      const postRows = await rows(
        db,
        "SELECT * FROM course_quiz_attempts WHERE participant_id=? AND assessment_phase='post_test' ORDER BY attempt_number ASC",
        [ctx.participant.id]
      )
      const quizInteractionsByAttempt = await loadQuizInteractionsByAttemptMap(
        db,
        String(ctx.participant.id)
      )
      const manualReviewsByAttempt = await loadManualReviewsByAttemptMap(
        db,
        String(ctx.participant.id)
      )
      const formattedAll = formatPostQuizRowsForClient(
        ctx.pkg,
        postRows,
        quizInteractionsByAttempt,
        manualReviewsByAttempt
      )
      const updatedView = formattedAll.find(a => a.id === String(attempt.id))!

      return {
        operationalOnly: false,
        attempt: updatedView,
      }
    }

    const finalAnswers = mergedRaw
    for (const aid of itemIds) {
      const act = ctx.pkg.activities[aid]
      if (!act || (act.subtype !== 'oli_multiple_choice' && act.subtype !== 'oli_short_answer')) {
        throw new StudyError(`Invalid assessment item ${aid}.`)
      }
      const val = finalAnswers[aid]
      if (act.subtype === 'oli_multiple_choice') {
        if (!val || !act.choices.some(c => c.id === val)) {
          throw new StudyError(`Please answer all ${itemIds.length} questions before submitting.`)
        }
      } else {
        const minChars = act.minChars ?? 15
        if (typeof val !== 'string' || val.trim().length < minChars) {
          throw new StudyError(
            `Please complete all open-ended responses (at least ${minChars} characters) before submitting.`
          )
        }
      }
      if (params.requireSavedAnswers && attempt.draft_answers_json?.[aid] !== val) {
        throw new StudyError('Your saved answers changed. Reopen the attempt to review them before submitting.')
      }
    }

    const timing: QuizAnswerTimes | null = attempt.answer_timing_json
    let rawScore = 0
    let maxScore = 0

    for (const aid of itemIds) {
      const act = ctx.pkg.activities[aid]
      const val = finalAnswers[aid]
      const priorItemRows = await rows(
        db,
        'SELECT attempt_number_on_item FROM course_item_interactions WHERE participant_id=? AND activity_id=? ORDER BY attempt_number_on_item DESC LIMIT 1',
        [ctx.participant.id, aid]
      )
      const itemAttemptNum =
        priorItemRows.length > 0 ? Number(priorItemRows[0].attempt_number_on_item) + 1 : 1
      const answerTime = attempt.draft_answers_json?.[aid] === val ? timing?.items[aid] : null

      if (act.subtype === 'oli_short_answer') {
        const graded =
          gradedShortAnswers.get(aid) ??
          (await gradeOpenEndedActivity({
            activity: act,
            learnerResponse: val,
            compositionMeta: sanitizeCompositionMeta(params.compositionMetaByActivity?.[aid]),
          }))
        rawScore += graded.score
        maxScore += graded.maxScore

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
              : `Quiz (${formSpec.label}, Attempt ${attemptNumber})`,
          activity_id: aid,
          part_id: '1',
          activity_subtype: 'oli_short_answer',
          tutor_flag: 'test',
          context_message_id: `${aid}-part1-${shortToken(8)}`,
          transaction_id: `${aid}-part1-${shortToken(8)}`,
          attempt_number_on_item: itemAttemptNum,
          selected_choice_ids: [],
          learner_input_text: val.trim().slice(0, act.maxChars ?? 1500),
          is_correct: graded.isCorrect,
          score: graded.score,
          max_score: graded.maxScore,
          evaluation_mode: graded.evaluationMode,
          grading_metadata_json: graded.gradingMetadata,
          feedback_shown_text: phase === 'pre_test' ? '' : graded.feedbackText,
          kc_labels_json: act.kcLabels,
          occurred_at: answerTime?.at ?? submittedIso,
          answer_time_source: answerTime?.source ?? 'submission',
          answer_sequence: answerTime?.sequence ?? null,
        })
      } else {
        const evaluated = evaluateActivitySubmission(act, [val])
        rawScore += evaluated.score
        maxScore += 1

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
              : `Quiz (${formSpec.label}, Attempt ${attemptNumber})`,
          activity_id: aid,
          part_id: '1',
          activity_subtype: 'oli_multiple_choice',
          tutor_flag: 'test',
          context_message_id: `${aid}-part1-${shortToken(8)}`,
          transaction_id: `${aid}-part1-${shortToken(8)}`,
          attempt_number_on_item: itemAttemptNum,
          selected_choice_ids: [val],
          learner_input_text: evaluated.learnerInputText,
          is_correct: evaluated.isCorrect,
          score: evaluated.score,
          max_score: 1,
          evaluation_mode: 'mcq',
          grading_metadata_json: null,
          // Pre-Test withholds all item-level correctness and explanations from the learner
          feedback_shown_text: phase === 'pre_test' ? '' : evaluated.feedbackShownText,
          kc_labels_json: act.kcLabels,
          occurred_at: answerTime?.at ?? submittedIso,
          answer_time_source: answerTime?.source ?? 'submission',
          answer_sequence: answerTime?.sequence ?? null,
        })
      }
    }

    rawScore = Math.round(rawScore * 100) / 100
    maxScore = Math.round(maxScore * 100) / 100
    const scorePct = maxScore > 0 ? Math.round((rawScore / maxScore) * 10000) / 100 : 0

    await db.query(
      "UPDATE course_quiz_attempts SET status='evaluated', draft_answers_json=?, raw_score=?, max_score=?, score_pct=?, submitted_at=? WHERE id=?",
      [
        sqlValue('draft_answers_json', finalAnswers),
        rawScore,
        maxScore,
        scorePct,
        sqlValue('submitted_at', submittedIso),
        attempt.id,
      ]
    )

    // Submitting Pre-Test immediately advances the learner away from pre_test -> stamps exit_button_clicked_at
    await appendCourseEventAndTouchView(db, {
      studyId: ctx.participant.study_id,
      participantId: ctx.participant.id,
      conditionId: ctx.condition.id,
      pageViewId: params.pageViewId ?? null,
      pageSlug: phase === 'pre_test' ? 'pre_test' : 'post_quiz',
      eventType: phase === 'pre_test' ? 'pretest_submit_click' : 'quiz_submit_click',
      quizAttemptId: String(attempt.id),
      metadata: {
        attemptNumber,
        formId: formSpec.formId,
        rawScore,
        maxScore,
        scorePct,
      },
      occurredIso: submittedIso,
      touchInteraction: true,
      stampExitTrigger: phase === 'pre_test' ? 'pretest_submit_click' : null,
    })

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
          maxScore,
          draftAnswers: {},
          questions: [],
        },
      }
    }

    await ensureParticipantCertificateInTx(db, ctx.participant.id)

    const postRows = await rows(
      db,
      "SELECT * FROM course_quiz_attempts WHERE participant_id=? AND assessment_phase='post_test' ORDER BY attempt_number ASC",
      [ctx.participant.id]
    )
    const quizInteractionsByAttempt = await loadQuizInteractionsByAttemptMap(
      db,
      String(ctx.participant.id)
    )
    const manualReviewsByAttempt = await loadManualReviewsByAttemptMap(
      db,
      String(ctx.participant.id)
    )
    const formattedAll = formatPostQuizRowsForClient(
      ctx.pkg,
      postRows,
      quizInteractionsByAttempt,
      manualReviewsByAttempt
    )
    const updatedView = formattedAll.find(a => a.id === String(attempt.id))!

    return {
      operationalOnly: false,
      attempt: updatedView,
    }
  })
}

export interface ManualGradingQueueItem {
  quizAttemptId: string
  participantId: string
  studentCode: string
  conditionLabel: string | null
  routeVariant: string | null
  learnerEmail: string | null
  attemptNumber: number
  formId: string
  status: 'pending_review' | 'evaluated'
  submittedAt: string | null
  rawScore: number | null
  maxScore: number
  scorePct: number | null
  app1Name: string
  app1ScreenshotUrl: string
  app2Name: string
  app2ScreenshotUrl: string
  genaiUsed: string
  genaiMlaCitation: string
  cellResponses: Record<string, string>
  review: {
    reviewId: string
    blindGraded: boolean
    cellScores: Record<string, number>
    cellFeedback: Record<string, string>
    overallFeedbackText: string
    notificationQueued: boolean
    gradedAt: string
  } | null
}

function resolveLearnerCourseUrl(studyId: string, publicOrigin?: string): string {
  const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? '').replace(/\/+$/, '')
  const configured = process.env.BETTER_AUTH_URL?.trim() || publicOrigin?.trim() || ''
  if (configured) {
    try {
      const u = new URL(configured)
      const cleanPath = u.pathname.replace(/\/+$/, '')
      const prefix =
        basePath && !cleanPath.endsWith(basePath) ? `${cleanPath}${basePath}` : cleanPath
      return `${u.origin}${prefix}/student/courses/${encodeURIComponent(studyId)}`
    } catch {
      // fall through
    }
  }
  return `https://learnlab.org/researchexperimentation/student/courses/${encodeURIComponent(studyId)}`
}

export async function listManualGradingQueue(params: {
  studyId: string
  blind?: boolean
}): Promise<{
  enabled: boolean
  blind: boolean
  masteryThresholdPct: number
  worksheetSpec: ReadabilityWorksheetSpec | null
  queue: ManualGradingQueueItem[]
}> {
  const blind = params.blind !== false
  return transaction(async db => {
    const conditions = await rows(
      db,
      'SELECT * FROM conditions WHERE study_id = ? ORDER BY display_order ASC',
      [params.studyId]
    )
    const manualCond = conditions.find(c => {
      if (c.delivery_mode !== 'native_course') return false
      const pkg = getCoursePackage(c.course_package_id ? String(c.course_package_id) : null)
      return pkg?.postQuizMode === 'manual_worksheet'
    })
    if (!manualCond) {
      return {
        enabled: false,
        blind,
        masteryThresholdPct: 80,
        worksheetSpec: null,
        queue: [],
      }
    }

    const pkg = getCoursePackage(String(manualCond.course_package_id))!
    const attemptRows = await rows(
      db,
      `SELECT a.*,
              p.student_id AS research_student_code,
              p.email AS learner_email,
              c.label AS condition_label,
              c.route_variant,
              r.id AS review_id,
              r.blind_graded,
              r.cell_scores_json,
              r.cell_feedback_json,
              r.overall_feedback_text,
              r.notification_queued,
              r.graded_at
       FROM course_quiz_attempts a
       JOIN participants p ON p.id = a.participant_id
       JOIN conditions c ON c.id = a.condition_id
       LEFT JOIN course_manual_grade_reviews r ON r.quiz_attempt_id = a.id
       WHERE a.study_id = ?
         AND a.assessment_phase = 'post_test'
         AND a.status IN ('pending_review', 'evaluated')
         AND p.withdrawn_at IS NULL
       ORDER BY CASE WHEN a.status = 'pending_review' THEN 0 ELSE 1 END ASC,
                a.submitted_at ASC,
                a.attempt_number ASC`,
      [params.studyId]
    )

    const queue: ManualGradingQueueItem[] = attemptRows.map(a => {
      const draft: Record<string, string> =
        a.draft_answers_json && typeof a.draft_answers_json === 'object' ? a.draft_answers_json : {}
      const itemIds: string[] = Array.isArray(a.item_order_json) ? a.item_order_json : []
      const cellResponses: Record<string, string> = {}
      for (const aid of itemIds) {
        cellResponses[aid] = String(draft[aid] ?? '')
      }

      return {
        quizAttemptId: String(a.id),
        participantId: String(a.participant_id),
        studentCode: String(a.research_student_code),
        conditionLabel: blind ? null : String(a.condition_label),
        routeVariant: blind ? null : a.route_variant ? String(a.route_variant) : null,
        learnerEmail: blind ? null : a.learner_email ? String(a.learner_email) : null,
        attemptNumber: Number(a.attempt_number),
        formId: String(a.form_id),
        status: a.status as 'pending_review' | 'evaluated',
        submittedAt: a.submitted_at ? String(a.submitted_at) : null,
        rawScore: a.raw_score != null ? Number(a.raw_score) : null,
        maxScore: Number(a.max_score ?? 16),
        scorePct: a.score_pct != null ? Number(a.score_pct) : null,
        app1Name: String(draft.__app1_name ?? ''),
        app1ScreenshotUrl: String(draft.__app1_screenshot_url ?? ''),
        app2Name: String(draft.__app2_name ?? ''),
        app2ScreenshotUrl: String(draft.__app2_screenshot_url ?? ''),
        genaiUsed: String(draft.__genai_used ?? 'no'),
        genaiMlaCitation: String(draft.__genai_mla_citation ?? ''),
        cellResponses,
        review: a.review_id
          ? {
              reviewId: String(a.review_id),
              blindGraded: Boolean(a.blind_graded),
              cellScores:
                a.cell_scores_json && typeof a.cell_scores_json === 'object'
                  ? (a.cell_scores_json as Record<string, number>)
                  : {},
              cellFeedback:
                a.cell_feedback_json && typeof a.cell_feedback_json === 'object'
                  ? (a.cell_feedback_json as Record<string, string>)
                  : {},
              overallFeedbackText: String(a.overall_feedback_text ?? ''),
              notificationQueued: Boolean(a.notification_queued),
              gradedAt: String(a.graded_at),
            }
          : null,
      }
    })

    return {
      enabled: true,
      blind,
      masteryThresholdPct: pkg.masteryThresholdPct,
      worksheetSpec: pkg.worksheetSpec ?? null,
      queue,
    }
  })
}

export async function gradeManualWorksheetAttempt(params: {
  studyId: string
  quizAttemptId: string
  reviewerUserId: string
  blindGraded?: boolean
  cellScores: Record<string, number>
  cellFeedback?: Record<string, string>
  overallFeedbackText?: string
  sendEmailNotification?: boolean
  publicOrigin?: string
}) {
  return transaction(async db => {
    const [attempt] = await rows(
      db,
      `SELECT a.*,
              p.email AS learner_email,
              p.student_id AS research_student_code,
              p.withdrawn_at,
              c.course_package_id,
              c.route_variant,
              s.title AS study_title
       FROM course_quiz_attempts a
       JOIN participants p ON p.id = a.participant_id
       JOIN conditions c ON c.id = a.condition_id
       JOIN studies s ON s.id = a.study_id
       WHERE a.id = ? AND a.study_id = ?
       FOR UPDATE`,
      [params.quizAttemptId, params.studyId]
    )
    if (!attempt) {
      throw new StudyError('Post-test submission not found.')
    }
    if (attempt.withdrawn_at) {
      throw new StudyError('Cannot grade a withdrawn participant submission.')
    }
    if (attempt.status !== 'pending_review') {
      throw new StudyError('This submission has already been graded or is still in progress.')
    }

    const pkg = getCoursePackage(attempt.course_package_id ? String(attempt.course_package_id) : null)
    if (!pkg || pkg.postQuizMode !== 'manual_worksheet') {
      throw new StudyError('This course does not use manual worksheet grading.')
    }

    const variant = attempt.route_variant as NativeRouteVariant
    const itemIds: string[] = Array.isArray(attempt.item_order_json) ? attempt.item_order_json : []
    if (itemIds.length === 0) {
      throw new StudyError('Submission contains no worksheet items.')
    }

    const draft: Record<string, string> =
      attempt.draft_answers_json && typeof attempt.draft_answers_json === 'object'
        ? attempt.draft_answers_json
        : {}

    const normalizedScores: Record<string, number> = {}
    const normalizedFeedback: Record<string, string> = {}
    let rawScore = 0
    let maxScore = 0

    for (const aid of itemIds) {
      const act = pkg.activities[aid]
      if (!act || act.subtype !== 'oli_short_answer') {
        throw new StudyError(`Invalid worksheet item ${aid}.`)
      }
      const maxCellPts = resolveShortAnswerMaxPoints(act)
      const incoming = Number(params.cellScores?.[aid])
      if (!Number.isFinite(incoming) || incoming < 0 || incoming > maxCellPts) {
        throw new StudyError(
          `Provide a valid score between 0 and ${maxCellPts} for "${act.title}".`
        )
      }
      const roundedScore = Math.round(incoming * 100) / 100
      normalizedScores[aid] = roundedScore
      normalizedFeedback[aid] = String(params.cellFeedback?.[aid] ?? '')
        .trim()
        .slice(0, 1500)
      rawScore += roundedScore
      maxScore += maxCellPts
    }

    rawScore = Math.round(rawScore * 100) / 100
    maxScore = Math.round(maxScore * 100) / 100
    const scorePct = maxScore > 0 ? Math.round((rawScore / maxScore) * 10000) / 100 : 0
    const overallFeedbackText = String(params.overallFeedbackText ?? '')
      .trim()
      .slice(0, 3000)
    const blindGraded = params.blindGraded !== false
    const nowIso = new Date().toISOString()
    const attemptNumber = Number(attempt.attempt_number)
    const formSpec = resolveQuizFormForAttempt(pkg, attemptNumber)

    for (const [seqIdx, aid] of itemIds.entries()) {
      const act = pkg.activities[aid] as ShortAnswerActivitySpec
      const maxCellPts = resolveShortAnswerMaxPoints(act)
      const cellScore = normalizedScores[aid]
      const cellFb =
        normalizedFeedback[aid] ||
        (cellScore >= maxCellPts
          ? `Full credit (${cellScore.toFixed(1)} / ${maxCellPts.toFixed(1)}).`
          : cellScore > 0
            ? `Partial credit (${cellScore.toFixed(1)} / ${maxCellPts.toFixed(1)}).`
            : `Needs revision (${cellScore.toFixed(1)} / ${maxCellPts.toFixed(1)}).`)

      const priorItemRows = await rows(
        db,
        'SELECT attempt_number_on_item FROM course_item_interactions WHERE participant_id=? AND activity_id=? ORDER BY attempt_number_on_item DESC LIMIT 1',
        [attempt.participant_id, aid]
      )
      const itemAttemptNum =
        priorItemRows.length > 0 ? Number(priorItemRows[0].attempt_number_on_item) + 1 : 1

      await insert(db, 'course_item_interactions', {
        id: randomUUID(),
        study_id: attempt.study_id,
        participant_id: attempt.participant_id,
        condition_id: attempt.condition_id,
        page_view_id: null,
        quiz_attempt_id: attempt.id,
        page_slug: 'post_quiz',
        container_label: (pkg.routes[variant]?.label ?? 'Course Route').slice(0, 120),
        page_label: `Post-Test (${formSpec.label}, Attempt ${attemptNumber})`.slice(0, 255),
        activity_id: aid,
        part_id: '1',
        activity_subtype: 'oli_short_answer',
        tutor_flag: 'test',
        context_message_id: `${aid}-part1-${shortToken(8)}`,
        transaction_id: `${aid}-part1-${shortToken(8)}`,
        attempt_number_on_item: itemAttemptNum,
        selected_choice_ids: [],
        learner_input_text: String(draft[aid] ?? '').trim().slice(0, act.maxChars ?? 2000),
        is_correct: cellScore >= maxCellPts * 0.5,
        score: cellScore,
        max_score: maxCellPts,
        evaluation_mode: 'manual_rubric',
        grading_metadata_json: {
          blindGraded,
          gradedAt: nowIso,
        },
        feedback_shown_text: cellFb,
        kc_labels_json: act.kcLabels,
        occurred_at: String(attempt.submitted_at || nowIso),
        answer_time_source: 'submission',
        answer_sequence: seqIdx + 1,
      })
    }

    await db.query(
      "UPDATE course_quiz_attempts SET status='evaluated', raw_score=?, max_score=?, score_pct=? WHERE id=?",
      [rawScore, maxScore, scorePct, attempt.id]
    )

    const courseUrl = resolveLearnerCourseUrl(String(attempt.study_id), params.publicOrigin)
    const qualifiesForCertificate = scorePct >= pkg.masteryThresholdPct
    let notificationQueued = false

    if (params.sendEmailNotification !== false && attempt.learner_email) {
      const subject = qualifiesForCertificate
        ? `Your LearnLab Post-Test Evaluation Is Graded (${scorePct}% — Certificate Unlocked)`
        : `Your LearnLab Post-Test Evaluation Feedback Is Ready (${scorePct}%)`

      const nextStepsLine = qualifiesForCertificate
        ? `Congratulations! Your score meets the ${pkg.masteryThresholdPct}% certificate threshold (${rawScore} / ${maxScore}). Open your course link below, click "Finish course & continue to Post-Survey", and complete the brief Post-Course Survey to download your Course Completion Certificate.`
        : `Your current score is ${rawScore} / ${maxScore} (${scorePct}%). A score of ${pkg.masteryThresholdPct}% or higher is required for the Course Completion Certificate. You can return to your course at the link below, review your criterion-by-criterion feedback, and retake the Mobile App Readability Evaluation to earn ${pkg.masteryThresholdPct}% or higher (or proceed to the Post-Course Survey if you do not wish to retake).`

      const feedbackBlock = overallFeedbackText
        ? `\nInstructor Summary Feedback:\n${overallFeedbackText}\n`
        : ''

      const textBody = [
        `Hello,`,
        ``,
        `Your Mobile App Readability Evaluation (Attempt #${attemptNumber}) for "${String(attempt.study_title)}" has been graded by the instructional team.`,
        ``,
        `Score: ${rawScore} / ${maxScore} (${scorePct}%)`,
        feedbackBlock.trim(),
        nextStepsLine,
        ``,
        `Resume your course here:`,
        courseUrl,
        ``,
        `Questions? Reply or contact ${pkg.contactEmail ?? 'gyadav@andrew.cmu.edu'}.`,
      ]
        .filter(Boolean)
        .join('\n')

      notificationQueued = await queueManualGradeNotificationEmailInTx(db, {
        to: String(attempt.learner_email),
        subject,
        text: textBody,
        url: courseUrl,
      })
    }

    const reviewId = randomUUID()
    await insert(db, 'course_manual_grade_reviews', {
      id: reviewId,
      study_id: attempt.study_id,
      participant_id: attempt.participant_id,
      condition_id: attempt.condition_id,
      quiz_attempt_id: attempt.id,
      reviewer_user_id: params.reviewerUserId,
      blind_graded: blindGraded,
      cell_scores_json: normalizedScores,
      cell_feedback_json: normalizedFeedback,
      overall_feedback_text: overallFeedbackText,
      raw_score: rawScore,
      max_score: maxScore,
      score_pct: scorePct,
      notification_queued: notificationQueued,
      graded_at: nowIso,
    })

    await insert(db, 'course_events', {
      id: randomUUID(),
      study_id: attempt.study_id,
      participant_id: attempt.participant_id,
      condition_id: attempt.condition_id,
      session_key: 'researcher_grading',
      page_view_id: null,
      page_slug: 'post_quiz',
      event_type: 'manual_worksheet_graded',
      activity_id: null,
      quiz_attempt_id: String(attempt.id),
      media_position_s: null,
      metadata_json: {
        attemptNumber,
        rawScore,
        maxScore,
        scorePct,
        blindGraded,
        notificationQueued,
      },
      occurred_at: nowIso,
    })

    const certStatus = await ensureParticipantCertificateInTx(db, String(attempt.participant_id))

    return {
      ok: true,
      reviewId,
      quizAttemptId: String(attempt.id),
      rawScore,
      maxScore,
      scorePct,
      qualifiesForCertificate,
      notificationQueued,
      certificateEarned: certStatus.earned,
      gradedAt: nowIso,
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

export async function submitAiTutorTurn(params: {
  participantId: string
  userId: string
  userEmail: string
  pageSlug: string
  pageViewId?: string | null
  activityId: string
  learnerDiagnosis: string
  learnerRedesign: string
  clientElapsedActiveMs?: number
  compositionMeta?: Record<string, unknown> | CompositionProvenanceMeta | null
}) {
  const cleanDiagnosis = String(params.learnerDiagnosis ?? '').trim()
  const cleanRedesign = String(params.learnerRedesign ?? '').trim()
  if (cleanDiagnosis.length < 10) {
    throw new StudyError('Please describe both validity flaws in at least a full phrase before submitting.')
  }
  if (cleanRedesign.length < 10) {
    throw new StudyError('Please describe your experimental redesign in at least a full phrase before submitting.')
  }

  // Phase 1: Fast read validation without holding locks across outbound Gemini HTTP
  const precheck = await transaction(async db => {
    const ctx = await loadVerifiedParticipantContext(
      db,
      params.participantId,
      params.userId,
      params.userEmail,
      false
    )
    if (!isSlugAllowedForVariant(ctx.pkg, ctx.variant, params.pageSlug)) {
      throw new StudyError('Page is not available in your assigned route.')
    }
    const pageSpec = resolvePageForVariant(ctx.pkg, ctx.variant, params.pageSlug)
    const arenaBlock = pageSpec.blocks.find(b => b.kind === 'timed_ai_arena')
    if (!arenaBlock || arenaBlock.kind !== 'timed_ai_arena' || !arenaBlock.scenarioIds.includes(params.activityId)) {
      throw new StudyError('Scenario is not part of this practice arena.')
    }
    const act = ctx.pkg.activities[params.activityId]
    if (!act || act.subtype !== 'oli_ai_tutor') {
      throw new StudyError('Activity is not an AI tutor scenario.')
    }

    const tutorMode: 'early_worked' | 'socratic' =
      ctx.variant === 'socratic' ? 'socratic' : 'early_worked'
    const durationLimitMs = Math.max(1000, Math.round(arenaBlock.durationSeconds * 1000))

    if (ctx.isWithdrawn) {
      return {
        isWithdrawn: true as const,
        act,
        tutorMode,
        durationLimitMs,
        clampedElapsedMs: 0,
        turnNumber: 1,
        contextMessageId: `${act.activityId}-part1-${shortToken(8)}`,
        priorTurns: [] as Array<{
          turnNumber: number
          learnerDiagnosis: string
          learnerRedesign: string
          tutorMessage: string
        }>,
        arenaScenarioIds: arenaBlock.scenarioIds,
      }
    }

    if (!researchCollectionEnabled()) {
      throw new StudyError('Studies are not currently accepting research participation.')
    }

    const nowIso = new Date().toISOString()
    await db.query(
      `INSERT IGNORE INTO course_practice_timers
       (id, study_id, participant_id, condition_id, page_slug, duration_limit_ms, elapsed_active_ms,
        current_scenario_index, completed_scenario_ids_json, status, completed_reason, started_at, last_synced_at, completed_at)
       VALUES (?, ?, ?, ?, ?, ?, 0, 0, ?, 'active', NULL, ?, ?, NULL)`,
      [
        randomUUID(),
        ctx.participant.study_id,
        ctx.participant.id,
        ctx.condition.id,
        params.pageSlug,
        durationLimitMs,
        sqlValue('completed_scenario_ids_json', []),
        sqlValue('started_at', nowIso),
        sqlValue('last_synced_at', nowIso),
      ]
    )

    const [timerRow] = await rows(
      db,
      'SELECT * FROM course_practice_timers WHERE participant_id=? AND page_slug=? LIMIT 1',
      [ctx.participant.id, params.pageSlug]
    )

    const incomingMs =
      params.clientElapsedActiveMs != null && Number.isFinite(Number(params.clientElapsedActiveMs))
        ? Math.max(0, Math.round(Number(params.clientElapsedActiveMs)))
        : 0
    const clampedElapsedMs = Math.min(
      durationLimitMs,
      Math.max(Number(timerRow?.elapsed_active_ms ?? 0), incomingMs)
    )

    if (timerRow?.status === 'completed' || clampedElapsedMs >= durationLimitMs) {
      if (timerRow?.status !== 'completed') {
        await db.query(
          `UPDATE course_practice_timers
           SET elapsed_active_ms = ?, status = 'completed', completed_reason = 'timer_expired',
               last_synced_at = ?, completed_at = COALESCE(completed_at, ?)
           WHERE id = ?`,
          [
            durationLimitMs,
            sqlValue('last_synced_at', nowIso),
            sqlValue('completed_at', nowIso),
            timerRow.id,
          ]
        )
      }
      throw new StudyError('The 20-minute practice window has ended. Please proceed to the Post-Quiz.')
    }

    const priorRows = await rows(
      db,
      `SELECT * FROM course_ai_tutor_turns
       WHERE participant_id=? AND activity_id=?
       ORDER BY turn_number ASC`,
      [ctx.participant.id, act.activityId]
    )
    if (priorRows.some(r => Boolean(r.scenario_resolved))) {
      throw new StudyError('This scenario is already resolved. Continue to the next scenario.')
    }

    const turnNumber = priorRows.length + 1
    const contextMessageId =
      priorRows.length > 0
        ? String(priorRows[0].context_message_id)
        : `${act.activityId}-part1-${shortToken(8)}`

    return {
      isWithdrawn: false as const,
      act,
      tutorMode,
      durationLimitMs,
      clampedElapsedMs,
      turnNumber,
      contextMessageId,
      priorTurns: priorRows.map(r => ({
        turnNumber: Number(r.turn_number),
        learnerDiagnosis: String(r.learner_diagnosis_text),
        learnerRedesign: String(r.learner_redesign_text),
        tutorMessage: String(r.tutor_message_text),
      })),
      arenaScenarioIds: arenaBlock.scenarioIds,
    }
  })

  // Phase 2: Outbound Gemini evaluation (zero PII, no DB lock held during network I/O)
  const evalResult = await evaluateWithGeminiTutor({
    activity: precheck.act,
    tutorMode: precheck.tutorMode,
    turnNumber: precheck.turnNumber,
    learnerDiagnosis: cleanDiagnosis,
    learnerRedesign: cleanRedesign,
    priorTurns: precheck.priorTurns,
  })

  const nowIso = new Date().toISOString()

  if (precheck.isWithdrawn) {
    return {
      operationalOnly: true,
      turn: {
        turnNumber: precheck.turnNumber,
        learnerDiagnosisText: cleanDiagnosis,
        learnerRedesignText: cleanRedesign,
        allCriteriaMet: evalResult.allCriteriaMet,
        errorLabel: evalResult.errorLabel,
        tutorMessageText: evalResult.tutorMessage,
        workedSolutionShown: evalResult.workedSolutionShown,
        scenarioResolved: evalResult.scenarioResolved,
        occurredAt: nowIso,
      },
      workedRedesign: evalResult.workedSolutionShown ? precheck.act.workedRedesign : null,
      timerStatus: 'active' as const,
      elapsedActiveMs: 0,
      completedScenarioIds: evalResult.scenarioResolved ? [precheck.act.activityId] : [],
    }
  }

  // Phase 3: Short atomic write transaction
  return transaction(async db => {
    const ctx = await loadVerifiedParticipantContext(
      db,
      params.participantId,
      params.userId,
      params.userEmail,
      true
    )
    const pageSpec = resolvePageForVariant(ctx.pkg, ctx.variant, params.pageSlug)
    const routeLabel = ctx.pkg.routes[ctx.variant].label

    const priorCheck = await rows(
      db,
      'SELECT turn_number, scenario_resolved, context_message_id FROM course_ai_tutor_turns WHERE participant_id=? AND activity_id=? ORDER BY turn_number ASC',
      [ctx.participant.id, precheck.act.activityId]
    )
    if (priorCheck.some(r => Boolean(r.scenario_resolved))) {
      throw new StudyError('This scenario is already resolved. Continue to the next scenario.')
    }
    const finalTurnNumber = priorCheck.length + 1
    const finalContextMsgId =
      priorCheck.length > 0 ? String(priorCheck[0].context_message_id) : precheck.contextMessageId

    const combinedInput = `Diagnosis: ${cleanDiagnosis.slice(0, 1200)} | Redesign: ${cleanRedesign.slice(0, 1200)}`
    const turnId = randomUUID()
    await insert(db, 'course_ai_tutor_turns', {
      id: turnId,
      study_id: ctx.participant.study_id,
      participant_id: ctx.participant.id,
      condition_id: ctx.condition.id,
      page_view_id: params.pageViewId ?? null,
      page_slug: params.pageSlug,
      container_label: routeLabel,
      page_label: pageSpec.title,
      activity_id: precheck.act.activityId,
      tutor_mode: precheck.tutorMode,
      context_message_id: finalContextMsgId,
      transaction_id: `${precheck.act.activityId}-turn${finalTurnNumber}-${shortToken(8)}`,
      turn_number: finalTurnNumber,
      learner_diagnosis_text: cleanDiagnosis.slice(0, 2000),
      learner_redesign_text: cleanRedesign.slice(0, 2000),
      learner_input_combined: combinedInput,
      all_criteria_met: evalResult.allCriteriaMet,
      error_label: evalResult.errorLabel,
      missing_kc_codes_json: evalResult.missingKcIds,
      kc_labels_json: precheck.act.kcLabels,
      tutor_message_text: evalResult.tutorMessage,
      worked_solution_shown: evalResult.workedSolutionShown,
      scenario_resolved: evalResult.scenarioResolved,
      model_id: evalResult.modelId,
      prompt_version: evalResult.promptVersion,
      latency_ms: evalResult.latencyMs,
      input_tokens: evalResult.inputTokens,
      output_tokens: evalResult.outputTokens,
      fallback_used: evalResult.fallbackUsed,
      active_clock_elapsed_ms: precheck.clampedElapsedMs,
      occurred_at: nowIso,
    })

    const [timerRow] = await rows(
      db,
      'SELECT * FROM course_practice_timers WHERE participant_id=? AND page_slug=? LIMIT 1',
      [ctx.participant.id, params.pageSlug]
    )
    const completedSet = new Set<string>(
      Array.isArray(timerRow?.completed_scenario_ids_json)
        ? timerRow.completed_scenario_ids_json.map(String)
        : []
    )
    if (evalResult.scenarioResolved) {
      completedSet.add(precheck.act.activityId)
    }
    const allScenariosDone = precheck.arenaScenarioIds.every(sid => completedSet.has(sid))
    const nextElapsedMs = Math.max(
      Number(timerRow?.elapsed_active_ms ?? 0),
      precheck.clampedElapsedMs
    )
    const nextStatus: 'active' | 'completed' =
      allScenariosDone || timerRow?.status === 'completed' ? 'completed' : 'active'
    const nextReason = allScenariosDone
      ? 'all_scenarios_completed'
      : timerRow?.completed_reason
        ? String(timerRow.completed_reason)
        : null

    if (timerRow) {
      await db.query(
        `UPDATE course_practice_timers
         SET elapsed_active_ms = ?, completed_scenario_ids_json = ?, status = ?, completed_reason = ?,
             last_synced_at = ?, completed_at = CASE WHEN ? = 'completed' THEN COALESCE(completed_at, ?) ELSE completed_at END
         WHERE id = ?`,
        [
          nextElapsedMs,
          sqlValue('completed_scenario_ids_json', [...completedSet]),
          nextStatus,
          nextReason,
          sqlValue('last_synced_at', nowIso),
          nextStatus,
          sqlValue('completed_at', nowIso),
          timerRow.id,
        ]
      )
    }

    await appendCourseEventAndTouchView(db, {
      studyId: ctx.participant.study_id,
      participantId: ctx.participant.id,
      conditionId: ctx.condition.id,
      pageViewId: params.pageViewId ?? null,
      pageSlug: params.pageSlug,
      eventType: 'ai_turn_submit',
      activityId: precheck.act.activityId,
      metadata: {
        turnNumber: finalTurnNumber,
        tutorMode: precheck.tutorMode,
        allCriteriaMet: evalResult.allCriteriaMet,
        scenarioResolved: evalResult.scenarioResolved,
        latencyMs: evalResult.latencyMs,
        fallbackUsed: evalResult.fallbackUsed,
        compositionMeta: sanitizeCompositionMeta(params.compositionMeta),
      },
      occurredIso: nowIso,
      touchInteraction: true,
    })

    return {
      operationalOnly: false,
      turn: {
        turnNumber: finalTurnNumber,
        learnerDiagnosisText: cleanDiagnosis.slice(0, 2000),
        learnerRedesignText: cleanRedesign.slice(0, 2000),
        allCriteriaMet: evalResult.allCriteriaMet,
        errorLabel: evalResult.errorLabel,
        tutorMessageText: evalResult.tutorMessage,
        workedSolutionShown: evalResult.workedSolutionShown,
        scenarioResolved: evalResult.scenarioResolved,
        occurredAt: nowIso,
      },
      workedRedesign: evalResult.workedSolutionShown ? precheck.act.workedRedesign : null,
      timerStatus: nextStatus,
      elapsedActiveMs: nextElapsedMs,
      completedScenarioIds: [...completedSet],
    }
  })
}

export async function syncPracticeArenaTimer(params: {
  participantId: string
  userId: string
  userEmail: string
  pageSlug: string
  pageViewId?: string | null
  elapsedActiveMs: number
  currentScenarioIndex?: number
  markExpired?: boolean
}) {
  return transaction(async db => {
    const ctx = await loadVerifiedParticipantContext(
      db,
      params.participantId,
      params.userId,
      params.userEmail,
      true
    )
    if (ctx.isWithdrawn || !researchCollectionEnabled()) {
      return {
        operationalOnly: true,
        status: params.markExpired ? ('completed' as const) : ('active' as const),
        elapsedActiveMs: Math.max(0, Math.round(Number(params.elapsedActiveMs || 0))),
        currentScenarioIndex: Math.max(0, Math.round(Number(params.currentScenarioIndex || 0))),
      }
    }

    const pageSpec = resolvePageForVariant(ctx.pkg, ctx.variant, params.pageSlug)
    const arenaBlock = pageSpec.blocks.find(b => b.kind === 'timed_ai_arena')
    if (!arenaBlock || arenaBlock.kind !== 'timed_ai_arena') {
      throw new StudyError('Page does not contain a timed AI practice arena.')
    }

    const durationLimitMs = Math.max(1000, Math.round(arenaBlock.durationSeconds * 1000))
    const nowIso = new Date().toISOString()

    await db.query(
      `INSERT IGNORE INTO course_practice_timers
       (id, study_id, participant_id, condition_id, page_slug, duration_limit_ms, elapsed_active_ms,
        current_scenario_index, completed_scenario_ids_json, status, completed_reason, started_at, last_synced_at, completed_at)
       VALUES (?, ?, ?, ?, ?, ?, 0, 0, ?, 'active', NULL, ?, ?, NULL)`,
      [
        randomUUID(),
        ctx.participant.study_id,
        ctx.participant.id,
        ctx.condition.id,
        params.pageSlug,
        durationLimitMs,
        sqlValue('completed_scenario_ids_json', []),
        sqlValue('started_at', nowIso),
        sqlValue('last_synced_at', nowIso),
      ]
    )

    const [timerRow] = await rows(
      db,
      'SELECT * FROM course_practice_timers WHERE participant_id=? AND page_slug=? LIMIT 1',
      [ctx.participant.id, params.pageSlug]
    )

    const incomingMs = Number.isFinite(Number(params.elapsedActiveMs))
      ? Math.max(0, Math.round(Number(params.elapsedActiveMs)))
      : 0
    const nextElapsedMs = Math.min(
      durationLimitMs,
      Math.max(Number(timerRow?.elapsed_active_ms ?? 0), incomingMs)
    )
    const nextIndex =
      params.currentScenarioIndex != null && Number.isFinite(Number(params.currentScenarioIndex))
        ? Math.max(
            0,
            Math.min(arenaBlock.scenarioIds.length - 1, Math.round(Number(params.currentScenarioIndex)))
          )
        : Number(timerRow?.current_scenario_index ?? 0)

    const expiredNow = Boolean(params.markExpired) || nextElapsedMs >= durationLimitMs
    const nextStatus: 'active' | 'completed' =
      timerRow?.status === 'completed' || expiredNow ? 'completed' : 'active'
    const nextReason =
      timerRow?.completed_reason
        ? String(timerRow.completed_reason)
        : expiredNow
          ? 'timer_expired'
          : null

    await db.query(
      `UPDATE course_practice_timers
       SET elapsed_active_ms = ?, current_scenario_index = ?, status = ?, completed_reason = ?,
           last_synced_at = ?, completed_at = CASE WHEN ? = 'completed' THEN COALESCE(completed_at, ?) ELSE completed_at END
       WHERE id = ?`,
      [
        expiredNow ? durationLimitMs : nextElapsedMs,
        nextIndex,
        nextStatus,
        nextReason,
        sqlValue('last_synced_at', nowIso),
        nextStatus,
        sqlValue('completed_at', nowIso),
        timerRow.id,
      ]
    )

    if (expiredNow && timerRow?.status !== 'completed') {
      await appendCourseEventAndTouchView(db, {
        studyId: ctx.participant.study_id,
        participantId: ctx.participant.id,
        conditionId: ctx.condition.id,
        pageViewId: params.pageViewId ?? null,
        pageSlug: params.pageSlug,
        eventType: 'practice_timer_completed',
        metadata: { elapsedActiveMs: durationLimitMs, reason: 'timer_expired' },
        occurredIso: nowIso,
        touchInteraction: true,
      })
    }

    return {
      operationalOnly: false,
      status: nextStatus,
      elapsedActiveMs: expiredNow ? durationLimitMs : nextElapsedMs,
      currentScenarioIndex: nextIndex,
    }
  })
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
      `SELECT i.*, p.student_id AS research_student_code, c.route_variant, q.assessment_phase, q.attempt_number AS quiz_attempt_number, q.form_id AS quiz_form_id, q.submitted_at
       FROM research_course_item_interactions i
       JOIN participants p ON p.id = i.participant_id
       JOIN conditions c ON c.id = i.condition_id
       LEFT JOIN course_quiz_attempts q ON q.id = i.quiz_attempt_id
       WHERE i.study_id = ?
       ORDER BY i.occurred_at ASC, i.answer_sequence ASC, i.id ASC`,
      [params.studyId]
    )

    const aiTurns = await rows(
      db,
      `SELECT a.*, p.student_id AS research_student_code, c.route_variant
       FROM research_course_ai_tutor_turns a
       JOIN participants p ON p.id = a.participant_id
       JOIN conditions c ON c.id = a.condition_id
       WHERE a.study_id = ?
       ORDER BY a.occurred_at ASC, a.id ASC`,
      [params.studyId]
    )

    const participantIds = [
      ...new Set([
        ...interactions.map(r => String(r.participant_id)),
        ...aiTurns.map(r => String(r.participant_id)),
      ]),
    ]
    const anonMap =
      params.mode === 'datashop_anon'
        ? await getOrCreateAnonMap(db, participantIds)
        : new Map<string, string>()

    const { allowedActivityIds, allowedSkillLabels } = buildAllowedCatalogSets(pkg)

    const itemRecords: DataShopInteractionRecord[] = interactions.map(r => {
      const gradingMeta =
        r.grading_metadata_json && typeof r.grading_metadata_json === 'object'
          ? (r.grading_metadata_json as Record<string, unknown>)
          : null
      return {
        userId:
          params.mode === 'datashop_anon'
            ? anonMap.get(String(r.participant_id))!
            : String(r.research_student_code),
        occurredAt: String(r.occurred_at),
        evaluatedAt: r.answer_time_source && r.submitted_at ? String(r.submitted_at) : undefined,
        answerTimeSource: r.answer_time_source ?? (r.quiz_attempt_id ? 'legacy_submission' : 'practice_submission'),
        answerSequence: r.answer_sequence,
        containerLabel: String(r.container_label),
        pageLabel: String(r.page_label),
        activityId: String(r.activity_id),
        partId: String(r.part_id),
        activitySubtype: r.activity_subtype as 'oli_multiple_choice' | 'oli_ordering' | 'oli_short_answer',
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
        evaluationMode: r.evaluation_mode ? String(r.evaluation_mode) : null,
        gradingModelId: gradingMeta?.modelId ? String(gradingMeta.modelId) : null,
      }
    })

    const aiRecords: DataShopInteractionRecord[] = aiTurns.map(a => ({
      userId:
        params.mode === 'datashop_anon'
          ? anonMap.get(String(a.participant_id))!
          : String(a.research_student_code),
      occurredAt: String(a.occurred_at),
      containerLabel: String(a.container_label),
      pageLabel: String(a.page_label),
      activityId: String(a.activity_id),
      partId: '1',
      activitySubtype: 'oli_ai_tutor',
      tutorFlag: 'tutor',
      contextMessageId: String(a.context_message_id),
      transactionId: String(a.transaction_id),
      attemptNumberOnItem: Number(a.turn_number),
      learnerInputText: String(a.learner_input_combined),
      isCorrect: Boolean(a.all_criteria_met),
      feedbackShownText: String(a.tutor_message_text),
      kcLabels: Array.isArray(a.kc_labels_json) ? a.kc_labels_json : [],
      conditionVariant: a.route_variant ? String(a.route_variant) : undefined,
      routeKind: String(a.page_slug),
      tutorMode: String(a.tutor_mode),
      errorLabel: String(a.error_label),
      modelId: String(a.model_id),
    }))

    const records = [...itemRecords, ...aiRecords].sort((x, y) => {
      const tx = Date.parse(x.occurredAt)
      const ty = Date.parse(y.occurredAt)
      if (tx !== ty) return tx - ty
      const sx = x.answerSequence ?? Number.MAX_SAFE_INTEGER
      const sy = y.answerSequence ?? Number.MAX_SAFE_INTEGER
      if (sx !== sy) return sx - sy
      return x.transactionId.localeCompare(y.transactionId)
    })

    return serializeDataShopTutorMessageXmlV4(records, {
      datasetName: pkg.datasetName,
      includeCustomFields: Boolean(params.includeCustomFields),
      allowedActivityIds,
      allowedSkillLabels,
    })
  })
}

export type CourseTelemetryExportKind =
  | 'page_views'
  | 'page_time_summary'
  | 'course_events'
  | 'quiz_attempts'
  | 'item_interactions'
  | 'ai_tutor_turns'
  | 'manual_grade_reviews'
  | 'analytics_summary'

export async function exportStudyCourseTelemetry(params: {
  studyId: string
  kind: CourseTelemetryExportKind
}) {
  return transaction(async db => {
    if (params.kind === 'manual_grade_reviews') {
      const reviews = await rows(
        db,
        `SELECT r.*,
                p.student_id AS research_student_code,
                c.label AS condition_label,
                c.route_variant,
                a.attempt_number,
                a.draft_answers_json
         FROM research_course_manual_grade_reviews r
         JOIN participants p ON p.id = r.participant_id
         JOIN conditions c ON c.id = r.condition_id
         JOIN course_quiz_attempts a ON a.id = r.quiz_attempt_id
         WHERE r.study_id = ?
         ORDER BY r.graded_at ASC, r.id ASC`,
        [params.studyId]
      )
      const participantIds = [...new Set(reviews.map(r => String(r.participant_id)))]
      const anonMap = await getOrCreateAnonMap(db, participantIds)

      const records = reviews.map(r => {
        const draft: Record<string, string> =
          r.draft_answers_json && typeof r.draft_answers_json === 'object'
            ? r.draft_answers_json
            : {}
        return {
          review_id: String(r.id),
          quiz_attempt_id: String(r.quiz_attempt_id),
          student_id: String(r.research_student_code),
          anon_student_id: anonMap.get(String(r.participant_id)) ?? '',
          condition_label: String(r.condition_label),
          route_variant: String(vOrEmpty(r.route_variant)),
          attempt_number: Number(r.attempt_number),
          blind_graded: Boolean(r.blind_graded),
          raw_score: Number(r.raw_score),
          max_score: Number(r.max_score),
          score_pct: Number(r.score_pct),
          notification_queued: Boolean(r.notification_queued),
          graded_at: String(r.graded_at),
          app1_name: String(draft.__app1_name ?? ''),
          app1_screenshot_url: String(draft.__app1_screenshot_url ?? ''),
          app2_name: String(draft.__app2_name ?? ''),
          app2_screenshot_url: String(draft.__app2_screenshot_url ?? ''),
          genai_used: String(draft.__genai_used ?? ''),
          genai_mla_citation: String(draft.__genai_mla_citation ?? ''),
          overall_feedback_text: String(r.overall_feedback_text ?? ''),
          cell_scores_json: r.cell_scores_json ? JSON.stringify(r.cell_scores_json) : '{}',
          cell_feedback_json: r.cell_feedback_json ? JSON.stringify(r.cell_feedback_json) : '{}',
        }
      })

      const headers = [
        'review_id',
        'quiz_attempt_id',
        'student_id',
        'anon_student_id',
        'condition_label',
        'route_variant',
        'attempt_number',
        'blind_graded',
        'raw_score',
        'max_score',
        'score_pct',
        'notification_queued',
        'graded_at',
        'app1_name',
        'app1_screenshot_url',
        'app2_name',
        'app2_screenshot_url',
        'genai_used',
        'genai_mla_citation',
        'overall_feedback_text',
        'cell_scores_json',
        'cell_feedback_json',
      ]
      const csvLines = [
        headers.join(','),
        ...records.map(r => headers.map(h => csvCell((r as Record<string, unknown>)[h])).join(',')),
      ]
      return { records, csv: csvLines.join('\n') + '\n' }
    }

    if (params.kind === 'ai_tutor_turns') {
      const aiTurns = await rows(
        db,
        `SELECT a.*, p.student_id AS research_student_code, c.label AS condition_label, c.route_variant
         FROM research_course_ai_tutor_turns a
         JOIN participants p ON p.id = a.participant_id
         JOIN conditions c ON c.id = a.condition_id
         WHERE a.study_id = ?
         ORDER BY a.occurred_at ASC, a.id ASC`,
        [params.studyId]
      )
      const participantIds = [...new Set(aiTurns.map(r => String(r.participant_id)))]
      const anonMap = await getOrCreateAnonMap(db, participantIds)

      const records = aiTurns.map(a => ({
        turn_id: String(a.id),
        student_id: String(a.research_student_code),
        anon_student_id: anonMap.get(String(a.participant_id)) ?? '',
        condition_label: String(a.condition_label),
        route_variant: String(vOrEmpty(a.route_variant)),
        page_slug: String(a.page_slug),
        activity_id: String(a.activity_id),
        tutor_mode: String(a.tutor_mode),
        turn_number: Number(a.turn_number),
        learner_diagnosis_text: String(a.learner_diagnosis_text),
        learner_redesign_text: String(a.learner_redesign_text),
        all_criteria_met: Boolean(a.all_criteria_met),
        error_label: String(a.error_label),
        missing_kc_codes: Array.isArray(a.missing_kc_codes_json)
          ? a.missing_kc_codes_json.join(' | ')
          : '',
        worked_solution_shown: Boolean(a.worked_solution_shown),
        scenario_resolved: Boolean(a.scenario_resolved),
        model_id: String(a.model_id),
        prompt_version: String(a.prompt_version),
        latency_ms: Number(a.latency_ms ?? 0),
        input_tokens: a.input_tokens != null ? Number(a.input_tokens) : '',
        output_tokens: a.output_tokens != null ? Number(a.output_tokens) : '',
        fallback_used: Boolean(a.fallback_used),
        active_clock_elapsed_ms: Number(a.active_clock_elapsed_ms ?? 0),
        occurred_at: String(a.occurred_at),
        tutor_message_text: String(a.tutor_message_text),
      }))

      const headers = [
        'turn_id',
        'student_id',
        'anon_student_id',
        'condition_label',
        'route_variant',
        'page_slug',
        'activity_id',
        'tutor_mode',
        'turn_number',
        'learner_diagnosis_text',
        'learner_redesign_text',
        'all_criteria_met',
        'error_label',
        'missing_kc_codes',
        'worked_solution_shown',
        'scenario_resolved',
        'model_id',
        'prompt_version',
        'latency_ms',
        'input_tokens',
        'output_tokens',
        'fallback_used',
        'active_clock_elapsed_ms',
        'occurred_at',
      ]
      // A draft AI-arena study still needs its full header before its first tutor turn.
      if (aiTurns.length || (await rows(db,
        "SELECT 1 FROM conditions WHERE study_id = ? AND course_package_id IN ('dfa_ai01_v1', 'writing_los_v1') LIMIT 1",
        [params.studyId]
      )).length) {
        headers.push('tutor_message_text')
      }
      const csvLines = [
        headers.join(','),
        ...records.map(r => headers.map(h => csvCell((r as Record<string, unknown>)[h])).join(',')),
      ]
      return { records, csv: csvLines.join('\n') + '\n' }
    }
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
         ORDER BY i.occurred_at ASC, i.answer_sequence ASC, i.id ASC`,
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
        answer_time_source: i.answer_time_source ?? (i.quiz_attempt_id ? 'legacy_submission' : 'practice_submission'),
        answer_sequence: i.answer_sequence ?? '',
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
        'answer_time_source',
        'answer_sequence',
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

      const records = pageViews.map(v => {
        const spanInfo = computeViewInteractionSpanMs(v)
        return {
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
          entered_at: String(v.entered_at),
          last_interaction_at: v.last_interaction_at ? String(v.last_interaction_at) : '',
          exit_button_clicked_at: v.exit_button_clicked_at ? String(v.exit_button_clicked_at) : '',
          exit_trigger: v.exit_trigger ? String(v.exit_trigger) : '',
          exited_at: v.exited_at ? String(v.exited_at) : '',
          last_heartbeat_at: String(v.last_heartbeat_at),
          interaction_span_ms: spanInfo.spanMs,
          interaction_span_source: spanInfo.boundarySource,
          active_visible_ms: Number(v.active_visible_ms ?? 0),
          optional_section_opened: Boolean(v.optional_section_opened),
          optional_section_opened_at: v.optional_section_opened_at
            ? String(v.optional_section_opened_at)
            : '',
          video_played: Boolean(v.video_played),
          video_duration_s: v.video_duration_s != null ? Number(v.video_duration_s) : '',
          video_watch_ms: Number(v.video_watch_ms ?? 0),
          video_unique_seconds: Number(v.video_unique_seconds ?? 0),
          video_coverage_pct: Number(v.video_coverage_pct ?? 0),
          video_max_position_s: Number(v.video_max_position_s ?? 0),
          video_play_count: Number(v.video_play_count ?? 0),
          video_pause_count: Number(v.video_pause_count ?? 0),
          video_seek_count: Number(v.video_seek_count ?? 0),
          video_completed: Boolean(v.video_completed),
        }
      })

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
        'entered_at',
        'last_interaction_at',
        'exit_button_clicked_at',
        'exit_trigger',
        'exited_at',
        'last_heartbeat_at',
        'interaction_span_ms',
        'interaction_span_source',
        'active_visible_ms',
        'optional_section_opened',
        'optional_section_opened_at',
        'video_played',
        'video_duration_s',
        'video_watch_ms',
        'video_unique_seconds',
        'video_coverage_pct',
        'video_max_position_s',
        'video_play_count',
        'video_pause_count',
        'video_seek_count',
        'video_completed',
      ]
      const csvLines = [
        headers.join(','),
        ...records.map(r => headers.map(h => csvCell((r as Record<string, unknown>)[h])).join(',')),
      ]
      return { records, csv: csvLines.join('\n') + '\n' }
    }

    if (params.kind === 'page_time_summary') {
      const pageViews = await rows(
        db,
        `SELECT v.*, p.student_id AS research_student_code, c.label AS condition_label, c.route_variant
         FROM research_course_page_views v
         JOIN participants p ON p.id = v.participant_id
         JOIN conditions c ON c.id = v.condition_id
         WHERE v.study_id = ?
         ORDER BY p.student_id ASC, v.entered_at ASC, v.id ASC`,
        [params.studyId]
      )

      interface AggPageTime {
        student_id: string
        condition_label: string
        route_variant: string
        page_slug: string
        page_title: string
        route_kind: string
        visit_count: number
        first_entered_at: string
        last_activity_at: string
        total_interaction_span_ms: number
        visit_spans: string[]
        total_active_visible_ms: number
        optional_section_opened: boolean
        video_played: boolean
        video_duration_s: number | null
        total_video_watch_ms: number
        merged_video_ranges: [number, number][]
        video_max_position_s: number
        total_video_play_count: number
        total_video_pause_count: number
        total_video_seek_count: number
        video_completed: boolean
      }

      const grouped = new Map<string, AggPageTime>()
      for (const v of pageViews) {
        const key = `${v.research_student_code}::${v.page_slug}`
        const spanInfo = computeViewInteractionSpanMs(v)
        const vDur = v.video_duration_s != null ? Number(v.video_duration_s) : null
        const latestIso = String(
          v.exit_button_clicked_at || v.last_interaction_at || v.exited_at || v.entered_at
        )

        let agg = grouped.get(key)
        if (!agg) {
          agg = {
            student_id: String(v.research_student_code),
            condition_label: String(v.condition_label),
            route_variant: String(v.route_variant ?? ''),
            page_slug: String(v.page_slug),
            page_title: String(v.page_title),
            route_kind: String(v.route_kind),
            visit_count: 0,
            first_entered_at: String(v.entered_at),
            last_activity_at: latestIso,
            total_interaction_span_ms: 0,
            visit_spans: [],
            total_active_visible_ms: 0,
            optional_section_opened: false,
            video_played: false,
            video_duration_s: vDur,
            total_video_watch_ms: 0,
            merged_video_ranges: [],
            video_max_position_s: 0,
            total_video_play_count: 0,
            total_video_pause_count: 0,
            total_video_seek_count: 0,
            video_completed: false,
          }
          grouped.set(key, agg)
        }

        agg.visit_count += 1
        agg.last_activity_at = latestIso
        agg.total_interaction_span_ms += spanInfo.spanMs
        const triggerNote = v.exit_trigger
          ? String(v.exit_trigger)
          : spanInfo.boundarySource === 'last_interaction'
            ? 'last_interaction'
            : 'no_interaction'
        agg.visit_spans.push(`v${agg.visit_count}:${spanInfo.spanMs}ms(${triggerNote})`)
        agg.total_active_visible_ms += Number(v.active_visible_ms ?? 0)
        if (v.optional_section_opened) agg.optional_section_opened = true
        if (v.video_played) agg.video_played = true
        if (vDur != null && agg.video_duration_s == null) agg.video_duration_s = vDur
        agg.total_video_watch_ms += Number(v.video_watch_ms ?? 0)
        agg.merged_video_ranges = mergeWatchedSecondRanges(
          agg.merged_video_ranges,
          v.video_watched_ranges_json,
          agg.video_duration_s
        )
        agg.video_max_position_s = Math.max(
          agg.video_max_position_s,
          Number(v.video_max_position_s ?? 0)
        )
        agg.total_video_play_count += Number(v.video_play_count ?? 0)
        agg.total_video_pause_count += Number(v.video_pause_count ?? 0)
        agg.total_video_seek_count += Number(v.video_seek_count ?? 0)
        if (v.video_completed) agg.video_completed = true
      }

      const records = [...grouped.values()].map(g => {
        const uniqueSec = sumWatchedRangesSeconds(g.merged_video_ranges)
        const covPct =
          g.video_duration_s && g.video_duration_s > 0
            ? Math.min(100, Math.round((uniqueSec / g.video_duration_s) * 10000) / 100)
            : 0
        return {
          student_id: g.student_id,
          condition_label: g.condition_label,
          route_variant: g.route_variant,
          page_slug: g.page_slug,
          page_title: g.page_title,
          route_kind: g.route_kind,
          visit_count: g.visit_count,
          first_entered_at: g.first_entered_at,
          last_activity_at: g.last_activity_at,
          total_interaction_span_ms: g.total_interaction_span_ms,
          total_interaction_span_s: Math.round((g.total_interaction_span_ms / 1000) * 100) / 100,
          visit_spans_breakdown: g.visit_spans.join(' + '),
          total_active_visible_ms: g.total_active_visible_ms,
          total_active_visible_s: Math.round((g.total_active_visible_ms / 1000) * 100) / 100,
          optional_section_opened: g.optional_section_opened,
          video_played: g.video_played,
          video_duration_s: g.video_duration_s ?? '',
          total_video_watch_ms: g.total_video_watch_ms,
          total_video_watch_s: Math.round((g.total_video_watch_ms / 1000) * 100) / 100,
          video_unique_seconds: uniqueSec,
          video_coverage_pct: covPct,
          video_max_position_s: g.video_max_position_s,
          total_video_play_count: g.total_video_play_count,
          total_video_pause_count: g.total_video_pause_count,
          total_video_seek_count: g.total_video_seek_count,
          video_completed: g.video_completed || covPct >= 95,
        }
      })

      const headers = [
        'student_id',
        'condition_label',
        'route_variant',
        'page_slug',
        'page_title',
        'route_kind',
        'visit_count',
        'first_entered_at',
        'last_activity_at',
        'total_interaction_span_ms',
        'total_interaction_span_s',
        'visit_spans_breakdown',
        'total_active_visible_ms',
        'total_active_visible_s',
        'optional_section_opened',
        'video_played',
        'video_duration_s',
        'total_video_watch_ms',
        'total_video_watch_s',
        'video_unique_seconds',
        'video_coverage_pct',
        'video_max_position_s',
        'total_video_play_count',
        'total_video_pause_count',
        'total_video_seek_count',
        'video_completed',
      ]
      const csvLines = [
        headers.join(','),
        ...records.map(r => headers.map(h => csvCell((r as Record<string, unknown>)[h])).join(',')),
      ]
      return { records, csv: csvLines.join('\n') + '\n' }
    }

    if (params.kind === 'course_events') {
      const events = await rows(
        db,
        `SELECT e.*, p.student_id AS research_student_code, c.label AS condition_label, c.route_variant
         FROM research_course_events e
         JOIN participants p ON p.id = e.participant_id
         JOIN conditions c ON c.id = e.condition_id
         WHERE e.study_id = ?
         ORDER BY e.occurred_at ASC, e.id ASC`,
        [params.studyId]
      )

      const records = events.map(e => ({
        event_id: String(e.id),
        student_id: String(e.research_student_code),
        condition_label: String(e.condition_label),
        route_variant: String(e.route_variant ?? ''),
        session_key: String(e.session_key),
        page_view_id: e.page_view_id ? String(e.page_view_id) : '',
        page_slug: String(e.page_slug),
        event_type: String(e.event_type),
        activity_id: e.activity_id ? String(e.activity_id) : '',
        quiz_attempt_id: e.quiz_attempt_id ? String(e.quiz_attempt_id) : '',
        media_position_s: e.media_position_s != null ? Number(e.media_position_s) : '',
        metadata_json: e.metadata_json ? JSON.stringify(e.metadata_json) : '',
        occurred_at: String(e.occurred_at),
      }))

      const headers = [
        'event_id',
        'student_id',
        'condition_label',
        'route_variant',
        'session_key',
        'page_view_id',
        'page_slug',
        'event_type',
        'activity_id',
        'quiz_attempt_id',
        'media_position_s',
        'metadata_json',
        'occurred_at',
      ]
      const csvLines = [
        headers.join(','),
        ...records.map(r => headers.map(h => csvCell((r as Record<string, unknown>)[h])).join(',')),
      ]
      return { records, csv: csvLines.join('\n') + '\n' }
    }

    if (params.kind === 'analytics_summary') {
      const conditions = await rows(
        db,
        'SELECT * FROM conditions WHERE study_id = ? ORDER BY display_order ASC',
        [params.studyId]
      )
      const participants = await rows(
        db,
        `SELECT id, student_id, condition_id, completed_pre_survey, completed_course, completed_post_survey, withdrawn_at
         FROM participants
         WHERE study_id = ? AND condition_id IS NOT NULL`,
        [params.studyId]
      )
      const activeParticipants = participants.filter(p => !p.withdrawn_at)

      const quizAttempts = await rows(
        db,
        "SELECT * FROM research_course_quiz_attempts WHERE study_id = ? AND status = 'evaluated' ORDER BY attempt_number ASC",
        [params.studyId]
      )
      const pendingQuizRows = await rows(
        db,
        "SELECT participant_id, condition_id FROM research_course_quiz_attempts WHERE study_id = ? AND status = 'pending_review'",
        [params.studyId]
      )
      const pendingCountByCid = new Map<string, number>()
      for (const pr of pendingQuizRows) {
        const cid = String(pr.condition_id)
        pendingCountByCid.set(cid, (pendingCountByCid.get(cid) ?? 0) + 1)
      }
      const pageViews = await rows(
        db,
        'SELECT * FROM research_course_page_views WHERE study_id = ? ORDER BY entered_at ASC',
        [params.studyId]
      )
      const [eventCountRow] = await rows(
        db,
        'SELECT COUNT(*) AS cnt FROM research_course_events WHERE study_id = ?',
        [params.studyId]
      )

      const aiTurns = await rows(
        db,
        'SELECT participant_id, activity_id, scenario_resolved, fallback_used FROM research_course_ai_tutor_turns WHERE study_id = ?',
        [params.studyId]
      )
      const aiTurnCountByPid = new Map<string, number>()
      const aiFallbackCountByPid = new Map<string, number>()
      const aiResolvedByPid = new Map<string, Set<string>>()
      for (const at of aiTurns) {
        const pid = String(at.participant_id)
        aiTurnCountByPid.set(pid, (aiTurnCountByPid.get(pid) ?? 0) + 1)
        if (at.fallback_used) {
          aiFallbackCountByPid.set(pid, (aiFallbackCountByPid.get(pid) ?? 0) + 1)
        }
        if (at.scenario_resolved) {
          let rs = aiResolvedByPid.get(pid)
          if (!rs) {
            rs = new Set<string>()
            aiResolvedByPid.set(pid, rs)
          }
          rs.add(String(at.activity_id))
        }
      }

      const nativeCondition = conditions.find(c => c.delivery_mode === 'native_course')
      const pkg = getCoursePackage(nativeCondition?.course_package_id ?? 'theoretical_cta_v1')

      const certRows = await rows(
        db,
        'SELECT participant_id, condition_id FROM research_course_certificates WHERE study_id = ?',
        [params.studyId]
      )
      const certCountByCid = new Map<string, number>()
      for (const cr of certRows) {
        const cid = String(cr.condition_id)
        certCountByCid.set(cid, (certCountByCid.get(cid) ?? 0) + 1)
      }

      const pageHasTimedAiArena = (p: CoursePageSpec | undefined) =>
        Boolean(p?.blocks.some(b => b.kind === 'timed_ai_arena'))
      const pageHasVideo = (p: CoursePageSpec | undefined) =>
        Boolean(
          p?.blocks.some(b => b.kind === 'video') ||
            p?.optionalDrawer?.blocks.some(b => b.kind === 'video')
        )
      const pageHasOptional = (p: CoursePageSpec | undefined) =>
        Boolean(p?.optionalDrawer) || Boolean(p?.optionalAction)

      const pkgPages = Object.values(pkg?.pages ?? {})
      const nonArenaTopicPages = pkgPages.filter(
        p => p.routeKind === 'primary_topic' && !pageHasTimedAiArena(p)
      )
      const topic1SlugSet = new Set(
        nonArenaTopicPages.filter(p => p.topicNumber === 1).map(p => p.slug)
      )
      const maxTopicNum = Math.max(0, ...nonArenaTopicPages.map(p => p.topicNumber ?? 0))
      const topicEndSlugSet = new Set(
        maxTopicNum > 1
          ? nonArenaTopicPages.filter(p => p.topicNumber === maxTopicNum).map(p => p.slug)
          : []
      )
      const optionalSlugSet = new Set(pkgPages.filter(p => pageHasOptional(p)).map(p => p.slug))
      const arenaSlugSet = new Set(pkgPages.filter(p => pageHasTimedAiArena(p)).map(p => p.slug))

      const meanOrNull = (vals: number[]): number | null =>
        vals.length === 0
          ? null
          : Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10

      const preByPid = new Map<string, number>()
      const postAttemptsByPid = new Map<string, number[]>()
      for (const qa of quizAttempts) {
        const pid = String(qa.participant_id)
        const pct = Number(qa.score_pct ?? 0)
        if ((qa.assessment_phase ?? 'post_test') === 'pre_test') {
          preByPid.set(pid, pct)
        } else {
          const list = postAttemptsByPid.get(pid) ?? []
          list.push(pct)
          postAttemptsByPid.set(pid, list)
        }
      }

      const slugsByPid = new Map<string, Set<string>>()
      const optionalOpenedTopicsByPid = new Set<string>()
      for (const pv of pageViews) {
        const pid = String(pv.participant_id)
        const slug = String(pv.page_slug)
        let s = slugsByPid.get(pid)
        if (!s) {
          s = new Set<string>()
          slugsByPid.set(pid, s)
        }
        s.add(slug)
        if (pv.optional_section_opened && optionalSlugSet.has(slug)) {
          optionalOpenedTopicsByPid.add(pid)
        }
      }

      const conditionSummaries = conditions.map(c => {
        const cid = String(c.id)
        const condPkg = getCoursePackage(c.course_package_id ? String(c.course_package_id) : null)
        const condHasTimedAiArena = Boolean(
          condPkg && Object.values(condPkg.pages).some(p => pageHasTimedAiArena(p))
        )
        const armPids = activeParticipants
          .filter(p => String(p.condition_id) === cid)
          .map(p => String(p.id))

        const preScores: number[] = []
        const attempt1Scores: number[] = []
        const bestScores: number[] = []
        const pairedGains: number[] = []
        const attemptCounts: number[] = []
        const aiScenariosResolvedCounts: number[] = []
        const aiTurnsSubmittedCounts: number[] = []
        let totalArmAiTurns = 0
        let totalArmAiFallbacks = 0
        let topic1Count = 0
        let topic3Count = 0
        let retriedCount = 0
        let topicVisitorsCount = 0
        let optionalOpenersCount = 0

        for (const pid of armPids) {
          const visited = slugsByPid.get(pid) ?? new Set<string>()
          if ([...topic1SlugSet].some(sl => visited.has(sl))) topic1Count += 1
          if ([...topicEndSlugSet].some(sl => visited.has(sl))) topic3Count += 1
          if ([...optionalSlugSet].some(sl => visited.has(sl))) {
            topicVisitorsCount += 1
            if (optionalOpenedTopicsByPid.has(pid)) optionalOpenersCount += 1
          }
          if ([...arenaSlugSet].some(sl => visited.has(sl)) || aiTurnCountByPid.has(pid)) {
            const tc = aiTurnCountByPid.get(pid) ?? 0
            aiTurnsSubmittedCounts.push(tc)
            aiScenariosResolvedCounts.push(aiResolvedByPid.get(pid)?.size ?? 0)
            totalArmAiTurns += tc
            totalArmAiFallbacks += aiFallbackCountByPid.get(pid) ?? 0
          }

          const pre = preByPid.get(pid)
          if (pre != null) preScores.push(pre)
          const posts = postAttemptsByPid.get(pid) ?? []
          if (posts.length > 0) {
            attempt1Scores.push(posts[0])
            bestScores.push(Math.max(...posts))
            attemptCounts.push(posts.length)
            if (posts.length >= 2) retriedCount += 1
            if (pre != null) pairedGains.push(posts[0] - pre)
          }
        }

        const completedCourseCount = activeParticipants.filter(
          p => String(p.condition_id) === cid && Boolean(p.completed_course)
        ).length

        return {
          conditionId: cid,
          label: String(c.label),
          routeVariant: c.route_variant ? String(c.route_variant) : null,
          maxEnrollments: c.max_enrollments != null ? Number(c.max_enrollments) : null,
          enrolledCount: armPids.length,
          withdrawnCount: participants.filter(
            p => String(p.condition_id) === cid && Boolean(p.withdrawn_at)
          ).length,
          preTestCompletedCount: preScores.length,
          topic1VisitedCount: topic1Count,
          topic3VisitedCount: topic3Count,
          ...(condHasTimedAiArena && {
            practiceProgress: {
              entered: aiTurnsSubmittedCounts.length,
              submitted: aiTurnsSubmittedCounts.filter(count => count > 0).length,
              resolvedOneOrMore: aiScenariosResolvedCounts.filter(count => count >= 1).length,
              resolvedTwoOrMore: aiScenariosResolvedCounts.filter(count => count >= 2).length,
            },
          }),
          pendingReviewCount: pendingCountByCid.get(cid) ?? 0,
          quizAttempt1Count: attempt1Scores.length,
          quizRetriedCount: retriedCount,
          courseCompletedCount: completedCourseCount,
          certificatesEarnedCount: certCountByCid.get(cid) ?? 0,
          meanPreTestPct: meanOrNull(preScores),
          meanQuizAttempt1Pct: meanOrNull(attempt1Scores),
          meanBestQuizPct: meanOrNull(bestScores),
          meanLearningGainAttempt1Pct: meanOrNull(pairedGains),
          meanQuizAttempts: meanOrNull(attemptCounts),
          optionalDrawerOpenRatePct:
            topicVisitorsCount > 0
              ? Math.round((optionalOpenersCount / topicVisitorsCount) * 1000) / 10
              : null,
          meanAiScenariosResolved: meanOrNull(aiScenariosResolvedCounts),
          meanAiTurnsSubmitted: meanOrNull(aiTurnsSubmittedCounts),
          aiFallbackRatePct:
            totalArmAiTurns > 0
              ? Math.round((totalArmAiFallbacks / totalArmAiTurns) * 1000) / 10
              : null,
        }
      })

      // Per-(participant, page_slug) multi-visit rollups for page dwell & video metrics
      const knownPageSlugs = new Set([
        ...Object.keys(pkg?.pages ?? {}),
        ...pageViews.map(view => String(view.page_slug)),
      ])
      const pageOrder = new Set<string>([
        ...Object.values(pkg?.routes ?? {}).map(route => route.entryPageSlug),
        ...Object.values(pkg?.routes ?? {}).flatMap(route => route.primarySequence),
        ...Object.keys(pkg?.pages ?? {}),
        ...knownPageSlugs,
      ])

      const perStudentPage = new Map<
        string,
        {
          slug: string
          title: string
          routeKind: string
          visits: number
          spanMs: number
          visibleMs: number
          optionalOpened: boolean
          videoPlayed: boolean
          videoWatchMs: number
          videoDurationS: number | null
          ranges: [number, number][]
        }
      >()

      for (const pv of pageViews) {
        const key = `${pv.participant_id}::${pv.page_slug}`
        const span = computeViewInteractionSpanMs(pv).spanMs
        const vDur = pv.video_duration_s != null ? Number(pv.video_duration_s) : null
        let entry = perStudentPage.get(key)
        if (!entry) {
          entry = {
            slug: String(pv.page_slug),
            title: String(pv.page_title),
            routeKind: String(pv.route_kind),
            visits: 0,
            spanMs: 0,
            visibleMs: 0,
            optionalOpened: false,
            videoPlayed: false,
            videoWatchMs: 0,
            videoDurationS: vDur,
            ranges: [],
          }
          perStudentPage.set(key, entry)
        }
        entry.visits += 1
        entry.spanMs += span
        entry.visibleMs += Number(pv.active_visible_ms ?? 0)
        if (pv.optional_section_opened) entry.optionalOpened = true
        if (pv.video_played) entry.videoPlayed = true
        entry.videoWatchMs += Number(pv.video_watch_ms ?? 0)
        if (vDur != null && entry.videoDurationS == null) entry.videoDurationS = vDur
        entry.ranges = mergeWatchedSecondRanges(
          entry.ranges,
          pv.video_watched_ranges_json,
          entry.videoDurationS
        )
      }

      const pageMetrics = [...pageOrder]
        .filter(slug => knownPageSlugs.has(slug))
        .map(slug => {
          const rowsForSlug = [...perStudentPage.values()].filter(e => e.slug === slug)
          const pageMeta = pkg?.pages[slug]
          const hasVideo = pageHasVideo(pageMeta)
          const hasOptional = pageHasOptional(pageMeta)
          const n = rowsForSlug.length

          const covValues = rowsForSlug.map(r => {
            if (!r.videoDurationS || r.videoDurationS <= 0) return 0
            const uniq = sumWatchedRangesSeconds(r.ranges)
            return Math.min(100, (uniq / r.videoDurationS) * 100)
          })

          return {
            pageSlug: slug,
            pageTitle: pageMeta?.title ?? rowsForSlug[0]?.title ?? slug,
            routeKind: pageMeta?.routeKind ?? rowsForSlug[0]?.routeKind ?? slug,
            hasVideo,
            hasOptional,
            uniqueLearners: n,
            totalVisits: rowsForSlug.reduce((s, r) => s + r.visits, 0),
            meanInteractionSpanSeconds: meanOrNull(rowsForSlug.map(r => r.spanMs / 1000)),
            meanActiveVisibleSeconds: meanOrNull(rowsForSlug.map(r => r.visibleMs / 1000)),
            videoPlayedLearnerPct:
              hasVideo && n > 0
                ? Math.round((rowsForSlug.filter(r => r.videoPlayed).length / n) * 1000) / 10
                : null,
            meanVideoWatchSeconds:
              hasVideo ? meanOrNull(rowsForSlug.map(r => r.videoWatchMs / 1000)) : null,
            meanVideoCoveragePct: hasVideo ? meanOrNull(covValues) : null,
            optionalOpenedLearnerPct:
              hasOptional && n > 0
                ? Math.round((rowsForSlug.filter(r => r.optionalOpened).length / n) * 1000) / 10
                : null,
          }
        })

      const summary = {
        packageId: pkg?.packageId ?? 'theoretical_cta_v1',
        totalCourseEvents: Number(eventCountRow?.cnt ?? 0),
        totalAiTutorTurns: aiTurns.length,
        totalPendingReviews: pendingQuizRows.length,
        totalCertificatesEarned: certRows.length,
        conditions: conditionSummaries,
        pageMetrics,
      }
      return { records: summary, csv: '' }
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

    // Primary unconfounded quiz outcome is each participant's first evaluated post_test attempt (Form_B)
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
