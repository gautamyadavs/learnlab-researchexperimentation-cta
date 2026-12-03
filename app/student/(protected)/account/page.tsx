'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { accountClient } from '@/lib/account-client'
import { withBasePath } from '@/lib/base-path'
import { CourseCertificateCard } from '@/components/CourseCertificateCard'
import type { CourseCertificateView } from '@/lib/certificate-template'

export default function StudentAccountPage() {
  const [accountName, setAccountName] = useState('')
  const [accountEmail, setAccountEmail] = useState('')
  const [certificates, setCertificates] = useState<CourseCertificateView[]>([])
  const [loading, setLoading] = useState(true)

  const loadAccountAndCertificates = useCallback(async () => {
    const {
      data: { session },
    } = await accountClient.auth.getSession()
    if (!session) {
      setLoading(false)
      return
    }
    const userObj = (
      session as {
        user?: { name?: string; email?: string; user_metadata?: { full_name?: string } }
      }
    ).user
    setAccountName(userObj?.user_metadata?.full_name || userObj?.name || '')
    setAccountEmail(userObj?.email ?? '')

    try {
      const res = await fetch(withBasePath('/api/certificates'), { cache: 'no-store' })
      if (res.ok) {
        const data = (await res.json()) as { certificates?: CourseCertificateView[] }
        setCertificates(data.certificates ?? [])
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadAccountAndCertificates()
    }, 0)
    return () => window.clearTimeout(id)
  }, [loadAccountAndCertificates])

  return (
    <main className="max-w-4xl mx-auto px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Your account</h1>
          <p className="text-slate-600 text-sm mt-1">
            Your account uses your name and email address. Pre-study and background questions are
            asked only after you review the study information and give informed consent. Birth date
            and education details are not requested.
          </p>
        </div>
        <Link
          href="/student/portal"
          className="rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 transition-colors"
        >
          Back to portal
        </Link>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3 shadow-2xs">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
          Account details
        </h2>
        {loading ? (
          <p className="text-sm text-slate-400">Loading account...</p>
        ) : (
          <dl className="grid sm:grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs font-medium text-slate-500">Name</dt>
              <dd className="font-semibold text-slate-900 mt-0.5">{accountName || 'Learner'}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Email address</dt>
              <dd className="font-mono text-xs sm:text-sm text-slate-800 mt-0.5">
                {accountEmail || 'Signed in'}
              </dd>
            </div>
          </dl>
        )}
      </section>

      <section id="student-account-certificates" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Earned Course Certificates</h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Permanent certificates earned across LearnLab courses (requires 80% or higher on the
              post-course Quiz and completing the Post-Course Survey). Certificates remain private
              to your signed-in account.
            </p>
          </div>
          <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
            {certificates.length} {certificates.length === 1 ? 'certificate' : 'certificates'}
          </span>
        </div>

        {loading ? (
          <p className="text-sm text-slate-400 py-4">Loading certificates...</p>
        ) : certificates.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
            No course certificates earned yet. Complete an enrolled course with a Quiz score of 80%
            or higher and submit the Post-Course Survey to unlock your downloadable certificate
            here.
          </div>
        ) : (
          <div className="space-y-4">
            {certificates.map(cert => (
              <CourseCertificateCard
                key={cert.certificateCode}
                certificate={cert}
                defaultExpanded
              />
            ))}
          </div>
        )}
      </section>
    </main>
  )
}
