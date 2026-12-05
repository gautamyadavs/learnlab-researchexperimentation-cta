'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { accountClient } from '@/lib/account-client'
import { loadResearchData } from '@/lib/research-client'
import { withBasePath } from '@/lib/base-path'
import type { StudyRecords } from '@/lib/study-records'
import { questionApplies } from '@/lib/irb'
import { ManualWorksheetGradingPanel } from '@/components/dashboard/ManualWorksheetGradingPanel'

interface ParticipantRow {
  id: string
  student_id: string
  email: string
  condition_id: string
  condition_label: string
  created_at: string
  consent_given_at: string | null
  completed_pre_survey: boolean
  completed_course: boolean
  completed_post_survey: boolean
}

interface ConditionAnalyticsSummary {
  conditionId: string
  label: string
  routeVariant: string | null
  maxEnrollments: number | null
  enrolledCount: number
  withdrawnCount: number
  preTestCompletedCount: number
  topic1VisitedCount: number
  topic3VisitedCount: number
  practiceProgress?: {
    entered: number
    submitted: number
    resolvedOneOrMore: number
    resolvedTwoOrMore: number
  }
  meanAiScenariosResolved: number | null
  meanAiTurnsSubmitted: number | null
  quizAttempt1Count: number
  quizRetriedCount: number
  courseCompletedCount: number
  certificatesEarnedCount?: number
  meanPreTestPct: number | null
  meanQuizAttempt1Pct: number | null
  meanBestQuizPct: number | null
  meanLearningGainAttempt1Pct: number | null
  meanQuizAttempts: number | null
  optionalDrawerOpenRatePct: number | null
}

interface PageAnalyticsRow {
  pageSlug: string
  pageTitle: string
  routeKind: string
  hasVideo: boolean
  hasOptional: boolean
  uniqueLearners: number
  totalVisits: number
  meanInteractionSpanSeconds: number | null
  meanActiveVisibleSeconds: number | null
  videoPlayedLearnerPct: number | null
  meanVideoWatchSeconds: number | null
  meanVideoCoveragePct: number | null
  optionalOpenedLearnerPct: number | null
}

interface CourseAnalyticsSummary {
  totalCourseEvents: number
  conditions: ConditionAnalyticsSummary[]
  pageMetrics: PageAnalyticsRow[]
}

type ConditionRow = { id: string; label: string; max_enrollments: number | null; delivery_mode?: string }
type TeamMemberRow = { researcher_id: string; role: string; full_name: string; email: string; protocol_personnel_name: string }
type EligibleResearcherRow = { id: string; full_name: string; email: string; protocol_personnel_name: string }
const consentVersionLabel = (revision: number) => ({ 11: '1.1', 12: '1.2', 13: '1.3' }[revision] ?? String(revision))

function formatDurationShort(seconds: number | null | undefined): string {
  if (seconds == null || !Number.isFinite(seconds)) return '-'
  if (seconds < 60) return `${Math.round(seconds)}s`
  const mins = Math.floor(seconds / 60)
  const rem = Math.round(seconds % 60)
  return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`
}

function formatPct(val: number | null | undefined, signed = false): string {
  if (val == null || !Number.isFinite(val)) return '-'
  const prefix = signed && val > 0 ? '+' : ''
  return `${prefix}${val.toFixed(1)}%`
}

export default function ParticipantsPage() {
  const { id: studyId } = useParams<{ id: string }>()
  const [participants, setParticipants] = useState<ParticipantRow[]>([])
  const [conditions, setConditions] = useState<ConditionRow[]>([])
  const [teamMembers, setTeamMembers] = useState<TeamMemberRow[]>([])
  const [eligibleResearchers, setEligibleResearchers] = useState<EligibleResearcherRow[]>([])
  const [addingMemberId, setAddingMemberId] = useState('')
  const [filterCondition, setFilterCondition] = useState('all')
  const [studyTitle, setStudyTitle] = useState('')
  const [loading, setLoading] = useState(true)
  const [screenOuts, setScreenOuts] = useState(0)
  const [records, setRecords] = useState<StudyRecords | null>(null)
  const [analyticsSummary, setAnalyticsSummary] = useState<CourseAnalyticsSummary | null>(null)
  const [error, setError] = useState('')
  const [downloading, setDownloading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const { data: { session } } = await accountClient.auth.getSession()
      if (!session) throw new Error('Sign in again to review study records.')
      const [res, capacities, teamRes] = await Promise.all([
        fetch(withBasePath(`/api/export?studyId=${studyId}&format=json`), { headers: {} }),
        loadResearchData(studyId),
        fetch(withBasePath(`/api/study-researchers?studyId=${studyId}`)),
      ])
      if (!res.ok) throw new Error('Could not load the study records. Please refresh to try again.')
      const result = await res.json() as StudyRecords
      setRecords(result)
      setStudyTitle(result.study.title)
      setConditions(capacities.conditions)
      if (teamRes.ok) {
        const teamData = await teamRes.json() as { members: TeamMemberRow[]; eligibleToAdd: EligibleResearcherRow[] }
        setTeamMembers(teamData.members ?? [])
        setEligibleResearchers(teamData.eligibleToAdd ?? [])
      }
      setParticipants(result.participants.map(row => ({
        ...row,
        consent_given_at: result.consents.find(c => c.student_id === row.student_auth_id)?.consented_at ?? null,
        condition_label: result.conditions.find(c => c.id === row.condition_id)?.label ?? 'Unassigned',
      })))
      setScreenOuts(new Set(result.screeningAttempts.filter(a => a.outcome === 'screened_out').map(a => a.student_id)).size)

      if (capacities.conditions.some((c: ConditionRow) => c.delivery_mode === 'native_course')) {
        const analyticsRes = await fetch(
          withBasePath(`/api/export-course-telemetry?studyId=${studyId}&kind=analytics_summary&format=json`)
        )
        if (analyticsRes.ok) {
          const summaryJson = (await analyticsRes.json()) as CourseAnalyticsSummary
          setAnalyticsSummary(summaryJson)
        }
      } else {
        setAnalyticsSummary(null)
      }
    } catch (e) {
      setError((e as Error).message)
    }
    setLoading(false)
  }, [studyId])

  useEffect(() => {
    const id = window.setTimeout(() => { void load() }, 0)
    return () => window.clearTimeout(id)
  }, [load])

  async function addStudyMember(researcherId: string) {
    if (!researcherId) return
    setAddingMemberId(researcherId)
    setError('')
    try {
      const res = await fetch(withBasePath('/api/study-researchers'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studyId, researcherId }),
      })
      if (!res.ok) {
        const payload = await res.json().catch(() => ({})) as { error?: string }
        throw new Error(payload.error ?? 'Could not add study team member.')
      }
      await load()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setAddingMemberId('')
    }
  }

  const conditionCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    participants.forEach(participant => {
      counts[participant.condition_id] = (counts[participant.condition_id] || 0) + 1
    })
    return counts
  }, [participants])

  const filtered = filterCondition === 'all'
    ? participants
    : participants.filter(participant => participant.condition_id === filterCondition)

  const consented = records?.consents.length ?? 0
  const completedCourse = participants.filter(participant => participant.completed_course).length
  const completedAll = participants.filter(p => p.completed_course && (p.completed_post_survey || !records?.surveyQuestions.some(q => q.condition_id === p.condition_id && q.survey_type === 'post')) && (p.completed_pre_survey || !records?.surveyQuestions.some(q => q.condition_id === p.condition_id && q.survey_type === 'pre'))).length
  const totalSeats = conditions.reduce((sum, condition) => sum + (condition.max_enrollments ?? 0), 0)

  function handleDownloadCSV() {
    function cell(val: string | boolean | null | undefined) {
      const s = String(val ?? '')
      return s.includes(',') || s.includes('"') || s.includes('\n')
        ? `"${s.replace(/"/g, '""')}"`
        : s
    }

    const header = ['student_id', 'email', 'condition', 'enrolled_at', 'consent', 'pre_survey_done', 'course_done_self_reported', 'post_survey_done']
    const rows = filtered.map(participant => [
      cell(participant.student_id),
      cell(participant.email),
      cell(participant.condition_label),
      cell(new Date(participant.created_at).toISOString()),
      cell(participant.consent_given_at ? 'yes' : 'no'),
      cell(participant.completed_pre_survey ? 'yes' : 'no'),
      cell(participant.completed_course ? 'yes' : 'no'),
      cell(participant.completed_post_survey ? 'yes' : 'no'),
    ].join(','))

    const csv = [header.join(','), ...rows].join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    const suffix = filterCondition === 'all' ? 'all' : filterCondition.replace(/[^a-z0-9]/gi, '_').toLowerCase()
    a.download = `${studyTitle.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_participants_${suffix}.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  async function downloadRecords(format: 'csv' | 'json') {
    setDownloading(true)
    setError('')
    try {
      const res = await fetch(withBasePath(`/api/export?studyId=${studyId}&format=${format}`), { headers: {} })
      if (!res.ok) throw new Error('Could not export all study records. Please try again.')
      const url = URL.createObjectURL(await res.blob())
      const link = document.createElement('a')
      link.href = url
      link.download = `study-${studyId}-records.${format}`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (e) { setError((e as Error).message) }
    finally { setDownloading(false) }
  }

  async function downloadCourseArtifact(endpointPath: string, filename: string) {
    setDownloading(true)
    setError('')
    try {
      const res = await fetch(withBasePath(endpointPath))
      if (!res.ok) throw new Error('Could not export course dataset. Please try again.')
      const url = URL.createObjectURL(await res.blob())
      const link = document.createElement('a')
      link.href = url
      link.download = filename
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (e) { setError((e as Error).message) }
    finally { setDownloading(false) }
  }

  function maskEmail(email: string) {
    const [user = '', domain = ''] = email.split('@')
    return `${user.slice(0, 1)}***@${domain}`
  }

  const hasNativeCourse = conditions.some(c => c.delivery_mode === 'native_course')
  const hasScreener = (records?.screenerQuestions.length ?? 0) > 0 && participants.length > 0

  return (
    <div className="max-w-5xl pb-20">
      <div className="flex items-center gap-2 text-sm text-slate-400 mb-6">
        <Link href="/dashboard" className="hover:text-blue-600">Studies</Link>
        <span>/</span>
        <span className="text-slate-600 font-medium">{studyTitle}</span>
        <span>/</span>
        <span className="text-slate-600">Participants</span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Participants &amp; Research Exports</h1>
          <p className="text-slate-500 text-sm mt-1">
            {participants.length}{totalSeats ? `/${totalSeats}` : ''} enrolled, {screenOuts} screened out
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => void load()} disabled={loading || downloading} className="border border-slate-300 rounded-xl px-4 py-2 text-sm disabled:opacity-50">Refresh records</button>
          <button onClick={() => downloadRecords('csv')} disabled={downloading || !records} className="bg-slate-900 text-white rounded-xl px-4 py-2 text-sm disabled:opacity-50">Download data CSV</button>
          <button onClick={() => downloadRecords('json')} disabled={downloading || !records} className="border border-slate-300 rounded-xl px-4 py-2 text-sm disabled:opacity-50">Download full JSON</button>
          {hasScreener && (
            <button
              onClick={() => void downloadCourseArtifact(`/api/export-background-check?studyId=${studyId}&format=csv`, `study-${studyId}-eligibility-screener.csv`)}
              disabled={downloading || !records}
              className="border border-slate-300 rounded-xl px-4 py-2 text-sm disabled:opacity-50"
            >
              Eligibility CSV
            </button>
          )}
          <button onClick={handleDownloadCSV} disabled={participants.length === 0}
            className="bg-slate-900 text-white rounded-xl px-4 py-2 text-sm font-medium hover:bg-slate-700 disabled:opacity-50">
            Summary CSV
          </button>
        </div>
      </div>

      {hasNativeCourse && (
        <section className="bg-blue-50/70 border border-blue-200 rounded-2xl p-5 mb-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Course Telemetry &amp; CMU DataShop Exports</h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Live exports from HCII MariaDB (<code>research_course_*</code> views, automatically honoring participant withdrawal and access-expiry cutoffs).
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => void downloadCourseArtifact(`/api/export-datashop?studyId=${studyId}&customFields=true`, `study-${studyId}-datashop-v4-anon.xml`)}
              disabled={downloading || !records}
              className="bg-blue-600 text-white hover:bg-blue-700 rounded-xl px-3.5 py-2 text-xs font-semibold disabled:opacity-50"
            >
              DataShop XML v4 (Anonymized + Condition/Form Fields)
            </button>
            <button
              onClick={() => void downloadCourseArtifact(`/api/export-datashop?studyId=${studyId}`, `study-${studyId}-datashop-v4-strict.xml`)}
              disabled={downloading || !records}
              className="bg-white border border-blue-300 text-blue-800 hover:bg-blue-100 rounded-xl px-3.5 py-2 text-xs font-medium disabled:opacity-50"
            >
              DataShop XML v4 (Strict OLI Tag Parity)
            </button>
            <button
              onClick={() => void downloadCourseArtifact(`/api/export-datashop?studyId=${studyId}&mode=restricted_research&customFields=true`, `study-${studyId}-datashop-cmu-linkage.xml`)}
              disabled={downloading || !records}
              className="bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-xl px-3.5 py-2 text-xs font-medium disabled:opacity-50"
            >
              DataShop XML v4 (CMU Study-Code Linkage)
            </button>
            <button
              onClick={() => void downloadCourseArtifact(`/api/export-course-telemetry?studyId=${studyId}&kind=page_time_summary&format=csv`, `study-${studyId}-page-time-summary.csv`)}
              disabled={downloading || !records}
              className="bg-white border border-blue-300 text-blue-800 hover:bg-blue-100 rounded-xl px-3.5 py-2 text-xs font-semibold disabled:opacity-50"
            >
              Page Time Summary CSV
            </button>
            <button
              onClick={() => void downloadCourseArtifact(`/api/export-course-telemetry?studyId=${studyId}&kind=course_events&format=csv`, `study-${studyId}-course-events.csv`)}
              disabled={downloading || !records}
              className="bg-white border border-blue-300 text-blue-800 hover:bg-blue-100 rounded-xl px-3.5 py-2 text-xs font-semibold disabled:opacity-50"
            >
              Course Event Log CSV
            </button>
            <button
              onClick={() => void downloadCourseArtifact(`/api/export-course-telemetry?studyId=${studyId}&kind=page_views&format=csv`, `study-${studyId}-page-views.csv`)}
              disabled={downloading || !records}
              className="bg-white border border-blue-300 text-blue-800 hover:bg-blue-100 rounded-xl px-3.5 py-2 text-xs font-semibold disabled:opacity-50"
            >
              Page Views CSV
            </button>
            <button
              onClick={() => void downloadCourseArtifact(`/api/export-course-telemetry?studyId=${studyId}&kind=quiz_attempts&format=csv`, `study-${studyId}-pre-test-quiz-attempts.csv`)}
              disabled={downloading || !records}
              className="bg-white border border-blue-300 text-blue-800 hover:bg-blue-100 rounded-xl px-3.5 py-2 text-xs font-semibold disabled:opacity-50"
            >
              Pre-Test &amp; Quiz Attempts CSV
            </button>
            <button
              onClick={() => void downloadCourseArtifact(`/api/export-course-telemetry?studyId=${studyId}&kind=item_interactions&format=csv`, `study-${studyId}-item-interactions.csv`)}
              disabled={downloading || !records}
              className="bg-white border border-blue-300 text-blue-800 hover:bg-blue-100 rounded-xl px-3.5 py-2 text-xs font-semibold disabled:opacity-50"
            >
              Item Interactions CSV
            </button>
            <button
              onClick={() => void downloadCourseArtifact(`/api/export-course-telemetry?studyId=${studyId}&kind=ai_tutor_turns&format=csv`, `study-${studyId}-ai-tutor-turns.csv`)}
              disabled={downloading || !records}
              className="bg-white border border-blue-300 text-blue-800 hover:bg-blue-100 rounded-xl px-3.5 py-2 text-xs font-semibold disabled:opacity-50"
            >
              AI Tutor Turns CSV
            </button>
            <button
              onClick={() => void downloadCourseArtifact(`/api/export-course-telemetry?studyId=${studyId}&kind=manual_grade_reviews&format=csv`, `study-${studyId}-manual-grade-reviews.csv`)}
              disabled={downloading || !records}
              className="bg-white border border-indigo-300 text-indigo-800 hover:bg-indigo-100 rounded-xl px-3.5 py-2 text-xs font-semibold disabled:opacity-50"
            >
              Manual Grade Reviews CSV
            </button>
            <button
              onClick={() => void downloadCourseArtifact(`/api/export-course-telemetry?studyId=${studyId}&kind=certificates&format=csv`, `study-${studyId}-course-certificates.csv`)}
              disabled={downloading || !records}
              className="bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100 rounded-xl px-3.5 py-2 text-xs font-semibold disabled:opacity-50"
            >
              Course Certificates CSV
            </button>
          </div>
        </section>
      )}

      {hasNativeCourse && (
        <ManualWorksheetGradingPanel
          studyId={studyId}
          onGraded={() => void load()}
          onDownloadCsv={() =>
            void downloadCourseArtifact(
              `/api/export-course-telemetry?studyId=${studyId}&kind=manual_grade_reviews&format=csv`,
              `study-${studyId}-manual-grade-reviews.csv`
            )
          }
        />
      )}

      {teamMembers.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-2xl p-4 mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-600">
            <span className="font-semibold text-slate-800 mr-2">Study team access:</span>
            {teamMembers.map(m => `${m.protocol_personnel_name || m.full_name} (${m.email})`).join(' · ')}
            <span className="text-slate-400 ml-2">(Approved app admins also have full dashboard &amp; export access.)</span>
          </div>
          {eligibleResearchers.length > 0 && (
            <div className="flex items-center gap-2">
              {eligibleResearchers.map(r => (
                <button
                  key={r.id}
                  onClick={() => void addStudyMember(r.id)}
                  disabled={addingMemberId === r.id}
                  className="border border-slate-300 hover:border-blue-400 text-slate-700 hover:text-blue-700 rounded-lg px-2.5 py-1 text-xs font-medium disabled:opacity-50"
                >
                  + Share with {r.protocol_personnel_name}
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {error && <p role="alert" className="text-red-700 mb-4">{error}</p>}
      {records && (
        <p className="text-sm text-slate-600 mb-4">
          {records.declines.length} consent declines · {records.consents.length} consent records, including screened-out learners. Data exports include exact bank answers and consent snapshots.{' '}
          {hasNativeCourse
            ? 'For native LearnLab courses, course completion requires submitting at least one evaluated Quiz attempt.'
            : 'Course completion is self-reported, not an OLI score or verified completion.'}
        </p>
      )}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <FunnelTile label="Enrolled" value={participants.length} />
        <FunnelTile label="Consented" value={consented} />
        <FunnelTile label={hasNativeCourse ? 'Course complete' : 'Reported course complete'} value={completedCourse} />
        <FunnelTile label="Finished all" value={completedAll} />
      </section>

      {conditions.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 mb-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-sm font-semibold text-slate-700">Condition balance and capacity</h2>
            <Link
              href={`/dashboard/studies/${studyId}/conditions`}
              className="text-xs font-medium text-blue-600 hover:underline"
            >
              Adjust seat caps
            </Link>
          </div>
          <div className="space-y-3">
            {conditions.map(condition => {
              const count = conditionCounts[condition.id] || 0
              const cap = condition.max_enrollments ?? Math.max(count, 1)
              return (
                <div key={condition.id} className="flex items-center gap-3">
                  <span className="w-56 text-sm text-slate-600 break-words" title={condition.label}>{condition.label}</span>
                  <div className="flex-1 bg-slate-100 rounded-full h-4 overflow-hidden">
                    <div className="h-full bg-blue-500 rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(100, (count / cap) * 100)}%` }} />
                  </div>
                  <span className="w-20 text-sm font-medium text-slate-700 text-right">{count}/{condition.max_enrollments ?? 'open'}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {hasNativeCourse && analyticsSummary && (
        <CourseAnalyticsVisuals summary={analyticsSummary} />
      )}

      <div className="flex gap-2 mb-4 flex-wrap">
        <button onClick={() => setFilterCondition('all')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium ${filterCondition === 'all' ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
          All ({participants.length})
        </button>
        {conditions.map(condition => (
          <button key={condition.id} onClick={() => setFilterCondition(condition.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium ${filterCondition === condition.id ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
            {condition.label} ({conditionCounts[condition.id] || 0})
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-center text-slate-400 py-10 text-sm">Loading...</p>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-400">
          <p className="text-sm">No participants yet.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  {['Student ID','Email','Condition','Enrolled','Consent','Pre','Course','Post'].map(header => (
                    <th key={header} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">{header}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(participant => (
                  <tr key={participant.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">{participant.student_id.slice(0, 12)}...</td>
                    <td className="px-4 py-3 text-slate-600">{maskEmail(participant.email)}</td>
                    <td className="px-4 py-3">
                      <span className="bg-blue-50 text-blue-700 text-xs px-2 py-0.5 rounded-full font-medium">
                        {participant.condition_label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-400 text-xs">{new Date(participant.created_at).toLocaleDateString()}</td>
                    <td className="px-4 py-3">{participant.consent_given_at ? 'yes' : 'no'}</td>
                    <td className="px-4 py-3">{participant.completed_pre_survey ? 'yes' : 'no'}</td>
                    <td className="px-4 py-3">{participant.completed_course ? 'yes' : 'no'}</td>
                    <td className="px-4 py-3">{participant.completed_post_survey ? 'yes' : 'no'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {records && <section className="mt-8 space-y-3">
        <h2 className="text-lg font-semibold">Consent and bank responses</h2>
        <p className="text-sm text-slate-500">Exact saved responses. Open a learner to inspect consent, eligibility, and surveys. Internal condition labels are shown only to researchers.</p>
        {records.consents.map(consent => {
          const p = records.participants.find(p => p.student_auth_id === consent.student_id)
          const attempt = records.screeningAttempts.filter(a => a.student_id === consent.student_id).sort((a,b) => b.created_at.localeCompare(a.created_at))[0]
          const questions = records.surveyQuestions.filter(q => q.condition_id === p?.condition_id)
          const bankAnswers = Object.fromEntries(questions.map(q => [q.bank_id, records.surveyResponses.find(r => r.participant_id === p?.id && r.question_id === q.id)?.response_value ?? '']))
          return <details key={consent.id} className="bg-white border border-slate-200 rounded-xl p-4">
            <summary className="cursor-pointer font-medium text-sm">{p?.student_id ?? consent.student_id} · {records.conditions.find(c => c.id === p?.condition_id)?.label ?? attempt?.outcome ?? 'Not enrolled'}</summary>
            <div className="mt-4 text-sm space-y-3">
              <p>Consent v{consentVersionLabel(consent.consent_version)} · {new Date(consent.consented_at).toLocaleString()} · Affirmations: {consent.affirmations.join(' / ')}{consent.withdrawn_at ? ` · Withdrawn ${new Date(consent.withdrawn_at).toLocaleString()}` : ''}</p>
              <details><summary className="cursor-pointer text-blue-700">Saved study information and consent</summary><pre className="whitespace-pre-wrap font-sans mt-3">{consent.pre_consent_snapshot}{'\n\n'}{consent.consent_text_snapshot}</pre></details>
              <dl className="space-y-3">
                {records.screenerQuestions.map(q => {
                  const saved = records.screeningResponses.find(r => r.participant_id === p?.id && r.question_id === q.id)
                  return <div key={q.id}><dt className="font-medium">Eligibility · Bank {q.bank_id}: {q.question_text}</dt><dd className="whitespace-pre-wrap mt-1">{saved?.response_value ?? attempt?.answers_json[q.id] ?? 'Not answered'}</dd></div>
                })}
                {questions.map(q => {
                  const saved = records.surveyResponses.find(r => r.participant_id === p?.id && r.question_id === q.id)
                  return <div key={q.id}><dt className="font-medium">{q.survey_type === 'pre' ? 'Before learning' : 'After learning'} · Bank {q.bank_id}: {q.question_text}</dt><dd className="whitespace-pre-wrap mt-1">{saved ? saved.response_value || 'Skipped (optional)' : questionApplies(q.bank_id, bankAnswers) ? 'Not answered' : 'Not applicable (parent answer was not Yes)'}</dd></div>
                })}
              </dl>
            </div>
          </details>
        })}
        {records.declines.map(decline => <details key={decline.id} className="bg-white border border-slate-200 rounded-xl p-4"><summary className="cursor-pointer font-medium text-sm">{decline.student_id} · Consent declined</summary><p className="text-sm mt-3">Consent v{consentVersionLabel(decline.consent_version)} · {new Date(decline.decided_at).toLocaleString()} · Affirmations: {decline.affirmations.map(a => a || 'Unanswered').join(' / ')}. This decision did not enroll the learner.</p></details>)}
      </section>}

      <Link href="/dashboard"
        className="fixed bottom-6 left-4 md:left-60 inline-flex items-center gap-2 text-sm font-medium text-slate-600 bg-white border border-slate-200 hover:border-blue-400 hover:text-blue-600 rounded-lg px-4 py-2 shadow-sm z-10">
        Back to studies
      </Link>
    </div>
  )
}

function CourseAnalyticsVisuals({ summary }: { summary: CourseAnalyticsSummary }) {
  const maxPageDwellSec = Math.max(
    1,
    ...summary.pageMetrics.map(p =>
      Math.max(p.meanInteractionSpanSeconds ?? 0, p.meanActiveVisibleSeconds ?? 0)
    )
  )

  return (
    <section className="space-y-4 mb-6">
      {/* 1. Condition Funnel & Learning Gains */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Condition Funnel &amp; Pre-Test to Quiz Learning Gains
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Compares Pre-Test (Form A), unconfounded Quiz Attempt 1 (Form B), and Best Quiz across retries ({summary.totalCourseEvents.toLocaleString()} timestamped course events logged).
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {summary.conditions.map(arm => {
            const denom = Math.max(arm.enrolledCount, 1)
            const practice = arm.practiceProgress
            const stages = [
              { label: 'Enrolled', count: arm.enrolledCount },
              { label: 'Pre-Test', count: arm.preTestCompletedCount },
              ...(practice ? [
                { label: 'Entered practice', count: practice.entered },
                { label: 'Submitted a diagnosis', count: practice.submitted },
                { label: 'Resolved ≥1 scenario', count: practice.resolvedOneOrMore },
                { label: 'Resolved ≥2 scenarios', count: practice.resolvedTwoOrMore },
              ] : [
                { label: 'Topic 1', count: arm.topic1VisitedCount },
                { label: 'Topic 3', count: arm.topic3VisitedCount },
              ]),
              { label: 'Quiz 1', count: arm.quizAttempt1Count },
              { label: 'Retried (2+)', count: arm.quizRetriedCount },
              { label: 'Completed', count: arm.courseCompletedCount },
            ]

            return (
              <div
                key={arm.conditionId}
                className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">{arm.label}</h3>
                    <p className="text-xs text-slate-500">
                      {arm.enrolledCount}/{arm.maxEnrollments ?? 'open'} active
                      {practice ? (
                        <> · Per practice learner: <strong>{arm.meanAiTurnsSubmitted ?? '–'}</strong> tutor turns
                          {' · '}<strong>{arm.meanAiScenariosResolved ?? '–'}</strong> scenarios resolved</>
                      ) : (
                        <> · Optional drawer opened: <strong>{formatPct(arm.optionalDrawerOpenRatePct)}</strong></>
                      )}
                      {arm.certificatesEarnedCount != null && (
                        <> · Certificates earned: <strong>{arm.certificatesEarnedCount}</strong></>
                      )}
                    </p>
                  </div>
                  {arm.meanLearningGainAttempt1Pct != null && (
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        arm.meanLearningGainAttempt1Pct >= 0
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      Gain {formatPct(arm.meanLearningGainAttempt1Pct, true)}
                    </span>
                  )}
                </div>

                {/* Score Bars */}
                <div className="space-y-2">
                  {[
                    { label: 'Pre-Test Mean', val: arm.meanPreTestPct, barClass: 'bg-slate-400' },
                    { label: 'Quiz Attempt 1 (Primary)', val: arm.meanQuizAttempt1Pct, barClass: 'bg-blue-600' },
                    { label: 'Best Quiz Score', val: arm.meanBestQuizPct, barClass: 'bg-emerald-600' },
                  ].map(metric => (
                    <div key={metric.label} className="space-y-1">
                      <div className="flex justify-between text-xs text-slate-600">
                        <span>{metric.label}</span>
                        <span className="font-semibold text-slate-900">{formatPct(metric.val)}</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-200/80 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${metric.barClass}`}
                          style={{ width: `${Math.max(0, Math.min(100, metric.val ?? 0))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Stage Progression Mini-Funnel */}
                <div className="pt-2 border-t border-slate-200/80 space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Stage Progression {arm.meanQuizAttempts != null ? `(Mean Quiz Attempts: ${arm.meanQuizAttempts})` : ''}
                  </p>
                  <div className={`grid gap-1 text-center ${practice ? 'grid-cols-3' : 'grid-cols-7'}`}>
                    {stages.map(st => (
                      <div key={st.label} className="bg-white border border-slate-200 rounded-lg py-1.5 px-1">
                        <p className="text-xs font-bold text-slate-900">{st.count}</p>
                        <p className={`text-[10px] text-slate-500 ${practice ? '' : 'truncate'}`} title={st.label}>
                          {st.label}
                        </p>
                        <div className="mt-1 mx-1 h-1 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full bg-blue-500"
                            style={{ width: `${arm.enrolledCount > 0 ? Math.min(100, (st.count / denom) * 100) : 0}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* 2. Multi-Visit Page Time & Video Watch Coverage */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Page Dwell Time (Multi-Visit Interaction Span &amp; Visible Time) and Video Coverage
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Interaction span sums <code>(exit_button_or_last_interaction - page_open)</code> across all visits per learner. Video coverage tracks unique watched seconds on narrated Topic 1 to 3 videos.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <caption className="pb-2 text-left font-medium text-slate-700">
              Total page visits: {summary.pageMetrics.reduce((total, page) => total + page.totalVisits, 0)}
            </caption>
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="py-2.5 px-3 text-left font-semibold">Page</th>
                <th className="py-2.5 px-2 text-right font-semibold">Learners (Visits)</th>
                <th className="py-2.5 px-3 text-left font-semibold w-56">Mean Dwell (Interaction / Visible)</th>
                <th className="py-2.5 px-3 text-left font-semibold w-52">Video Watch &amp; Coverage</th>
                <th className="py-2.5 px-2 text-right font-semibold">Optional Opened</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {summary.pageMetrics.map(pm => {
                const spanSec = pm.meanInteractionSpanSeconds ?? 0
                const visSec = pm.meanActiveVisibleSeconds ?? 0
                const spanBarPct = Math.min(100, (spanSec / maxPageDwellSec) * 100)
                const covPct = pm.meanVideoCoveragePct ?? 0
                return (
                  <tr key={pm.pageSlug} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3">
                      <span className="font-semibold text-slate-800">{pm.pageTitle}</span>
                      <span className="ml-1.5 font-mono text-[11px] text-slate-400">({pm.pageSlug})</span>
                    </td>
                    <td className="py-2.5 px-2 text-right text-slate-700 font-medium">
                      {pm.uniqueLearners} <span className="text-slate-400">({pm.totalVisits})</span>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center justify-between text-[11px] text-slate-700 mb-1">
                        <span>
                          <strong>{formatDurationShort(pm.meanInteractionSpanSeconds)}</strong> span
                        </span>
                        <span className="text-slate-500">
                          {formatDurationShort(pm.meanActiveVisibleSeconds)} visible
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-indigo-500"
                          style={{ width: `${pm.uniqueLearners > 0 ? Math.max(spanBarPct, visSec > 0 ? 3 : 0) : 0}%` }}
                        />
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      {pm.hasVideo ? (
                        <div>
                          <div className="flex items-center justify-between text-[11px] text-slate-700 mb-1">
                            <span>
                              <strong>{formatPct(pm.meanVideoCoveragePct)}</strong> covered
                            </span>
                            <span className="text-slate-500">
                              {formatDurationShort(pm.meanVideoWatchSeconds)} ({formatPct(pm.videoPlayedLearnerPct)} played)
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-emerald-500"
                              style={{ width: `${Math.max(0, Math.min(100, covPct))}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="py-2.5 px-2 text-right text-slate-700 font-medium">
                      {pm.hasOptional ? formatPct(pm.optionalOpenedLearnerPct) : <span className="text-slate-400">-</span>}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}

function FunnelTile({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4">
      <p className="text-2xl font-bold text-slate-900">{value}</p>
      <p className="text-xs text-slate-500">{label}</p>
    </div>
  )
}
