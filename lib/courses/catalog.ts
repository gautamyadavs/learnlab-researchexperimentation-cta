export type NativePackageId =
  | 'theoretical_cta_v1'
  | 'dfa_ai01_v1'
  | 'writing_los_v1'
  | 'typo_grid_v1'

export type NativeRouteVariant =
  | 'passive_emphasis'
  | 'active_emphasis'
  | 'early_worked'
  | 'socratic'
  | 'verbal_description'
  | 'visual_application'

export interface NativeCourseOption {
  packageId: NativePackageId
  routeVariant: NativeRouteVariant
  label: string
  syntheticCourseUrl: string
}

export const NATIVE_COURSE_OPTIONS: readonly NativeCourseOption[] = [
  {
    packageId: 'theoretical_cta_v1',
    routeVariant: 'passive_emphasis',
    label: 'Theoretical CTA v1: Passive Emphasis (Video Explanations + Optional Practice)',
    syntheticCourseUrl: 'learnlab://course/theoretical_cta_v1/passive_emphasis',
  },
  {
    packageId: 'theoretical_cta_v1',
    routeVariant: 'active_emphasis',
    label: 'Theoretical CTA v1: Active Emphasis (Guided Practice + Optional Video Review)',
    syntheticCourseUrl: 'learnlab://course/theoretical_cta_v1/active_emphasis',
  },
  {
    packageId: 'dfa_ai01_v1',
    routeVariant: 'early_worked',
    label: 'Quantitative CTA (DFA) AI 01 v1: Early Personalized Diagnosis + Worked Redesign (20-min Gemini)',
    syntheticCourseUrl: 'learnlab://course/dfa_ai01_v1/early_worked',
  },
  {
    packageId: 'dfa_ai01_v1',
    routeVariant: 'socratic',
    label: 'Quantitative CTA (DFA) AI 01 v1: Multi-Turn Socratic Error Probing + Worked Redesign (20-min Gemini)',
    syntheticCourseUrl: 'learnlab://course/dfa_ai01_v1/socratic',
  },
  {
    packageId: 'writing_los_v1',
    routeVariant: 'early_worked',
    label: 'Writing Learning Objectives v1: Early Personalized Diagnosis + Worked Objective Rewrite (20-min Gemini)',
    syntheticCourseUrl: 'learnlab://course/writing_los_v1/early_worked',
  },
  {
    packageId: 'writing_los_v1',
    routeVariant: 'socratic',
    label: 'Writing Learning Objectives v1: Multi-Turn Socratic Error Probing + Worked Objective Rewrite (20-min Gemini)',
    syntheticCourseUrl: 'learnlab://course/writing_los_v1/socratic',
  },
  {
    packageId: 'typo_grid_v1',
    routeVariant: 'verbal_description',
    label: 'Typography & Grid Systems v1: Verbal-Description MCQs (49 Text Items + Mobile Readability Evaluation)',
    syntheticCourseUrl: 'learnlab://course/typo_grid_v1/verbal_description',
  },
  {
    packageId: 'typo_grid_v1',
    routeVariant: 'visual_application',
    label: 'Typography & Grid Systems v1: Visual-Application MCQs (49 3-Design Visual Items + Mobile Readability Evaluation)',
    syntheticCourseUrl: 'learnlab://course/typo_grid_v1/visual_application',
  },
] as const

export const REGISTERED_NATIVE_PACKAGES: Record<NativePackageId, readonly NativeRouteVariant[]> = {
  theoretical_cta_v1: ['passive_emphasis', 'active_emphasis'],
  dfa_ai01_v1: ['early_worked', 'socratic'],
  writing_los_v1: ['early_worked', 'socratic'],
  typo_grid_v1: ['verbal_description', 'visual_application'],
}

export function isRegisteredNativeRoute(packageId: unknown, routeVariant: unknown): boolean {
  if (typeof packageId !== 'string' || typeof routeVariant !== 'string') return false
  if (!Object.hasOwn(REGISTERED_NATIVE_PACKAGES, packageId)) return false
  const allowed = REGISTERED_NATIVE_PACKAGES[packageId as NativePackageId]
  return Array.isArray(allowed) && allowed.includes(routeVariant as NativeRouteVariant)
}
