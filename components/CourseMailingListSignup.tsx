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
      className="border-t border-slate-200 bg-[#faf9f7] px-5 py-12 sm:px-8 sm:py-16"
    >
      <div className="mx-auto w-full max-w-6xl">
        <div className="sm:rounded-2xl sm:border sm:border-slate-200/90 sm:bg-white sm:p-8 lg:p-10 sm:shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-12">
            <div className="lg:col-span-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                {MAILING_LIST_SIGNUP_COPY.eyebrow}
              </p>
              <h2
                id="course-mailing-list-heading"
                className="mt-2 text-xl sm:text-2xl font-semibold tracking-tight leading-snug text-slate-950"
              >
                {MAILING_LIST_SIGNUP_COPY.heading}
              </h2>
              <p className="mt-2.5 max-w-[58ch] text-sm sm:text-[15px] leading-6 text-slate-600">
                {MAILING_LIST_SIGNUP_COPY.body}
              </p>
            </div>

            <div className="lg:col-span-6">
              {confirmedMessage ? (
                <div
                  id="course-mailing-list-confirmation"
                  role="status"
                  aria-live="polite"
                  className="rounded-xl border border-slate-300 bg-slate-50 px-4 py-3.5 text-sm font-medium text-slate-900"
                >
                  {confirmedMessage}
                </div>
              ) : (
                <form onSubmit={e => void handleSubmit(e)} className="space-y-2.5" noValidate>
                  <label
                    htmlFor="course-mailing-list-email"
                    className="block text-xs font-semibold text-slate-800"
                  >
                    {MAILING_LIST_SIGNUP_COPY.inputLabel}
                  </label>
                  <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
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
                      className="min-h-11 w-full sm:flex-1 min-w-0 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none"
                    />
                    <button
                      id="course-mailing-list-submit-btn"
                      type="submit"
                      disabled={submitting}
                      className="inline-flex min-h-11 w-full sm:w-auto shrink-0 whitespace-nowrap items-center justify-center rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
                    >
                      {submitting ? 'Joining…' : MAILING_LIST_SIGNUP_COPY.buttonLabel}
                    </button>
                  </div>

                  {error && (
                    <p role="alert" className="text-xs font-medium text-red-700">
                      {error}
                    </p>
                  )}
                </form>
              )}

              <p className="mt-3 text-xs leading-5 text-slate-500">
                {MAILING_LIST_SIGNUP_COPY.finePrint}{' '}
                <Link
                  href="/account-privacy"
                  className="text-slate-700 underline decoration-slate-300 underline-offset-4 hover:text-blue-700"
                >
                  Account &amp; privacy notice
                </Link>
                .
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
