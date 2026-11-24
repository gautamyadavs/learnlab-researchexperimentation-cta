export const CURRENT_EDUCATION_STAGES = [
  { value: 'high_school', label: 'High school or GED program' },
  { value: 'vocational', label: 'Vocational or technical program' },
  { value: 'undergraduate', label: 'Undergraduate program' },
  { value: 'graduate', label: 'Graduate program' },
  { value: 'professional', label: 'Professional degree program' },
  { value: 'not_enrolled', label: 'Not currently enrolled' },
  { value: 'other', label: 'Other' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' },
] as const

export const HIGHEST_EDUCATION_LEVELS = [
  { value: 'less_than_high_school', label: 'Less than high school' },
  { value: 'high_school', label: 'High school diploma or GED' },
  { value: 'vocational_certificate', label: 'Vocational or technical certificate' },
  { value: 'associate', label: 'Associate degree' },
  { value: 'bachelors', label: "Bachelor's degree" },
  { value: 'masters', label: "Master's degree" },
  { value: 'professional_degree', label: 'Professional degree' },
  { value: 'doctorate', label: 'Doctoral degree' },
  { value: 'other', label: 'Other' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' },
] as const

export type CurrentEducationStage = typeof CURRENT_EDUCATION_STAGES[number]['value']
export type HighestEducationLevel = typeof HIGHEST_EDUCATION_LEVELS[number]['value']

const currentStageValues = new Set<string>(CURRENT_EDUCATION_STAGES.map(option => option.value))
const highestLevelValues = new Set<string>(HIGHEST_EDUCATION_LEVELS.map(option => option.value))

export function isCurrentEducationStage(value: unknown): value is CurrentEducationStage {
  return typeof value === 'string' && currentStageValues.has(value)
}

export function isHighestEducationLevel(value: unknown): value is HighestEducationLevel {
  return typeof value === 'string' && highestLevelValues.has(value)
}

export function approximateAge(birthMonth: number, birthYear: number, now = new Date()) {
  const currentMonth = now.getUTCMonth() + 1
  const currentYear = now.getUTCFullYear()
  return currentYear - birthYear - (currentMonth < birthMonth ? 1 : 0)
}

export function isValidBirthMonthYear(birthMonth: number, birthYear: number, now = new Date()) {
  if (!Number.isInteger(birthMonth) || birthMonth < 1 || birthMonth > 12) return false
  if (!Number.isInteger(birthYear)) return false
  const age = approximateAge(birthMonth, birthYear, now)
  return age >= 18 && age <= 120
}

type CompleteDemographics = {
  birth_month: number
  birth_year: number
  current_education_stage: CurrentEducationStage
  highest_education_level: HighestEducationLevel
}

export function isDemographicsComplete(value: {
  birth_month: number | null
  birth_year: number | null
  current_education_stage: string | null
  highest_education_level: string | null
} | null): value is CompleteDemographics {
  if (!value) return false
  return !!(
    value.birth_month &&
    value.birth_year &&
    isValidBirthMonthYear(value.birth_month, value.birth_year) &&
    isCurrentEducationStage(value.current_education_stage) &&
    isHighestEducationLevel(value.highest_education_level)
  )
}
