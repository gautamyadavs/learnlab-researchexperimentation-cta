import ctaPackageRaw from './theoretical-cta-v1.json'
import ai01PackageRaw from './dfa-ai01-v1.json'

export type NativeRouteVariant =
  | 'passive_emphasis'
  | 'active_emphasis'
  | 'early_worked'
  | 'socratic'
export type NativePackageId = 'theoretical_cta_v1' | 'dfa_ai01_v1'
export type PracticeFeedbackMode = 'end_of_question' | 'end_of_topic'
export type AssessmentPhase = 'pre_test' | 'post_test'

export type PageRouteKind =
  | 'welcome'
  | 'pre_test'
  | 'pretraining'
  | 'primary_topic'
  | 'optional_side_route'
  | 'common_formative'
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

export type CourseActivitySpec = McqActivitySpec | OrderingActivitySpec | AiTutorActivitySpec

export interface QuizFormSpec {
  formId: string
  label: string
  activityIds: string[]
}

export interface CoursePackageSpec {
  packageId: NativePackageId
  version: string
  compiledAt: string
  datasetName: string
  title: string
  practiceFeedbackMode?: PracticeFeedbackMode
  contactEmail?: string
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

export interface ClientSafeActivity {
  activityId: string
  title: string
  subtype: 'oli_multiple_choice' | 'oli_ordering' | 'oli_ai_tutor'
  tutorFlag: 'tutor' | 'test'
  stem: string
  choices: { id: string; text: string }[]
  kcLabels: string[]
  domainBadge?: string
  maxSocraticTurns?: number
}

const PACKAGES: Record<string, CoursePackageSpec> = {
  theoretical_cta_v1: ctaPackageRaw as unknown as CoursePackageSpec,
  dfa_ai01_v1: ai01PackageRaw as unknown as CoursePackageSpec,
}

export const NATIVE_COURSE_OPTIONS = [
  {
    packageId: 'theoretical_cta_v1' as const,
    routeVariant: 'passive_emphasis' as const,
    label: 'Theoretical CTA v1: Passive Emphasis (Video Explanations + Optional Practice)',
    syntheticCourseUrl: 'learnlab://course/theoretical_cta_v1/passive_emphasis',
  },
  {
    packageId: 'theoretical_cta_v1' as const,
    routeVariant: 'active_emphasis' as const,
    label: 'Theoretical CTA v1: Active Emphasis (Guided Practice + Optional Video Review)',
    syntheticCourseUrl: 'learnlab://course/theoretical_cta_v1/active_emphasis',
  },
  {
    packageId: 'dfa_ai01_v1' as const,
    routeVariant: 'early_worked' as const,
    label: 'Quantitative CTA (DFA) AI 01 v1: Early Personalized Diagnosis + Worked Redesign (20-min Gemini)',
    syntheticCourseUrl: 'learnlab://course/dfa_ai01_v1/early_worked',
  },
  {
    packageId: 'dfa_ai01_v1' as const,
    routeVariant: 'socratic' as const,
    label: 'Quantitative CTA (DFA) AI 01 v1: Multi-Turn Socratic Error Probing + Worked Redesign (20-min Gemini)',
    syntheticCourseUrl: 'learnlab://course/dfa_ai01_v1/socratic',
  },
] as const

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
