'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { accountClient } from '@/lib/account-client'
import { withBasePath } from '@/lib/base-path'
import { LearnLabLogo } from '@/components/LearnLabLogo'

export default function SignupPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [fullName, setFullName] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [confirmationSent, setConfirmationSent] = useState(false)

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const { data, error: signupError } = await accountClient.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}${withBasePath('/auth/confirm?role=researcher')}`,
        data: { full_name: fullName, account_type: 'researcher' },
      }
    })

    if (signupError) {
      setError(signupError.message ?? 'Please try again.')
      setLoading(false)
      return
    }

    if (!data.session) {
      setConfirmationSent(true)
      setLoading(false)
      return
    }

    router.push('/dashboard')
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 w-full max-w-md p-8">
        <div className="mb-8">
          <Link href="/" className="inline-block mb-5"><LearnLabLogo /></Link>
          <h1 className="text-2xl font-bold text-slate-900">Create Researcher Account</h1>
          <p className="text-slate-500 mt-1 text-sm">Research access is available to verified CMU researchers with administrator approval. Account registration requires identity review before approval.</p>
        </div>
        {confirmationSent ? (
          <div className="border border-emerald-200 bg-emerald-50 rounded-lg p-4 text-sm text-emerald-800">
            Check your email to confirm your account. After confirmation, LearnLab will review your researcher access.
          </div>
        ) : <form onSubmit={handleSignup} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={e => setFullName(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Dr. Jane Smith"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="you@university.edu"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <input
              type="password"
              required
              minLength={12}
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Min. 12 characters"
            />
          </div>
          <p className="text-xs text-slate-500"><Link href="/account-privacy" className="text-blue-700 underline">How LearnLab uses your account information</Link>.</p>
          {error && <p className="text-red-600 text-sm">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white rounded-lg py-2.5 text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {loading ? 'Creating account…' : 'Create Account'}
          </button>
        </form>}
        <p className="text-center text-sm text-slate-500 mt-6">
          Already have an account?{' '}
          <Link href="/auth/login" className="text-blue-600 font-medium hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
