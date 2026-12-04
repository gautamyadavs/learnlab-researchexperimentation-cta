'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { accountClient } from '@/lib/account-client'
import { CatalogBadge, CatalogStudy } from '@/lib/types'
import { withBasePath } from '@/lib/base-path'
import { LearnLabLogo } from '@/components/LearnLabLogo'
import { catalogBadgeLabel } from '@/lib/learner-study-copy'

const BADGE_STYLES: Record<CatalogBadge, string> = {
  Eligible: 'bg-emerald-100 text-emerald-700',
  'Needs screener': 'bg-amber-100 text-amber-700',
  Full: 'bg-slate-100 text-slate-500',
  'Opens soon': 'bg-indigo-100 text-indigo-700',
  Closed: 'bg-slate-100 text-slate-500',
}

export default function CoursesPage() {
  const router = useRouter()
  const [courses, setCourses] = useState<CatalogStudy[]>([])
  const [loading, setLoading] = useState(true)
  const [isResearcherPreview, setIsResearcherPreview] = useState(false)
  const [query, setQuery] = useState('')
  const [domain, setDomain] = useState('all')
  const [badge, setBadge] = useState<'all' | CatalogBadge>('all')

  const loadCatalog = useCallback(async () => {
    const { data: { session } } = await accountClient.auth.getSession()
    if (!session) {
      router.replace(`/student/login?redirect=${encodeURIComponent('/courses')}`)
      return
    }
    setIsResearcherPreview(session.user?.user_metadata?.account_type === 'researcher')

    const res = await fetch(withBasePath('/api/catalog'), {
      headers: {  },
    })
    if (!res.ok) {
      setLoading(false)
      return
    }
    const data = await res.json() as { courses: CatalogStudy[] }
    setCourses(data.courses)
    setLoading(false)
  }, [router])

  useEffect(() => {
    const id = window.setTimeout(() => { void loadCatalog() }, 0)
    return () => window.clearTimeout(id)
  }, [loadCatalog])

  const domains = useMemo(
    () => Array.from(new Set(courses.map(course => course.course_domain))).sort(),
    [courses]
  )

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    return courses.filter(course => {
      const matchesQuery = !normalizedQuery ||
        course.title.toLowerCase().includes(normalizedQuery) ||
        course.description.toLowerCase().includes(normalizedQuery) ||
        course.course_topics.some(topic => topic.toLowerCase().includes(normalizedQuery))
      const matchesDomain = domain === 'all' || course.course_domain === domain
      const matchesBadge = badge === 'all' || course.badge === badge
      return matchesQuery && matchesDomain && matchesBadge
    })
  }, [badge, courses, domain, query])

  if (loading) {
    return <div className="min-h-screen bg-blue-50 px-6 py-20 text-center text-slate-400">Loading courses...</div>
  }

  return (
    <main className="min-h-screen bg-blue-50 pb-16">
      <header className="bg-white border-b border-blue-100 px-6 py-4 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <Link href="/student/portal" className="flex items-center gap-3">
            <LearnLabLogo compact className="sm:hidden" />
            <LearnLabLogo className="hidden sm:block" />
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            {isResearcherPreview && (
              <Link href="/dashboard" className="text-amber-800 font-semibold hover:text-amber-950">
                ← Researcher Dashboard
              </Link>
            )}
            <Link href="/student/portal" className="text-slate-500 hover:text-blue-600">My courses</Link>
            <Link href="/student/account" className="text-blue-600 font-medium hover:text-blue-700">
              Account details
            </Link>
          </nav>
        </div>
      </header>

      {isResearcherPreview && (
        <div id="researcher-preview-banner" className="bg-amber-50 border-b border-amber-200 px-6 py-3">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-amber-900">
            <p>
              <span className="font-semibold">Researcher preview mode:</span> Live consent and enrollment are disabled for researcher accounts so protocol seat counts and research datasets stay clean.
            </p>
            <Link href="/dashboard" className="font-semibold text-amber-950 underline hover:no-underline whitespace-nowrap">
              ← Back to Researcher Dashboard
            </Link>
          </div>
        </div>
      )}

      <div className="max-w-6xl mx-auto px-6 py-8">
        <section className="mb-6">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-600 mb-2">
                Voluntary digital learning research
              </p>
              <h1 className="text-3xl font-bold text-slate-950">Course studies</h1>
              <p className="text-sm text-slate-500 mt-2 max-w-2xl">
                Review study information, then informed consent before any pre-study questions. Participation is uncompensated, no direct benefit is guaranteed, and materials access lasts for the stated period, up to three months.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center min-w-[260px]">
              <Stat label="Open" value={courses.filter(course => course.badge !== 'Closed' && course.badge !== 'Full').length} />
              <Stat label="Pre-study questions" value={courses.filter(course => course.badge === 'Needs screener').length} />
              <Stat label="Enrolled" value={courses.filter(course => course.is_enrolled).length} />
            </div>
          </div>
        </section>

        <section className="bg-white border border-blue-100 rounded-2xl p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-[1fr_220px_170px] gap-3">
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              className="input"
              placeholder="Search courses, topics, or skills"
            />
            <select value={domain} onChange={e => setDomain(e.target.value)} className="input bg-white">
              <option value="all">All domains</option>
              {domains.map(item => <option key={item} value={item}>{item}</option>)}
            </select>
            <select
              value={badge}
              onChange={e => setBadge(e.target.value as 'all' | CatalogBadge)}
              className="input bg-white"
            >
              <option value="all">All availability</option>
              {Object.keys(BADGE_STYLES).map(item => <option key={item} value={item}>{catalogBadgeLabel(item as CatalogBadge)}</option>)}
            </select>
          </div>
        </section>

        {filtered.length === 0 ? (
          <div className="bg-white border border-blue-100 rounded-2xl p-10 text-center text-slate-500">
            <p className="font-medium text-slate-700">No matching courses</p>
            <p className="text-sm mt-1">Try a different search or check back when new course studies open.</p>
          </div>
        ) : (
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filtered.map(course => <CourseCard key={course.id} course={course} />)}
          </section>
        )}
      </div>
    </main>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-white border border-blue-100 rounded-xl px-3 py-2">
      <p className="text-lg font-bold text-slate-900">{value}</p>
      <p className="text-xs text-slate-500">{label}</p>
    </div>
  )
}

function CourseCard({ course }: { course: CatalogStudy }) {
  const disabled = course.badge === 'Full' || course.badge === 'Closed' || course.badge === 'Opens soon'
  const href = course.is_enrolled ? `/student/courses/${course.id}` : `/student/courses/${course.id}`

  return (
    <article className="bg-white border border-blue-100 rounded-2xl p-5 flex flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-2">
            <span className="text-xs bg-slate-100 text-slate-600 rounded-full px-2 py-0.5 font-medium">
              {course.course_domain}
            </span>
            <span className={`text-xs rounded-full px-2 py-0.5 font-medium ${BADGE_STYLES[course.badge]}`}>
              {catalogBadgeLabel(course.badge)}
            </span>
          </div>
          <h2 className="font-semibold text-slate-950">{course.title}</h2>
          <p className="text-sm text-slate-500 mt-1 line-clamp-2">{course.description}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {course.estimated_minutes && <TinyMeta label={`${course.estimated_minutes} min`} />}
        <TinyMeta label={course.format} />
        <TinyMeta label={course.incentive_summary} />
      </div>

      {course.course_topics.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {course.course_topics.slice(0, 5).map(topic => (
            <span key={topic} className="text-xs text-slate-500 bg-slate-50 rounded-full px-2 py-0.5">
              {topic}
            </span>
          ))}
        </div>
      )}

      <div className="mt-auto flex items-center justify-between gap-4 pt-2 border-t border-slate-100">
        <p className="text-xs text-slate-500">
          {course.enrolled_count}{course.seat_count ? `/${course.seat_count}` : ''} seats
          <span className="block text-slate-400">{course.availability_reason}</span>
        </p>
        <Link
          href={href}
          aria-disabled={disabled && !course.is_enrolled}
          className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
            disabled && !course.is_enrolled
              ? 'bg-slate-100 text-slate-400 pointer-events-none'
              : 'bg-blue-600 text-white hover:bg-blue-700'
          }`}
        >
          {course.is_enrolled ? 'Continue' : 'View study'}
        </Link>
      </div>
    </article>
  )
}

function TinyMeta({ label }: { label: string }) {
  return (
    <span className="text-xs font-medium text-slate-600 bg-blue-50 rounded-full px-2 py-0.5 capitalize">
      {label}
    </span>
  )
}
