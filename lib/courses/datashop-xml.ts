import type { CoursePackageSpec } from './registry'

export interface DataShopInteractionRecord {
  userId: string
  sessionId?: string
  occurredAt: string
  containerLabel: string
  pageLabel: string
  activityId: string
  partId: string
  activitySubtype: 'oli_multiple_choice' | 'oli_ordering'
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

export function formatDataShopGmtTime(isoTimestamp: string): string {
  const parsed = new Date(isoTimestamp)
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Invalid interaction timestamp for DataShop XML: ${isoTimestamp}`)
  }
  // Format as YYYY-MM-DD HH:MM:SS in GMT matching OLI Torus chunk_0.xml
  return parsed.toISOString().slice(0, 19).replace('T', ' ')
}

export function defaultDataShopSessionId(isoTimestamp: string, userId: string): string {
  const parsed = new Date(isoTimestamp)
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Invalid interaction timestamp for session ID: ${isoTimestamp}`)
  }
  return `${parsed.toISOString().slice(0, 10)}-${userId}`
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

    const userId = escapeXmlText(row.userId)
    const sessionId = escapeXmlText(row.sessionId ?? defaultDataShopSessionId(row.occurredAt, row.userId))
    const timeStr = escapeXmlText(formatDataShopGmtTime(row.occurredAt))
    const metaXml = `<meta><user_id>${userId}</user_id><session_id>${sessionId}</session_id><time>${timeStr}</time><time_zone>GMT</time_zone></meta>`

    const problemName = `Activity ${row.activityId}, Part ${row.partId}`
    const problemNameXml = escapeXmlText(problemName)
    const ctxIdAttr = escapeXmlAttr(row.contextMessageId)
    const txIdAttr = escapeXmlAttr(row.transactionId)
    const actionLabel = row.activitySubtype === 'oli_ordering'
      ? 'Ordering submission'
      : 'Multiple choice submission'

    if (row.attemptNumberOnItem === 1 || !emittedContextIds.has(row.contextMessageId)) {
      emittedContextIds.add(row.contextMessageId)
      const tutorFlagAttr = row.tutorFlag === 'test' ? 'test' : 'tutor'
      let customFieldsXml = ''
      if (options.includeCustomFields) {
        const pairs: [string, string][] = []
        if (row.conditionVariant) pairs.push(['condition_arm', row.conditionVariant])
        if (row.routeKind) pairs.push(['route_kind', row.routeKind])
        if (row.assessmentPhase) pairs.push(['assessment_phase', row.assessmentPhase])
        if (row.quizAttemptNumber != null) pairs.push(['quiz_attempt_number', String(row.quizAttemptNumber)])
        if (row.quizFormId) pairs.push(['quiz_form_id', row.quizFormId])
        customFieldsXml = pairs
          .map(([k, v]) => `<custom_field><name>${escapeXmlText(k)}</name><value>${escapeXmlText(v)}</value></custom_field>`)
          .join('')
      }

      lines.push(
        `<context_message context_message_id="${ctxIdAttr}" name="START_PROBLEM">${metaXml}<dataset><name>${escapeXmlText(options.datasetName)}</name><level type="Container"><name>Curriculum</name><level type="Container"><name>${escapeXmlText(row.containerLabel)}</name><level type="Page"><name>${escapeXmlText(row.pageLabel)}</name><problem tutorFlag="${tutorFlagAttr}"><name>${problemNameXml}</name></problem></level></level></level></dataset>${customFieldsXml}</context_message>`
      )
    }

    lines.push(
      `<tool_message context_message_id="${ctxIdAttr}">${metaXml}<problem_name>${problemNameXml}</problem_name><semantic_event name="ATTEMPT" transaction_id="${txIdAttr}" /><event_descriptor><selection>${problemNameXml}</selection><action>${escapeXmlText(actionLabel)}</action><input>${escapeXmlText(row.learnerInputText)}</input></event_descriptor></tool_message>`
    )

    const evalStr = row.isCorrect ? 'CORRECT' : 'INCORRECT'
    const skillsXml = row.kcLabels
      .map(skill => `<skill><name>${escapeXmlText(skill)}</name></skill>`)
      .join('')

    lines.push(
      `<tutor_message context_message_id="${ctxIdAttr}">${metaXml}<problem_name>${problemNameXml}</problem_name><semantic_event name="RESULT" transaction_id="${txIdAttr}" /><event_descriptor><selection>${problemNameXml}</selection><action>${escapeXmlText(actionLabel)}</action><input>${escapeXmlText(row.feedbackShownText)}</input></event_descriptor><action_evaluation>${evalStr}</action_evaluation>${skillsXml}</tutor_message>`
    )
  }

  lines.push('</tutor_related_message_sequence>')
  return lines.join('\n') + '\n'
}
