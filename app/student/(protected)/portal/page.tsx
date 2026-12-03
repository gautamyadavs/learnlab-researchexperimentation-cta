'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { accountClient } from '@/lib/account-client'
import { CatalogStudy } from '@/lib/types'
import { withBasePath } from '@/lib/base-path'
import { catalogBadgeLabel } from '@/lib/learner-study-copy'
import { CourseCertificateCard } from '@/components/CourseCertificateCard'
import type { CourseCertificateView } from '@/lib/certificate-template'

interface Enrollment {
  participantId: string
  studyId: string
  studyTitle: string
  studyDescription: string
  studyStatus: string
  courseDomain: string
  incentiveSummary: string
  completedCourse: boolean
  completedPreSurvey: boolean
  completedPostSurvey: boolean
  consentGiven: boolean
  withdrawn?: boolean
  accessExpiresAt: string | null
  accessExpired: boolean
  enrolledAt: string
}

function nextStep(course: Enrollment) {
  if (course.accessExpired) return 'View study record'
  if (course.withdrawn) return 'Revisit materials'
  if (!course.consentGiven) return 'Review consent'
  if (!course.completedPreSurvey) return 'Continue'
  if (!course.completedCourse) return 'Open course'
  if (!course.completedPostSurvey) return 'Finish survey'
  return 'Completed'
}

export default function StudentPortalPage() {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([])
  const [available, setAvailable] = useState<CatalogStudy[]>([])
  const [certificates, setCertificates] = useState<CourseCertificateView[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    const { data: { session } } = await accountClient.auth.getSession()
    if (!session) return

    const [studentRes, catalogRes, certRes] = await Promise.all([
      fetch(withBasePath('/api/student'), { headers: {  } }),
      fetch(withBasePath('/api/catalog'), { headers: {  } }),
      fetch(withBasePath('/api/certificates'), { cache: 'no-store' }),
    ])

    if (studentRes.ok) {
      const data = await studentRes.json() as { courses: Enrollment[] }
      setEnrollments(data.courses)
    }
    if (catalogRes.ok) {
      const data = await catalogRes.json() as { courses: CatalogStudy[] }
      setAvailable(data.courses.filter(course => !course.is_enrolled && !course.is_disqualified))
    }
    if (certRes.ok) {
      const data = await certRes.json() as { certificates?: CourseCertificateView[] }
      setCertificates(data.certificates ?? [])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    const id = window.setTimeout(() => { void load() }, 0)
    return () => window.clearTimeout(id)
  }, [load])

  const inProgress = useMemo(
    () => enrollments.filter(course => !(course.completedCourse && course.completedPreSurvey && course.completedPostSurvey)),
    [enrollments]
  )
  const completed = useMemo(
    () => enrollments.filter(course => course.completedCourse && course.completedPreSurvey && course.completedPostSurvey),
    [enrollments]
  )
  const certifiedStudyIds = useMemo(
    () => new Set(certificates.map(c => c.studyId)),
    [certificates]
  )

  if (loading) {
    return <div className="max-w-4xl mx-auto px-6 py-20 text-center text-slate-400">Loading...</div>
  }

  return (
    <main className="max-w-4xl mx-auto px-6 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My learning portal</h1>
          <p className="text-slate-500 text-sm mt-1">
            Track your study participation and time-limited learning-material access. Participation is voluntary and uncompensated; no direct benefit is guaranteed.
          </p>
        </div>
        <Link
          href="/courses"
          className="bg-blue-600 text-white rounded-xl px-4 py-2 text-sm font-medium hover:bg-blue-700 text-center"
        >
          Browse catalog
        </Link>
      </div>

      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
        <SummaryTile label="Available" value={available.length} />
        <SummaryTile label="In progress" value={inProgress.length} />
        <SummaryTile label="Completed" value={completed.length} />
        <SummaryTile label="Certificates" value={certificates.length} />
      </section>

      {certificates.length > 0 && (
        <CourseSection title="Earned certificates">
          {certificates.map(cert => (
            <CourseCertificateCard
              key={cert.certificateCode}
              certificate={cert}
              defaultExpanded={false}
            />
          ))}
        </CourseSection>
      )}

      {inProgress.length > 0 && (
        <CourseSection title="In progress">
          {inProgress.map(course => (
            <EnrollmentCard
              key={course.participantId}
              course={course}
              hasCertificate={certifiedStudyIds.has(course.studyId)}
            />
          ))}
        </CourseSection>
      )}

      {available.length > 0 && (
        <CourseSection title="Available courses">
          {available.slice(0, 4).map(course => (
            <CatalogCard key={course.id} course={course} />
          ))}
          <Link href="/courses" className="block text-center text-sm text-blue-600 font-medium hover:text-blue-700 py-2">
            View full catalog
          </Link>
        </CourseSection>
      )}

      {completed.length > 0 && (
        <CourseSection title="Completed">
          {completed.map(course => (
            <EnrollmentCard
              key={course.participantId}
              course={course}
              hasCertificate={certifiedStudyIds.has(course.studyId)}
            />
          ))}
        </CourseSection>
      )}

      {available.length === 0 && inProgress.length === 0 && completed.length === 0 && (
        <div className="text-center py-20 bg-white border border-blue-100 rounded-2xl">
          <p className="font-medium text-slate-700">No courses available yet</p>
          <p className="text-sm text-slate-400 mt-1">Check back soon for newly available course studies.</p>
        </div>
      )}
    </main>
  )
}

function SummaryTile({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-white border border-blue-100 rounded-xl p-4">
      <p className="text-2xl font-bold text-slate-900">{value}</p>
      <p className="text-xs text-slate-500">{label}</p>
    </div>
  )
}

function CourseSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-9">
      <h2 className="text-lg font-semibold text-slate-800 mb-4">{title}</h2>
      <div className="space-y-3">{children}</div>
    </section>
  )
}

function EnrollmentCard({
  course,
  hasCertificate = false,
}: {
  course: Enrollment
  hasCertificate?: boolean
}) {
  const done = !course.withdrawn && course.completedCourse && course.completedPreSurvey && course.completedPostSurvey
  return (
    <div className="bg-white rounded-2xl border border-blue-100 shadow-sm p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <h3 className="font-semibold text-slate-900">{course.studyTitle}</h3>
          <span className="text-xs bg-blue-50 text-blue-700 rounded-full px-2 py-0.5">{course.courseDomain}</span>
          {course.withdrawn && (
            <span className="text-xs bg-slate-100 text-slate-600 rounded-full px-2 py-0.5 font-medium">
              Participation withdrawn
            </span>
          )}
          {done && <span className="text-xs bg-green-100 text-green-700 rounded-full px-2 py-0.5">Completed</span>}
          {hasCertificate && (
            <span className="text-xs bg-emerald-100 text-emerald-800 rounded-full px-2 py-0.5 font-medium">
              Certificate Earned
            </span>
          )}
        </div>
        {course.studyDescription && (
          <p className="text-sm text-slate-500 mt-0.5 line-clamp-1">{course.studyDescription}</p>
        )}
        <p className="text-xs text-slate-400 mt-1">
          Enrolled {new Date(course.enrolledAt).toLocaleDateString()} · {course.accessExpired ? 'Materials access ended' : course.accessExpiresAt ? `Materials available until ${new Date(course.accessExpiresAt).toLocaleDateString()}` : course.incentiveSummary}
        </p>
      </div>
      <Link
        href={`/student/courses/${course.studyId}`}
        className="self-start sm:self-center flex-shrink-0 bg-blue-600 text-white rounded-xl px-4 py-2 text-sm font-medium hover:bg-blue-700 transition-colors"
      >
        {nextStep(course)}
      </Link>
    </div>
  )
}

function CatalogCard({ course }: { course: CatalogStudy }) {
  return (
    <div className="bg-white rounded-2xl border border-blue-100 shadow-sm p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <h3 className="font-semibold text-slate-900">{course.title}</h3>
          <span className="text-xs bg-amber-100 text-amber-700 rounded-full px-2 py-0.5">{catalogBadgeLabel(course.badge)}</span>
        </div>
        {course.description && (
          <p className="text-sm text-slate-500 mt-0.5 line-clamp-1">{course.description}</p>
        )}
        <p className="text-xs text-slate-400 mt-1">{course.incentive_summary}</p>
      </div>
      <Link
        href={`/student/courses/${course.id}`}
        className="self-start sm:self-center flex-shrink-0 bg-blue-600 text-white rounded-xl px-4 py-2 text-sm font-medium hover:bg-blue-700 transition-colors"
      >
        View study
      </Link>
    </div>
  )
}
