'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { accountClient } from '@/lib/account-client'
import { withBasePath } from '@/lib/base-path'

type ResearcherStatusInfo = {
  status: string
  isApproved: boolean
  isAdmin: boolean
  accountType?: string
  protocolPersonnelName?: string | null
}

export default function ResearcherAccountPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [statusInfo, setStatusInfo] = useState<ResearcherStatusInfo | null>(null)
  const [loading, setLoading] = useState(true)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [savingPassword, setSavingPassword] = useState(false)
  const [passwordError, setPasswordError] = useState('')
  const [passwordSuccess, setPasswordSuccess] = useState('')

  const loadResearcherAccount = useCallback(async () => {
    const {
      data: { user },
    } = await accountClient.auth.getUser()
    if (user) {
      setName(user.user_metadata?.full_name || 'Researcher')
      setEmail(user.email || '')
    }
    try {
      const res = await fetch(withBasePath('/api/researcher-status'), { cache: 'no-store' })
      if (res.ok) {
        const json = (await res.json()) as ResearcherStatusInfo
        setStatusInfo(json)
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadResearcherAccount()
    }, 0)
    return () => window.clearTimeout(id)
  }, [loadResearcherAccount])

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

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Researcher Account</h1>
          <p className="text-slate-500 text-sm mt-1">
            Review your verified IRB protocol access and manage your account credentials.
          </p>
        </div>
        <Link
          href="/dashboard"
          className="rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 transition-colors"
        >
          ← Back to Studies
        </Link>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Identity & Protocol Authorization
        </h2>
        {loading ? (
          <p className="text-sm text-slate-400">Loading researcher profile…</p>
        ) : (
          <dl className="grid sm:grid-cols-2 gap-5 text-sm">
            <div>
              <dt className="text-xs font-medium text-slate-500">Account name</dt>
              <dd id="researcher-account-name" className="font-semibold text-slate-900 mt-0.5">
                {name}
              </dd>
              <p className="text-xs text-slate-400 mt-1">
                Linked to verified IRB study personnel records.
              </p>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Email address</dt>
              <dd id="researcher-account-email" className="font-mono text-xs sm:text-sm text-slate-800 mt-0.5">
                {email}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Researcher approval status</dt>
              <dd className="mt-1 flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                    statusInfo?.isApproved
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {statusInfo?.status ?? 'approved'}
                </span>
                {statusInfo?.isAdmin && (
                  <span className="inline-flex items-center rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-medium text-indigo-800">
                    Platform Admin
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Verified IRB protocol person</dt>
              <dd id="researcher-protocol-person" className="font-medium text-slate-800 mt-0.5">
                {statusInfo?.protocolPersonnelName || 'Verified personnel'}
              </dd>
            </div>
          </dl>
        )}
      </section>

      <section id="researcher-change-password-section" className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Change password
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Use at least 12 characters. Updating your password revokes other active browser sessions.
          </p>
        </div>
        <form id="researcher-change-password-form" onSubmit={handleChangePassword} className="grid sm:grid-cols-3 gap-3 items-end">
          <div>
            <label htmlFor="researcher-current-password" className="block text-xs font-medium text-slate-700 mb-1">
              Current password
            </label>
            <input
              id="researcher-current-password"
              type="password"
              autoComplete="current-password"
              required
              value={currentPassword}
              onChange={e => setCurrentPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label htmlFor="researcher-new-password" className="block text-xs font-medium text-slate-700 mb-1">
              New password
            </label>
            <input
              id="researcher-new-password"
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
            <label htmlFor="researcher-confirm-password" className="block text-xs font-medium text-slate-700 mb-1">
              Confirm new password
            </label>
            <input
              id="researcher-confirm-password"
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
                <p id="researcher-password-error" role="alert" className="text-xs text-red-600">
                  {passwordError}
                </p>
              )}
              {passwordSuccess && (
                <p id="researcher-password-status" role="status" className="text-xs text-emerald-700">
                  {passwordSuccess}
                </p>
              )}
            </div>
            <button
              id="researcher-change-password-submit"
              type="submit"
              disabled={savingPassword}
              className="rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-4 py-2 text-xs sm:text-sm font-medium text-white transition-colors"
            >
              {savingPassword ? 'Updating password…' : 'Update password'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
