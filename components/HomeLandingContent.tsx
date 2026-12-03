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
              targetId="how-it-works"
              className="hidden lg:inline-block text-sm font-medium text-slate-600 transition-colors hover:text-slate-950"
            >
              How it works
            </SectionJumpLink>
            <SectionJumpLink
              targetId="course-mailing-list-section"
              className="hidden lg:inline-block text-sm font-medium text-slate-600 transition-colors hover:text-slate-950"
            >
              Course alerts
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
        <section className="border-b border-slate-200 bg-[#faf9f7] px-5 py-12 sm:px-8 sm:py-16 lg:py-20">
          <div className="mx-auto w-full max-w-6xl">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
              <div className="lg:col-span-7">
                <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.08em] text-blue-700">
                  LearnLab Research Experimentation
                </p>
                <h1 className="mt-3 text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold tracking-tight leading-[1.15] text-slate-950">
                  Short online courses that advance learning science
                </h1>
                <p className="mt-4 max-w-[60ch] text-base sm:text-lg leading-7 sm:leading-8 text-slate-700">
                  Study selected topics adapted from four Carnegie Mellon Master’s in Learning Engineering courses and Learnvia Calculus I and II. Each study compares instructional approaches—such as guided practice, worked examples, or targeted feedback—to measure what helps adults build and transfer complex skills.
                </p>

                <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                  <Link
                    id="home-create-account-cta"
                    href="/student/signup"
                    className="inline-flex min-h-11 items-center justify-center rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
                  >
                    Create account
                  </Link>
                  <Link
                    id="home-student-signin-cta"
                    href="/student/login"
                    className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 transition-colors hover:border-slate-400 hover:bg-slate-50"
                  >
                    Sign in
                  </Link>
                  <SectionJumpLink
                    targetId="course-mailing-list-section"
                    className="inline-flex lg:hidden min-h-9 items-center justify-center sm:justify-start sm:px-2 text-sm font-medium text-slate-600 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-blue-700"
                  >
                    Get course alerts
                  </SectionJumpLink>
                </div>

                {!researchOpen && (
                  <p className="mt-5 max-w-[60ch] rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700">
                    Account registration is open. Studies are not currently accepting participants.
                  </p>
                )}

                <p className="mt-7 max-w-[60ch] border-t border-slate-200/90 pt-5 text-xs leading-5 text-slate-600">
                  Open to adults age 18 and older who can understand English study instructions. Participation is voluntary, unpaid, and carries no CMU academic credit. No direct benefit is guaranteed.
                </p>
              </div>

              <aside
                aria-label="Study snapshot"
                className="lg:col-span-5 rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-7 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
              >
                <p className="border-b border-slate-100 pb-3.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                  Study snapshot
                </p>

                <dl className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-1 lg:gap-4">
                  <div>
                    <dt className="text-xs font-semibold text-slate-900">Source curriculum</dt>
                    <dd className="mt-1 text-xs leading-5 text-slate-600">
                      05-823 E-Learning Design Principles, 05-738 Evidence-Based Educational Design, 05-840 Tools for Online Learning, 05-660 Interaction Design Fundamentals, and Learnvia Calculus I &amp; II.
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs font-semibold text-slate-900">Time &amp; material access</dt>
                    <dd className="mt-1 text-xs leading-5 text-slate-600">
                      1–3 self-paced sessions (30, 60, 90, or 120 minutes total active time); materials remain open for 3 weeks to 3 months after enrollment.
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs font-semibold text-slate-900">Delivery platform</dt>
                    <dd className="mt-1 text-xs leading-5 text-slate-600">
                      Completed in your browser on LearnLab or, when specified by a study, via a separate account on CMU’s Open Learning Initiative (OLI).
                    </dd>
                  </div>

                  <div className="border-t border-slate-100 pt-4 sm:border-t-0 sm:pt-0 lg:border-t lg:pt-4">
                    <dt className="text-xs font-semibold text-slate-900">
                      Earn a free Course Completion Certificate
                    </dt>
                    <dd className="mt-1 text-xs leading-5 text-slate-600">
                      Score <strong className="font-semibold text-slate-800">80% or higher</strong> on the post-test (including a retake when offered) and submit the post-study survey to unlock a verifiable CMU LearnLab certificate.
                    </dd>
                  </div>
                </dl>
              </aside>
            </div>
          </div>
        </section>

        <section
          id="how-it-works"
          aria-labelledby="how-it-works-heading"
          className="bg-white px-5 py-14 sm:px-8 sm:py-20"
        >
          <div className="mx-auto w-full max-w-6xl">
            <div className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                Step-by-step
              </p>
              <h2
                id="how-it-works-heading"
                className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-950"
              >
                How participation works
              </h2>
            </div>

            <ol className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 sm:gap-5">
              <WorkflowStep number="01" title="Create an account">
                Register with your full name, email address, and password to browse open studies. Account registration does not enroll you in research.
              </WorkflowStep>
              <WorkflowStep number="02" title="Review & consent">
                Inspect a study’s specific topic, session schedule, and CMU informed consent form before deciding whether to take part.
              </WorkflowStep>
              <WorkflowStep number="03" title="Screen & complete lessons">
                Answer any post-consent eligibility questions. Eligible participants complete the assigned lessons and assessments and may withdraw at any time.
              </WorkflowStep>
              <WorkflowStep number="04" title="Finish & access certificate">
                Submit the post-study survey to conclude participation. Qualifying learners can view, download, and share their certificate from their account.
              </WorkflowStep>
            </ol>

            <div className="mt-10 rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 lg:p-10">
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
                <div className="lg:col-span-7">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                    Research integrity &amp; privacy
                  </p>
                  <h3 className="mt-2 text-lg sm:text-xl font-semibold tracking-tight text-slate-950">
                    Shared learning objectives and de-identified research data
                  </h3>
                  <p className="mt-3 max-w-[62ch] text-sm sm:text-[15px] leading-6 sm:leading-7 text-slate-600">
                    Every instructional version within a study teaches the same core concepts and target skills. Direct identifiers (your name and email address) are stored on CMU-managed systems and removed before de-identified learning records are analyzed or archived under Carnegie Mellon Institutional Review Board oversight (STUDY2026_00000371).
                  </p>
                </div>

                <figure className="lg:col-span-5 rounded-xl border border-slate-100 bg-[#faf9f7]/60 p-4">
                  <Image
                    src={withBasePath('/brand/learning-engineering-course.png')}
                    alt="Carnegie Mellon LearnLab learning engineering cycle linking theories of learning, model design, model of expertise, practice, instructional design, data, and discovery"
                    width={960}
                    height={514}
                    className="h-auto w-full object-contain"
                  />
                  <figcaption className="mt-2 text-center text-[11px] leading-4 text-slate-500">
                    CMU LearnLab’s learning engineering cycle
                  </figcaption>
                </figure>
              </div>
            </div>
          </div>
        </section>

        <CourseMailingListSignup />
      </main>

      <footer className="border-t border-slate-200 bg-white px-5 py-8 sm:px-8">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between text-xs text-slate-500">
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
    <li className="flex flex-col rounded-xl border border-slate-200/90 bg-[#faf9f7]/70 p-5">
      <p className="text-xs font-semibold tabular-nums tracking-wider text-blue-700">
        Step {number}
      </p>
      <h3 className="mt-2 text-base font-semibold tracking-tight text-slate-950">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-600">{children}</p>
    </li>
  )
}
