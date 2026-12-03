'use client'
import { Suspense } from 'react'
import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { accountClient } from '@/lib/account-client'
import { LearnLabLogo } from '@/components/LearnLabLogo'
import { GoogleSignIn } from '@/components/student/GoogleSignIn'

export default function StudentLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#faf9f7]" />}>
      <StudentLoginForm />
    </Suspense>
  )
}

function StudentLoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const requestedRedirect = searchParams.get('redirect') ?? ''
  const redirect = /^\/(?![\/\\])/.test(requestedRedirect) ? requestedRedirect : '/student/portal'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(searchParams.has('googleError')?'Google sign-in was not completed. Try again or use email and password.':'')
  const [loading, setLoading] = useState(false)

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const { error } = await accountClient.auth.signInWithPassword({ email, password })
    if (error) {
      setError(error.message ?? 'Please try again.')
      setLoading(false)
    } else {
      router.push(redirect)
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
          {error && <p className="text-red-600 text-sm">{error}</p>}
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
