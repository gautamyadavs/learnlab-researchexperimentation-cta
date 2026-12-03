'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { withBasePath } from '@/lib/base-path'
import { MAILING_LIST_SIGNUP_COPY } from '@/lib/mailing-list-copy'

export function CourseMailingListSignup() {
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [confirmedMessage, setConfirmedMessage] = useState('')
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = email.trim()
    if (!trimmed) {
      setError('Please enter your email address.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const res = await fetch(withBasePath('/api/mailing-list'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmed }),
      })
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string }
      if (!res.ok) {
        setError(data.error ?? 'Unable to join the mailing list right now.')
        return
      }
      setConfirmedMessage(data.message ?? MAILING_LIST_SIGNUP_COPY.successMessage)
      setEmail('')
    } catch {
      setError('Unable to join the mailing list right now.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section
      id="course-mailing-list-section"
      aria-labelledby="course-mailing-list-heading"
      className="border-t border-slate-200 bg-slate-50 px-6 py-14 sm:px-8"
    >
      <div className="mx-auto max-w-6xl">
        <div className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xs">
          <p className="text-xs font-bold uppercase text-blue-700">Optional course alerts</p>
          <h2
            id="course-mailing-list-heading"
            className="mt-2 text-2xl font-bold text-slate-950"
          >
            {MAILING_LIST_SIGNUP_COPY.heading}
          </h2>
          <p className="mt-3 text-sm sm:text-base leading-7 text-slate-700">
            {MAILING_LIST_SIGNUP_COPY.body}
          </p>

          {confirmedMessage ? (
            <div
              id="course-mailing-list-confirmation"
              role="status"
              aria-live="polite"
              className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm font-medium text-emerald-950"
            >
              {confirmedMessage}
            </div>
          ) : (
            <form onSubmit={e => void handleSubmit(e)} className="mt-5 space-y-3" noValidate>
              <div>
                <label
                  htmlFor="course-mailing-list-email"
                  className="block text-xs font-semibold text-slate-800 mb-1.5"
                >
                  {MAILING_LIST_SIGNUP_COPY.inputLabel}
                </label>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <input
                    id="course-mailing-list-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={e => {
                      setEmail(e.target.value)
                      if (error) setError('')
                    }}
                    placeholder={MAILING_LIST_SIGNUP_COPY.inputPlaceholder}
                    className="min-h-11 flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                  />
                  <button
                    id="course-mailing-list-submit-btn"
                    type="submit"
                    disabled={submitting}
                    className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
                  >
                    {submitting ? 'Saving...' : MAILING_LIST_SIGNUP_COPY.buttonLabel}
                  </button>
                </div>
              </div>

              {error && (
                <p role="alert" className="text-xs font-medium text-red-700">
                  {error}
                </p>
              )}
            </form>
          )}

          <p className="mt-4 text-xs leading-5 text-slate-600">
            {MAILING_LIST_SIGNUP_COPY.finePrint}{' '}
            <Link
              href="/account-privacy"
              className="underline decoration-slate-300 underline-offset-4 hover:text-blue-700"
            >
              Account &amp; privacy notice
            </Link>
            .
          </p>
        </div>
      </div>
    </section>
  )
}
