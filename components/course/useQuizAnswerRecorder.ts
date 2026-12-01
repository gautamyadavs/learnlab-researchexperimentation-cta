'use client'

import { useEffect, useRef } from 'react'
import { withBasePath } from '@/lib/base-path'

interface PendingSelection {
  quizAttemptId: string
  pageViewId: string | null
  selection: { id: string; at: string }
  answers: Record<string, string>
}

export function useQuizAnswerRecorder(participantId: string, onError: (message: string) => void) {
  const clock = useRef({ server: 0, local: 0 })
  const pending = useRef<PendingSelection[]>([])
  const saving = useRef<Promise<void> | null>(null)

  const storageKey = useRef('')

  // Keep unacknowledged edits in this tab through a reload. The server deduplicates each event ID.
  function persistPending() {
    try {
      if (pending.current.length) sessionStorage.setItem(storageKey.current, JSON.stringify(pending.current))
      else sessionStorage.removeItem(storageKey.current)
    } catch { /* The in-memory queue still works when browser storage is unavailable. */ }
  }

  useEffect(() => {
    function beforeUnload(event: BeforeUnloadEvent) {
      if (pending.current.length) event.preventDefault()
    }
    window.addEventListener('beforeunload', beforeUnload)
    return () => window.removeEventListener('beforeunload', beforeUnload)
  }, [])

  function resume(serverTime: number, attemptId: string, saved: Record<string, string>) {
    clock.current = { server: serverTime, local: performance.now() }
    storageKey.current = `learnlab:pending-answers:${participantId}:${attemptId}`
    if (!pending.current.length) {
      try {
        const stored = JSON.parse(sessionStorage.getItem(storageKey.current) ?? '[]')
        if (Array.isArray(stored)) pending.current = stored.filter(e => e?.quizAttemptId === attemptId && e.selection?.id && e.answers)
      } catch { /* An unavailable browser cache has no effect on server-saved answers. */ }
    }
    const answers = { ...saved }
    for (const entry of pending.current) Object.assign(answers, entry.answers)
    if (pending.current.length) void flush().catch(reportPending)
    return answers
  }

  function reportPending() {
    onError('Your answer is pending. Submit to retry saving it before leaving this page.')
  }

  function flush(): Promise<void> {
    if (saving.current) return saving.current
    saving.current = (async () => {
      while (pending.current.length) {
        const entry = pending.current[0]
        const res = await fetch(withBasePath('/api/course-interaction'), {
          method: 'POST',
          keepalive: true,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ participantId, action: 'quiz_draft', ...entry }),
        })
        if (!res.ok) throw new Error('Could not save your answer. Please retry before leaving this page.')
        pending.current.shift()
        persistPending()
      }
    })().finally(() => { saving.current = null })
    return saving.current
  }

  function record(quizAttemptId: string, pageViewId: string | null, activityId: string, choiceId: string) {
    // Anchor the click to the server's clock, independently of request delays and the device wall clock.
    const at = new Date(clock.current.server + performance.now() - clock.current.local).toISOString()
    pending.current.push({
      quizAttemptId, pageViewId, selection: { id: crypto.randomUUID(), at }, answers: { [activityId]: choiceId },
    })
    persistPending()
    void flush().catch(reportPending)
  }

  return { resume, record, flush }
}
