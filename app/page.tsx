import Link from 'next/link'
import { LearnLabLogo } from '@/components/LearnLabLogo'
import { CourseMailingListSignup } from '@/components/CourseMailingListSignup'
import { connection } from 'next/server'
import { researchCollectionEnabled } from '@/lib/deployment'

export default async function Home() {
  await connection()
  return (
    <div className="min-h-screen bg-white text-slate-950">
      <header className="h-[72px] border-b border-slate-200 bg-white px-5 sm:px-8">
        <div className="mx-auto flex h-full w-full max-w-6xl items-center">
          <Link href="/" aria-label="LearnLab Studies home">
            <LearnLabLogo priority />
          </Link>
        </div>
      </header>

      <main>
        <section className="flex min-h-[520px] items-center border-b border-slate-200 bg-slate-50">
          <div className="mx-auto w-full max-w-6xl px-6 py-10 sm:px-8 sm:py-14">
            <div className="max-w-2xl">
              <p className="mb-4 text-xs font-bold uppercase text-blue-700">Learn through research participation</p>
              <h1 className="max-w-xl text-4xl font-bold leading-tight text-slate-950 sm:text-5xl">
                Participate in digital learning research
              </h1>
              <p className="mt-5 max-w-xl text-lg leading-8 text-slate-700">
                Take part in Carnegie Mellon University studies comparing digital learning experiences. Studies use selected topics from four CMU learning engineering courses and Learnvia Calculus I and II.
              </p>
              <div className="mt-5 max-w-xl rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-sm leading-6 text-emerald-950">
                <strong className="font-semibold">Earn a free Course Completion Certificate:</strong>{' '}
                Complete an enrolled course module with a post-course Quiz score of{' '}
                <strong className="font-semibold">80% or higher</strong> and finish the Post-Course Survey to receive a free, downloadable CMU LearnLab Course Completion Certificate.
              </div>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/student/signup"
                  className="inline-flex min-h-11 items-center justify-center rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  Create student account
                </Link>
                <Link
                  href="/student/login"
                  className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-400 bg-white/90 px-6 py-3 text-sm font-semibold text-slate-800 hover:border-blue-600 hover:text-blue-700"
                >
                  Student sign in
                </Link>
              </div>
              {!researchCollectionEnabled() && <p className="mt-5 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-slate-700">Account registration is open. Studies are not currently accepting participants.</p>}
              <p className="mt-5 max-w-xl text-xs leading-5 text-slate-600">
                For adults age 18 and older. Participation is voluntary and unpaid. No direct benefit is guaranteed. Learning materials are available for the period shown before consent, up to three months.
              </p>
            </div>
          </div>
        </section>

        <section className="bg-white px-6 py-16 sm:px-8">
          <div className="mx-auto max-w-6xl">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase text-blue-700">How it works</p>
              <h2 className="mt-2 text-2xl font-bold text-slate-950">Explore how people learn online</h2>
            </div>
            <ol className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
              <Step number="1" title="Create a free LearnLab account">
                Creating an account is free, lets you browse available studies, and does not enroll you in research. Each study asks for separate consent before screening or research activities.
              </Step>
              <Step number="2" title="Choose an available study">
                Review the topic, expected time, participation requirements, and learning materials before deciding whether to take part.
              </Step>
              <Step number="3" title="Review, consent, and learn">
                Read the informed consent before answering pre-study questions. Eligible learners complete interactive CMU LearnLab course modules directly in their browser (or via a linked OLI course when specified).
              </Step>
              <Step number="4" title="Earn a free certificate">
                Score 80% or higher on the post-course Quiz and complete the Post-Course Survey to unlock a free, printable Course Completion Certificate saved to your LearnLab account.
              </Step>
            </ol>
          </div>
        </section>

        <CourseMailingListSignup />
      </main>

      <footer className="bg-white px-6 py-7 text-center text-xs text-slate-500">
        <p>LearnLab is a research and learning initiative of Carnegie Mellon University.</p>
        <Link
          href="/auth/login"
          className="mt-3 inline-block text-slate-500 underline decoration-slate-300 underline-offset-4 hover:text-blue-700"
        >
          Researcher access
        </Link>
      </footer>
    </div>
  )
}

function Step({ number, title, children }: { number: string; title: string; children: React.ReactNode }) {
  return (
    <li className="border-t-2 border-blue-600 pt-5">
      <p className="text-xs font-bold text-blue-700">Step {number}</p>
      <h3 className="mt-2 text-lg font-semibold text-slate-950">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-600">{children}</p>
    </li>
  )
}
