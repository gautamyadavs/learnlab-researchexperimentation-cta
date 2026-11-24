'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { accountClient } from '@/lib/account-client'
import { loadResearchData } from '@/lib/research-client'
import { Study, StudyStatus } from '@/lib/types'
import { withBasePath } from '@/lib/base-path'
import StudyCreationForm from '@/components/researcher/StudyCreationForm'

const STATUS_COLORS: Record<StudyStatus, string> = {
  draft: 'bg-amber-100 text-amber-700',
  active: 'bg-green-100 text-green-700',
  paused: 'bg-indigo-100 text-indigo-700',
  closed: 'bg-slate-100 text-slate-500',
}


export default function DashboardPage() {
  const [studies, setStudies] = useState<Study[]>([])
  const [participantCounts, setParticipantCounts] = useState<Record<string, number>>({})
  const [seatCounts, setSeatCounts] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [showNew, setShowNew] = useState(false)
  const [saveError, setSaveError] = useState('')

  const loadStudies = useCallback(async () => {
    setLoading(true)
    try {
      const { studies } = await loadResearchData()
      setStudies(studies)
      setParticipantCounts(Object.fromEntries(studies.map(s => [s.id,Number(s.consented_count)])))
      setSeatCounts(Object.fromEntries(studies.map(s => [s.id,Number(s.seat_count)])))
    } catch (error) { setSaveError((error as Error).message) }
    setLoading(false)
  }, [])

  useEffect(() => {
    const id = window.setTimeout(() => { void loadStudies() }, 0)
    return () => window.clearTimeout(id)
  }, [loadStudies])

  async function updateStatus(id: string, status: StudyStatus) {
    const { data: { session } } = await accountClient.auth.getSession()
    if (!session) return

    const res = await fetch(withBasePath('/api/studies'), {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',

      },
      body: JSON.stringify({ studyId: id, status }),
    })

    if (!res.ok) {
      const data = await res.json() as { error?: string }
      setSaveError(data.error ?? 'Unable to update study status.')
      return
    }
    await loadStudies()
  }

  const totalParticipants = useMemo(
    () => Object.values(participantCounts).reduce((sum, count) => sum + count, 0),
    [participantCounts]
  )

  return (
    <div className="max-w-5xl">
      <div className="flex items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My studies</h1>
          <p className="text-slate-500 text-sm mt-1">
            Launch course studies, control eligibility, and monitor enrollment.
          </p>
        </div>
        <button
          onClick={() => setShowNew(true)}
          className="bg-blue-600 text-white rounded-xl px-4 py-2 text-sm font-medium hover:bg-blue-700"
        >
          New study
        </button>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-6">
        <Metric label="Studies" value={studies.length} />
        <Metric label="Active" value={studies.filter(study => study.status === 'active').length} />
        <Metric label="Consented participants" value={totalParticipants} />
      </div>

      {showNew && <StudyCreationForm onClose={() => setShowNew(false)} onCreated={() => { setShowNew(false); void loadStudies() }} />}
      {saveError && <p role="alert" className="text-red-600 mb-4">{saveError}</p>}
      {loading ? (
        <div className="py-20 text-center text-slate-400 text-sm">Loading...</div>
      ) : studies.length === 0 ? (
        <div className="py-20 text-center text-slate-400 bg-white border border-slate-200 rounded-2xl">
          <p className="font-medium text-slate-600">No studies yet</p>
          <p className="text-sm mt-1">Create your first course study to get started.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {studies.map(study => (
            <StudyCard
              key={study.id}
              study={study}
              participants={participantCounts[study.id] ?? 0}
              seats={seatCounts[study.id] || study.target_per_condition}
              onStatus={status => updateStatus(study.id, status)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4">
      <p className="text-2xl font-bold text-slate-900">{value}</p>
      <p className="text-xs text-slate-500">{label}</p>
    </div>
  )
}

function StudyCard({
  study,
  participants,
  seats,
  onStatus,
}: {
  study: Study
  participants: number
  seats: number
  onStatus: (status: StudyStatus) => void
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5">
      <div className="flex flex-col lg:flex-row items-start justify-between gap-4 mb-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-1 flex-wrap">
            <h3 className="font-semibold text-slate-900">{study.title}</h3>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${STATUS_COLORS[study.status]}`}>
              {study.status}
            </span>
            {study.has_background_check && (
              <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-amber-100 text-amber-700">
                Eligibility screener
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 truncate">{study.description}</p>
          <div className="flex flex-wrap gap-2 mt-2">
            <span className="text-xs bg-blue-50 text-blue-700 rounded-full px-2 py-0.5">{study.course_domain}</span>
            <span className="text-xs bg-slate-100 text-slate-600 rounded-full px-2 py-0.5 capitalize">{study.difficulty}</span>
            <span className="text-xs bg-green-50 text-green-700 rounded-full px-2 py-0.5">{study.incentive_summary}</span>
          </div>
          <p className="text-xs text-slate-400 mt-2">
            {participants}/{seats} consented (including later ineligible or withdrawn)
            {study.enrollment_opens_at && ` · opens ${new Date(study.enrollment_opens_at).toLocaleString()}`}
            {study.enrollment_closes_at && ` · closes ${new Date(study.enrollment_closes_at).toLocaleString()}`}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap justify-end">
          {study.status === 'draft' && <ActionButton label="Launch" onClick={() => onStatus('active')} tone="green" />}
          {study.status === 'active' && <ActionButton label="Pause" onClick={() => onStatus('paused')} tone="slate" />}
          {study.status === 'paused' && <ActionButton label="Resume" onClick={() => onStatus('active')} tone="green" />}
          {study.status !== 'closed' && <ActionButton label="Close" onClick={() => onStatus('closed')} tone="slate" />}
        </div>
      </div>
      <div className="flex items-center gap-2 flex-wrap border-t border-slate-100 pt-3">
        <DashboardLink href={`/dashboard/studies/${study.id}/conditions`} label="Conditions" />
        <DashboardLink href={`/dashboard/studies/${study.id}/surveys`} label="Surveys" />
        <DashboardLink href={`/dashboard/studies/${study.id}/background-check`} label="Eligibility screener" />
        <DashboardLink href={`/dashboard/studies/${study.id}/participants`} label="Participants" />
        <a href={withBasePath(`/api/recruitment?studyId=${study.id}`)} className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg px-3 py-1.5">Download recruitment email</a>
      </div>
    </div>
  )
}

function ActionButton({ label, onClick, tone }: { label: string; onClick: () => void; tone: 'green' | 'slate' }) {
  const classes = tone === 'green'
    ? 'bg-green-600 hover:bg-green-700 text-white'
    : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
  return (
    <button onClick={onClick} className={`text-sm font-medium rounded-xl px-4 py-2 ${classes}`}>
      {label}
    </button>
  )
}

function DashboardLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg px-3 py-1.5">
      {label}
    </Link>
  )
}
