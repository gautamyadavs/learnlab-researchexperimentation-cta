'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

type ConfirmationState = 'checking' | 'confirmed' | 'error'

export default function ConfirmAccountPage() {
  const [state, setState] = useState<ConfirmationState>('checking')
  const [message, setMessage] = useState('Confirming your email...')
  const [destination, setDestination] = useState('/student/login')

  useEffect(() => {
    let active = true

    async function finishConfirmation() {
      const params = new URLSearchParams(window.location.search)
      const verificationError = params.get('error')
      if (!active) return
      if (verificationError) {
        setState('error')
        setMessage('This confirmation link is invalid or has expired. Sign in to request another verification email.')
        return
      }
      const isResearcher = params.get('role') === 'researcher'
      setDestination(isResearcher ? '/auth/login' : '/student/login')
      setState('confirmed')
      setMessage(isResearcher
        ? 'Your email is confirmed. Researcher access will remain pending until an administrator approves it.'
        : 'Your email is confirmed. You can now browse available course studies.')
    }

    void finishConfirmation()
    return () => { active = false }
  }, [])

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-16">
      <div className="mx-auto w-full max-w-md border border-slate-200 bg-white p-8 shadow-sm rounded-lg">
        <p className="text-xs font-semibold uppercase text-blue-600">LearnLab Studies</p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Email confirmation</h1>
        <p className={`mt-4 text-sm ${state === 'error' ? 'text-red-700' : 'text-slate-600'}`}>{message}</p>
        {state === 'confirmed' && (
          <Link href={destination} className="mt-6 inline-flex rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700">
            Continue
          </Link>
        )}
        {state === 'error' && (
          <div className="mt-6 flex gap-4 text-sm">
            <Link href="/student/signup" className="font-medium text-blue-600 hover:underline">Student signup</Link>
            <Link href="/auth/signup" className="font-medium text-blue-600 hover:underline">Researcher signup</Link>
          </div>
        )}
      </div>
    </main>
  )
}
