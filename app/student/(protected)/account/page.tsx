'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { accountClient } from '@/lib/account-client'
import { withBasePath } from '@/lib/base-path'
import { CourseCertificateCard } from '@/components/CourseCertificateCard'
import type { CourseCertificateView } from '@/lib/certificate-template'

export default function StudentAccountPage() {
  const [accountName, setAccountName] = useState('')
  const [accountEmail, setAccountEmail] = useState('')
  const [isResearcherPreview, setIsResearcherPreview] = useState(false)
  const [certificates, setCertificates] = useState<CourseCertificateView[]>([])
  const [loading, setLoading] = useState(true)

  const [editingName, setEditingName] = useState(false)
  const [draftName, setDraftName] = useState('')
  const [savingName, setSavingName] = useState(false)
  const [nameError, setNameError] = useState('')
  const [nameSuccess, setNameSuccess] = useState('')

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [savingPassword, setSavingPassword] = useState(false)
  const [passwordError, setPasswordError] = useState('')
  const [passwordSuccess, setPasswordSuccess] = useState('')

  const loadAccountAndCertificates = useCallback(async () => {
    const {
      data: { session },
    } = await accountClient.auth.getSession()
    if (!session) {
      setLoading(false)
      return
    }
    const userObj = (
      session as {
        user?: {
          name?: string
          email?: string
          user_metadata?: { full_name?: string; account_type?: string }
        }
      }
    ).user
    const resolvedName = userObj?.user_metadata?.full_name || userObj?.name || ''
    setAccountName(resolvedName)
    setDraftName(resolvedName)
    setAccountEmail(userObj?.email ?? '')
    setIsResearcherPreview(userObj?.user_metadata?.account_type === 'researcher')

    try {
      const res = await fetch(withBasePath('/api/certificates'), { cache: 'no-store' })
      if (res.ok) {
        const data = (await res.json()) as { certificates?: CourseCertificateView[] }
        setCertificates(data.certificates ?? [])
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadAccountAndCertificates()
    }, 0)
    return () => window.clearTimeout(id)
  }, [loadAccountAndCertificates])

  async function handleSaveName(e: React.FormEvent) {
    e.preventDefault()
    setNameError('')
    setNameSuccess('')
    const cleaned = draftName.replace(/\s+/g, ' ').trim()
    if (!cleaned || cleaned.length > 120) {
      setNameError('Please enter a valid full name between 1 and 120 characters.')
      return
    }
    setSavingName(true)
    try {
      const res = await fetch(withBasePath('/api/account'), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName: cleaned }),
      })
      const data = (await res.json().catch(() => ({}))) as {
        error?: string
        user?: { user_metadata?: { full_name?: string } }
      }
      if (!res.ok) {
        setNameError(data.error || 'Unable to update account name.')
        return
      }
      const nextName = data.user?.user_metadata?.full_name || cleaned
      setAccountName(nextName)
      setDraftName(nextName)
      setEditingName(false)
      setNameSuccess('Your account name has been updated.')
    } finally {
      setSavingName(false)
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault()
    setPasswordError('')
    setPasswordSuccess('')
    if (newPassword.length < 12) {
      setPasswordError('New password must be at least 12 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.')
      return
    }
    if (newPassword === currentPassword) {
      setPasswordError('Please choose a new password different from your current password.')
      return
    }
    setSavingPassword(true)
    try {
      const { error } = await accountClient.auth.changePassword({
        currentPassword,
        newPassword,
      })
      if (error) {
        setPasswordError(error.message || 'Could not update password. Check your current password.')
        return
      }
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPasswordSuccess('Password updated. Other active sessions have been signed out.')
    } finally {
      setSavingPassword(false)
    }
  }

  const nameLockedByCertificate = certificates.length > 0

  return (
    <main className="max-w-4xl mx-auto px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Your account</h1>
          <p className="text-slate-600 text-sm mt-1">
            Your account uses your name and email address. Pre-study and background questions are
            asked only after you review the study information and give informed consent. Birth date
            and education details are not requested.
          </p>
        </div>
        <Link
          href="/student/portal"
          className="rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 transition-colors"
        >
          Back to portal
        </Link>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-2xs">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
          Account details
        </h2>
        {loading ? (
          <p className="text-sm text-slate-400">Loading account...</p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-6 text-sm">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500">Name</span>
                {!editingName && !nameLockedByCertificate && !isResearcherPreview && (
                  <button
                    id="student-edit-name-btn"
                    type="button"
                    onClick={() => {
                      setDraftName(accountName)
                      setNameError('')
                      setNameSuccess('')
                      setEditingName(true)
                    }}
                    className="text-xs font-medium text-blue-600 hover:underline"
                  >
                    Edit name
                  </button>
                )}
              </div>
              {editingName ? (
                <form onSubmit={handleSaveName} className="mt-1.5 space-y-2">
                  <label htmlFor="student-full-name-input" className="sr-only">
                    Full name
                  </label>
                  <input
                    id="student-full-name-input"
                    type="text"
                    autoComplete="name"
                    required
                    maxLength={120}
                    value={draftName}
                    onChange={e => setDraftName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      id="save-student-name-btn"
                      type="submit"
                      disabled={savingName}
                      className="rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-3 py-1.5 text-xs font-medium text-white transition-colors"
                    >
                      {savingName ? 'Saving…' : 'Save name'}
                    </button>
                    <button
                      id="cancel-student-name-btn"
                      type="button"
                      disabled={savingName}
                      onClick={() => {
                        setEditingName(false)
                        setDraftName(accountName)
                        setNameError('')
                      }}
                      className="rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <p id="student-account-name-value" className="font-semibold text-slate-900 mt-0.5">
                  {accountName || 'Learner'}
                </p>
              )}
              {nameLockedByCertificate && (
                <p id="student-name-locked-note" className="text-xs text-slate-500 mt-1">
                  Locked to match your issued Course Completion Certificate.
                </p>
              )}
              {!nameLockedByCertificate && !editingName && !isResearcherPreview && (
                <p className="text-xs text-slate-500 mt-1">
                  Appears on earned Course Completion Certificates; editable until your first certificate is issued.
                </p>
              )}
              {nameError && (
                <p role="alert" className="text-xs text-red-600 mt-1.5">
                  {nameError}
                </p>
              )}
              {nameSuccess && (
                <p id="student-name-status" role="status" className="text-xs text-emerald-700 mt-1.5">
                  {nameSuccess}
                </p>
              )}
            </div>
            <div>
              <span className="text-xs font-medium text-slate-500 block">Email address</span>
              <p className="font-mono text-xs sm:text-sm text-slate-800 mt-0.5">
                {accountEmail || 'Signed in'}
              </p>
            </div>
          </div>
        )}
      </section>

      <section id="student-change-password-section" className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-2xs">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
            Change password
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Use at least 12 characters. Updating your password signs out other active browser sessions.
          </p>
        </div>
        <form id="student-change-password-form" onSubmit={handleChangePassword} className="grid sm:grid-cols-3 gap-3 items-end">
          <div>
            <label htmlFor="student-current-password" className="block text-xs font-medium text-slate-700 mb-1">
              Current password
            </label>
            <input
              id="student-current-password"
              type="password"
              autoComplete="current-password"
              required
              value={currentPassword}
              onChange={e => setCurrentPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label htmlFor="student-new-password" className="block text-xs font-medium text-slate-700 mb-1">
              New password
            </label>
            <input
              id="student-new-password"
              type="password"
              autoComplete="new-password"
              required
              minLength={12}
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              placeholder="Min. 12 characters"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label htmlFor="student-confirm-password" className="block text-xs font-medium text-slate-700 mb-1">
              Confirm new password
            </label>
            <input
              id="student-confirm-password"
              type="password"
              autoComplete="new-password"
              required
              minLength={12}
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="sm:col-span-3 flex flex-wrap items-center justify-between gap-3 pt-1">
            <div>
              {passwordError && (
                <p id="student-password-error" role="alert" className="text-xs text-red-600">
                  {passwordError}
                </p>
              )}
              {passwordSuccess && (
                <p id="student-password-status" role="status" className="text-xs text-emerald-700">
                  {passwordSuccess}
                </p>
              )}
            </div>
            <button
              id="student-change-password-submit"
              type="submit"
              disabled={savingPassword}
              className="rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-50 px-4 py-2 text-xs sm:text-sm font-medium text-white transition-colors"
            >
              {savingPassword ? 'Updating password…' : 'Update password'}
            </button>
          </div>
        </form>
      </section>

      <section id="student-account-certificates" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Earned Course Certificates</h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Permanent certificates earned across LearnLab courses (requires 80% or higher on the
              post-course Quiz and completing the Post-Course Survey). Certificates remain private
              to your signed-in account.
            </p>
          </div>
          <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
            {certificates.length} {certificates.length === 1 ? 'certificate' : 'certificates'}
          </span>
        </div>

        {loading ? (
          <p className="text-sm text-slate-400 py-4">Loading certificates...</p>
        ) : certificates.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
            No course certificates earned yet. Complete an enrolled course with a Quiz score of 80%
            or higher and submit the Post-Course Survey to unlock your downloadable certificate
            here.
          </div>
        ) : (
          <div className="space-y-4">
            {certificates.map(cert => (
              <CourseCertificateCard
                key={cert.certificateCode}
                certificate={cert}
                defaultExpanded
              />
            ))}
          </div>
        )}
      </section>
    </main>
  )
}
