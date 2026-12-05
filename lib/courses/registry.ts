import ctaPackageRaw from './theoretical-cta-v1.json'
import ai01PackageRaw from './dfa-ai01-v1.json'
import writingLosPackageRaw from './writing-los-v1.json'
import typoGridPackageRaw from './typo-grid-v1.json'
import {
  NATIVE_COURSE_OPTIONS,
  type NativePackageId,
  type NativeRouteVariant,
} from './catalog'

export { NATIVE_COURSE_OPTIONS, type NativePackageId, type NativeRouteVariant }
export type PracticeFeedbackMode = 'end_of_question' | 'end_of_topic'
export type AssessmentPhase = 'pre_test' | 'post_test'
export type OpenEndedEvaluationMode = 'submit_and_compare' | 'ai_rubric'

export type PageRouteKind =
  | 'welcome'
  | 'pre_test'
  | 'pretraining'
  | 'primary_topic'
  | 'optional_side_route'
  | 'common_formative'
  | 'practice_arena'
  | 'worked_example'
  | 'post_quiz'
  | 'reference_page'

export interface SlideCard {
  slideNumber: number
  imagePath: string
  accessibleText: string
}

export interface ConceptCardItem {
  badge: string
  title: string
  body: string
  example?: string
}

export interface ComparisonGridRow {
  label: string
  cells: string[]
}

export type CarouselContextBlock =
  | { kind: 'paragraph'; text: string }
  | { kind: 'reference_panel'; title: string; lines: string[]; mono?: boolean }
  | { kind: 'callout'; paragraphs: string[] }
  | { kind: 'comparison_grid'; title?: string; columns: string[]; rows: ComparisonGridRow[] }

export interface CarouselCardSpec {
  activityId: string
  sectionHeading: string
  contextBlocks: CarouselContextBlock[]
}

export interface TimedArenaPrincipleItem {
  code: string
  title: string
  summary: string
}

export interface TimedArenaUiConfig {
  checklistButtonLabel?: string
  checklistTitle?: string
  principles?: TimedArenaPrincipleItem[]
  diagnosisLabel?: string
  diagnosisPlaceholder?: string
  diagnosisHelperText?: string
  redesignLabel?: string
  redesignPlaceholder?: string
  diagnosisRows?: number
  redesignRows?: number
  completeBannerTitle?: string
  allCompletedHeading?: string
  workedProtocolLabel?: string
}

export type PageBlock =
  | { kind: 'paragraph'; text: string }
  | { kind: 'section_heading'; text: string }
  | { kind: 'reference_panel'; title: string; lines: string[]; mono?: boolean }
  | { kind: 'ordered_list'; items: string[] }
  | { kind: 'callout'; paragraphs: string[] }
  | { kind: 'concept_cards'; title?: string; cards: ConceptCardItem[] }
  | { kind: 'comparison_grid'; title?: string; columns: string[]; rows: ComparisonGridRow[] }
  | { kind: 'video'; videoPath: string; vttPath: string; durationLabel: string; title: string }
  | { kind: 'slides'; deckTitle: string; slides: SlideCard[] }
  | { kind: 'activity'; activityId: string }
  | {
      kind: 'activity_carousel'
      carouselId: string
      mode: 'primary' | 'optional'
      cards: CarouselCardSpec[]
    }
  | {
      kind: 'timed_ai_arena'
      arenaId: string
      durationSeconds: number
      scenarioIds: string[]
      arenaConfig?: TimedArenaUiConfig
    }

export interface PageAction {
  targetSlug: string
  label: string
  description?: string
  trigger: string
}

export interface OptionalDrawerSpec {
  drawerId: string
  kind: 'practice_carousel' | 'video_review'
  toggleLabel: string
  description?: string
  containerLabel: string
  blocks: PageBlock[]
}

export interface CoursePageSpec {
  slug: string
  title: string
  routeKind: PageRouteKind
  topicNumber?: number
  containerLabel: string
  blocks: PageBlock[]
  referencePages?: { slug: string; label: string }[]
  primaryAction: PageAction | null
  optionalAction: PageAction | null
  optionalDrawer?: OptionalDrawerSpec | null
}

export interface McqChoiceSpec {
  id: string
  text: string
  imagePath?: string
  imageAlt?: string
  isCorrect: boolean
  feedback: string
}

export interface McqActivitySpec {
  activityId: string
  oliResourceId: string
  title: string
  subtype: 'oli_multiple_choice'
  tutorFlag: 'tutor' | 'test'
  stem: string
  choices: McqChoiceSpec[]
  explanation: string
  objectiveIds: string[]
  kcLabels: string[]
}

export interface OrderingStepLinkRationale {
  earlierIndex: number
  laterIndex: number
  reason: string
}

export interface OrderingActivitySpec {
  activityId: string
  oliResourceId: string
  title: string
  subtype: 'oli_ordering'
  tutorFlag: 'tutor'
  stem: string
  choices: { id: string; text: string }[]
  correctOrderIds: string[]
  correctFeedback: string
  incorrectFeedback: string
  startAnchorReason?: string
  endAnchorReason?: string
  stepLinkRationales?: OrderingStepLinkRationale[]
  explanation: string
  objectiveIds: string[]
  kcLabels: string[]
}

export interface AiTutorRubricCriterion {
  kcId: string
  flawName: string
  requiredConcept: string
  detectionKeywords: string[]
  socraticQuestion: string
  conciseDiagnosis: string
  rewriteVerbPattern?: string
  rewriteConditionPattern?: string
  rewriteCriterionPattern?: string
}

export interface WorkedRedesignCard {
  summaryTitle: string
  flaw1Fix: string
  flaw2Fix: string
  cleanDesignProtocol: string
}

export interface AiTutorActivitySpec {
  activityId: string
  oliResourceId: string
  title: string
  subtype: 'oli_ai_tutor'
  tutorFlag: 'tutor'
  domainBadge: string
  stem: string
  maxSocraticTurns: number
  rubricCriteria: AiTutorRubricCriterion[]
  workedRedesign: WorkedRedesignCard
  objectiveIds: string[]
  kcLabels: string[]
}

export interface OpenEndedRubricCriterion {
  criterionId: string
  label: string
  requiredConcept: string
  points: number
  detectionKeywords: string[]
  requiredConceptGroups?: string[]
  disallowedPatterns?: string[]
  feedbackIfMissing: string
}

export interface ShortAnswerActivitySpec {
  activityId: string
  oliResourceId: string
  title: string
  subtype: 'oli_short_answer'
  tutorFlag: 'tutor' | 'test'
  evaluationMode?: OpenEndedEvaluationMode
  stem: string
  inputPlaceholder?: string
  minChars?: number
  maxChars?: number
  maxPoints?: number
  modelAnswer: string
  selfCheckPoints?: string[]
  rubricCriteria?: OpenEndedRubricCriterion[]
  explanation: string
  objectiveIds: string[]
  kcLabels: string[]
}

export type CourseActivitySpec =
  | McqActivitySpec
  | OrderingActivitySpec
  | AiTutorActivitySpec
  | ShortAnswerActivitySpec

export interface QuizFormSpec {
  formId: string
  label: string
  activityIds: string[]
}

export interface ReadabilityWorksheetCriterionSpec {
  criterionNumber: number
  code: string
  title: string
  prompt: string
  kcIds: string[]
}

export interface ReadabilityWorksheetCellSpec {
  activityId: string
  designNumber: 1 | 2
  criterionNumber: number
  criterionTitle: string
  criterionPrompt: string
}

export interface ReadabilityWorksheetGenAiPolicy {
  heading: string
  paragraphs: string[]
  allowedExamples: string[]
  prohibitedExamples: string[]
  academicIntegrityUrl: string
  mlaCitationUrl: string
}

export interface ReadabilityWorksheetSpec {
  title: string
  instructions: string[]
  gradingCriteriaSummary: string
  screenshotPrivacyNote: string
  generativeAiPolicy: ReadabilityWorksheetGenAiPolicy
  criteria: ReadabilityWorksheetCriterionSpec[]
  cells: ReadabilityWorksheetCellSpec[]
}

export type PostQuizMode = 'standard_auto' | 'manual_worksheet'

export interface CoursePackageSpec {
  packageId: NativePackageId
  version: string
  compiledAt: string
  datasetName: string
  title: string
  practiceFeedbackMode?: PracticeFeedbackMode
  contactEmail?: string
  hasPreTest?: boolean
  requireAllPageActivitiesCompleted?: boolean
  postQuizMode?: PostQuizMode
  worksheetSpec?: ReadabilityWorksheetSpec
  routes: Record<
    NativeRouteVariant,
    {
      variantId: NativeRouteVariant
      label: string
      entryPageSlug: string
      primarySequence: string[]
    }
  >
  objectives: Record<string, { id: string; code: string; title: string; parentId: string | null }>
  preTestForm: QuizFormSpec
  quizForms: QuizFormSpec[]
  masteryThresholdPct: number
  pages: Record<string, CoursePageSpec>
  activities: Record<string, CourseActivitySpec>
}

export interface ClientSafeChoice {
  id: string
  text: string
  imagePath?: string
  imageAlt?: string
}

export interface ClientSafeActivity {
  activityId: string
  title: string
  subtype: 'oli_multiple_choice' | 'oli_ordering' | 'oli_ai_tutor' | 'oli_short_answer'
  tutorFlag: 'tutor' | 'test'
  stem: string
  choices: ClientSafeChoice[]
  kcLabels: string[]
  domainBadge?: string
  maxSocraticTurns?: number
  evaluationMode?: OpenEndedEvaluationMode
  inputPlaceholder?: string
  minChars?: number
  maxChars?: number
  maxPoints?: number
}

const PACKAGES: Record<string, CoursePackageSpec> = {
  theoretical_cta_v1: ctaPackageRaw as unknown as CoursePackageSpec,
  dfa_ai01_v1: ai01PackageRaw as unknown as CoursePackageSpec,
  writing_los_v1: writingLosPackageRaw as unknown as CoursePackageSpec,
  typo_grid_v1: typoGridPackageRaw as unknown as CoursePackageSpec,
}

export function listRegisteredCoursePackages(): CoursePackageSpec[] {
  return Object.values(PACKAGES)
}

export function getCoursePackage(packageId: string | null | undefined): CoursePackageSpec | null {
  if (!packageId || !Object.hasOwn(PACKAGES, packageId)) return null
  return PACKAGES[packageId]
}

export function isValidNativeCourseConfig(
  packageId: unknown,
  routeVariant: unknown
): boolean {
  if (typeof packageId !== 'string' || typeof routeVariant !== 'string') return false
  const pkg = getCoursePackage(packageId)
  if (!pkg) return false
  return Object.hasOwn(pkg.routes, routeVariant)
}

export function packageHasPreTest(pkg: CoursePackageSpec): boolean {
  return (
    pkg.hasPreTest !== false &&
    Array.isArray(pkg.preTestForm?.activityIds) &&
    pkg.preTestForm.activityIds.length > 0
  )
}

export function resolvePreTestForm(pkg: CoursePackageSpec): QuizFormSpec {
  return pkg.preTestForm
}

export function resolveQuizFormForAttempt(pkg: CoursePackageSpec, attemptNumber: number): QuizFormSpec {
  if (!Number.isInteger(attemptNumber) || attemptNumber < 1) {
    throw new Error('Quiz attempt number must be a positive integer.')
  }
  const idx = (attemptNumber - 1) % pkg.quizForms.length
  return pkg.quizForms[idx]
}

export function isSlugAllowedForVariant(
  pkg: CoursePackageSpec,
  variant: NativeRouteVariant,
  slug: string
): boolean {
  if (!Object.hasOwn(pkg.pages, slug) || !Object.hasOwn(pkg.routes, variant)) return false
  return pkg.routes[variant].primarySequence.includes(slug)
}

export function resolvePageForVariant(
  pkg: CoursePackageSpec,
  variant: NativeRouteVariant,
  slug: string
): CoursePageSpec {
  const base = pkg.pages[slug]
  if (!base) throw new Error(`Unknown page slug ${slug}`)
  if (pkg.packageId === 'theoretical_cta_v1' && slug === 'what_is_cta') {
    const nextTopicSlug = variant === 'passive_emphasis' ? 'p1' : 'a1'
    return {
      ...base,
      primaryAction: base.primaryAction
        ? { ...base.primaryAction, targetSlug: nextTopicSlug }
        : null,
    }
  }
  if (pkg.packageId === 'typo_grid_v1' && slug === 'welcome') {
    const nextTopicSlug =
      variant === 'visual_application'
        ? 'g_lo1_typographic_systems'
        : 'v_lo1_typographic_systems'
    return {
      ...base,
      primaryAction: base.primaryAction
        ? { ...base.primaryAction, targetSlug: nextTopicSlug }
        : null,
    }
  }
  return base
}

export function collectPageActivityIds(pageSpec: CoursePageSpec): {
  primaryIds: Set<string>
  optionalIds: Set<string>
} {
  const primaryIds = new Set<string>()
  const optionalIds = new Set<string>()

  const scanBlocks = (blocks: PageBlock[], target: Set<string>) => {
    for (const b of blocks) {
      if (b.kind === 'activity') {
        target.add(b.activityId)
      } else if (b.kind === 'activity_carousel') {
        for (const card of b.cards) target.add(card.activityId)
      } else if (b.kind === 'timed_ai_arena') {
        for (const sid of b.scenarioIds) target.add(sid)
      }
    }
  }

  scanBlocks(pageSpec.blocks, primaryIds)
  if (pageSpec.optionalDrawer) {
    scanBlocks(pageSpec.optionalDrawer.blocks, optionalIds)
  }
  return { primaryIds, optionalIds }
}

export function stripFirstTryAnswerReveal(rawFeedback: string): string {
  const firstParagraph = rawFeedback.split('\n')[0]?.trim() ?? rawFeedback.trim()
  const cleaned = firstParagraph
    .replace(/\s*The (?:correct|better) answer is\b.*$/i, '')
    .trim()
  return cleaned || 'Not quite. Review the prompt and try another option.'
}

export function computePostQuizNudgeMode(params: {
  evaluatedPostAttemptCount: number
  currentScorePct: number
  bestScorePct: number
  masteryThresholdPct: number
}): 'encourage_retry' | 'equal_emphasis' {
  // Encourage taking >1 attempt even when Attempt 1 exceeds 80%, and whenever latest score <= 80%.
  if (
    params.evaluatedPostAttemptCount <= 1 ||
    params.currentScorePct <= params.masteryThresholdPct
  ) {
    return 'encourage_retry'
  }
  return params.bestScorePct > params.masteryThresholdPct ? 'equal_emphasis' : 'encourage_retry'
}

export function resolveOpenEndedEvaluationMode(act: ShortAnswerActivitySpec): OpenEndedEvaluationMode {
  if (act.evaluationMode === 'ai_rubric' || act.evaluationMode === 'submit_and_compare') {
    return act.evaluationMode
  }
  return act.tutorFlag === 'test' ? 'ai_rubric' : 'submit_and_compare'
}

export function sanitizeActivityForClient(act: CourseActivitySpec): ClientSafeActivity {
  if (act.subtype === 'oli_ai_tutor') {
    return {
      activityId: act.activityId,
      title: act.title,
      subtype: act.subtype,
      tutorFlag: act.tutorFlag,
      stem: act.stem,
      choices: [],
      kcLabels: act.kcLabels,
      domainBadge: act.domainBadge,
      maxSocraticTurns: act.maxSocraticTurns,
    }
  }
  if (act.subtype === 'oli_short_answer') {
    const resolvedPoints =
      act.maxPoints ??
      (Array.isArray(act.rubricCriteria) && act.rubricCriteria.length > 0
        ? act.rubricCriteria.reduce((acc, c) => acc + c.points, 0)
        : 1)
    return {
      activityId: act.activityId,
      title: act.title,
      subtype: act.subtype,
      tutorFlag: act.tutorFlag,
      stem: act.stem,
      choices: [],
      kcLabels: act.kcLabels,
      evaluationMode: resolveOpenEndedEvaluationMode(act),
      inputPlaceholder: act.inputPlaceholder,
      minChars: act.minChars ?? 15,
      maxChars: act.maxChars ?? 1500,
      maxPoints: resolvedPoints,
    }
  }
  if (act.subtype === 'oli_ordering') {
    return {
      activityId: act.activityId,
      title: act.title,
      subtype: act.subtype,
      tutorFlag: act.tutorFlag,
      stem: act.stem,
      choices: act.choices.map(c => ({ id: c.id, text: c.text })),
      kcLabels: act.kcLabels,
    }
  }
  return {
    activityId: act.activityId,
    title: act.title,
    subtype: act.subtype,
    tutorFlag: act.tutorFlag,
    stem: act.stem,
    choices: act.choices.map(c => ({
      id: c.id,
      text: c.text,
      ...(c.imagePath ? { imagePath: c.imagePath, imageAlt: c.imageAlt ?? c.text } : {}),
    })),
    kcLabels: act.kcLabels,
  }
}
