'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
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

type MailingListSummary = {
  activeSubscriberCount: number
  unsubscribedCount: number
  pendingOutboxCount: number
  failedOutboxCount?: number
  broadcastsByStudy: Record<
    string,
    {
      broadcastCount: number
      lastSentAt: string
      lastQueuedCount: number
    }
  >
}

type AnnouncementPreviewModalState = {
  studyId: string
  studyTitle: string
  learningTopic: string
  canAnnounce: boolean
  ineligibleReason: string | null
  seatLimit: number
  remainingSeats: number
  activeSubscriberCount: number
  previousBroadcastCount: number
  lastBroadcastAt: string | null
  preview: {
    subject: string
    text: string
    html: string
  }
}

export default function DashboardPage() {
  const [studies, setStudies] = useState<Study[]>([])
  const [participantCounts, setParticipantCounts] = useState<Record<string, number>>({})
  const [seatCounts, setSeatCounts] = useState<Record<string, number>>({})
  const [mailingSummary, setMailingSummary] = useState<MailingListSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [showNew, setShowNew] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [statusNotice, setStatusNotice] = useState('')

  // Manual email unsubscribe state (honors gyadav@andrew.cmu.edu emailed Unsubscribe requests)
  const [unsubEmail, setUnsubEmail] = useState('')
  const [unsubBusy, setUnsubBusy] = useState(false)

  // Launch announcement modal state
  const [announceLoadingStudyId, setAnnounceLoadingStudyId] = useState<string | null>(null)
  const [announceModal, setAnnounceModal] = useState<AnnouncementPreviewModalState | null>(null)
  const [announceModalError, setAnnounceModalError] = useState('')
  const [allowResendChecked, setAllowResendChecked] = useState(false)
  const [sendingAnnouncement, setSendingAnnouncement] = useState(false)
  const [downloadingRecruitmentId, setDownloadingRecruitmentId] = useState<string | null>(null)

  const loadMailingSummary = useCallback(async () => {
    try {
      const res = await fetch(withBasePath('/api/mailing-list/announce'), { cache: 'no-store' })
      if (res.ok) {
        const summary = (await res.json()) as MailingListSummary
        setMailingSummary(summary)
      }
    } catch {
      // Non-blocking if mailing list summary fails
    }
  }, [])

  const loadStudies = useCallback(async () => {
    setLoading(true)
    try {
      const [{ studies: loaded }] = await Promise.all([
        loadResearchData(),
        loadMailingSummary(),
      ])
      setStudies(loaded)
      setParticipantCounts(Object.fromEntries(loaded.map(s => [s.id, Number(s.consented_count)])))
      setSeatCounts(Object.fromEntries(loaded.map(s => [s.id, Number(s.seat_count)])))
    } catch (error) {
      setSaveError((error as Error).message)
    }
    setLoading(false)
  }, [loadMailingSummary])

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadStudies()
    }, 0)
    return () => window.clearTimeout(id)
  }, [loadStudies])

  async function updateStatus(id: string, status: StudyStatus) {
    setSaveError('')
    setStatusNotice('')
    try {
      const res = await fetch(withBasePath('/api/studies'), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ studyId: id, status }),
      })

      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string }
        setSaveError(data.error ?? 'Unable to update study status.')
        return
      }
      await loadStudies()
    } catch {
      setSaveError('Unable to update study status.')
    }
  }

  async function downloadRecruitmentEmail(studyId: string, studyTitle: string) {
    setDownloadingRecruitmentId(studyId)
    setSaveError('')
    try {
      const res = await fetch(
        withBasePath(`/api/recruitment?studyId=${encodeURIComponent(studyId)}`),
        { cache: 'no-store' }
      )
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string }
        setSaveError(data.error ?? 'Could not generate recruitment email.')
        return
      }
      const text = await res.text()
      const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      const slug = studyTitle.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || studyId
      link.download = `learnlab-recruitment-${slug}.txt`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      setSaveError('Could not generate recruitment email.')
    } finally {
      setDownloadingRecruitmentId(null)
    }
  }

  async function handleManualUnsubscribe(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = unsubEmail.trim()
    if (!trimmed) return
    setUnsubBusy(true)
    setSaveError('')
    setStatusNotice('')
    try {
      const res = await fetch(withBasePath('/api/mailing-list/unsubscribe'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmed }),
      })
      const data = (await res.json()) as {
        found?: boolean
        alreadyUnsubscribed?: boolean
        error?: string
      }
      if (!res.ok) {
        setSaveError(data.error ?? 'Could not process unsubscribe request.')
        return
      }
      setUnsubEmail('')
      await loadMailingSummary()
      if (!data.found) {
        setStatusNotice('That email address is not on the course mailing list.')
      } else if (data.alreadyUnsubscribed) {
        setStatusNotice('That email address was already unsubscribed.')
      } else {
        setStatusNotice(
          'Subscriber unsubscribed immediately and any unsent announcement emails were canceled.'
        )
      }
    } catch {
      setSaveError('Could not process unsubscribe request.')
    } finally {
      setUnsubBusy(false)
    }
  }

  async function openAnnouncementModal(studyId: string) {
    setAnnounceLoadingStudyId(studyId)
    setSaveError('')
    setStatusNotice('')
    setAnnounceModalError('')
    setAllowResendChecked(false)
    try {
      const res = await fetch(
        withBasePath(`/api/mailing-list/announce?studyId=${encodeURIComponent(studyId)}`),
        { cache: 'no-store' }
      )
      const data = (await res.json()) as AnnouncementPreviewModalState & { error?: string }
      if (!res.ok) {
        setSaveError(data.error ?? 'Could not load announcement preview.')
        return
      }
      setAnnounceModal(data)
    } catch {
      setSaveError('Could not load announcement preview.')
    } finally {
      setAnnounceLoadingStudyId(null)
    }
  }

  async function confirmSendAnnouncement() {
    if (!announceModal) return
    setSendingAnnouncement(true)
    setAnnounceModalError('')
    try {
      const res = await fetch(withBasePath('/api/mailing-list/announce'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studyId: announceModal.studyId,
          allowResend: allowResendChecked,
        }),
      })
      const data = (await res.json()) as {
        queuedCount?: number
        subject?: string
        error?: string
      }
      if (!res.ok) {
        setAnnounceModalError(data.error ?? 'Could not queue mailing list announcement.')
        return
      }
      const queued = Number(data.queuedCount ?? 0)
      setAnnounceModal(null)
      setStatusNotice(
        `Queued ${queued} announcement email${queued === 1 ? '' : 's'} (“${data.subject ?? announceModal.preview.subject}”) for delivery.`
      )
      await loadMailingSummary()
    } catch {
      setAnnounceModalError('Could not queue mailing list announcement.')
    } finally {
      setSendingAnnouncement(false)
    }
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

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <Metric label="Studies" value={studies.length} />
        <Metric label="Active" value={studies.filter(study => study.status === 'active').length} />
        <Metric label="Consented participants" value={totalParticipants} />
        <Metric
          label="Mailing list subscribers"
          value={mailingSummary?.activeSubscriberCount ?? 0}
        />
      </div>

      {mailingSummary && (
        <div
          id="dashboard-mailing-list-panel"
          className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Free research course mailing list (isolated from study records)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                <strong>{mailingSummary.activeSubscriberCount}</strong> active subscriber
                {mailingSummary.activeSubscriberCount === 1 ? '' : 's'}
                {mailingSummary.unsubscribedCount > 0 &&
                  ` · ${mailingSummary.unsubscribedCount} unsubscribed`}
                {mailingSummary.pendingOutboxCount > 0 &&
                  ` · ${mailingSummary.pendingOutboxCount} queued in mail outbox`}
                {(mailingSummary.failedOutboxCount ?? 0) > 0 && (
                  <span className="ml-1 font-semibold text-amber-700">
                    · {mailingSummary.failedOutboxCount} stalled after 8 SMTP retries
                  </span>
                )}
                {' · '}Honor emailed unsubscribe requests before sending a launch announcement.
              </p>
            </div>
            <form
              onSubmit={e => void handleManualUnsubscribe(e)}
              className="flex w-full sm:w-auto items-center gap-2 shrink-0"
            >
              <input
                id="manual-unsubscribe-email-input"
                type="email"
                value={unsubEmail}
                onChange={e => setUnsubEmail(e.target.value)}
                placeholder="Unsubscribe email..."
                aria-label="Email address to unsubscribe"
                className="min-w-0 flex-1 sm:w-52 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
              <button
                id="manual-unsubscribe-submit-btn"
                type="submit"
                disabled={unsubBusy || !unsubEmail.trim()}
                className="shrink-0 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 disabled:opacity-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors"
              >
                {unsubBusy ? 'Updating...' : 'Unsubscribe'}
              </button>
            </form>
          </div>
        </div>
      )}

      {showNew && (
        <StudyCreationForm
          onClose={() => setShowNew(false)}
          onCreated={() => {
            setShowNew(false)
            void loadStudies()
          }}
        />
      )}
      {statusNotice && (
        <p
          id="dashboard-status-notice"
          role="status"
          className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-950"
        >
          {statusNotice}
        </p>
      )}
      {saveError && (
        <p role="alert" className="text-red-600 mb-4 text-sm">
          {saveError}
        </p>
      )}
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
              broadcastInfo={mailingSummary?.broadcastsByStudy[study.id]}
              announceLoading={announceLoadingStudyId === study.id}
              downloadingRecruitment={downloadingRecruitmentId === study.id}
              onStatus={status => updateStatus(study.id, status)}
              onDownloadRecruitment={() => void downloadRecruitmentEmail(study.id, study.title)}
              onOpenAnnounce={() => void openAnnouncementModal(study.id)}
            />
          ))}
        </div>
      )}

      {announceModal && (
        <div
          id="mailing-list-announce-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="announce-modal-heading"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase text-blue-700">
                  Manual Course Launch Announcement
                </p>
                <h2 id="announce-modal-heading" className="text-lg font-bold text-slate-950 mt-0.5">
                  {announceModal.studyTitle}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Active subscribers: <strong>{announceModal.activeSubscriberCount}</strong> ·
                  Available seats: <strong>{announceModal.remainingSeats.toLocaleString('en-US')}</strong>{' '}
                  of {announceModal.seatLimit.toLocaleString('en-US')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAnnounceModal(null)}
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
            </div>

            {!announceModal.canAnnounce && announceModal.ineligibleReason && (
              <div
                role="alert"
                className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-950"
              >
                {announceModal.ineligibleReason}
              </div>
            )}

            {announceModal.canAnnounce && announceModal.activeSubscriberCount === 0 && (
              <div
                id="announce-zero-subscribers-notice"
                role="status"
                className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700"
              >
                There are currently <strong>0 active subscribers</strong> on the mailing list. Once prospective learners subscribe on the homepage, you can send this launch announcement here.
              </div>
            )}

            {announceModal.previousBroadcastCount > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 space-y-2 text-xs text-amber-950">
                <p>
                  <strong>Already announced ({announceModal.previousBroadcastCount}x):</strong> Last
                  queued{' '}
                  {announceModal.lastBroadcastAt
                    ? new Date(announceModal.lastBroadcastAt).toLocaleString()
                    : 'previously'}
                  .
                </p>
                <label className="flex items-center gap-2 cursor-pointer font-medium">
                  <input
                    id="confirm-resend-announcement-checkbox"
                    type="checkbox"
                    checked={allowResendChecked}
                    onChange={e => setAllowResendChecked(e.target.checked)}
                  />
                  <span>Confirm sending another announcement for this study</span>
                </label>
              </div>
            )}

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5 text-xs">
              <div>
                <span className="font-semibold text-slate-700">Subject: </span>
                <span className="text-slate-950 font-medium">{announceModal.preview.subject}</span>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-xs leading-6 text-slate-800 border-t border-slate-200 pt-2.5">
                {announceModal.preview.text}
              </pre>
            </div>

            {announceModalError && (
              <p
                id="announce-modal-error"
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700"
              >
                {announceModalError}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setAnnounceModal(null)}
                className="rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                id="confirm-send-announcement-btn"
                type="button"
                disabled={
                  sendingAnnouncement ||
                  !announceModal.canAnnounce ||
                  announceModal.activeSubscriberCount === 0 ||
                  (announceModal.previousBroadcastCount > 0 && !allowResendChecked)
                }
                onClick={() => void confirmSendAnnouncement()}
                className="rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-5 py-2 text-xs font-semibold text-white transition-colors"
              >
                {sendingAnnouncement
                  ? 'Queueing emails...'
                  : `Send Announcement to ${announceModal.activeSubscriberCount} Subscriber${announceModal.activeSubscriberCount === 1 ? '' : 's'}`}
              </button>
            </div>
          </div>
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
  broadcastInfo,
  announceLoading,
  downloadingRecruitment,
  onStatus,
  onDownloadRecruitment,
  onOpenAnnounce,
}: {
  study: Study
  participants: number
  seats: number
  broadcastInfo?: { broadcastCount: number; lastSentAt: string; lastQueuedCount: number }
  announceLoading: boolean
  downloadingRecruitment: boolean
  onStatus: (status: StudyStatus) => void
  onDownloadRecruitment: () => void
  onOpenAnnounce: () => void
}) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 overflow-hidden">
      <div className="flex flex-col lg:flex-row items-start justify-between gap-4 mb-4">
        <div className="w-full flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-1 flex-wrap">
            <h3 className="font-semibold text-slate-900">{study.title}</h3>
            <span
              className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${STATUS_COLORS[study.status]}`}
            >
              {study.status}
            </span>
            {study.has_background_check && (
              <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-amber-100 text-amber-700">
                Eligibility screener
              </span>
            )}
            {broadcastInfo && (
              <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-blue-50 text-blue-700">
                Mailing list notified ({broadcastInfo.lastQueuedCount} queued)
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 line-clamp-2 break-words">{study.description}</p>
          <div className="flex flex-wrap gap-2 mt-2">
            <span className="text-xs bg-blue-50 text-blue-700 rounded-full px-2 py-0.5">
              {study.course_domain}
            </span>
            <span className="text-xs bg-slate-100 text-slate-600 rounded-full px-2 py-0.5 capitalize">
              {study.difficulty}
            </span>
            <span className="text-xs bg-green-50 text-green-700 rounded-full px-2 py-0.5">
              {study.incentive_summary}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-2">
            {participants}/{seats} consented (including later ineligible or withdrawn)
            {study.enrollment_opens_at &&
              ` · opens ${new Date(study.enrollment_opens_at).toLocaleString()}`}
            {study.enrollment_closes_at &&
              ` · closes ${new Date(study.enrollment_closes_at).toLocaleString()}`}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap justify-end">
          {study.status === 'draft' && (
            <ActionButton label="Launch" onClick={() => onStatus('active')} tone="green" />
          )}
          {study.status === 'active' && (
            <ActionButton label="Pause" onClick={() => onStatus('paused')} tone="slate" />
          )}
          {study.status === 'paused' && (
            <ActionButton label="Resume" onClick={() => onStatus('active')} tone="green" />
          )}
          {study.status !== 'closed' && (
            <ActionButton label="Close" onClick={() => onStatus('closed')} tone="slate" />
          )}
        </div>
      </div>
      <div className="flex items-center gap-2 flex-wrap border-t border-slate-100 pt-3">
        <DashboardLink href={`/dashboard/studies/${study.id}/conditions`} label="Conditions" />
        <DashboardLink href={`/dashboard/studies/${study.id}/surveys`} label="Surveys" />
        <DashboardLink
          href={`/dashboard/studies/${study.id}/background-check`}
          label="Eligibility screener"
        />
        <DashboardLink href={`/dashboard/studies/${study.id}/participants`} label="Participants" />
        <button
          type="button"
          disabled={downloadingRecruitment}
          onClick={onDownloadRecruitment}
          className="text-xs bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 rounded-lg px-3 py-1.5"
        >
          {downloadingRecruitment ? 'Preparing...' : 'Download recruitment email'}
        </button>
        {study.status === 'active' && (
          <button
            id={`announce-study-btn-${study.id}`}
            type="button"
            disabled={announceLoading}
            onClick={onOpenAnnounce}
            className="text-xs bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold rounded-lg px-3 py-1.5 transition-colors"
          >
            {announceLoading ? 'Loading preview...' : 'Send mailing list announcement'}
          </button>
        )}
      </div>
    </div>
  )
}

function ActionButton({
  label,
  onClick,
  tone,
}: {
  label: string
  onClick: () => void
  tone: 'green' | 'slate'
}) {
  const classes =
    tone === 'green'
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
    <Link
      href={href}
      className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg px-3 py-1.5"
    >
      {label}
    </Link>
  )
}
