// Course destinations stay within CMU's OLI service or registered native LearnLab course packages.
// A valid URL does not establish that the section, identity matching, or access policy was reviewed.
export function isOliCourseUrl(value: unknown) {
  if (typeof value !== 'string') return false
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password &&
      !url.port && (url.hostname === 'oli.cmu.edu' || url.hostname.endsWith('.oli.cmu.edu'))
  } catch { return false }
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
    packageId: 'ab_debugging_ai01_v1' as const,
    routeVariant: 'early_worked' as const,
    label: 'A/B Debugging AI 01 v1: Early Personalized Diagnosis + Worked Redesign (20-min Gemini)',
    syntheticCourseUrl: 'learnlab://course/ab_debugging_ai01_v1/early_worked',
  },
  {
    packageId: 'ab_debugging_ai01_v1' as const,
    routeVariant: 'socratic' as const,
    label: 'A/B Debugging AI 01 v1: Multi-Turn Socratic Error Probing + Worked Redesign (20-min Gemini)',
    syntheticCourseUrl: 'learnlab://course/ab_debugging_ai01_v1/socratic',
  },
] as const

const REGISTERED_NATIVE_PACKAGES: Record<string, readonly string[]> = {
  theoretical_cta_v1: ['passive_emphasis', 'active_emphasis'],
  ab_debugging_ai01_v1: ['early_worked', 'socratic'],
}

export function isValidCourseCondition(condition: {
  delivery_mode?: unknown
  course_url?: unknown
  course_package_id?: unknown
  route_variant?: unknown
} | null | undefined): boolean {
  if (!condition || typeof condition !== 'object') return false
  const mode = condition.delivery_mode ?? 'oli_external'
  if (mode === 'oli_external') {
    return isOliCourseUrl(condition.course_url)
  }
  if (mode === 'native_course') {
    const pkgId = condition.course_package_id
    const variant = condition.route_variant
    if (typeof pkgId !== 'string' || typeof variant !== 'string') return false
    const variants = REGISTERED_NATIVE_PACKAGES[pkgId]
    return Array.isArray(variants) && variants.includes(variant)
  }
  return false
}

export function normalizeCourseConditionFields(condition: {
  delivery_mode?: unknown
  course_url?: unknown
  course_package_id?: unknown
  route_variant?: unknown
}) {
  const mode = condition.delivery_mode === 'native_course' ? 'native_course' : 'oli_external'
  if (mode === 'native_course') {
    const pkgId = String(condition.course_package_id ?? '').trim()
    const variant = String(condition.route_variant ?? '').trim()
    return {
      delivery_mode: 'native_course' as const,
      course_package_id: pkgId,
      route_variant: variant,
      course_url: `learnlab://course/${pkgId}/${variant}`,
    }
  }
  return {
    delivery_mode: 'oli_external' as const,
    course_package_id: null,
    route_variant: null,
    course_url: String(condition.course_url ?? '').trim(),
  }
}
