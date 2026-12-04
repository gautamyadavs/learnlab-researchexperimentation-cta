'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ApprovedConsentBody } from '@/components/ApprovedConsentBody'
import { StudyCompletionCertificateSection } from '@/components/CourseCertificateCard'
import { NativeCoursePlayer } from '@/components/course/NativeCoursePlayer'
import { accountClient } from '@/lib/account-client'
import { Condition, SurveyQuestion } from '@/lib/types'
import {
  QuestionLike,
  QuestionRenderer,
} from '@/components/survey/QuestionRenderer'
import {
  CONSENT_AFFIRMATIONS,
  CONSENT_PDF_PATH,
  preConsentText,
  questionApplies,
} from '@/lib/irb'
import { withBasePath } from '@/lib/base-path'
import { responsesForSurvey } from '@/lib/survey-responses'
import { PRE_STUDY_LABEL, STUDY_NOT_AVAILABLE_TITLE, STUDY_NOT_AVAILABLE_MESSAGE } from '@/lib/learner-study-copy'

type CourseStep =
  | 'pre_consent'
  | 'declined'
  | 'expired'
  | 'withdrawn'
  | 'loading'
  | 'unavailable'
  | 'screener'
  | 'disqualified'
  | 'consent'
  | 'pre_survey'
  | 'course'
  | 'post_survey'
  | 'complete'

type StudyInfo = {
  id: string
  title: string
  description: string
  learning_topic: string
  session_count: number
  access_window: string
  consent_text: string
  course_domain: string
  course_topics: string[]
  difficulty: string
  estimated_minutes: number
  format: string
  prerequisites: string
  learning_outcomes: string[]
  incentive_summary: string
  has_background_check: boolean
  irb_protocol: string
  consent_version: number
}

type ParticipantState = {
  id: string
  condition_id: string | null
  access_expires_at: string | null
  withdrawn_at: string | null
  consent_given_at: string | null
  completed_pre_survey: boolean
  completed_course: boolean
  completed_post_survey: boolean
}

type Availability = {
  badge: string
  reason: string
  canEnroll: boolean
}

type StudyConsent = {
  consent_version: number
  consented_at: string
}

type CoursePayload = {
  accountEmail: string
  study: StudyInfo
  participant: ParticipantState | null
  studyConsent: StudyConsent | null
  consentWithdrawn?: boolean
  condition: Condition | null
  surveyQuestions: SurveyQuestion[]
  screenerQuestions: QuestionLike[]
  disqualified: boolean
  accessExpired: boolean
  availability: Availability
}

function stepLabel(step: CourseStep) {
  const labels: Record<CourseStep, string> = {
    pre_consent: 'Study information',
    declined: '',
    expired: '',
    withdrawn: '',
    loading: '',
    unavailable: '',
    screener: PRE_STUDY_LABEL,
    disqualified: '',
    consent: 'Consent',
    pre_survey: 'Pre-survey',
    course: 'Course',
    post_survey: 'Post-survey',
    complete: 'Complete',
  }
  return labels[step]
}

export default function StudentCoursePage() {
  const router = useRouter()
  const { studyId } = useParams<{ studyId: string }>()
  const [payload, setPayload] = useState<CoursePayload | null>(null)
  const [step, setStep] = useState<CourseStep>('loading')
  const [screenerAnswers, setScreenerAnswers] = useState<
    Record<string, string>
  >({})
  const [surveyAnswers, setSurveyAnswers] = useState<Record<string, string>>({})
  const [affirmations, setAffirmations] = useState<string[]>(['', '', ''])
  const [reviewedInformation, setReviewedInformation] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [certRefreshSeed, setCertRefreshSeed] = useState(0)
  const [revisitingCourse, setRevisitingCourse] = useState(false)
  const [revisitInitialKind, setRevisitInitialKind] = useState<'lesson' | 'post_quiz'>('lesson')
  const [showWithdrawConfirm, setShowWithdrawConfirm] = useState(false)
  const [withdrawing, setWithdrawing] = useState(false)
  const [withinActiveAttempt, setWithinActiveAttempt] = useState(false)
  const [isResearcherPreview, setIsResearcherPreview] = useState(false)

  useEffect(() => {
    function onAttemptState(e: Event) {
      const custom = e as CustomEvent<{ active?: boolean }>
      setWithinActiveAttempt(Boolean(custom.detail?.active))
    }
    window.addEventListener('learnlab:active-attempt', onAttemptState)
    return () => window.removeEventListener('learnlab:active-attempt', onAttemptState)
  }, [])

  const preQuestions = useMemo(
    () =>
      payload?.surveyQuestions.filter(
        (question) => question.survey_type === 'pre'
      ) ?? [],
    [payload]
  )
  const postQuestions = useMemo(
    () =>
      payload?.surveyQuestions.filter(
        (question) => question.survey_type === 'post'
      ) ?? [],
    [payload]
  )

  const visibleSteps = useMemo(() => {
    if (!payload) return []
    const steps: string[] = []
    if (!payload.participant) steps.push('Study information')
    if (!payload.participant) steps.push('Consent')
    if (!payload.participant && payload.study.has_background_check)
      steps.push(PRE_STUDY_LABEL)
    if (preQuestions.length > 0) steps.push('Pre-survey')
    steps.push('Course')
    if (postQuestions.length > 0) steps.push('Post-survey')
    return steps
  }, [payload, postQuestions.length, preQuestions.length])

  const chooseStep = useCallback((data: CoursePayload): CourseStep => {
    if (data.accessExpired) return 'expired'
    if (data.participant?.withdrawn_at || data.consentWithdrawn) return 'withdrawn'
    if (data.disqualified) return 'disqualified'
    if (!data.participant && !data.availability.canEnroll) return 'unavailable'
    if (!data.participant && !data.studyConsent) return 'pre_consent'
    if (!data.participant && data.screenerQuestions.length > 0)
      return 'screener'
    if (!data.participant) return 'consent'
    if (!data.participant.consent_given_at) return 'consent'
    const pre = data.surveyQuestions.filter(
      (question) => question.survey_type === 'pre'
    )
    const post = data.surveyQuestions.filter(
      (question) => question.survey_type === 'post'
    )
    if (pre.length > 0 && !data.participant.completed_pre_survey)
      return 'pre_survey'
    if (!data.participant.completed_course) return 'course'
    if (post.length > 0 && !data.participant.completed_post_survey)
      return 'post_survey'
    return 'complete'
  }, [])

  const loadCourse = useCallback(async () => {
    const {
      data: { session },
    } = await accountClient.auth.getSession()
    if (!session) {
      router.push(`/student/login?redirect=/student/courses/${studyId}`)
      return
    }
    setIsResearcherPreview(session.user?.user_metadata?.account_type === 'researcher')

    const res = await fetch(
      withBasePath(`/api/student-course?studyId=${studyId}`),
      {
        headers: {  },
      }
    )
    if (!res.ok) {
      router.push('/student/portal')
      return
    }
    const data = (await res.json()) as CoursePayload
    setPayload(data)
    setStep(chooseStep(data))
  }, [chooseStep, router, studyId])

  useEffect(() => {
    const id = window.setTimeout(() => {
      void loadCourse()
    }, 0)
    return () => window.clearTimeout(id)
  }, [loadCourse])

  async function handleScreenerContinue() {
    setError('')
    const unanswered = (payload?.screenerQuestions ?? []).filter(
      (question) =>
        question.question_type !== 'short_text' &&
        !screenerAnswers[question.id]?.trim()
    )
    if (unanswered.length > 0) {
      setError('Please answer every pre-study question.')
      return
    }
    await submitEnrollment()
  }

  async function declineConsent(next: string[]) {
    setStep('declined')
    const {
      data: { session },
    } = await accountClient.auth.getSession()
    if (!session || !payload) return
    const res = await fetch(withBasePath('/api/student-consent'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',

      },
      body: JSON.stringify({
        studyId,
        consentVersion: payload.study.consent_version,
        affirmations: next,
        preConsentSnapshot: reviewedInformation,
      }),
    })
    if (!res.ok)
      setError(
        'Research activities have stopped. Your response could not be saved; contact the study team if you need help.'
      )
  }

  async function handleConsent() {
    if (
      !payload ||
      (!payload.studyConsent && affirmations.some((value) => value !== 'Yes'))
    )
      return
    setSubmitting(true)
    setError('')
    const {
      data: { session },
    } = await accountClient.auth.getSession()
    if (!session) {
      setSubmitting(false)
      return
    }

    if (!payload.studyConsent) {
      const consentRes = await fetch(withBasePath('/api/student-consent'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',

        },
        body: JSON.stringify({
          studyId,
          consentVersion: payload.study.consent_version,
          affirmations,
          preConsentSnapshot: reviewedInformation,
        }),
      })

      const consentData = (await consentRes.json()) as {
        error?: string
        code?: string
      }
      if (!consentRes.ok) {
        setError(consentData.error ?? 'Could not record consent.')
        setSubmitting(false)
        return
      }
    }

    if (payload.study.has_background_check) {
      await loadCourse()
      setSubmitting(false)
      return
    }

    await submitEnrollment()
  }

  async function submitEnrollment() {
    if (!payload) return
    setSubmitting(true)
    setError('')
    const {
      data: { session },
    } = await accountClient.auth.getSession()
    if (!session) {
      setSubmitting(false)
      return
    }

    const res = await fetch(withBasePath('/api/student-enroll'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',

      },
      body: JSON.stringify({
        studyId,
        screenerAnswers: Object.entries(screenerAnswers).map(
          ([questionId, responseValue]) => ({
            questionId,
            responseValue,
          })
        ),
        consentVersion: payload.study.consent_version,
      }),
    })

    const data = (await res.json()) as { error?: string; code?: string }
    if (!res.ok) {
      setSubmitting(false)
      if (data.code === 'ineligible') {
        setStep('disqualified')
        return
      }
      if (
        data.code === 'consent_required' ||
        data.code === 'consent_version_mismatch'
      ) {
        await loadCourse()
        setStep('pre_consent')
      }
      setError(data.error ?? 'Enrollment is not available right now.')
      return
    }

    await loadCourse()
    setSubmitting(false)
  }

  async function submitProgress(
    action: 'pre_survey' | 'course_complete' | 'post_survey'
  ) {
    if (!payload?.participant) return
    setSubmitting(true)
    setError('')
    const {
      data: { session },
    } = await accountClient.auth.getSession()
    if (!session) {
      setSubmitting(false)
      setError('Sign in again to save your progress.')
      return
    }

    const res = await fetch(withBasePath('/api/student-progress'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',

      },
      body: JSON.stringify({
        participantId: payload.participant.id,
        action,
        responses: action === 'course_complete'
          ? []
          : responsesForSurvey(action === 'pre_survey' ? preQuestions : postQuestions, surveyAnswers),
      }),
    })

    const data = (await res.json()) as { error?: string }
    if (!res.ok) {
      setError(data.error ?? 'Could not save progress.')
      setSubmitting(false)
      return
    }

    setSurveyAnswers({})
    await loadCourse()
    setSubmitting(false)
  }

  async function handleStudyWithdrawal() {
    setWithdrawing(true)
    setError('')
    try {
      const res = await fetch(withBasePath('/api/withdraw'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studyId }),
      })
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string }
        setError(data.error ?? 'Unable to record withdrawal right now. Please try again.')
        setWithdrawing(false)
        return
      }
      setShowWithdrawConfirm(false)
      setRevisitingCourse(false)
      await loadCourse()
    } catch {
      setError('Unable to record withdrawal right now. Please try again.')
    } finally {
      setWithdrawing(false)
    }
  }

  const currentLabel = stepLabel(step)
  const stepIndex = visibleSteps.indexOf(currentLabel)

  if (step === 'loading' || !payload) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-20 text-center text-slate-400">
        Loading...
      </main>
    )
  }

  const isNativeCourse = payload.condition?.delivery_mode === 'native_course'
  const canShowWithdrawFooter =
    !withinActiveAttempt &&
    Boolean(payload.studyConsent || payload.participant) &&
    !payload.participant?.withdrawn_at &&
    !payload.consentWithdrawn &&
    !payload.accessExpired &&
    !['pre_consent', 'consent', 'declined', 'withdrawn', 'expired', 'unavailable', 'disqualified', 'loading'].includes(step)

  if (step === 'course' && isNativeCourse && payload.participant) {
    return (
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 pb-24">
        {error && (
          <p
            role="alert"
            className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs px-5 py-7 sm:px-10 sm:py-9">
          <NativeCoursePlayer
            participantId={payload.participant.id}
            mode="active_study"
            onFinishCourse={() => submitProgress('course_complete')}
            submittingFinish={submitting}
          />
        </div>
        {canShowWithdrawFooter && (
          <LearnerStudyWithdrawalFooter
            open={showWithdrawConfirm}
            withdrawing={withdrawing}
            onOpen={() => setShowWithdrawConfirm(true)}
            onCancel={() => setShowWithdrawConfirm(false)}
            onConfirm={() => void handleStudyWithdrawal()}
          />
        )}
      </main>
    )
  }

  if (step === 'complete' && revisitingCourse && payload.condition && payload.participant) {
    return (
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 pb-24">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <button
            id="back-to-certificate-btn"
            type="button"
            onClick={() => setRevisitingCourse(false)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-800 transition-colors"
          >
            ← Back to certificate &amp; completion summary
          </button>
          <Link
            href="/student/portal"
            className="text-xs sm:text-sm text-slate-500 hover:text-blue-600 transition-colors"
          >
            Return to portal
          </Link>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs px-5 py-7 sm:px-10 sm:py-9">
          {payload.condition.delivery_mode === 'native_course' ? (
            <NativeCoursePlayer
              participantId={payload.participant.id}
              mode="revisit"
              initialTargetKind={revisitInitialKind}
              onQuizAttemptEvaluated={() => setCertRefreshSeed(n => n + 1)}
            />
          ) : (
            <CourseEmbed url={payload.condition.course_url} />
          )}
        </div>
      </main>
    )
  }

  return (
    <main className={`${isNativeCourse ? 'max-w-4xl' : 'max-w-3xl'} mx-auto px-4 py-10 pb-20`}>
      <Link
        href="/student/portal"
        className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-blue-600 mb-6 transition-colors"
      >
        Back to my courses
      </Link>

      <div className="mb-6">
        <div className="flex items-center gap-2 flex-wrap mb-2">
          <span className="text-xs bg-blue-100 text-blue-700 rounded-full px-2 py-0.5 font-medium">
            {payload.study.course_domain}
          </span>
          <span className="text-xs bg-green-100 text-green-700 rounded-full px-2 py-0.5 font-medium">
            {payload.study.incentive_summary}
          </span>
        </div>
        <h1 className="text-2xl font-bold text-slate-950">
          {payload.study.title}
        </h1>
      </div>

      {stepIndex >= 0 && (
        <div className="mb-8">
          <div className="flex items-center gap-1.5 sm:gap-2 mb-2">
            {visibleSteps.map((label, index) => (
              <div key={label} className="flex items-center gap-1.5 sm:gap-2 flex-1 min-w-0">
                <div
                  className={`w-6 h-6 sm:w-7 sm:h-7 shrink-0 rounded-full flex items-center justify-center text-[11px] sm:text-xs font-bold border-2 transition-all
                  ${
                    index < stepIndex
                      ? 'bg-blue-600 border-blue-600 text-white'
                      : index === stepIndex
                        ? 'border-blue-600 text-blue-600'
                        : 'border-slate-300 text-slate-400'
                  }`}
                >
                  {index < stepIndex ? '✓' : index + 1}
                </div>
                {index < visibleSteps.length - 1 && (
                  <div
                    className={`h-0.5 flex-1 ${index < stepIndex ? 'bg-blue-600' : 'bg-slate-200'}`}
                  />
                )}
              </div>
            ))}
          </div>
          <p className="text-sm text-slate-500">
            Step {stepIndex + 1} of {visibleSteps.length}:{' '}
            <span className="font-medium text-slate-700">{currentLabel}</span>
          </p>
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-sm border border-blue-100 p-4 sm:p-8">
        {step === 'pre_consent' && (
          <div>
            <h2 className="text-xl font-bold mb-4">Study information</h2>
            <p className="whitespace-pre-wrap text-sm leading-7">
              {preConsentText(payload.study)}
            </p>
            <button type="button" className="mt-4 block text-sm text-blue-600 underline" onClick={() => window.print()}>Print or save study information</button>
            <button
              className="mt-6 bg-blue-600 text-white rounded-xl px-5 py-2.5"
              onClick={() => {
                setReviewedInformation(preConsentText(payload.study))
                setAffirmations(['', '', ''])
                setStep('consent')
              }}
            >
              Read informed consent
            </button>
          </div>
        )}
        {step === 'declined' && error && (
          <p role="alert" className="text-sm text-red-700 mb-3">
            {error}
          </p>
        )}
        {step === 'declined' && (
          <CenteredState
            title="You have not consented"
            body="You will not proceed to research activities. You can leave this study without penalty."
            actionLabel="Return to portal"
            href="/student/portal"
          />
        )}
        {step === 'expired' && (
          <>
            <CenteredState
              title="Materials access has ended"
              body="Your study record remains in your history. The learning materials are no longer available because the access period has ended."
              actionLabel="Return to portal"
              href="/student/portal"
            />
            {payload.participant?.completed_course && (
              <StudyCompletionCertificateSection
                studyId={studyId}
                isNativeCourse={isNativeCourse}
                refreshSignal={certRefreshSeed}
              />
            )}
          </>
        )}
        {step === 'withdrawn' && (
          <div>
            <h2 className="text-xl font-bold mb-3">
              Research participation withdrawn
            </h2>
            <p className="text-sm text-slate-600 mb-4">
              {payload.condition && payload.participant
                ? 'You can revisit the learning material for the remainder of your access period. No further survey responses or research telemetry are recorded.'
                : 'Your formal withdrawal has been recorded. You will not proceed to further research procedures for this study.'}
            </p>
            {payload.condition && payload.participant ? (
              payload.condition.delivery_mode === 'native_course' ? (
                <NativeCoursePlayer
                  participantId={payload.participant.id}
                  mode="withdrawn"
                />
              ) : (
                <CourseEmbed url={payload.condition.course_url} />
              )
            ) : (
              <Link
                href="/student/portal"
                className="inline-block bg-blue-600 text-white rounded-xl px-5 py-2.5 text-sm font-medium hover:bg-blue-700"
              >
                Return to portal
              </Link>
            )}
          </div>
        )}
        {step === 'unavailable' && (
          <CenteredState
            title={payload.availability.badge}
            body={payload.availability.reason}
            actionLabel="Browse other courses"
            href="/courses"
          />
        )}

        {step === 'disqualified' && (
          <CenteredState
            title={STUDY_NOT_AVAILABLE_TITLE}
            body={STUDY_NOT_AVAILABLE_MESSAGE}
            actionLabel="Browse other courses"
            href="/courses"
          />
        )}

        {step === 'complete' && (
          <>
            <div className="text-center py-5">
              <h2 className="text-xl font-bold text-slate-900 mb-2">
                {isNativeCourse
                  ? 'Study participation complete'
                  : 'Course activity reported complete'}
              </h2>
              <p className="text-slate-500 text-sm mb-6 max-w-md mx-auto">
                {isNativeCourse
                  ? 'Your responses have been saved. Thank you for contributing to education research.'
                  : 'Your self-reported course activity has been saved. Thank you for contributing to education research.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                {payload.condition && payload.participant && (
                  <button
                    id="revisit-learning-materials-btn"
                    type="button"
                    onClick={() => {
                      setRevisitInitialKind('lesson')
                      setRevisitingCourse(true)
                    }}
                    className="inline-flex items-center justify-center rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 text-sm font-medium transition-colors"
                  >
                    Revisit learning materials
                  </button>
                )}
                <Link
                  href="/student/portal"
                  className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 px-5 py-2.5 text-sm font-medium transition-colors"
                >
                  Return to portal
                </Link>
              </div>
            </div>
            <StudyCompletionCertificateSection
              studyId={studyId}
              isNativeCourse={isNativeCourse}
              refreshSignal={certRefreshSeed}
              onRevisitCourse={targetKind => {
                setRevisitInitialKind(targetKind ?? 'lesson')
                setRevisitingCourse(true)
              }}
            />
          </>
        )}

        {step === 'screener' && (
          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-1">
              {PRE_STUDY_LABEL}
            </h2>
            <p className="text-slate-500 text-sm mb-6">
              Please answer these questions about your background before
              the learning activity. Your first submitted responses are used
              for this study; after an enrollment decision, these questions
              cannot be retaken.
            </p>
            <div className="space-y-6">
              {payload.screenerQuestions.map((question) => (
                <QuestionRenderer
                  key={question.id}
                  question={question}
                  value={screenerAnswers[question.id] || ''}
                  onChange={(value) => {
                    setScreenerAnswers((current) => ({
                      ...current,
                      [question.id]: value,
                    }))
                    setError('')
                  }}
                />
              ))}
            </div>
            {error && <p className="text-red-500 text-sm mt-4">{error}</p>}
            <button
              onClick={handleScreenerContinue}
              disabled={submitting}
              className="mt-6 w-full bg-blue-600 text-white rounded-xl py-2.5 text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              Continue
            </button>
          </div>
        )}

        {step === 'consent' && (
          <div>
            <p className="whitespace-pre-wrap text-sm text-slate-600 mb-5 print:block hidden">
              {preConsentText(payload.study)}
            </p>
            <h2 className="text-xl font-bold text-slate-900 mb-4">
              Informed consent
            </h2>
            {payload.study.irb_protocol && (
              <p className="text-xs text-slate-500 mb-2">
                IRB protocol: {payload.study.irb_protocol}
              </p>
            )}
            <div className="bg-slate-50 rounded-xl p-4 sm:p-5 text-slate-700 mb-6 border border-slate-200">
              <ApprovedConsentBody />
            </div>
            <h3 className="font-semibold mb-2">
              Consent to Participate in the Research
            </h3>
            <p className="text-sm text-slate-700 mb-5">
              Before proceeding, please answer each question. Your decision
              applies to this consent form and the study-specific information
              shown on the preceding screen:
            </p>
            {payload.studyConsent ? (
              <p className="mb-6 text-sm text-green-800">
                Your consent for this version has been recorded.
              </p>
            ) : (
              <div className="space-y-5 mb-6">
                {CONSENT_AFFIRMATIONS.map((text, index) => (
                  <fieldset key={text} disabled={isResearcherPreview}>
                    <legend className="text-sm font-medium mb-2">{text}</legend>
                    <div className="flex gap-6">
                      {['Yes', 'No'].map((value) => (
                        <label key={value} className="text-sm flex gap-2">
                          <input
                            type="radio"
                            name={`affirmation-${index}`}
                            value={value}
                            disabled={isResearcherPreview}
                            checked={affirmations[index] === value}
                            onChange={() => {
                              if (isResearcherPreview) return
                              const next = affirmations.map((v, i) =>
                                i === index ? value : v
                              )
                              setAffirmations(next)
                              if (value === 'No') void declineConsent(next)
                            }}
                          />
                          {value}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                ))}
              </div>
            )}
            <p className="text-sm text-slate-600 mb-5">
              If you answer “No” to any of the questions above, you will not
              proceed to the research activities. The platform will record your
              consent response, study identifier, consent version, and consent
              timestamp. A handwritten or electronic signature is not collected
              because the study team is requesting a waiver of signed written
              documentation of consent.
            </p>
            <a
              href={withBasePath(
                CONSENT_PDF_PATH
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-blue-600 underline block mb-3"
            >
              Save the consent form PDF
            </a>
            <button
              type="button"
              className="text-sm text-blue-600 underline mb-5"
              onClick={() => window.print()}
            >
              Print or save study information and consent
            </button>
            {isResearcherPreview && (
              <div id="researcher-consent-preview-notice" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs sm:text-sm text-amber-900">
                <span className="font-semibold">Researcher preview mode:</span> Live consent and enrollment are disabled for researcher accounts so IRB protocol seat counts and research datasets stay clean. Use a separate learner account to test enrollment, or{' '}
                <Link href="/dashboard" className="font-semibold underline hover:no-underline">
                  return to the Researcher Dashboard
                </Link>
                .
              </div>
            )}
            {error && <p className="text-red-500 text-sm mb-4">{error}</p>}
            <button
              id="consent-submit-btn"
              onClick={handleConsent}
              disabled={
                isResearcherPreview ||
                (!payload.studyConsent &&
                  affirmations.some((value) => value !== 'Yes')) ||
                submitting
              }
              className="w-full bg-blue-600 text-white rounded-xl py-2.5 text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              {isResearcherPreview
                ? 'Disabled in Researcher Preview'
                : submitting
                  ? 'Saving...'
                  : payload.studyConsent
                    ? 'Continue'
                    : 'I agree and continue'}
            </button>
          </div>
        )}

        {(step === 'complete' || step === 'withdrawn') && payload.participant?.access_expires_at && (
          <p className="text-xs text-slate-500 mt-5">
            Materials access ends{' '}
            {new Date(payload.participant.access_expires_at).toLocaleString()}.
          </p>
        )}
        {step === 'pre_survey' && (
          <SurveyStep
            title="Pre-course survey"
            description="A few quick questions before you begin."
            questions={preQuestions}
            answers={surveyAnswers}
            setAnswers={setSurveyAnswers}
            error={error}
            submitting={submitting}
            buttonLabel="Submit and continue"
            onSubmit={() => submitProgress('pre_survey')}
          />
        )}

        {step === 'course' && payload.condition && payload.participant && (
          payload.condition.delivery_mode === 'native_course' ? (
            <NativeCoursePlayer
              participantId={payload.participant.id}
              mode="active_study"
              onFinishCourse={() => submitProgress('course_complete')}
              submittingFinish={submitting}
            />
          ) : (
            <div>
              <h2 className="text-xl font-bold text-slate-900 mb-2">
                Your assigned course
              </h2>
              <p className="text-slate-500 text-sm mb-6">
                Use a separate OLI account to open the course. Register or sign in
                with the same email as your LearnLab account: {payload.accountEmail}.
                OLI keeps its own course and account records.
              </p>
              <CourseEmbed url={payload.condition.course_url} />
              <button
                onClick={() => submitProgress('course_complete')}
                disabled={submitting}
                className="mt-6 w-full bg-green-600 text-white rounded-xl py-2.5 text-sm font-medium hover:bg-green-700 disabled:opacity-50"
              >
                {submitting ? 'Saving...' : 'I report that I have finished the course'}
              </button>
            </div>
          )
        )}

        {step === 'post_survey' && (
          <SurveyStep
            title="Post-course survey"
            description="Almost done. Tell the research team what you thought."
            questions={postQuestions}
            answers={surveyAnswers}
            setAnswers={setSurveyAnswers}
            error={error}
            submitting={submitting}
            buttonLabel="Submit and finish"
            onSubmit={() => submitProgress('post_survey')}
          />
        )}
      </div>

      {canShowWithdrawFooter && (
        <LearnerStudyWithdrawalFooter
          open={showWithdrawConfirm}
          withdrawing={withdrawing}
          onOpen={() => setShowWithdrawConfirm(true)}
          onCancel={() => setShowWithdrawConfirm(false)}
          onConfirm={() => void handleStudyWithdrawal()}
        />
      )}
    </main>
  )
}

function LearnerStudyWithdrawalFooter({
  open,
  withdrawing,
  onOpen,
  onCancel,
  onConfirm,
}: {
  open: boolean
  withdrawing: boolean
  onOpen: () => void
  onCancel: () => void
  onConfirm: () => void
}) {
  return (
    <div id="learner-study-withdrawal-footer" className="mt-6 text-center print:hidden">
      {!open ? (
        <button
          id="open-withdraw-confirm-btn"
          type="button"
          onClick={onOpen}
          className="text-xs text-slate-500 hover:text-slate-700 underline underline-offset-4 transition-colors"
        >
          Withdraw from research participation
        </button>
      ) : (
        <div
          id="withdraw-confirm-card"
          className="mx-auto max-w-xl rounded-2xl border border-slate-300 bg-white p-4 sm:p-5 text-left space-y-3 shadow-xs"
        >
          <p className="text-sm font-semibold text-slate-900">
            Withdraw from research participation?
          </p>
          <p className="text-xs leading-5 text-slate-600">
            Participation is voluntary, and there is no penalty for withdrawing. If you formally
            withdraw, no further survey responses or research telemetry will be recorded for this
            study, while any enrolled learning materials remain available for the remainder of your
            stated access period.
          </p>
          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              id="cancel-study-withdraw-btn"
              type="button"
              disabled={withdrawing}
              onClick={onCancel}
              className="rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-700"
            >
              Keep participating
            </button>
            <button
              id="confirm-study-withdraw-btn"
              type="button"
              disabled={withdrawing}
              onClick={onConfirm}
              className="rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 px-3.5 py-1.5 text-xs font-semibold text-white"
            >
              {withdrawing ? 'Recording withdrawal...' : 'Confirm research withdrawal'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function SurveyStep({
  title,
  description,
  questions,
  answers,
  setAnswers,
  error,
  submitting,
  buttonLabel,
  onSubmit,
}: {
  title: string
  description: string
  questions: SurveyQuestion[]
  answers: Record<string, string>
  setAnswers: React.Dispatch<React.SetStateAction<Record<string, string>>>
  error: string
  submitting: boolean
  buttonLabel: string
  onSubmit: () => void
}) {
  return (
    <div>
      <h2 className="text-xl font-bold text-slate-900 mb-1">{title}</h2>
      <p className="text-slate-500 text-sm mb-6">{description}</p>
      <div className="space-y-6">
        {questions
          .filter((question) =>
            questionApplies(
              question.bank_id,
              Object.fromEntries(
                questions.map((q) => [q.bank_id, answers[q.id] ?? ''])
              )
            )
          )
          .map((question) => (
            <QuestionRenderer
              key={question.id}
              question={question}
              value={answers[question.id] || ''}
              onChange={(value) =>
                setAnswers((current) => ({ ...current, [question.id]: value }))
              }
            />
          ))}
      </div>
      {error && <p className="text-red-500 text-sm mt-4">{error}</p>}
      <button
        onClick={onSubmit}
        disabled={submitting}
        className="mt-8 w-full bg-blue-600 text-white rounded-xl py-2.5 text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
      >
        {submitting ? 'Saving...' : buttonLabel}
      </button>
    </div>
  )
}

function CenteredState({
  title,
  body,
  actionLabel,
  href,
}: {
  title: string
  body: string
  actionLabel: string
  href: string
}) {
  return (
    <div className="text-center py-5">
      <h2 className="text-xl font-bold text-slate-900 mb-2">{title}</h2>
      <p className="text-slate-500 text-sm mb-6 max-w-md mx-auto">{body}</p>
      <Link
        href={href}
        className="inline-block bg-blue-600 text-white rounded-xl px-6 py-2.5 text-sm font-medium hover:bg-blue-700"
      >
        {actionLabel}
      </Link>
    </div>
  )
}

function CourseEmbed({ url }: { url: string }) {
  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 text-center">
      <p className="text-slate-500 text-sm mb-4">
        Your course uses a separate OLI account. LearnLab does not create that account or sign you into OLI.
      </p>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-block bg-blue-600 text-white rounded-xl px-6 py-2.5 text-sm font-medium hover:bg-blue-700"
      >
        Open course in new tab
      </a>
    </div>
  )
}
