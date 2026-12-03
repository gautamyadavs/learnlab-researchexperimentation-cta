import type { CoursePackageSpec } from './registry'

export interface DataShopInteractionRecord {
  userId: string
  sessionId?: string
  occurredAt: string
  evaluatedAt?: string
  answerTimeSource?: string
  answerSequence?: number | null
  containerLabel: string
  pageLabel: string
  activityId: string
  partId: string
  activitySubtype: 'oli_multiple_choice' | 'oli_ordering' | 'oli_ai_tutor' | 'oli_short_answer'
  tutorFlag: 'tutor' | 'test'
  contextMessageId: string
  transactionId: string
  attemptNumberOnItem: number
  learnerInputText: string
  isCorrect: boolean
  feedbackShownText: string
  kcLabels: string[]
  conditionVariant?: string
  routeKind?: string
  assessmentPhase?: string | null
  quizAttemptNumber?: number | null
  quizFormId?: string | null
  tutorMode?: string | null
  errorLabel?: string | null
  modelId?: string | null
  evaluationMode?: string | null
  gradingModelId?: string | null
}

export interface DataShopXmlOptions {
  datasetName: string
  includeCustomFields?: boolean
  allowedActivityIds?: ReadonlySet<string>
  allowedSkillLabels?: ReadonlySet<string>
}

export function escapeXmlText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

export function escapeXmlAttr(value: string): string {
  return escapeXmlText(value)
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

/**
 * Enforces CMU DataShop tutor_message_v4.xsd maxLength facets (e.g., string_255 on <input>, <name>, <value>).
 */
export function clampDataShopText(value: string, maxChars = 255): string {
  const normalized = value.replace(/\s+/g, ' ').trim()
  if (normalized.length <= maxChars) return normalized
  if (maxChars <= 3) return normalized.slice(0, maxChars)
  return `${normalized.slice(0, maxChars - 3).trimEnd()}...`
}

/**
 * Preserves every step's position in multi-step ordering items within DataShop's 255-char <input> limit.
 */
export function formatDataShopLearnerInput(
  rawText: string,
  subtype: 'oli_multiple_choice' | 'oli_ordering' | 'oli_ai_tutor' | 'oli_short_answer'
): string {
  const normalized = rawText.replace(/\s+/g, ' ').trim()
  if (normalized.length <= 255) return normalized

  if (subtype === 'oli_ordering' && normalized.includes(' → ')) {
    const parts = normalized.split(' → ').map(p => p.trim()).filter(Boolean)
    if (parts.length > 1) {
      const separatorTotal = (parts.length - 1) * 3 // ' → '
      const budgetPerPart = Math.max(12, Math.floor((255 - separatorTotal) / parts.length))
      const compact = parts
        .map(p => (p.length <= budgetPerPart ? p : `${p.slice(0, budgetPerPart - 1).trimEnd()}…`))
        .join(' → ')
      if (compact.length <= 255) return compact
    }
  }

  return clampDataShopText(normalized, 255)
}

export function formatDataShopGmtTime(isoTimestamp: string): string {
  const parsed = new Date(isoTimestamp)
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Invalid interaction timestamp for DataShop XML: ${isoTimestamp}`)
  }
  // CMU tutor-message v4 accepts the CTAT millisecond format.
  return parsed.toISOString().slice(0, 23).replace('T', ' ')
}

export function defaultDataShopSessionId(isoTimestamp: string, userId: string): string {
  const parsed = new Date(isoTimestamp)
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Invalid interaction timestamp for session ID: ${isoTimestamp}`)
  }
  return clampDataShopText(`${parsed.toISOString().slice(0, 10)}-${userId}`, 255)
}

export function buildAllowedCatalogSets(pkg: CoursePackageSpec): {
  allowedActivityIds: Set<string>
  allowedSkillLabels: Set<string>
} {
  const allowedActivityIds = new Set<string>(Object.keys(pkg.activities))
  const allowedSkillLabels = new Set<string>(
    Object.values(pkg.objectives).map(o => o.title)
  )
  return { allowedActivityIds, allowedSkillLabels }
}

export function serializeDataShopTutorMessageXmlV4(
  interactions: DataShopInteractionRecord[],
  options: DataShopXmlOptions
): string {
  const lines: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<tutor_related_message_sequence version_number="4" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:noNamespaceSchemaLocation="http://pslcdatashop.org/dtd/tutor_message_v4.xsd">',
  ]

  // CMU's tutor_message_v4.xsd requires minOccurs="1" child inside <tutor_related_message_sequence>.
  // When a study has zero logged interactions, emit a schema-valid <message> status entry (creating 0 student transactions).
  if (interactions.length === 0) {
    lines.push(
      `<message><property name="dataset"><entry>${escapeXmlText(clampDataShopText(options.datasetName, 255))}</entry></property><property name="status"><entry>0 participant interactions recorded</entry></property></message>`
    )
    lines.push('</tutor_related_message_sequence>')
    return lines.join('\n') + '\n'
  }

  const emittedContextIds = new Set<string>()

  for (const row of interactions) {
    if (options.allowedActivityIds && !options.allowedActivityIds.has(row.activityId)) {
      throw new Error(`Unrecognized activity identifier blocked from DataShop XML: ${row.activityId}`)
    }
    for (const kc of row.kcLabels) {
      if (options.allowedSkillLabels && !options.allowedSkillLabels.has(kc)) {
        throw new Error(`Unrecognized skill label blocked from DataShop XML: ${kc}`)
      }
    }

    const userId = escapeXmlText(clampDataShopText(row.userId, 55))
    const sessionId = escapeXmlText(
      clampDataShopText(row.sessionId ?? defaultDataShopSessionId(row.occurredAt, row.userId), 255)
    )
    const timeStr = escapeXmlText(formatDataShopGmtTime(row.occurredAt))
    const meta = (time: string) => `<meta><user_id>${userId}</user_id><session_id>${sessionId}</session_id><time>${time}</time><time_zone>GMT</time_zone></meta>`

    const metaXml = meta(timeStr)
    const resultMeta = row.evaluatedAt ? meta(formatDataShopGmtTime(row.evaluatedAt)) : metaXml

    const problemName = clampDataShopText(`Activity ${row.activityId}, Part ${row.partId}`, 255)
    const problemNameXml = escapeXmlText(problemName)
    const ctxIdAttr = escapeXmlAttr(clampDataShopText(row.contextMessageId, 100))
    const txIdAttr = escapeXmlAttr(row.transactionId)
    const actionLabel =
      row.activitySubtype === 'oli_ordering'
        ? 'Ordering submission'
        : row.activitySubtype === 'oli_ai_tutor'
          ? 'AI tutor response submission'
          : row.activitySubtype === 'oli_short_answer'
            ? 'Short answer submission'
            : 'Multiple choice submission'

    if (row.attemptNumberOnItem === 1 || !emittedContextIds.has(row.contextMessageId)) {
      emittedContextIds.add(row.contextMessageId)
      const tutorFlagAttr = row.tutorFlag === 'test' ? 'test' : 'tutor'
      let customFieldsXml = ''
      if (options.includeCustomFields) {
        const pairs: [string, string][] = []
        if (row.answerTimeSource) pairs.push(['answer_time_source', row.answerTimeSource])
        if (row.answerSequence != null) pairs.push(['answer_sequence', String(row.answerSequence)])
        if (row.conditionVariant) pairs.push(['condition_arm', row.conditionVariant])
        if (row.routeKind) pairs.push(['route_kind', row.routeKind])
        if (row.assessmentPhase) pairs.push(['assessment_phase', row.assessmentPhase])
        if (row.quizAttemptNumber != null) pairs.push(['quiz_attempt_number', String(row.quizAttemptNumber)])
        if (row.quizFormId) pairs.push(['quiz_form_id', row.quizFormId])
        if (row.tutorMode) pairs.push(['ai_tutor_mode', row.tutorMode])
        if (row.errorLabel) pairs.push(['ai_error_label', row.errorLabel])
        if (row.modelId) pairs.push(['ai_model_id', row.modelId])
        if (row.evaluationMode) pairs.push(['evaluation_mode', row.evaluationMode])
        if (row.gradingModelId) pairs.push(['grading_model_id', row.gradingModelId])
        customFieldsXml = pairs
          .map(
            ([k, v]) =>
              `<custom_field><name>${escapeXmlText(clampDataShopText(k, 255))}</name><value>${escapeXmlText(clampDataShopText(v, 255))}</value></custom_field>`
          )
          .join('')
      }

      lines.push(
        `<context_message context_message_id="${ctxIdAttr}" name="START_PROBLEM">${metaXml}<dataset><name>${escapeXmlText(clampDataShopText(options.datasetName, 255))}</name><level type="Container"><name>Curriculum</name><level type="Container"><name>${escapeXmlText(clampDataShopText(row.containerLabel, 255))}</name><level type="Page"><name>${escapeXmlText(clampDataShopText(row.pageLabel, 255))}</name><problem tutorFlag="${tutorFlagAttr}"><name>${problemNameXml}</name></problem></level></level></level></dataset>${customFieldsXml}</context_message>`
      )
    }

    const toolInput = formatDataShopLearnerInput(row.learnerInputText, row.activitySubtype)
    lines.push(
      `<tool_message context_message_id="${ctxIdAttr}">${metaXml}<problem_name>${problemNameXml}</problem_name><semantic_event name="ATTEMPT" transaction_id="${txIdAttr}" /><event_descriptor><selection>${problemNameXml}</selection><action>${escapeXmlText(actionLabel)}</action><input>${escapeXmlText(toolInput)}</input></event_descriptor></tool_message>`
    )

    const evalStr = row.isCorrect ? 'CORRECT' : 'INCORRECT'
    const tutorInput = clampDataShopText(row.feedbackShownText, 255)
    const tutorAdviceXml =
      options.includeCustomFields && row.feedbackShownText.trim().length > 0
        ? `<tutor_advice>${escapeXmlText(row.feedbackShownText)}</tutor_advice>`
        : ''
    const skillsXml = row.kcLabels
      .map(skill => `<skill><name>${escapeXmlText(clampDataShopText(skill, 255))}</name></skill>`)
      .join('')

    lines.push(
      `<tutor_message context_message_id="${ctxIdAttr}">${resultMeta}<problem_name>${problemNameXml}</problem_name><semantic_event name="RESULT" transaction_id="${txIdAttr}" /><event_descriptor><selection>${problemNameXml}</selection><action>${escapeXmlText(actionLabel)}</action><input>${escapeXmlText(tutorInput)}</input></event_descriptor><action_evaluation>${evalStr}</action_evaluation>${tutorAdviceXml}${skillsXml}</tutor_message>`
    )
  }

  lines.push('</tutor_related_message_sequence>')
  return lines.join('\n') + '\n'
}
