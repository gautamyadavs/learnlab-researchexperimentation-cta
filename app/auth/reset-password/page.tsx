'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { authClient } from '@/lib/account-client'

export default function ResetPasswordPage() {
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [ready, setReady] = useState(false)
  const [complete, setComplete] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let active = true

    const params = new URLSearchParams(window.location.search)
    const token = params.get('token')
    const timer = window.setTimeout(() => {
      if (active && token && !params.get('error')) setReady(true)
      else setError('This recovery link is invalid or has expired.')
    }, 0)
    return () => { active = false; window.clearTimeout(timer) }
  }, [])

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setError('')

    if (password.length < 12) {
      setError('Use at least 12 characters.')
      return
    }
    if (password !== confirmation) {
      setError('The passwords do not match.')
      return
    }

    setLoading(true)
    const { error: updateError } = await authClient.resetPassword({ newPassword: password, token: new URLSearchParams(window.location.search).get('token') ?? '' })
    if (updateError) {
      setError(updateError.message ?? 'Please try again.')
      setLoading(false)
      return
    }

    await authClient.signOut()
    setComplete(true)
    setLoading(false)
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-16">
      <div className="mx-auto w-full max-w-md border border-slate-200 bg-white p-8 shadow-sm rounded-lg">
        <p className="text-xs font-semibold uppercase text-blue-600">LearnLab Studies</p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Choose a new password</h1>

        {complete ? (
          <div className="mt-6">
            <p className="border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 rounded-lg">Your password has been updated.</p>
            <div className="mt-5 flex gap-4 text-sm">
              <Link href="/student/login" className="font-medium text-blue-600 hover:underline">Student login</Link>
              <Link href="/auth/login" className="font-medium text-blue-600 hover:underline">Researcher login</Link>
            </div>
          </div>
        ) : ready ? (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="new-password" className="mb-1 block text-sm font-medium text-slate-700">New password</label>
              <input id="new-password" type="password" minLength={12} required value={password} onChange={event => setPassword(event.target.value)} className="input" autoComplete="new-password" />
            </div>
            <div>
              <label htmlFor="confirm-password" className="mb-1 block text-sm font-medium text-slate-700">Confirm password</label>
              <input id="confirm-password" type="password" minLength={12} required value={confirmation} onChange={event => setConfirmation(event.target.value)} className="input" autoComplete="new-password" />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button disabled={loading} className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
              {loading ? 'Updating...' : 'Update password'}
            </button>
          </form>
        ) : (
          <p className={`mt-5 text-sm ${error ? 'text-red-700' : 'text-slate-500'}`}>{error || 'Validating your recovery link...'}</p>
        )}
      </div>
    </main>
  )
}
