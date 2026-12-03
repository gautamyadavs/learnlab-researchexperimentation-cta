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
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-2xs space-y-3">
        <h1 className="text-xl font-bold text-slate-950">
          Unsubscribe Link Not Found or Already Used
        </h1>
        <p className="text-sm leading-6 text-slate-600">
          This unsubscribe link is invalid or has already been used. If you still need assistance
          stopping announcements, email{' '}
          <a
            href={`mailto:${MAILING_LIST_CONTACT_EMAIL}?subject=Unsubscribe`}
            className="text-blue-700 underline"
          >
            {MAILING_LIST_CONTACT_EMAIL}
          </a>{' '}
          with “Unsubscribe” in the subject line.
        </p>
        <div className="pt-2">
          <Link
            href="/"
            className="inline-flex items-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Return to LearnLab Research Home
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-2xs space-y-4">
      <h1 className="text-xl font-bold text-slate-950">
        Unsubscribe from free research course announcements
      </h1>
      {doneMessage ? (
        <div
          id="unsubscribe-confirmed-banner"
          role="status"
          aria-live="polite"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm font-medium text-emerald-950"
        >
          {doneMessage}
        </div>
      ) : (
        <>
          <p className="text-sm leading-6 text-slate-600">
            Select the button below to stop receiving emails when new free LearnLab research courses
            open. Unsubscribing has no effect on any LearnLab account, study participation, or
            certificate eligibility.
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
              className="rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-5 py-2.5 text-sm font-semibold transition-colors"
            >
              {submitting ? 'Unsubscribing...' : 'Unsubscribe from announcements'}
            </button>
            <Link
              href="/"
              className="rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-4 py-2.5 text-sm font-medium transition-colors"
            >
              Cancel
            </Link>
          </div>
        </>
      )}
    </div>
  )
}
