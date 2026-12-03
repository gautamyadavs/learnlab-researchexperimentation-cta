import type { Metadata } from 'next'
import Link from 'next/link'
import { LearnLabLogo } from '@/components/LearnLabLogo'
import { CourseMailingListUnsubscribeCard } from '@/components/CourseMailingListUnsubscribeCard'
import { verifyUnsubscribeTokenExists } from '@/lib/mailing-list'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Unsubscribe | CMU LearnLab',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
}

export default async function MailingListUnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>
}) {
  const resolved = await searchParams
  const rawToken = Array.isArray(resolved.token) ? resolved.token[0] : resolved.token
  const token = typeof rawToken === 'string' ? rawToken.trim() : ''
  const tokenValid = token ? await verifyUnsubscribeTokenExists(token) : false

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="h-[72px] border-b border-slate-200 bg-white px-5 sm:px-8">
        <div className="mx-auto flex h-full w-full max-w-4xl items-center justify-between gap-4">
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

      <main className="mx-auto max-w-2xl px-6 py-12">
        <CourseMailingListUnsubscribeCard token={token} tokenValid={tokenValid} />
      </main>
    </div>
  )
}
