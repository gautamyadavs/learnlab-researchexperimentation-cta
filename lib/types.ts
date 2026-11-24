import type { CurrentEducationStage, HighestEducationLevel } from '@/lib/student-demographics'

export type StudyStatus = 'draft' | 'active' | 'paused' | 'closed'
export type SurveyType = 'pre' | 'post'
export type QuestionType = 'multiple_choice' | 'checkbox' | 'likert' | 'short_text'
export type StudyDifficulty = 'beginner' | 'intermediate' | 'advanced'
export type CatalogBadge = 'Eligible' | 'Needs screener' | 'Full' | 'Opens soon' | 'Closed'
export type ResearcherApprovalStatus = 'pending' | 'approved' | 'suspended'

export interface Researcher {
  id: string
  email: string
  full_name: string | null
  protocol_personnel_name: string | null
  approval_status: ResearcherApprovalStatus
  approved_at: string | null
  approved_by: string | null
  created_at: string
}

export interface Study {
  id: string
  title: string
  description: string
  learning_topic: string
  session_count: number
  access_window: string
  variation_ids: number[]
  consent_text: string
  status: StudyStatus
  target_per_condition: number
  has_background_check: boolean
  course_domain: string
  course_topics: string[]
  difficulty: StudyDifficulty
  estimated_minutes: number | null
  format: string
  prerequisites: string
  learning_outcomes: string[]
  incentive_summary: string
  enrollment_opens_at: string | null
  enrollment_closes_at: string | null
  irb_protocol: string
  consent_version: number
  eligibility_rules: EligibilityRules
  created_at: string
  updated_at: string
}

export interface BackgroundCheckQuestion {
  bank_id: number
  id: string
  study_id: string
  question_text: string
  question_type: QuestionType
  options_json: LikertOptions | ChoiceOptions | null
  correct_answer: string
  order_index: number
  created_at: string
}

export interface StudyResearcher {
  study_id: string
  researcher_id: string
  role: 'owner' | 'collaborator'
  created_at: string
}

export type ConditionDeliveryMode = 'oli_external' | 'native_course'

export interface Condition {
  id: string
  study_id: string
  label: string
  course_url: string
  delivery_mode?: ConditionDeliveryMode
  course_package_id?: string | null
  route_variant?: string | null
  internal_notes: string
  max_enrollments: number | null
  display_order: number
  created_at: string
}

export interface SurveyQuestion {
  bank_id: number
  id: string
  condition_id: string
  survey_type: SurveyType
  question_text: string
  question_type: QuestionType
  options_json: LikertOptions | ChoiceOptions | null
  is_required: boolean
  order_index: number
}

export interface LikertOptions {
  scale: 5 | 7
  low_label: string
  high_label: string
}

export interface ChoiceOptions {
  choices: string[]
}

export interface Participant {
  id: string
  study_id: string
  condition_id: string
  student_auth_id: string | null
  student_id: string
  email: string
  consent_given_at: string | null
  consent_version: number
  completed_pre_survey: boolean
  completed_course: boolean
  completed_post_survey: boolean
  created_at: string
}

export interface DemographicResponse {
  id: string
  participant_id: string
  age_at_enrollment: number
  current_education_stage: CurrentEducationStage
  highest_education_level: HighestEducationLevel
}

export interface SurveyResponse {
  id: string
  participant_id: string
  question_id: string
  response_value: string
}

export interface Student {
  id: string
  email: string
  full_name: string | null
  created_at: string
}

export interface StudentDemographics {
  id: string
  email: string
  birth_month: number | null
  birth_year: number | null
  current_education_stage: CurrentEducationStage | null
  highest_education_level: HighestEducationLevel | null
  updated_at: string
}

export interface BackgroundCheckResponse {
  id: string
  participant_id: string
  question_id: string
  response_value: string
  created_at: string
}

export interface EligibilityRules {
  min_age?: number
  max_age?: number
  current_education_stages?: CurrentEducationStage[]
  highest_education_levels?: HighestEducationLevel[]
}

export interface ScreeningAttempt {
  id: string
  study_id: string
  student_id: string | null
  student_email: string
  participant_id: string | null
  outcome: 'passed' | 'screened_out' | 'profile_required' | 'account_details_required' | 'closed' | 'full'
  reason: string | null
  answers_json: Record<string, string>
  created_at: string
}

export interface CatalogStudy {
  id: string
  title: string
  description: string
  course_domain: string
  course_topics: string[]
  difficulty: StudyDifficulty
  estimated_minutes: number | null
  format: string
  prerequisites: string
  learning_outcomes: string[]
  incentive_summary: string
  enrollment_opens_at: string | null
  enrollment_closes_at: string | null
  has_background_check: boolean
  badge: CatalogBadge
  availability_reason: string
  enrolled_count: number
  seat_count: number | null
  is_enrolled: boolean
  is_disqualified: boolean
}

// Enrollment session stored in sessionStorage
export interface EnrollmentSession {
  studyId: string
  participantId: string
  conditionId: string
  studentId: string
  step: number
}
