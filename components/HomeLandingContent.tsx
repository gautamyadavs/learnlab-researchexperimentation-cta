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
              CMU · Research Experimentation
            </span>
            <span className="hidden xl:block truncate text-xs font-medium tracking-tight text-slate-600">
              Carnegie Mellon University · Research Experimentation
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
              Course updates
            </SectionJumpLink>
            <Link
              href="/student/login"
              className="whitespace-nowrap text-xs sm:text-sm font-medium text-slate-700 transition-colors hover:text-blue-700"
            >
              Student sign in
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
                  Carnegie Mellon University · Human-Computer Interaction Institute
                </p>
                <h1 className="mt-3 text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold tracking-tight leading-[1.15] text-slate-950">
                  Learn from Carnegie Mellon courses while advancing learning science
                </h1>
                <p className="mt-4 max-w-[60ch] text-base sm:text-lg leading-7 sm:leading-8 text-slate-700">
                  LearnLab Research Experimentation invites adults (18+) to study selected topics from four CMU Master’s in Learning Engineering courses and Learnvia Calculus I and II. By comparing carefully designed versions of the same lesson, researchers investigate which instructional methods best support human understanding and skill transfer.
                </p>

                <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                  <Link
                    id="home-create-account-cta"
                    href="/student/signup"
                    className="inline-flex min-h-11 items-center justify-center rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
                  >
                    Create student account
                  </Link>
                  <Link
                    id="home-student-signin-cta"
                    href="/student/login"
                    className="inline-flex min-h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 transition-colors hover:border-slate-400 hover:bg-slate-50"
                  >
                    Student sign in
                  </Link>
                  <SectionJumpLink
                    targetId="course-mailing-list-section"
                    className="inline-flex min-h-9 items-center justify-center sm:justify-start sm:px-2 text-sm font-medium text-slate-600 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-blue-700"
                  >
                    Get notified of new courses
                  </SectionJumpLink>
                </div>

                {!researchOpen && (
                  <p className="mt-5 max-w-[60ch] rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700">
                    Account registration is open. Studies are not currently accepting participants.
                  </p>
                )}

                <p className="mt-7 max-w-[60ch] border-t border-slate-200/90 pt-5 text-xs leading-5 text-slate-600">
                  For adults age 18 and older. Creating a LearnLab account lets you browse open studies and does not enroll you in research. Participation in each study is voluntary and unpaid. No direct benefit is guaranteed. Learning materials are available for the period shown before consent, up to three months.
                </p>
              </div>

              <aside
                aria-label="Program overview"
                className="lg:col-span-5 rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-7 shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
              >
                <div className="border-b border-slate-100 pb-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                    Program at a glance
                  </p>
                  <h2 className="mt-1 text-base font-semibold text-slate-950">
                    Study structure &amp; completion credential
                  </h2>
                </div>

                <dl className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-1 lg:gap-4">
                  <div>
                    <dt className="text-xs font-semibold text-slate-900">Curriculum sources</dt>
                    <dd className="mt-1 text-xs leading-5 text-slate-600">
                      Selected modules from CMU M.S. in Learning Engineering (05-823, 05-738, 05-840, 05-660) and Learnvia Calculus I &amp; II.
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs font-semibold text-slate-900">Format &amp; time commitment</dt>
                    <dd className="mt-1 text-xs leading-5 text-slate-600">
                      1–3 self-paced online sessions (typically 30–120 minutes active time) completed in your browser on LearnLab or CMU’s OLI platform.
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs font-semibold text-slate-900">Separate informed consent</dt>
                    <dd className="mt-1 text-xs leading-5 text-slate-600">
                      Reviewed individually per study before any eligibility screening or research data collection. You may withdraw at any time.
                    </dd>
                  </div>

                  <div className="sm:border-t-0 border-t border-slate-100 pt-4 sm:pt-0 lg:border-t lg:pt-4">
                    <dt className="text-xs font-semibold text-slate-900">
                      Earn a free Course Completion Certificate
                    </dt>
                    <dd className="mt-1 text-xs leading-5 text-slate-600">
                      Score <strong className="font-semibold text-slate-800">80% or higher</strong> on the post-course assessment and submit the post-study survey to receive a verifiable CMU LearnLab certificate.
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
                How participation works
              </p>
              <h2
                id="how-it-works-heading"
                className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-950"
              >
                What to expect before and during a study
              </h2>
              <p className="mt-2.5 text-sm sm:text-base leading-6 sm:leading-7 text-slate-600">
                Account registration is separate from study enrollment so you can inspect the topic, expected duration, and informed consent terms before deciding whether to participate.
              </p>
            </div>

            <ol className="mt-9 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 sm:gap-5">
              <WorkflowStep number="01" title="Create a LearnLab account">
                Register once with your email address to browse available studies. Creating an account does not enroll you in research or collect demographic profiles.
              </WorkflowStep>
              <WorkflowStep number="02" title="Review study details">
                Inspect each open study’s learning topic, expected active time, session schedule, and material access window before making a decision.
              </WorkflowStep>
              <WorkflowStep number="03" title="Consent & complete lessons">
                Read the CMU informed consent form before any pre-study questions. Eligible participants complete interactive modules, practice activities, and assessments.
              </WorkflowStep>
              <WorkflowStep number="04" title="Complete survey & verify">
                Submit the post-study survey to finish the study. Participants who score 80% or higher on the post-course assessment unlock a verifiable CMU LearnLab certificate.
              </WorkflowStep>
            </ol>

            <div className="mt-12 rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-8 lg:p-10">
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
                <div className="lg:col-span-7">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                    Why we compare instructional designs
                  </p>
                  <h3 className="mt-2 text-lg sm:text-xl font-semibold tracking-tight text-slate-950">
                    Evidence-based learning engineering at Carnegie Mellon
                  </h3>
                  <p className="mt-3 max-w-[62ch] text-sm sm:text-[15px] leading-6 sm:leading-7 text-slate-600">
                    LearnLab studies compare two or more instructional versions of the same academic topic—such as guided active practice, worked examples, or targeted feedback—to understand what helps adult learners build durable mental models and transfer skills to new tasks.
                  </p>
                  <p className="mt-3 max-w-[62ch] text-xs sm:text-sm leading-6 text-slate-600">
                    Every study condition teaches the same core learning objectives, and research analyses use de-identified learning records under Carnegie Mellon University Institutional Review Board oversight.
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
                  <figcaption className="mt-2.5 text-center text-[11px] leading-4 text-slate-500">
                    The CMU LearnLab learning engineering cycle connecting cognitive theory, instructional design, and learner evidence.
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
              href="/student/login"
              className="text-slate-600 underline decoration-slate-300 underline-offset-4 hover:text-blue-700"
            >
              Student sign in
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
