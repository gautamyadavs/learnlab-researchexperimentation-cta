'use client'

import { useState } from 'react'
import Link from 'next/link'
import { accountClient } from '@/lib/account-client'
import { withBasePath } from '@/lib/base-path'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setLoading(true)
    setError('')

    const { error: resetError } = await accountClient.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}${withBasePath('/auth/reset-password')}`,
    })

    setLoading(false)
    if (resetError) {
      setError(resetError.message ?? 'Please try again.')
      return
    }
    setSent(true)
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-16">
      <div className="mx-auto w-full max-w-md border border-slate-200 bg-white p-8 shadow-sm rounded-lg">
        <p className="text-xs font-semibold uppercase text-blue-600">LearnLab Studies</p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Reset your password</h1>
        <p className="mt-2 text-sm text-slate-500">We will send a secure recovery link to your account email.</p>

        {sent ? (
          <div className="mt-6 border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 rounded-lg">
            If an account exists for that address, a recovery email is on its way.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="recovery-email" className="mb-1 block text-sm font-medium text-slate-700">Email</label>
              <input
                id="recovery-email"
                type="email"
                required
                value={email}
                onChange={event => setEmail(event.target.value)}
                className="input"
                autoComplete="email"
              />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button disabled={loading} className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50">
              {loading ? 'Sending...' : 'Send recovery email'}
            </button>
          </form>
        )}

        <div className="mt-6 flex justify-center gap-4 text-sm">
          <Link href="/student/login" className="text-blue-600 hover:underline">Student login</Link>
          <Link href="/auth/login" className="text-blue-600 hover:underline">Researcher login</Link>
        </div>
      </div>
    </main>
  )
}
