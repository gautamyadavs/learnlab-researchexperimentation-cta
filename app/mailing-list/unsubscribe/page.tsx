import type { Metadata } from 'next'
import Link from 'next/link'
import { LearnLabLogo } from '@/components/LearnLabLogo'
import { CourseMailingListUnsubscribeCard } from '@/components/CourseMailingListUnsubscribeCard'
import { verifyUnsubscribeTokenExists } from '@/lib/mailing-list'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Unsubscribe | LearnLab Research Experimentation',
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
    <div className="min-h-screen bg-[#faf9f7] text-slate-950">
      <header className="border-b border-slate-200/90 bg-white">
        <div className="mx-auto flex h-16 sm:h-[72px] w-full max-w-5xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link href="/" aria-label="LearnLab Research Experimentation home">
            <LearnLabLogo priority className="h-7 sm:h-8 w-auto" />
          </Link>
          <Link
            href="/"
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            LearnLab home
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-5 py-12 sm:px-8">
        <CourseMailingListUnsubscribeCard token={token} tokenValid={tokenValid} />
      </main>
    </div>
  )
}
