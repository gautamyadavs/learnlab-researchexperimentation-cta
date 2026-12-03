import type { Metadata } from 'next'
import Link from 'next/link'
import { LearnLabLogo } from '@/components/LearnLabLogo'
import { CourseCertificateCard } from '@/components/CourseCertificateCard'
import { verifyCertificateByPublicToken } from '@/lib/certificates'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Verify Certificate | CMU LearnLab',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
}

export default async function VerifyCertificatePage({
  searchParams,
}: {
  searchParams: Promise<{ certificate_id?: string | string[] }>
}) {
  const resolved = await searchParams
  const rawParam = Array.isArray(resolved.certificate_id)
    ? resolved.certificate_id[0]
    : resolved.certificate_id
  const token = typeof rawParam === 'string' ? rawParam.trim() : ''
  const certificate = token ? await verifyCertificateByPublicToken(token) : null

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="h-[72px] border-b border-slate-200 bg-white px-5 sm:px-8">
        <div className="mx-auto flex h-full w-full max-w-5xl items-center justify-between gap-4">
          <Link href="/" aria-label="LearnLab Studies home">
            <LearnLabLogo priority />
          </Link>
          <Link
            href="/"
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            LearnLab Research Home
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-10">
        {certificate ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-950">
              <strong className="font-semibold">Verified Carnegie Mellon University LearnLab Certificate:</strong>{' '}
              Authentic completion record for <strong>{certificate.recipientName}</strong> (Certificate ID:{' '}
              <span className="font-mono text-xs">{certificate.certificateCode}</span>).
            </div>
            <CourseCertificateCard certificate={certificate} defaultExpanded hideShareControls />
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-2xs space-y-3">
            <h1 className="text-xl font-bold text-slate-950">
              Certificate Verification Link Not Found
            </h1>
            <p className="text-sm leading-6 text-slate-600">
              This verification link is missing, incomplete, or no longer active. LearnLab Research
              Experimentation certificates can only be verified using the complete signed{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">certificate_id</code> URL
              shared directly by the certificate recipient.
            </p>
            <div className="pt-2">
              <Link
                href="/student/login"
                className="inline-flex items-center rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                Learner Sign In
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
