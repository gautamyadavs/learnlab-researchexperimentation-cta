import type { CatalogBadge } from './types'

export const PRE_STUDY_LABEL = 'Pre-study questions'
export const STUDY_NOT_AVAILABLE_TITLE = 'This study is not available to you'
export const STUDY_NOT_AVAILABLE_MESSAGE = 'Based on your submitted responses, you cannot join this study. Your first submission has been saved and these questions cannot be retaken for this study. You can browse other studies.'

export function catalogBadgeLabel(badge: CatalogBadge) {
  if (badge === 'Needs screener') return PRE_STUDY_LABEL
  if (badge === 'Eligible') return 'Open'
  return badge
}
