'use client'
import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { accountClient } from '@/lib/account-client'
import { ResearcherApprovalStatus } from '@/lib/types'
import { withBasePath } from '@/lib/base-path'
import { LearnLabLogo } from '@/components/LearnLabLogo'

type ResearcherStatusResponse = {
  status: ResearcherApprovalStatus
  isApproved: boolean
  isAdmin: boolean
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [email, setEmail] = useState('')
  const [access, setAccess] = useState<ResearcherStatusResponse | null>(null)

  useEffect(() => {
    accountClient.auth.getUser().then(async ({ data }) => {
      if (!data.user) {
        router.push('/auth/login')
      } else {
        setEmail(data.user.email || '')
        const { data: { session } } = await accountClient.auth.getSession()
        if (!session) return
        const res = await fetch(withBasePath('/api/researcher-status'), {
          headers: {  },
        })
        if (res.ok) setAccess(await res.json() as ResearcherStatusResponse)
      }
    })
  }, [router])

  async function handleSignOut() {
    await accountClient.auth.signOut()
    router.push('/auth/login')
  }

  if (!access) {
    return <div className="min-h-screen bg-slate-50" />
  }

  if (!access.isApproved) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white border border-slate-200 rounded-lg max-w-lg w-full p-8 shadow-sm">
          <p className="text-xs font-semibold text-blue-600 uppercase mb-2">LearnLab researcher access</p>
          <h1 className="text-2xl font-bold text-slate-900">
            {access.status === 'suspended' ? 'Access suspended' : 'Approval pending'}
          </h1>
          <p className="text-sm text-slate-600 mt-3 leading-6">
            {access.status === 'suspended'
              ? 'Your researcher access is currently suspended. Contact the LearnLab administrator for help.'
              : 'Your email is confirmed. A LearnLab administrator must approve your researcher account before you can create or manage studies.'}
          </p>
          <p className="text-sm text-slate-600 mt-3 leading-6">
            Only verified CMU researchers with approved study access may conduct studies. For questions, email{' '}
            <a className="font-medium text-blue-700 hover:underline" href="mailto:learnlab-help@lists.andrew.cmu.edu">
              learnlab-help@lists.andrew.cmu.edu
            </a>.
          </p>
          <p className="text-xs text-slate-400 mt-5">Signed in as {email}</p>
          <div className="flex items-center gap-3 mt-6">
            {access.isAdmin && (
              <Link href="/admin/researchers" className="bg-blue-600 text-white rounded-lg px-4 py-2 text-sm font-medium">
                Review researchers
              </Link>
            )}
            <button onClick={handleSignOut} className="border border-slate-300 rounded-lg px-4 py-2 text-sm text-slate-700">
              Sign out
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <aside className="w-56 bg-white border-r border-slate-200 flex flex-col fixed h-full">
        <div className="p-5 border-b border-slate-100">
          <LearnLabLogo />
        </div>

        <nav className="p-3 flex-1">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide px-3 mb-2">Research</p>
          <NavLink href="/dashboard" label="Studies" icon="📋" active={pathname === '/dashboard'} />
          <NavLink href="/courses" label="Student Portal ↗" icon="🎓" active={false} />
          {access.isAdmin && (
            <NavLink href="/admin/researchers" label="Researcher access" icon="A" active={false} />
          )}
        </nav>

        <div className="p-4 border-t border-slate-100">
          <p className="text-xs text-slate-400 truncate mb-2">{email}</p>
          <button onClick={handleSignOut}
            className="text-xs text-slate-500 hover:text-red-500 transition-colors">
            Sign out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 min-w-0 ml-56 p-4 sm:p-8">
        {children}
      </main>
    </div>
  )
}

function NavLink({ href, label, icon, active }: { href: string; label: string; icon: string; active: boolean }) {
  return (
    <Link href={href}
      className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm mb-0.5 transition-colors
        ${active ? 'bg-blue-50 text-blue-700 font-medium' : 'text-slate-600 hover:bg-slate-50'}`}>
      <span>{icon}</span>
      {label}
    </Link>
  )
}
