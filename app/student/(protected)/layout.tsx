'use client'
import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { accountClient } from '@/lib/account-client'
import { LearnLabLogo } from '@/components/LearnLabLogo'

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [email, setEmail] = useState('')
  const [isResearcherPreview, setIsResearcherPreview] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    accountClient.auth.getUser().then(async ({ data }) => {
      if (!data.user) {
        router.push(`/student/login?redirect=${encodeURIComponent(pathname)}`)
      } else {
        setEmail(data.user.email || '')
        setIsResearcherPreview(data.user.user_metadata?.account_type === 'researcher')
        setReady(true)
      }
    })
  }, [router, pathname])

  async function handleSignOut() {
    await accountClient.auth.signOut()
    router.push('/student/login')
  }

  const [withinActiveAttempt, setWithinActiveAttempt] = useState(false)

  useEffect(() => {
    function onAttemptState(e: Event) {
      const custom = e as CustomEvent<{ active?: boolean }>
      setWithinActiveAttempt(Boolean(custom.detail?.active))
    }
    window.addEventListener('learnlab:active-attempt', onAttemptState)
    return () => window.removeEventListener('learnlab:active-attempt', onAttemptState)
  }, [])

  if (!ready) return <div className="min-h-screen bg-blue-50" />

  const isCourseView = pathname?.startsWith('/student/courses/')
  const lockHeaderNav = Boolean(isCourseView && withinActiveAttempt)

  return (
    <div className={`min-h-screen ${isCourseView ? 'bg-slate-50' : 'bg-blue-50'}`}>
      <header className={`bg-white border-b ${isCourseView ? 'border-slate-200' : 'border-blue-100'} px-6 py-3.5 sticky top-0 z-10`}>
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          {lockHeaderNav ? (
            <div className="flex items-center gap-3">
              <LearnLabLogo compact className="sm:hidden" />
              <LearnLabLogo className="hidden sm:block" />
            </div>
          ) : (
            <Link href="/student/portal" className="flex items-center gap-3">
              <LearnLabLogo compact className="sm:hidden" />
              <LearnLabLogo className="hidden sm:block" />
            </Link>
          )}
          <div className="flex items-center gap-4">
            {!lockHeaderNav && (
              <>
                {isResearcherPreview && (
                  <Link href="/dashboard"
                    className="text-sm font-semibold text-amber-800 hover:text-amber-950 transition-colors">
                    ← Dashboard
                  </Link>
                )}
                <Link href="/student/portal"
                  className={`text-sm font-medium transition-colors ${pathname === '/student/portal' ? 'text-blue-600' : 'text-slate-500 hover:text-slate-700'}`}>
                  My Courses
                </Link>
                <Link href="/student/account"
                  className={`text-sm font-medium transition-colors ${pathname === '/student/account' ? 'text-blue-600' : 'text-slate-500 hover:text-slate-700'}`}>
                  Account
                </Link>
              </>
            )}
            <span className="text-xs text-slate-400 hidden sm:block truncate max-w-[160px]">{email}</span>
            {!lockHeaderNav && (
              <button onClick={handleSignOut}
                className="text-sm text-slate-500 hover:text-red-500 transition-colors">
                Sign out
              </button>
            )}
          </div>
        </div>
      </header>
      {isResearcherPreview && (
        <div id="researcher-preview-banner" className="bg-amber-50 border-b border-amber-200 px-6 py-3">
          <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-amber-900">
            <p>
              <span className="font-semibold">Researcher preview mode:</span> Live consent and enrollment are disabled for researcher accounts so protocol seat counts and research datasets stay clean.
            </p>
            <Link href="/dashboard" className="font-semibold text-amber-950 underline hover:no-underline whitespace-nowrap">
              ← Back to Researcher Dashboard
            </Link>
          </div>
        </div>
      )}
      {children}
    </div>
  )
}
