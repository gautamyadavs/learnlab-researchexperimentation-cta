'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import type { CompositionProvenanceMeta } from '@/lib/courses/ai-open-grader'

interface ProtectedResponseTextareaProps {
  id: string
  value: string
  onChange: (nextValue: string) => void
  onPasteBlocked?: () => void
  onCompositionMetaChange?: (meta: CompositionProvenanceMeta) => void
  rows?: number
  disabled?: boolean
  placeholder?: string
  maxLength?: number
  ariaDescribedBy?: string
  ariaLabel?: string
  className?: string
}

export function ProtectedResponseTextarea({
  id,
  value,
  onChange,
  onPasteBlocked,
  onCompositionMetaChange,
  rows = 4,
  disabled = false,
  placeholder,
  maxLength = 1500,
  ariaDescribedBy,
  ariaLabel,
  className,
}: ProtectedResponseTextareaProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const [pasteNotice, setPasteNotice] = useState('')
  const noticeTimerRef = useRef<number | null>(null)
  const lastPasteTelemetryAtRef = useRef<number>(0)

  const statsRef = useRef<{
    typedCharCount: number
    backspaceCount: number
    pasteBlockedCount: number
    totalComposeMs: number
    maxBurstCharsPerSec: number
    lastEditAtMs: number | null
    burstWindow: Array<{ at: number; chars: number }>
  }>({
    typedCharCount: 0,
    backspaceCount: 0,
    pasteBlockedCount: 0,
    totalComposeMs: 0,
    maxBurstCharsPerSec: 0,
    lastEditAtMs: null,
    burstWindow: [],
  })

  const emitMeta = useCallback(() => {
    if (!onCompositionMetaChange) return
    const s = statsRef.current
    onCompositionMetaChange({
      typedCharCount: s.typedCharCount,
      backspaceCount: s.backspaceCount,
      pasteBlockedCount: s.pasteBlockedCount,
      totalComposeMs: Math.round(s.totalComposeMs),
      maxBurstCharsPerSec: Math.round(s.maxBurstCharsPerSec * 100) / 100,
    })
  }, [onCompositionMetaChange])

  const notifyPasteBlocked = useCallback(() => {
    statsRef.current.pasteBlockedCount += 1
    emitMeta()
    setPasteNotice(
      'Pasting or dropping external text is disabled so responses reflect your own reasoning. Please type your answer directly.'
    )
    if (typeof window !== 'undefined') {
      if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current)
      noticeTimerRef.current = window.setTimeout(() => {
        setPasteNotice('')
      }, 5500)
    }
    const now = Date.now()
    if (now - lastPasteTelemetryAtRef.current >= 2500) {
      lastPasteTelemetryAtRef.current = now
      onPasteBlocked?.()
    }
  }, [emitMeta, onPasteBlocked])

  useEffect(() => {
    const el = textareaRef.current
    if (!el) return

    const onBeforeInput = (ev: InputEvent) => {
      const kind = ev.inputType || ''
      if (
        kind === 'insertFromPaste' ||
        kind === 'insertFromPasteAsQuotation' ||
        kind === 'insertFromDrop' ||
        (kind === 'insertReplacementText' && (ev.data ?? '').length > 40)
      ) {
        ev.preventDefault()
        notifyPasteBlocked()
      }
    }

    el.addEventListener('beforeinput', onBeforeInput)
    return () => {
      el.removeEventListener('beforeinput', onBeforeInput)
      if (typeof window !== 'undefined' && noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current)
      }
    }
  }, [notifyPasteBlocked])

  function handleChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    const next = e.target.value.slice(0, maxLength)
    const now = Date.now()
    const s = statsRef.current
    if (s.lastEditAtMs !== null) {
      const deltaMs = now - s.lastEditAtMs
      if (deltaMs > 0 && deltaMs <= 30_000) {
        s.totalComposeMs += deltaMs
      }
    }
    s.lastEditAtMs = now

    const added = next.length - value.length
    if (added > 0) {
      s.typedCharCount += added
      s.burstWindow.push({ at: now, chars: added })
      s.burstWindow = s.burstWindow.filter(entry => now - entry.at <= 2000)
      const twoSecChars = s.burstWindow.reduce((acc, entry) => acc + entry.chars, 0)
      const burstRate = twoSecChars / 2
      if (burstRate > s.maxBurstCharsPerSec) {
        s.maxBurstCharsPerSec = burstRate
      }
    }
    emitMeta()
    onChange(next)
  }

  const noticeId = `${id}-paste-guard-status`
  const combinedDescribedBy = [ariaDescribedBy, pasteNotice ? noticeId : null]
    .filter(Boolean)
    .join(' ') || undefined

  return (
    <div className="space-y-1.5">
      <textarea
        ref={textareaRef}
        id={id}
        rows={rows}
        disabled={disabled}
        value={value}
        maxLength={maxLength}
        onChange={handleChange}
        onKeyDown={e => {
          if (e.key === 'Backspace' || e.key === 'Delete') {
            statsRef.current.backspaceCount += 1
            emitMeta()
          }
        }}
        onPaste={e => {
          e.preventDefault()
          notifyPasteBlocked()
        }}
        onDrop={e => {
          e.preventDefault()
          notifyPasteBlocked()
        }}
        spellCheck={true}
        autoComplete="off"
        data-gramm="false"
        data-gramm_editor="false"
        data-enable-grammarly="false"
        data-lt-active="false"
        aria-label={ariaLabel}
        aria-describedby={combinedDescribedBy}
        placeholder={placeholder}
        className={
          className ??
          'select-text w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-6 text-slate-900 focus-visible:border-blue-600 focus-visible:ring-2 focus-visible:ring-blue-600/25 focus:outline-none disabled:bg-slate-100'
        }
      />
      {pasteNotice && (
        <p
          id={noticeId}
          role="status"
          aria-live="polite"
          className="text-xs font-medium text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5"
        >
          {pasteNotice}
        </p>
      )}
    </div>
  )
}
