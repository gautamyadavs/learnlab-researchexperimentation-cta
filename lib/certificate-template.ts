export const CERTIFICATE_SCORE_THRESHOLD_PCT = 80
export const CERTIFICATE_TEMPLATE_VERSION = 'v1'

export interface CourseCertificateView {
  id: string
  certificateCode: string
  studyId: string
  conditionId?: string
  participantId: string
  recipientName: string
  recipientEmail: string
  courseTitle: string
  courseDomain: string
  learningTopic: string
  coursePackageId: string | null
  coursePackageVersion?: string
  routeVariant?: string | null
  qualifyingQuizAttemptId?: string
  qualifyingQuizFormId?: string
  qualifyingRawScore?: number
  qualifyingMaxScore?: number
  qualifyingScorePct: number
  thresholdScorePct: number
  courseCompletedAt?: string
  postSurveyCompletedAt: string
  issuedAt: string
  templateVersion: string
}

export interface StudyCertificateEligibilityStatus {
  earned: boolean
  certificate: CourseCertificateView | null
  thresholdScorePct: number
  bestPostQuizScorePct: number | null
  completedCourse: boolean
  completedPostSurvey: boolean
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export function formatCertificateIssuedDate(isoString: string): string {
  const parsed = new Date(isoString)
  if (Number.isNaN(parsed.getTime())) return isoString
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  })
}

function wrapSvgLines(text: string, maxCharsPerLine: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return ['']
  const lines: string[] = []
  let current = ''
  for (const w of words) {
    const next = current ? `${current} ${w}` : w
    if (next.length <= maxCharsPerLine || !current) {
      current = next
    } else {
      lines.push(current)
      current = w
      if (lines.length === maxLines - 1) break
    }
  }
  const consumedWords = lines.join(' ').split(/\s+/).filter(Boolean).length
  const remaining = words.slice(consumedWords).join(' ')
  if (remaining) {
    lines.push(
      remaining.length > maxCharsPerLine + 8
        ? `${remaining.slice(0, maxCharsPerLine + 5)}...`
        : remaining
    )
  } else if (current) {
    lines.push(current)
  }
  return lines.slice(0, maxLines)
}

/**
 * Single shared vector certificate template filled dynamically across ALL LearnLab studies.
 */
export function renderCertificateSvg(cert: CourseCertificateView): string {
  const issuedDate = formatCertificateIssuedDate(cert.issuedAt)
  const scoreFormatted = Number.isInteger(cert.qualifyingScorePct)
    ? `${cert.qualifyingScorePct}%`
    : `${cert.qualifyingScorePct.toFixed(1)}%`
  const titleLines = wrapSvgLines(cert.courseTitle, 52, 2)
  const titleYStart = titleLines.length === 1 ? 610 : 592

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1131" width="1600" height="1131" role="img" aria-label="Course Completion Certificate for ${escapeXml(cert.recipientName)}">
  <defs>
    <linearGradient id="certBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" />
      <stop offset="100%" stop-color="#f8fafc" />
    </linearGradient>
    <linearGradient id="accentBar" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#1e3a8a" />
      <stop offset="50%" stop-color="#1d4ed8" />
      <stop offset="100%" stop-color="#0f766e" />
    </linearGradient>
  </defs>

  <rect x="0" y="0" width="1600" height="1131" fill="url(#certBg)" />
  <rect x="44" y="44" width="1512" height="1043" rx="20" fill="none" stroke="#1e3a8a" stroke-width="5" />
  <rect x="62" y="62" width="1476" height="1007" rx="14" fill="none" stroke="#cbd5e1" stroke-width="2" />
  <rect x="62" y="62" width="1476" height="14" fill="url(#accentBar)" />

  <!-- Institution Header -->
  <text x="800" y="158" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="22" font-weight="bold" letter-spacing="4" fill="#1e3a8a">
    CARNEGIE MELLON UNIVERSITY · LEARNLAB
  </text>
  <text x="800" y="194" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="16" letter-spacing="2" fill="#64748b">
    DIGITAL LEARNING RESEARCH &amp; OPEN LEARNING MODULE
  </text>

  <!-- Main Certificate Heading -->
  <text x="800" y="292" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="54" font-weight="bold" fill="#0f172a">
    Certificate of Completion
  </text>
  <line x1="560" y1="324" x2="1040" y2="324" stroke="#cbd5e1" stroke-width="2" />

  <text x="800" y="384" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="21" fill="#475569">
    This certifies that
  </text>

  <!-- Recipient Name -->
  <text x="800" y="468" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="50" font-weight="bold" fill="#0f172a">
    ${escapeXml(cert.recipientName)}
  </text>
  <line x1="430" y1="494" x2="1170" y2="494" stroke="#94a3b8" stroke-width="1.5" />

  <text x="800" y="548" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="21" fill="#475569">
    has successfully completed the online learning module and post-course requirements for
  </text>

  <!-- Course Title (supports 1-2 wrapped lines) -->
  ${titleLines
    .map(
      (line, idx) =>
        `<text x="800" y="${titleYStart + idx * 44}" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="34" font-weight="bold" fill="#1e3a8a">${escapeXml(line)}</text>`
    )
    .join('\n  ')}

  <!-- Course Domain & Mastery Achievement -->
  <text x="800" y="692" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="19" font-weight="600" fill="#334155">
    Adapted from ${escapeXml(cert.courseDomain)}
  </text>

  <rect x="470" y="726" width="660" height="58" rx="29" fill="#eff6ff" stroke="#bfdbfe" stroke-width="1.5" />
  <text x="800" y="762" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="20" font-weight="600" fill="#1d4ed8">
    Post-Course Assessment Score: ${escapeXml(scoreFormatted)} (${cert.thresholdScorePct}% Mastery Standard Met)
  </text>

  <!-- Footer Metadata Columns -->
  <line x1="180" y1="888" x2="560" y2="888" stroke="#94a3b8" stroke-width="1.5" />
  <text x="370" y="920" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="18" font-weight="600" fill="#0f172a">
    ${escapeXml(issuedDate)}
  </text>
  <text x="370" y="948" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="14" letter-spacing="1.5" fill="#64748b">
    DATE ISSUED (UTC)
  </text>

  <!-- Center Seal -->
  <circle cx="800" cy="895" r="56" fill="#1e3a8a" />
  <circle cx="800" cy="895" r="47" fill="none" stroke="#93c5fd" stroke-width="2" />
  <text x="800" y="889" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="16" font-weight="bold" fill="#ffffff">
    CMU
  </text>
  <text x="800" y="911" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="12" font-weight="600" letter-spacing="1" fill="#dbeafe">
    LEARNLAB
  </text>

  <line x1="1040" y1="888" x2="1420" y2="888" stroke="#94a3b8" stroke-width="1.5" />
  <text x="1230" y="920" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace" font-size="18" font-weight="600" fill="#0f172a">
    ${escapeXml(cert.certificateCode)}
  </text>
  <text x="1230" y="948" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="14" letter-spacing="1.5" fill="#64748b">
    CERTIFICATE ID
  </text>

  <!-- Non-credit educational notice -->
  <text x="800" y="1026" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="14" fill="#64748b">
    Non-credit educational module completion record issued through LearnLab Research Experimentation · Carnegie Mellon University
  </text>
</svg>`
}

export function renderPrintableCertificateHtml(cert: CourseCertificateView): string {
  const svg = renderCertificateSvg(cert)
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Certificate - ${escapeXml(cert.courseTitle)} - ${escapeXml(cert.recipientName)}</title>
  <style>
    @page { size: landscape; margin: 0.35in; }
    html, body {
      margin: 0;
      padding: 0;
      background: #f1f5f9;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .toolbar {
      display: flex;
      justify-content: center;
      gap: 12px;
      padding: 14px;
      background: #0f172a;
      color: #fff;
    }
    .toolbar button {
      background: #2563eb;
      color: #fff;
      border: 0;
      border-radius: 8px;
      padding: 8px 18px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
    }
    .sheet {
      max-width: 1120px;
      margin: 20px auto;
      box-shadow: 0 12px 32px rgba(15, 23, 42, 0.14);
      background: #fff;
    }
    .sheet svg {
      display: block;
      width: 100%;
      height: auto;
    }
    @media print {
      html, body { background: #fff; }
      .toolbar { display: none !important; }
      .sheet { margin: 0; max-width: none; box-shadow: none; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <button type="button" onclick="window.print()">Print or Save as PDF</button>
  </div>
  <div class="sheet">${svg}</div>
</body>
</html>`
}
