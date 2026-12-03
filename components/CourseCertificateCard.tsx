'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { withBasePath } from '@/lib/base-path'
import {
  CERTIFICATE_SCORE_THRESHOLD_PCT,
  formatCertificateIssuedDate,
  renderCertificateSvg,
  renderPrintableCertificateHtml,
  type CourseCertificateView,
  type StudyCertificateEligibilityStatus,
} from '@/lib/certificate-template'

export function downloadCertificateSvgFile(cert: CourseCertificateView) {
  const svg = renderCertificateSvg(cert)
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${cert.certificateCode}.svg`
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function openPrintableCertificateWindow(cert: CourseCertificateView) {
  const html = renderPrintableCertificateHtml(cert)
  try {
    const win = window.open('', '_blank', 'noopener,noreferrer,width=1160,height=860')
    if (win) {
      win.document.open()
      win.document.write(html)
      win.document.close()
      return
    }
  } catch {
    // Fallback to in-page print when popups are restricted
  }
  try {
    window.print()
  } catch {
    // Ignore
  }
}

export function CourseCertificateCard({
  certificate,
  defaultExpanded = true,
  hideShareControls = false,
}: {
  certificate: CourseCertificateView
  defaultExpanded?: boolean
  hideShareControls?: boolean
}) {
  const [expanded, setExpanded] = useState(defaultExpanded)
  const [copiedLink, setCopiedLink] = useState(false)

  const svgDataUri = useMemo(() => {
    const svg = renderCertificateSvg(certificate)
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  }, [certificate])

  const verificationRoute = useMemo(() => {
    if (!certificate.verificationId) return null
    return `/verify-certificate?certificate_id=${encodeURIComponent(certificate.verificationId)}`
  }, [certificate.verificationId])

  const handleCopyVerificationLink = useCallback(async () => {
    if (!verificationRoute || typeof window === 'undefined') return
    const isHashPreview = window.location.hash.startsWith('#/')
    const absoluteUrl = isHashPreview
      ? `${window.location.origin}${window.location.pathname}#${verificationRoute}`
      : new URL(withBasePath(verificationRoute), window.location.origin).toString()
    try {
      await navigator.clipboard.writeText(absoluteUrl)
      setCopiedLink(true)
      window.setTimeout(() => setCopiedLink(false), 2200)
    } catch {
      // Clipboard API unavailable
    }
  }, [verificationRoute])

  return (
    <div
      id={`certificate-card-${certificate.certificateCode}`}
      className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5 sm:p-6 space-y-4 shadow-2xs"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-emerald-100 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-900">
              Certificate Earned · {certificate.qualifyingScorePct}% Quiz Score
            </span>
            <span className="text-xs font-mono text-slate-500">{certificate.certificateCode}</span>
          </div>
          <h3 className="text-base sm:text-lg font-bold text-slate-950">
            {certificate.courseTitle}
          </h3>
          <p className="text-xs text-slate-600">
            Issued to <strong className="font-semibold text-slate-800">{certificate.recipientName}</strong> on{' '}
            {formatCertificateIssuedDate(certificate.issuedAt)} · {certificate.courseDomain}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!defaultExpanded && (
            <button
              type="button"
              onClick={() => setExpanded(v => !v)}
              className="rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors"
            >
              {expanded ? 'Hide Preview' : 'View Certificate'}
            </button>
          )}
          {!hideShareControls && verificationRoute && (
            <>
              <Link
                href={verificationRoute}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl border border-emerald-300 bg-white hover:bg-emerald-50 text-emerald-900 px-3.5 py-2 text-xs font-semibold transition-colors"
              >
                Verify Link
              </Link>
              <button
                type="button"
                onClick={() => void handleCopyVerificationLink()}
                className="rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-3.5 py-2 text-xs font-semibold transition-colors"
              >
                {copiedLink ? 'Verification Link Copied' : 'Copy Verify URL'}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => openPrintableCertificateWindow(certificate)}
            className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 text-xs font-semibold transition-colors"
          >
            Print / Save as PDF
          </button>
          <button
            type="button"
            onClick={() => downloadCertificateSvgFile(certificate)}
            className="rounded-xl border border-blue-200 bg-white hover:bg-blue-50 text-blue-700 px-4 py-2 text-xs font-semibold transition-colors"
          >
            Download Certificate (.svg)
          </button>
        </div>
      </div>

      {expanded && (
        <div className="rounded-xl overflow-hidden border border-slate-200 bg-white shadow-xs">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={svgDataUri}
            alt={`Course Completion Certificate for ${certificate.recipientName} in ${certificate.courseTitle}`}
            className="w-full h-auto block"
          />
        </div>
      )}
    </div>
  )
}

export function StudyCompletionCertificateSection({
  studyId,
  isNativeCourse,
  refreshSignal = 0,
  onRevisitCourse,
}: {
  studyId: string
  isNativeCourse: boolean
  refreshSignal?: number
  onRevisitCourse?: (targetKind?: 'lesson' | 'post_quiz') => void
}) {
  const [status, setStatus] = useState<StudyCertificateEligibilityStatus | null>(null)
  const [loading, setLoading] = useState(isNativeCourse)

  const loadStatus = useCallback(async () => {
    if (!isNativeCourse) return
    try {
      const res = await fetch(
        withBasePath(`/api/certificates?studyId=${encodeURIComponent(studyId)}`),
        { cache: 'no-store' }
      )
      if (!res.ok) return
      const data = (await res.json()) as { status: StudyCertificateEligibilityStatus | null }
      setStatus(data.status)
    } finally {
      setLoading(false)
    }
  }, [isNativeCourse, studyId])

  useEffect(() => {
    void loadStatus()
  }, [loadStatus, refreshSignal])

  if (!isNativeCourse || loading || !status) return null

  if (status.earned && status.certificate) {
    return (
      <div className="mt-6">
        <CourseCertificateCard certificate={status.certificate} defaultExpanded />
      </div>
    )
  }

  const bestText =
    status.bestPostQuizScorePct != null ? `${status.bestPostQuizScorePct}%` : 'not yet recorded'

  return (
    <div
      id="certificate-threshold-notice"
      className="mt-6 rounded-2xl border border-amber-200 bg-amber-50/70 p-5 space-y-3 text-sm text-amber-950"
    >
      <p className="font-semibold">
        Course Completion Certificate: {CERTIFICATE_SCORE_THRESHOLD_PCT}% Quiz score required
      </p>
      <p className="text-xs sm:text-sm leading-6 text-amber-900">
        Your Post-Course Survey is complete, and your highest Quiz score so far is{' '}
        <strong>{bestText}</strong>. Retake the Post-Course Quiz and score{' '}
        <strong>{CERTIFICATE_SCORE_THRESHOLD_PCT}% or higher</strong> to unlock your downloadable
        Course Completion Certificate automatically.
      </p>
      {onRevisitCourse && (
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => onRevisitCourse('post_quiz')}
            className="rounded-xl bg-amber-700 hover:bg-amber-800 text-white px-4 py-2 text-xs font-semibold transition-colors"
          >
            Retake Post-Course Quiz →
          </button>
          <button
            type="button"
            onClick={() => onRevisitCourse('lesson')}
            className="rounded-xl border border-amber-300 bg-white hover:bg-amber-50 text-amber-950 px-4 py-2 text-xs font-semibold transition-colors"
          >
            Revisit learning materials
          </button>
        </div>
      )}
    </div>
  )
}
