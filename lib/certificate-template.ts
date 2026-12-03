import {
  CERT_BG_DATA_URI,
  CMU_LOGO_DATA_URI,
  GAUTAM_SIGNATURE_GLYPH_PATHS,
  GAUTAM_SIGNATURE_PLACEMENTS,
  KEN_SIGNATURE_DATA_URI,
  LEARNLAB_LOGO_DATA_URI,
} from './certificate-assets'

export const CERTIFICATE_SCORE_THRESHOLD_PCT = 80
export const CERTIFICATE_TEMPLATE_VERSION = 'v2'

export interface CourseCertificateView {
  id: string
  certificateCode: string
  verificationId?: string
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

const SERIF_FONT_STACK = "'Times New Roman', 'Liberation Serif', Times, Georgia, serif"

// Coordinate mapping from Slide 6 (research_cert_2026) into LearnLab A4 landscape (841.89 x 595.28 pt)
const PANEL_SCALE = 819.21 / 823.02
const PANEL_ORIGIN_X = 89.54
const PANEL_ORIGIN_Y = 292.8
const CERT_OFFSET_X = 11.34 + 8.0
const CERT_OFFSET_Y = 320.0

function mapSlideX(slideX: number): number {
  return CERT_OFFSET_X + (slideX - PANEL_ORIGIN_X) * PANEL_SCALE
}

function mapSlideY(slideY: number): number {
  return CERT_OFFSET_Y + (slideY - PANEL_ORIGIN_Y) * PANEL_SCALE
}

/**
 * Shared CMU LearnLab Research Experimentation vector certificate template (v2).
 * Matches official LearnLab certificate layout + Slide 6 (research_cert_2026) signatures & wordmarks.
 */
export function renderCertificateSvg(cert: CourseCertificateView): string {
  const issuedDate = formatCertificateIssuedDate(cert.issuedAt)
  const recipientTrimmed = cert.recipientName.trim() || 'Learner'
  const recipientFontSize =
    recipientTrimmed.length > 44 ? 22 : recipientTrimmed.length > 34 ? 26 : 32

  const titleLines = wrapSvgLines(cert.courseTitle, 54, 2)
  const isSingleLineTitle = titleLines.length === 1
  const titleFontSize = isSingleLineTitle ? 23 : 20.5
  const titleYStart = isSingleLineTitle ? 237.92 : 226.0
  const titleLineStep = isSingleLineTitle ? 26.0 : 25.0
  const subtitleY = isSingleLineTitle ? 265.29 : 279.0

  const gautamSignaturePaths = GAUTAM_SIGNATURE_PLACEMENTS.map(item => {
    const d = GAUTAM_SIGNATURE_GLYPH_PATHS[item.k] ?? ''
    const tx = mapSlideX(item.x).toFixed(2)
    const ty = (mapSlideY(item.y) - 1.5).toFixed(2)
    return `<path transform="translate(${tx},${ty}) scale(${PANEL_SCALE.toFixed(4)})" d="${d}" />`
  }).join('\n    ')

  const sigLineY = mapSlideY(364.75)
  const gautamLineX1 = mapSlideX(233.28)
  const gautamLineX2 = mapSlideX(233.28 + 212.46)
  const gautamCenterX = (gautamLineX1 + gautamLineX2) / 2

  const kenLineX1 = mapSlideX(526.2)
  const kenLineX2 = mapSlideX(526.2 + 212.46)
  const kenCenterX = (kenLineX1 + kenLineX2) / 2

  const kenSigX = mapSlideX(568.73)
  const kenSigY = mapSlideY(331.0)
  const kenSigW = 127.51 * PANEL_SCALE
  const kenSigH = 38.25 * PANEL_SCALE

  const learnlabLogoX = mapSlideX(236.22)
  const learnlabLogoY = mapSlideY(448.11)
  const learnlabLogoW = 191.93 * PANEL_SCALE
  const learnlabLogoH = 37.51 * PANEL_SCALE

  const cmuLogoX = mapSlideX(522.05)
  const cmuLogoY = mapSlideY(460.48)
  const cmuLogoW = 293.23 * PANEL_SCALE
  const cmuLogoH = 25.8 * PANEL_SCALE

  const labelLine1Y = sigLineY + 14.5
  const labelLineStep = 13.5

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 841.89 595.28" width="1684" height="1191" role="img" aria-label="Certificate of Completion for ${escapeXml(recipientTrimmed)}">
  <rect x="0" y="0" width="841.89" height="595.28" fill="#ffffff" />
  <image x="11.34" y="11.34" width="819.21" height="572.60" preserveAspectRatio="none" href="${CERT_BG_DATA_URI}" />

  <!-- Official LearnLab Double Olive-Gold Frame -->
  <rect x="2.83" y="2.83" width="836.22" height="589.61" fill="none" stroke="#9A9A00" stroke-width="2.83" />
  <rect x="8.50" y="8.50" width="824.88" height="578.27" fill="none" stroke="#9A9A00" stroke-width="1.42" />

  <!-- Certificate Heading & Recipient Presentation -->
  <text x="420.95" y="60.41" text-anchor="middle" font-family="${SERIF_FONT_STACK}" font-size="36" font-weight="700" fill="#9A9A00">Certificate of Completion</text>
  <text x="420.95" y="88.12" text-anchor="middle" font-family="${SERIF_FONT_STACK}" font-size="15" font-weight="400" fill="#000000">This certificate is presented to</text>
  <text x="420.95" y="141.41" text-anchor="middle" font-family="${SERIF_FONT_STACK}" font-size="${recipientFontSize}" font-weight="700" font-style="italic" fill="#000000">${escapeXml(recipientTrimmed)}</text>
  <text x="420.95" y="188.75" text-anchor="middle" font-family="${SERIF_FONT_STACK}" font-size="15" font-weight="700" fill="#000000">on ${escapeXml(issuedDate)} for successfully completing</text>

  <!-- Course / Module Title -->
  ${titleLines
    .map(
      (line, idx) =>
        `<text x="420.95" y="${(titleYStart + idx * titleLineStep).toFixed(2)}" text-anchor="middle" font-family="${SERIF_FONT_STACK}" font-size="${titleFontSize}" font-weight="700" fill="#000000">${escapeXml(line)}</text>`
    )
    .join('\n  ')}
  <text x="420.95" y="${subtitleY.toFixed(2)}" text-anchor="middle" font-family="${SERIF_FONT_STACK}" font-size="15" font-weight="400" fill="#000000">An online evidence-based course offered by LearnLab at Carnegie Mellon University</text>

  <!-- Left Signatory: Gautam Yadav, Assistant Director, Learning Sciences (Slide 6: research_cert_2026) -->
  <g fill="#0A0A0A">
    ${gautamSignaturePaths}
  </g>
  <line x1="${gautamLineX1.toFixed(2)}" y1="${sigLineY.toFixed(2)}" x2="${gautamLineX2.toFixed(2)}" y2="${sigLineY.toFixed(2)}" stroke="#9A9A00" stroke-width="1.05" />
  <text x="${gautamCenterX.toFixed(2)}" y="${labelLine1Y.toFixed(2)}" text-anchor="middle" font-family="${SERIF_FONT_STACK}" font-size="11.5" fill="#000000">Gautam Yadav</text>
  <text x="${gautamCenterX.toFixed(2)}" y="${(labelLine1Y + labelLineStep).toFixed(2)}" text-anchor="middle" font-family="${SERIF_FONT_STACK}" font-size="11.5" fill="#000000">Assistant Director, Learning Sciences</text>
  <text x="${gautamCenterX.toFixed(2)}" y="${(labelLine1Y + 2 * labelLineStep).toFixed(2)}" text-anchor="middle" font-family="${SERIF_FONT_STACK}" font-size="11.5" fill="#000000">LearnLab, Carnegie Mellon University</text>

  <!-- Right Signatory: Ken Koedinger, Director, LearnLab (Slide 6: research_cert_2026) -->
  <image x="${kenSigX.toFixed(2)}" y="${kenSigY.toFixed(2)}" width="${kenSigW.toFixed(2)}" height="${kenSigH.toFixed(2)}" preserveAspectRatio="xMidYMid meet" href="${KEN_SIGNATURE_DATA_URI}" />
  <line x1="${kenLineX1.toFixed(2)}" y1="${sigLineY.toFixed(2)}" x2="${kenLineX2.toFixed(2)}" y2="${sigLineY.toFixed(2)}" stroke="#9A9A00" stroke-width="1.05" />
  <text x="${kenCenterX.toFixed(2)}" y="${labelLine1Y.toFixed(2)}" text-anchor="middle" font-family="${SERIF_FONT_STACK}" font-size="11.5" fill="#000000">Ken Koedinger</text>
  <text x="${kenCenterX.toFixed(2)}" y="${(labelLine1Y + labelLineStep).toFixed(2)}" text-anchor="middle" font-family="${SERIF_FONT_STACK}" font-size="11.5" fill="#000000">Director, LearnLab</text>
  <text x="${kenCenterX.toFixed(2)}" y="${(labelLine1Y + 2 * labelLineStep).toFixed(2)}" text-anchor="middle" font-family="${SERIF_FONT_STACK}" font-size="11.5" fill="#000000">Carnegie Mellon University</text>

  <!-- Official LearnLab & Carnegie Mellon University Wordmarks -->
  <image x="${learnlabLogoX.toFixed(2)}" y="${learnlabLogoY.toFixed(2)}" width="${learnlabLogoW.toFixed(2)}" height="${learnlabLogoH.toFixed(2)}" preserveAspectRatio="xMidYMid meet" href="${LEARNLAB_LOGO_DATA_URI}" />
  <image x="${cmuLogoX.toFixed(2)}" y="${cmuLogoY.toFixed(2)}" width="${cmuLogoW.toFixed(2)}" height="${cmuLogoH.toFixed(2)}" preserveAspectRatio="xMidYMid meet" href="${CMU_LOGO_DATA_URI}" />

  <!-- Certificate ID & LearnLab Validity Notice -->
  <text x="18.00" y="578.43" text-anchor="start" font-family="${SERIF_FONT_STACK}" font-size="9.5" font-style="italic" fill="#334155">Certificate ID: ${escapeXml(cert.certificateCode)}</text>
  <text x="823.89" y="578.43" text-anchor="end" font-family="${SERIF_FONT_STACK}" font-size="10" font-weight="700" font-style="italic" fill="#000000">This certificate is valid if only viewed on LearnLab.org or a Carnegie Mellon University website.</text>
</svg>`
}

export function renderPrintableCertificateHtml(cert: CourseCertificateView): string {
  const svg = renderCertificateSvg(cert)
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Certificate of Completion - ${escapeXml(cert.courseTitle)} - ${escapeXml(cert.recipientName)}</title>
  <style>
    @page { size: 297mm 210mm; margin: 0; }
    html, body {
      margin: 0;
      padding: 0;
      background: #f1f5f9;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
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
      .sheet { margin: 0; max-width: none; width: 100%; box-shadow: none; }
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
