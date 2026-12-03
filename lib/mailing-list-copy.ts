export const MAILING_LIST_CONTACT_EMAIL = 'gyadav@andrew.cmu.edu'
export const LEARNLAB_RESEARCH_PORTAL_URL = 'https://learnlab.org/researchexperimentation'

export const MAILING_LIST_SIGNUP_COPY = {
  eyebrow: 'Course announcements',
  heading: 'Sign up for our mailing list',
  body: 'Enter your email address to be notified when a new, no-cost LearnLab research course opens for enrollment. You decide separately whether to join each study when it opens.',
  finePrint:
    'Subscribing is optional and has no effect on study participation, course access, or certificate eligibility. Stored encrypted and separate from research records on CMU-managed servers only for these announcements; unsubscribe anytime.',
  inputLabel: 'Email address',
  inputPlaceholder: 'you@example.com',
  buttonLabel: 'Subscribe',
  successMessage: 'You’re on the list. We’ll email you when a new LearnLab research course opens.',
  unsubscribedMessage:
    'You have been unsubscribed and will not receive further LearnLab research course announcements.',
} as const

export interface CourseAnnouncementSpec {
  learningTopic: string
  description?: string | null
  seatLimit: number
  hasBackgroundCheck: boolean
  isNativeCourse: boolean
  certificateThresholdPct?: number
  postTestQuestionCount?: number | null
  hasOpenEndedPostTestItems?: boolean
  portalUrl?: string
  unsubscribeUrl?: string
}

export interface ComposedCourseAnnouncement {
  subject: string
  text: string
  html: string
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function normalizeLearningSummarySentence(learningTopic: string, description?: string | null): string {
  const topicLower = learningTopic.trim().toLowerCase()
  if (topicLower === 'theoretical cognitive task analysis') {
    return 'In this online course, you’ll learn to identify the knowledge and decisions involved in performing a task.'
  }
  if (
    topicLower.includes('quantitative cognitive task analysis') ||
    topicLower.includes('difficulty factors assessment')
  ) {
    return 'In this online course, you’ll learn to design and interpret Difficulty Factors Assessments to uncover hidden learning bottlenecks.'
  }
  const cleaned = (description ?? '').replace(/\s+/g, ' ').trim()
  if (!cleaned || /^learning topic:\s/i.test(cleaned)) {
    return `In this online course, you’ll explore core concepts and practical methods in ${learningTopic.trim()}.`
  }
  const firstSentenceMatch = cleaned.match(/^[^.!?]+[.!?]/)
  const sentence = firstSentenceMatch ? firstSentenceMatch[0].trim() : `${cleaned}.`
  return sentence
}

export function normalizeSubscriberEmail(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim().toLowerCase()
  if (!trimmed || trimmed.length > 254) return null
  if (/[\r\n\t\0\s<>(),;:\\"[\]]/.test(trimmed)) return null
  const parts = trimmed.split('@')
  if (parts.length !== 2) return null
  const [local, domain] = parts
  if (!local || local.length > 64 || !domain || domain.length < 3) return null
  if (!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(local)) return null
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(domain)) return null
  return trimmed
}

export function composeCourseAnnouncementEmail(
  spec: CourseAnnouncementSpec
): ComposedCourseAnnouncement {
  const topic = spec.learningTopic.trim()
  const seatLimitFormatted = Math.max(1, Math.floor(spec.seatLimit)).toLocaleString('en-US')
  const portalUrl = (spec.portalUrl ?? LEARNLAB_RESEARCH_PORTAL_URL).trim()
  const unsubscribeUrl = (spec.unsubscribeUrl ?? '[unique unsubscribe link]').trim()
  const thresholdPct = spec.certificateThresholdPct ?? 80

  const summarySentence = normalizeLearningSummarySentence(topic, spec.description)

  const postTestDescriptor = (() => {
    const qCount = spec.postTestQuestionCount
    const scoringAdj = spec.hasOpenEndedPostTestItems
      ? 'automatically evaluated'
      : 'automatically scored'
    if (qCount && qCount > 0) {
      return `${scoringAdj}, ${qCount}-question post-test`
    }
    return `${scoringAdj} post-test`
  })()

  const screeningSentence = spec.hasBackgroundCheck
    ? 'Eligibility screening follows consent.'
    : 'Study activities follow consent.'

  const platformSentence = spec.isNativeCourse
    ? 'This course takes place on LearnLab.'
    : 'If eligible, you follow the course link in your LearnLab account to Carnegie Mellon University’s Open Learning Initiative (OLI) platform, where you create or sign in to a separate OLI account using the same email address.'

  const subject = `New free LearnLab research course on ${topic} (${seatLimitFormatted} seats)`

  const p1 = `You asked LearnLab to let you know when a free research course opens. Enrollment is open for ${topic}. ${summarySentence}`
  const p2 = `Carnegie Mellon University’s LearnLab is conducting this study to compare ways of teaching the same topic. Up to ${seatLimitFormatted} adults may enroll. You may be eligible if you are 18 or older and can understand English study instructions. Participation is voluntary and unpaid. The course is free and carries no CMU academic credit.`
  const p3 = `You qualify for a free LearnLab certificate if you score ${thresholdPct}% or higher on any attempt at the ${postTestDescriptor}, including a retake. You receive the certificate only after you finish the study and submit the post-study survey.`
  const p4Text = `To review the study details, visit LearnLab Research Experimentation (${portalUrl}) and create or sign in to your LearnLab account. You’ll see the expected time, number of sessions and access period before deciding whether to consent. ${screeningSentence} ${platformSentence}`
  const p4Html = `To review the study details, <a href="${escapeHtml(portalUrl)}" style="color:#165579;text-decoration:underline;">visit LearnLab Research Experimentation</a> and create or sign in to your LearnLab account. You’ll see the expected time, number of sessions and access period before deciding whether to consent. ${escapeHtml(screeningSentence)} ${escapeHtml(platformSentence)}`

  const unsubText =
    unsubscribeUrl === '[unique unsubscribe link]'
      ? `To stop receiving these announcements, use your personal unsubscribe link ([unique unsubscribe link]) or email ${MAILING_LIST_CONTACT_EMAIL} with “Unsubscribe” in the subject line.`
      : `To stop receiving these announcements, use your personal unsubscribe link (${unsubscribeUrl}) or email ${MAILING_LIST_CONTACT_EMAIL} with “Unsubscribe” in the subject line.`

  const unsubHtml =
    unsubscribeUrl === '[unique unsubscribe link]'
      ? `To stop receiving these announcements, use your personal unsubscribe link ([unique unsubscribe link]) or email <a href="mailto:${MAILING_LIST_CONTACT_EMAIL}?subject=Unsubscribe" style="color:#165579;text-decoration:underline;">${MAILING_LIST_CONTACT_EMAIL}</a> with “Unsubscribe” in the subject line.`
      : `To stop receiving these announcements, <a href="${escapeHtml(unsubscribeUrl)}" style="color:#165579;text-decoration:underline;">unsubscribe immediately</a> or email <a href="mailto:${MAILING_LIST_CONTACT_EMAIL}?subject=Unsubscribe" style="color:#165579;text-decoration:underline;">${MAILING_LIST_CONTACT_EMAIL}</a> with “Unsubscribe” in the subject line.`

  const text = [
    'Hello,',
    '',
    p1,
    '',
    p2,
    '',
    p3,
    '',
    p4Text,
    '',
    'The LearnLab study team',
    'Carnegie Mellon University',
    '',
    unsubText,
  ].join('\n')

  const html = `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:24px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;line-height:1.6;font-size:15px;">
  <div style="max-width:620px;margin:0 auto;">
    <p style="margin:0 0 16px;">Hello,</p>
    <p style="margin:0 0 16px;">${escapeHtml(p1)}</p>
    <p style="margin:0 0 16px;">${escapeHtml(p2)}</p>
    <p style="margin:0 0 16px;">${escapeHtml(p3)}</p>
    <p style="margin:0 0 20px;">${p4Html}</p>
    <p style="margin:0 0 24px;">The LearnLab study team<br />Carnegie Mellon University</p>
    <hr style="border:0;border-top:1px solid #e2e8f0;margin:20px 0;" />
    <p style="margin:0;font-size:13px;color:#475569;">${unsubHtml}</p>
  </div>
</body>
</html>`

  return { subject, text, html }
}
