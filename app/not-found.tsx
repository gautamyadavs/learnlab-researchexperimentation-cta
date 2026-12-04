import Link from 'next/link'
import { LearnLabLogo } from '@/components/LearnLabLogo'

export default function NotFoundPage() {
  return (
    <main className="min-h-screen bg-[#faf9f7] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200/90 bg-white p-8 shadow-[0_1px_3px_rgba(15,23,42,0.04)] text-center">
        <div className="flex justify-center mb-6">
          <Link href="/" className="inline-block">
            <LearnLabLogo />
          </Link>
        </div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#990000] mb-2">
          404 · Page Not Found
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-950">
          We couldn’t find that LearnLab page
        </h1>
        <p className="text-sm text-slate-600 mt-2 leading-relaxed">
          The link may have expired, moved, or been entered with an incomplete address. Your active
          study progress and earned certificates remain safely saved.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-xl bg-slate-900 hover:bg-slate-800 px-5 py-2.5 text-sm font-medium text-white transition-colors"
          >
            LearnLab home
          </Link>
          <Link
            href="/student/portal"
            className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors"
          >
            Learner portal
          </Link>
        </div>
      </div>
    </main>
  )
}
