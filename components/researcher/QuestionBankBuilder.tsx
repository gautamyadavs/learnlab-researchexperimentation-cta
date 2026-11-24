'use client'
import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { loadResearchData } from '@/lib/research-client'
import { withBasePath } from '@/lib/base-path'
import { QUESTION_BANK, questionAllowedForPhase } from '@/lib/irb'
import { BackgroundCheckQuestion, Condition, SurveyQuestion } from '@/lib/types'

export default function QuestionBankBuilder({
  screening = false,
}: {
  screening?: boolean
}) {
  const { id: studyId } = useParams<{ id: string }>()
  const [conditions, setConditions] = useState<Condition[]>([])
  const [conditionId, setConditionId] = useState('')
  const [surveyType, setSurveyType] = useState('pre')
  const [questions, setQuestions] = useState<
    (SurveyQuestion & Partial<BackgroundCheckQuestion>)[]
  >([])
  const [bankId, setBankId] = useState(screening ? 2 : 4)
  const [purpose, setPurpose] = useState('')
  const [required, setRequired] = useState(false)
  const [accepted, setAccepted] = useState<string[]>(['Yes'])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('draft')
  const [features, setFeatures] = useState<string[]>([])
  const [title, setTitle] = useState('')
  const load = useCallback(async () => {
    try {
      const data = await loadResearchData(studyId)
      setTitle(data.study.title)
      setStatus(data.study.status)
      setFeatures(data.study.learning_features ?? [])
      setConditions(data.conditions)
      if (!screening && !conditionId) { setConditionId(data.conditions[0]?.id ?? ''); return }
      setQuestions((screening ? data.screeners : data.surveys.filter(q => q.condition_id === conditionId && q.survey_type === surveyType)) as (SurveyQuestion & Partial<BackgroundCheckQuestion>)[])
    } catch (error) { setError((error as Error).message) }

  }, [studyId, conditionId, surveyType, screening])
  useEffect(() => {
    const id = window.setTimeout(() => {
      void load()
    }, 0)
    return () => window.clearTimeout(id)
  }, [load])
  const entry = QUESTION_BANK.find((q) => q.id === bankId)!
  const available = QUESTION_BANK.filter(
    (q) => questionAllowedForPhase(q.id,screening ? 'screening' : surveyType === 'pre' ? 'pre' : 'post')
  )
  const endpoint = screening
    ? '/api/screener-questions'
    : '/api/survey-questions'
  async function mutate(method: string, questionId?: string) {
    setBusy(true)
    setError('')
    try {
        const res = await fetch(
        withBasePath(questionId ? `${endpoint}?id=${questionId}` : endpoint),
        {
          method,
          headers: {
            'Content-Type': 'application/json',

          },
          ...(method === 'POST'
            ? {
                body: JSON.stringify(
                  screening
                    ? {
                        studyId,
                        bankId,
                        administrationPurpose: purpose,
                        correctAnswer: accepted.join('||'),
                        orderIndex: questions.length,
                      }
                    : {
                        conditionId,
                        surveyType,
                        bankId,
                        administrationPurpose: purpose,
                        isRequired: required,
                        orderIndex: questions.length,
                      }
                ),
              }
            : {}),
        }
      )
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not save the question.')
      await load()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  async function download(format: 'csv' | 'json') {
    const res = await fetch(
      withBasePath(
        `/api/export-background-check?studyId=${studyId}&format=${format}`
      ),
      { headers: {  } }
    )
    if (!res.ok) {
      setError('Could not export responses.')
      return
    }
    const url = URL.createObjectURL(await res.blob())
    const a = document.createElement('a')
    a.href = url
    a.download = `eligibility-responses.${format}`
    a.click()
    URL.revokeObjectURL(url)
  }
  return (
    <main className="max-w-3xl space-y-6 pb-20">
      <Link href="/dashboard" className="text-sm text-blue-600">
        Back to studies
      </Link>
      <div>
        <p className="text-sm text-slate-500">{title}</p>
        <h1 className="text-2xl font-bold mt-1">
          {screening ? 'Eligibility question bank' : 'Survey question bank'}
        </h1>
      </div>
      <p className="text-sm text-slate-600">
        Use the exact approved wording and response options. All questions
        follow informed consent. Content-specific knowledge and performance
        assessments belong in the separately reviewed learning materials.
      </p>
      {status !== 'draft' && (
        <p className="text-sm bg-amber-50 border border-amber-200 p-4 rounded-lg">
          Study materials are locked after launch. Create a new study for a
          revised design.
        </p>
      )}
      {!screening && (
        <div className="grid sm:grid-cols-2 gap-4">
          <label className="text-sm">
            Condition
            <select
              className="input"
              value={conditionId}
              onChange={(e) => setConditionId(e.target.value)}
            >
              {conditions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            Survey
            <select
              className="input"
              value={surveyType}
              onChange={(e) => { setSurveyType(e.target.value); setBankId(e.target.value === 'pre' ? 4 : 11) }}
            >
              <option value="pre">Before learning (after eligibility)</option>
              <option value="post">After learning</option>
            </select>
          </label>
        </div>
      )}
      <div className="space-y-3">
        {questions.map((q) => (
          <div key={q.id} className="bg-white border rounded-xl p-4">
            <div className="flex justify-between gap-4">
              <p className="text-sm font-medium">
                Bank {q.bank_id}: {q.question_text}
              </p>
              <button
                disabled={
                  busy || status !== 'draft' || (screening && q.bank_id === 2)
                }
                onClick={() => mutate('DELETE', q.id)}
                className="text-sm text-red-600 disabled:opacity-40"
              >
                Remove
              </button>
            </div>
            {q.options_json && 'choices' in q.options_json && (
              <p className="text-xs text-slate-500 mt-2">
                {q.options_json.choices.join(' · ')}
              </p>
            )}
            {screening && q.correct_answer && (
              <p className="text-xs text-slate-600 mt-2">
                Accepted responses: {q.correct_answer.split('||').join(' · ')}
              </p>
            )}
          </div>
        ))}
      </div>
      {status === 'draft' && (
        <form
          className="bg-white rounded-xl border p-5 space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            void mutate('POST')
          }}
        >
          <label className="block text-sm font-medium">
            Approved survey question
            <select
              className="input mt-1"
              value={bankId}
              onChange={(e) => {
                const id = Number(e.target.value)
                setBankId(id)
                setAccepted(id === 2 ? ['Yes'] : [])
              }}
            >
              {available.map((q) => (
                <option
                  key={q.id}
                  value={q.id}
                  disabled={
                    !!q.multipleVersions ||
                    questions.some((v) => v.bank_id === q.id) ||
                    (!!q.feature && !features.includes(q.feature))
                  }
                >
                  {q.id}. {q.text}
                  {q.multipleVersions
                    ? ' (requires multiple completed versions)'
                    : ''}
                </option>
              ))}
            </select>
          </label>
          <p className="text-sm font-medium">{entry.text}</p>
          <ul className="text-sm text-slate-600 list-disc pl-5">
            {entry.kind === 'country' ? (
              <li>Country or jurisdiction selection</li>
            ) : entry.kind === 'text' ? (
              <li>Open text</li>
            ) : (
              entry.choices.map((c) => <li key={c}>{c}</li>)
            )}
          </ul>
          {entry.id === 3 && (
            <label className="block text-sm">
              Required administrative use
              <select
                required
                className="input mt-1"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
              >
                <option value="">Select the applicable purpose</option>
                <option value="enrollment_administration">
                  Enrollment administration
                </option>
                <option value="compliance">Compliance</option>
              </select>
            </label>
          )}
          {entry.parentId && (
            <p className="text-xs text-slate-500">
              Requires bank question {entry.parentId} in this survey. Shown only
              after a Yes response.
            </p>
          )}
          {screening && entry.kind === 'choice' && (
            <fieldset>
              <legend className="text-sm font-medium mb-2">
                Predefined eligibility responses
              </legend>
              {entry.choices.map((c) => (
                <label key={c} className="block text-sm mb-2">
                  <input
                    type="checkbox"
                    className="mr-2"
                    disabled={bankId === 2}
                    checked={accepted.includes(c)}
                    onChange={(e) =>
                      setAccepted(
                        e.target.checked
                          ? [...accepted, c]
                          : accepted.filter((v) => v !== c)
                      )
                    }
                  />
                  {c}
                </label>
              ))}
            </fieldset>
          )}
          {!screening && (
            <label className="text-sm block">
              <input
                type="checkbox"
                className="mr-2"
                checked={required}
                onChange={(e) => setRequired(e.target.checked)}
              />
              Required for this study design
            </label>
          )}
          <button
            disabled={
              busy ||
              !!entry.multipleVersions ||
              (screening && bankId >= 4 && bankId <= 7 && accepted.length === 0) ||
              questions.some((q) => q.bank_id === bankId) ||
              (!screening && !conditionId)
            }
            className="bg-blue-600 text-white px-5 py-2 rounded-lg disabled:opacity-40"
          >
            Add selected question
          </button>
        </form>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      {screening && (
        <div className="flex gap-4">
          <button
            className="text-sm text-blue-600"
            onClick={() => download('csv')}
          >
            Export CSV
          </button>
          <button
            className="text-sm text-blue-600"
            onClick={() => download('json')}
          >
            Export JSON
          </button>
        </div>
      )}
    </main>
  )
}
