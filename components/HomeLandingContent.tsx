'use client'

import React from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { LearnLabLogo } from '@/components/LearnLabLogo'
import { CourseMailingListSignup } from '@/components/CourseMailingListSignup'
import { withBasePath } from '@/lib/base-path'

export interface HomeLandingContentProps {
  researchOpen?: boolean
}

function SectionJumpLink({
  targetId,
  className,
  children,
}: {
  targetId: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <a
      href={`#${targetId}`}
      onClick={e => {
        const el = document.getElementById(targetId)
        if (el) {
          e.preventDefault()
          el.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
      }}
      className={className}
    >
      {children}
    </a>
  )
}

export function HomeLandingContent({ researchOpen = true }: HomeLandingContentProps) {
  return (
    <div className="min-h-screen bg-white text-slate-950">
      <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 sm:h-[72px] w-full max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link
            href="/"
            aria-label="LearnLab Research Experimentation home"
            className="flex min-w-0 items-center gap-3"
          >
            <LearnLabLogo priority className="h-7 sm:h-8 w-auto shrink-0" />
            <span aria-hidden="true" className="hidden md:block h-5 w-px shrink-0 bg-slate-200" />
            <span className="hidden md:block xl:hidden truncate text-xs font-medium tracking-tight text-slate-600">
              CMU · HCII
            </span>
            <span className="hidden xl:block truncate text-xs font-medium tracking-tight text-slate-600">
              Human-Computer Interaction Institute · Carnegie Mellon University
            </span>
          </Link>

          <nav aria-label="Primary" className="flex items-center gap-4 sm:gap-6">
            <SectionJumpLink
              targetId="course-mailing-list-section"
              className="hidden lg:inline-block text-sm font-medium text-slate-600 transition-colors hover:text-slate-950"
            >
              Mailing list
            </SectionJumpLink>
            <SectionJumpLink
              targetId="how-it-works"
              className="hidden lg:inline-block text-sm font-medium text-slate-600 transition-colors hover:text-slate-950"
            >
              How it works
            </SectionJumpLink>
            <Link
              href="/student/login"
              className="whitespace-nowrap text-xs sm:text-sm font-medium text-slate-700 transition-colors hover:text-blue-700"
            >
              Sign in
            </Link>
            <Link
              href="/student/signup"
              className="hidden sm:inline-flex min-h-9 whitespace-nowrap items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
            >
              Create account
            </Link>
          </nav>
        </div>
      </header>

      <main>
        {/* Priority 1: Hero — Core Purpose & Primary Account Actions */}
        <section className="border-b border-slate-200 bg-[#faf9f7] px-5 py-10 sm:px-8 sm:py-14 lg:py-16">
          <div className="mx-auto w-full max-w-6xl">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
              <div className="lg:col-span-7">
                <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.08em] text-blue-700">
                  LearnLab Research Experimentation
                </p>
                <h1 className="mt-2.5 text-3xl sm:text-4xl lg:text-[2.6rem] font-semibold tracking-tight leading-[1.15] text-slate-950">
                  Short online courses from Carnegie Mellon’s LearnLab
                </h1>
                <p className="mt-4 max-w-[60ch] text-base sm:text-lg leading-7 text-slate-700">
                  Take part in Carnegie Mellon University studies comparing digital learning experiences across learning engineering, interaction design, and calculus. Score <strong className="font-semibold text-slate-900">80% or higher</strong> on a course’s post-test and complete the post-study survey to earn a free Course Completion Certificate.
                </p>

                <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Link
                    id="home-create-account-cta"
                    href="/student/signup"
                    className="inline-flex min-h-11 items-center justify-center rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
                  >
                    Create account
                  </Link>
                  <Link
                    id="home-student-signin-cta"
                    href="/student/login"
                    className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-6 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:border-slate-400 hover:bg-slate-50"
                  >
                    Sign in
                  </Link>
                </div>

                {!researchOpen && (
                  <p className="mt-4 max-w-[60ch] rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700">
                    Account registration is open. Studies are not currently accepting participants.
                  </p>
                )}

                <p className="mt-5 max-w-[60ch] text-xs leading-5 text-slate-600">
                  For adults age 18 and older. Participation is voluntary, unpaid, and carries no academic credit. No direct benefit is guaranteed.
                </p>
              </div>

              <div className="hidden lg:block lg:col-span-5">
                <figure className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
                  <Image
                    src={withBasePath('/brand/learning-engineering-course.png')}
                    alt="Carnegie Mellon LearnLab learning engineering cycle linking theories of learning, model design, model of expertise, practice, instructional design, data, and discovery"
                    width={960}
                    height={514}
                    priority
                    className="h-auto w-full object-contain"
                  />
                  <figcaption className="mt-2.5 text-center text-[11px] leading-4 text-slate-500">
                    LearnLab’s learning engineering cycle at Carnegie Mellon University
                  </figcaption>
                </figure>
              </div>
            </div>
          </div>
        </section>

        {/* Priority 2: Mailing List — Directly Below Hero for Immediate Visibility */}
        <CourseMailingListSignup />

        {/* Priority 3: Concise 3-Step Overview */}
        <section
          id="how-it-works"
          aria-labelledby="how-it-works-heading"
          className="border-t border-slate-200 bg-[#faf9f7] px-5 py-12 sm:px-8 sm:py-16"
        >
          <div className="mx-auto w-full max-w-6xl">
            <div className="max-w-xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                How it works
              </p>
              <h2
                id="how-it-works-heading"
                className="mt-1.5 text-2xl sm:text-[1.65rem] font-semibold tracking-tight text-slate-950"
              >
                What to expect
              </h2>
            </div>

            <ol className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-3 sm:gap-5">
              <WorkflowStep number="01" title="Browse open courses">
                Create a LearnLab account to view available course topics and expected time commitments. Creating an account does not enroll you in research.
              </WorkflowStep>
              <WorkflowStep number="02" title="Review consent first">
                Each study presents its full details and informed consent form up front so you can decide whether to participate before answering any study questions.
              </WorkflowStep>
              <WorkflowStep number="03" title="Learn & earn a certificate">
                Complete the interactive lessons, post-test, and brief post-study survey. Qualifying learners can download and share their verifiable certificate anytime from their account.
              </WorkflowStep>
            </ol>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white px-5 py-7 sm:px-8">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-xs text-slate-500">
          <p>
            LearnLab · Human-Computer Interaction Institute · Carnegie Mellon University
          </p>
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link
              href="/account-privacy"
              className="text-slate-600 underline decoration-slate-300 underline-offset-4 hover:text-blue-700"
            >
              Account &amp; privacy
            </Link>
            <Link
              href="/auth/login"
              className="text-slate-600 underline decoration-slate-300 underline-offset-4 hover:text-blue-700"
            >
              Researcher access
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}

function WorkflowStep({
  number,
  title,
  children,
}: {
  number: string
  title: string
  children: React.ReactNode
}) {
  return (
    <li className="flex flex-col rounded-xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <p className="text-xs font-semibold tabular-nums tracking-wider text-blue-700">
        Step {number}
      </p>
      <h3 className="mt-2 text-base font-semibold tracking-tight text-slate-950">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-600">{children}</p>
    </li>
  )
}
