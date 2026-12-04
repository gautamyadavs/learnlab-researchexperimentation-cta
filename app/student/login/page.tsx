'use client'
import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { accountClient } from '@/lib/account-client'
import { withBasePath } from '@/lib/base-path'
import { LearnLabLogo } from '@/components/LearnLabLogo'
import { GoogleSignIn } from '@/components/student/GoogleSignIn'

export default function StudentLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#faf9f7]" />}>
      <StudentLoginForm />
    </Suspense>
  )
}

function isUnverifiedSignInError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false
  return err.code === 'EMAIL_NOT_VERIFIED' || /not verified|verify your email/i.test(err.message ?? '')
}

function StudentLoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const requestedRedirect = searchParams.get('redirect') ?? ''
  const redirect = /^\/(?![\/\\])/.test(requestedRedirect) ? requestedRedirect : '/student/portal'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(
    searchParams.has('googleError')
      ? 'Google sign-in was not completed. Try again or use email and password.'
      : ''
  )
  const [unverifiedNotice, setUnverifiedNotice] = useState(false)
  const [resending, setResending] = useState(false)
  const [resendCooldown, setResendCooldown] = useState(0)
  const [resendMessage, setResendMessage] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (resendCooldown <= 0) return
    const timer = window.setInterval(() => {
      setResendCooldown(prev => (prev > 1 ? prev - 1 : 0))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [resendCooldown])

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    setUnverifiedNotice(false)
    setResendMessage('')
    const { error: loginErr } = await accountClient.auth.signInWithPassword({ email, password })
    if (loginErr) {
      if (isUnverifiedSignInError(loginErr as { code?: string; message?: string })) {
        setUnverifiedNotice(true)
      } else {
        setError(loginErr.message ?? 'Please try again.')
      }
      setLoading(false)
    } else {
      router.push(redirect)
    }
  }

  async function handleResendVerification() {
    if (!email.trim() || resending || resendCooldown > 0) return
    setResending(true)
    setResendMessage('')
    setError('')
    try {
      const callbackPath = `/auth/confirm?role=student&redirect=${encodeURIComponent(redirect)}`
      const { error: resendErr } = await accountClient.auth.resendVerificationEmail(email, {
        redirectTo: `${window.location.origin}${withBasePath(callbackPath)}`,
      })
      if (resendErr) {
        setError(resendErr.message ?? 'Could not resend verification email. Please wait a minute and try again.')
      } else {
        setResendCooldown(60)
        setResendMessage(
          'Verification email sent. Check your inbox and spam folder for the LearnLab confirmation link.'
        )
      }
    } finally {
      setResending(false)
    }
  }

  return (
    <main className="min-h-screen bg-[#faf9f7] flex items-center justify-center p-4 sm:p-6">
      <div className="bg-white rounded-2xl shadow-[0_1px_3px_rgba(15,23,42,0.04)] border border-slate-200/90 w-full max-w-md p-6 sm:p-8">
        <div className="mb-7">
          <Link href="/" className="inline-block mb-5"><LearnLabLogo /></Link>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-950">Sign in</h1>
          <p className="text-slate-600 mt-1.5 text-sm">Sign in to browse open LearnLab research studies and access your courses.</p>
        </div>

        <GoogleSignIn destination={redirect} />
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label htmlFor="student-login-email" className="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <input
              id="student-login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label htmlFor="student-login-password" className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <input
              id="student-login-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="text-right">
            <Link href="/auth/forgot-password" className="text-xs font-medium text-blue-600 hover:underline">
              Forgot password?
            </Link>
          </div>
          {unverifiedNotice && (
            <div
              id="unverified-email-notice"
              role="alert"
              className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs sm:text-sm text-amber-950 space-y-2.5"
            >
              <p>
                <span className="font-semibold">Please verify your email address before signing in.</span>{' '}
                Check your inbox (and spam folder) for the verification link sent when you created your account.
              </p>
              <button
                id="resend-verification-btn"
                type="button"
                disabled={resending || resendCooldown > 0 || !email.trim()}
                onClick={() => void handleResendVerification()}
                className="rounded-lg border border-amber-300 bg-white hover:bg-amber-100/60 disabled:opacity-60 px-3 py-1.5 text-xs font-semibold text-amber-950 transition-colors"
              >
                {resending
                  ? 'Sending verification email…'
                  : resendCooldown > 0
                    ? `Resend available in ${resendCooldown}s`
                    : 'Resend verification email'}
              </button>
              {resendMessage && (
                <p id="resend-verification-status" role="status" className="text-xs text-emerald-800 font-medium">
                  {resendMessage}
                </p>
              )}
            </div>
          )}
          {error && <p role="alert" className="text-red-600 text-sm">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white rounded-lg py-2.5 text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        <p className="text-center text-sm text-slate-500 mt-6">
          No account?{' '}
          <Link href={`/student/signup?redirect=${encodeURIComponent(redirect)}`}
            className="text-blue-600 font-medium hover:underline">
            Create one
          </Link>
        </p>
      </div>
    </main>
  )
}
