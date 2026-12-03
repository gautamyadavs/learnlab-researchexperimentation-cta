'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { withBasePath } from '@/lib/base-path'
import { MAILING_LIST_CONTACT_EMAIL, MAILING_LIST_SIGNUP_COPY } from '@/lib/mailing-list-copy'

export function CourseMailingListUnsubscribeCard({
  token,
  tokenValid,
}: {
  token: string
  tokenValid: boolean
}) {
  const [submitting, setSubmitting] = useState(false)
  const [doneMessage, setDoneMessage] = useState('')
  const [error, setError] = useState('')

  async function handleConfirmUnsubscribe() {
    setSubmitting(true)
    setError('')
    try {
      const res = await fetch(withBasePath('/api/mailing-list/unsubscribe'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      })
      const data = (await res.json()) as { message?: string; error?: string }
      if (!res.ok) {
        setError(data.error ?? 'Could not complete unsubscribe request.')
        return
      }
      setDoneMessage(data.message ?? MAILING_LIST_SIGNUP_COPY.unsubscribedMessage)
    } catch {
      setError('Could not complete unsubscribe request.')
    } finally {
      setSubmitting(false)
    }
  }

  if (!token || !tokenValid) {
    return (
      <div className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
          Course alerts
        </p>
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-950">
          Unsubscribe link not found or already used
        </h1>
        <p className="text-sm leading-6 text-slate-600">
          This personal unsubscribe link is invalid or has already been used. If you still need to stop receiving course announcements, email{' '}
          <a
            href={`mailto:${MAILING_LIST_CONTACT_EMAIL}?subject=Unsubscribe`}
            className="text-blue-700 underline underline-offset-4"
          >
            {MAILING_LIST_CONTACT_EMAIL}
          </a>{' '}
          with “Unsubscribe” in the subject line.
        </p>
        <div className="pt-2">
          <Link
            href="/"
            className="inline-flex min-h-10 items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            Return to LearnLab home
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
          Course alerts
        </p>
        <h1 className="mt-1.5 text-xl sm:text-2xl font-semibold tracking-tight text-slate-950">
          Unsubscribe from research course announcements
        </h1>
      </div>
      {doneMessage ? (
        <div
          id="unsubscribe-confirmed-banner"
          role="status"
          aria-live="polite"
          className="rounded-xl border border-slate-300 bg-slate-50 px-4 py-3.5 text-sm font-medium text-slate-900"
        >
          {doneMessage}
        </div>
      ) : (
        <>
          <p className="text-sm leading-6 text-slate-600">
            Confirm below to stop receiving email announcements when new LearnLab research courses open. Unsubscribing has no effect on any LearnLab account, study participation, or certificate eligibility.
          </p>
          {error && (
            <p role="alert" className="text-xs font-medium text-red-700">
              {error}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              id="confirm-mailing-list-unsubscribe-btn"
              type="button"
              disabled={submitting}
              onClick={() => void handleConfirmUnsubscribe()}
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting ? 'Unsubscribing…' : 'Unsubscribe'}
            </button>
            <Link
              href="/"
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Cancel
            </Link>
          </div>
        </>
      )}
    </div>
  )
}
