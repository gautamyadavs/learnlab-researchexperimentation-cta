import type { OrderingActivitySpec } from './registry'

export function diagnoseOrderingSubmission(
  act: OrderingActivitySpec,
  selectedChoiceIds: string[],
  options?: { isFirstTutorAttempt?: boolean }
): string {
  const n = act.correctOrderIds.length
  const byId = new Map(act.choices.map(c => [c.id, c.text]))
  const posById = new Map<string, number>()
  selectedChoiceIds.forEach((id, idx) => {
    posById.set(id, idx + 1) // 1-based position in learner's submission
  })

  const matchedSlots: number[] = []
  selectedChoiceIds.forEach((id, idx) => {
    if (id === act.correctOrderIds[idx]) {
      matchedSlots.push(idx + 1)
    }
  })

  let validAdjacentPairs = 0
  for (let i = 0; i < n - 1; i++) {
    const a = act.correctOrderIds[i]
    const b = act.correctOrderIds[i + 1]
    const idxA = selectedChoiceIds.indexOf(a)
    if (idxA !== -1 && selectedChoiceIds[idxA + 1] === b) {
      validAdjacentPairs++
    }
  }

  const bullets: string[] = []

  if (act.stepLinkRationales && act.stepLinkRationales.length > 0) {
    const firstId = act.correctOrderIds[0]
    const firstPos = posById.get(firstId) ?? 1
    const firstLabel = byId.get(firstId) ?? 'First step'
    if (firstPos !== 1 && act.startAnchorReason) {
      bullets.push(
        `Start at #1 with "${firstLabel}" (currently #${firstPos}): ${act.startAnchorReason}`
      )
    }

    for (const rule of act.stepLinkRationales) {
      const earlierId = act.correctOrderIds[rule.earlierIndex]
      const laterId = act.correctOrderIds[rule.laterIndex]
      const pEarlier = posById.get(earlierId) ?? 1
      const pLater = posById.get(laterId) ?? 1
      if (pLater < pEarlier) {
        bullets.push(
          `Move "${byId.get(earlierId) ?? 'Earlier step'}" (#${pEarlier}) before "${byId.get(laterId) ?? 'Later step'}" (#${pLater}): ${rule.reason}`
        )
      }
    }

    const lastId = act.correctOrderIds[n - 1]
    const lastPos = posById.get(lastId) ?? n
    const lastLabel = byId.get(lastId) ?? 'Final step'
    if (lastPos !== n && bullets.length < 3 && act.endAnchorReason) {
      bullets.push(
        `Finish at #${n} with "${lastLabel}" (currently #${lastPos}): ${act.endAnchorReason}`
      )
    }
  }

  // Fallback adjacent-dependency diagnostic for any ordering activity without custom rationales
  if (bullets.length === 0) {
    for (let i = 0; i < n - 1; i++) {
      const earlierId = act.correctOrderIds[i]
      const laterId = act.correctOrderIds[i + 1]
      const pEarlier = posById.get(earlierId) ?? 1
      const pLater = posById.get(laterId) ?? 1
      if (pLater < pEarlier) {
        bullets.push(
          `Move "${byId.get(earlierId) ?? 'earlier step'}" (#${pEarlier}) before "${byId.get(laterId) ?? 'later step'}" (#${pLater}).`
        )
      }
    }
  }

  // Deduplicate and cap at top 3 upstream issues so feedback stays focused and scannable
  const uniqueBullets = Array.from(new Set(bullets))
  const shownBullets = uniqueBullets.slice(0, 3)
  const extraCount = Math.max(0, uniqueBullets.length - shownBullets.length)

  const matchDetail =
    matchedSlots.length === 0
      ? `0 of ${n} steps are in their exact position (${validAdjacentPairs} of ${n - 1} step-to-step links are already paired in order)`
      : matchedSlots.length === 1
        ? `1 of ${n} steps is in its exact position (Step #${matchedSlots[0]})`
        : `${matchedSlots.length} of ${n} steps are in their exact positions (Steps ${matchedSlots.map(s => `#${s}`).join(', ')})`

  const lines: string[] = [
    `Not quite yet: ${matchDetail}. Check these ordering dependencies in your sequence:`,
    ...shownBullets.map(b => `- ${b}`),
  ]

  if (extraCount > 0) {
    lines.push(
      `- (${extraCount} additional downstream link${extraCount > 1 ? 's' : ''} will also shift once you adjust the steps above.)`
    )
  }

  if (options?.isFirstTutorAttempt) {
    lines.push('Adjust those steps and select Check Sequence again.')
    return lines.join('\n')
  }

  lines.push('')
  lines.push(act.incorrectFeedback.replace(/\s*\u2014\s*/g, ': '))
  return lines.join('\n')
}
