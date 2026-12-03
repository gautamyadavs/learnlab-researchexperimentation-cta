'use client'
import { Suspense } from 'react'
import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { accountClient } from '@/lib/account-client'
import { withBasePath } from '@/lib/base-path'
import { LearnLabLogo } from '@/components/LearnLabLogo'
import { AccountPrivacyNotice } from '@/components/AccountPrivacyNotice'
import { GoogleSignIn } from '@/components/student/GoogleSignIn'
export default function StudentSignupPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#faf9f7]" />}>
      <StudentSignupForm />
    </Suspense>
  )
}

function StudentSignupForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const requestedRedirect = searchParams.get('redirect') ?? ''
  const redirect = /^\/(?![\/\\])/.test(requestedRedirect) ? requestedRedirect : '/student/portal'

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
        emailRedirectTo: `${window.location.origin}${withBasePath('/auth/confirm')}`,
        data: {
          full_name: fullName,
          account_type: 'student',

        },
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

    router.push(redirect)
  }

  return (
    <div className="min-h-screen bg-[#faf9f7] flex items-center justify-center p-4 sm:p-6">
      <div className="bg-white rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] border border-slate-200/90 w-full max-w-2xl p-6 sm:p-8">
        <div className="mb-7">
          <Link href="/" className="inline-block mb-5"><LearnLabLogo /></Link>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-950">Create account</h1>
          <p className="text-slate-600 mt-1.5 text-sm">Create a LearnLab account to browse open digital learning studies.</p>
        </div>

        {!confirmationSent && <AccountPrivacyNotice />}
        {!confirmationSent&&<GoogleSignIn destination={redirect} />}
        {confirmationSent ? (
          <div className="border border-slate-300 bg-slate-50 rounded-xl p-4 text-sm text-slate-800">
            Check your email to confirm your account, then sign in to browse studies.
          </div>
        ) : <form method="post" onSubmit={handleSignup} className="space-y-4">
          <div>
            <label htmlFor="student-name" className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              id="student-name"
              name="student-name"
              autoComplete="name"
              required
              value={fullName}
              onChange={e => setFullName(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Your name"
            />
          </div>
          <div>
            <label htmlFor="student-email" className="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <input
              type="email"
              id="student-email"
              name="student-email"
              autoComplete="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label htmlFor="student-password" className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <input
              type="password"
              id="student-password"
              name="student-password"
              autoComplete="new-password"
              required
              minLength={12}
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Min. 12 characters"
            />
          </div>
          <p className="text-xs text-slate-500 leading-5">Participation is voluntary and uncompensated. You will review study information and consent before any pre-study or background questions. No direct benefit is guaranteed. <Link href="/account-privacy" className="text-blue-700 underline">How LearnLab uses your account information</Link>.</p>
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
          <Link href={`/student/login?redirect=${encodeURIComponent(redirect)}`}
            className="text-blue-600 font-medium hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
