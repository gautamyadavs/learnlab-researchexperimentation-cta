'use client'
import { useState } from 'react'
import { accountClient } from '@/lib/account-client'
import { withBasePath } from '@/lib/base-path'
import {
  ACCESS_WINDOWS,
  ACTIVE_MINUTES,
  APPROVED_COURSES,
  CONSENT_TEXT,
  IRB_PROTOCOL,
  IRB_VERSION,
  SESSION_COUNTS,
  VARIATIONS,
  preConsentText,
} from '@/lib/irb'
import { NATIVE_COURSE_OPTIONS } from '@/lib/oli-course'

export default function StudyCreationForm({
  onClose,
  onCreated,
}: {
  onClose: () => void
  onCreated: () => void
}) {
  const [form, setForm] = useState({
    course_domain: APPROVED_COURSES[0] as string,
    learning_topic: '',
    estimated_minutes: 30,
    session_count: 1,
    access_window: '3 weeks',
    target_per_condition: 500,
    variation_ids: [] as number[],
    learning_features: [] as string[],
    enrollment_opens_at: '',
    enrollment_closes_at: '',
  })
  const emptyCondition = () => ({
    label: '',
    delivery_mode: 'oli_external' as 'oli_external' | 'native_course',
    course_url: '',
    course_package_id: 'theoretical_cta_v1',
    route_variant: 'passive_emphasis',
    internal_notes: '',
    max_enrollments: 500,
  })
  const [conditions, setConditions] = useState([
    emptyCondition(),
    emptyCondition(),
  ])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setError('')
    setSaving(true)
    try {
      const {
        data: { session },
      } = await accountClient.auth.getSession()
      if (!session) throw new Error('Sign in again to create the study.')
      const res = await fetch(withBasePath('/api/studies'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',

        },
        body: JSON.stringify({
          study: {
            ...form,
            enrollment_opens_at: form.enrollment_opens_at
              ? new Date(form.enrollment_opens_at).toISOString()
              : null,
            enrollment_closes_at: form.enrollment_closes_at
              ? new Date(form.enrollment_closes_at).toISOString()
              : null,
          },
          conditions,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not create study.')
      onCreated()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSaving(false)
    }
  }
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-study-title"
        className="bg-white rounded-2xl shadow-xl w-full max-w-3xl p-7 max-h-[92vh] overflow-y-auto"
      >
        <form onSubmit={submit} className="space-y-5">
          <h2 id="create-study-title" className="text-xl font-bold">
            Create a LearnLab study
          </h2>
          <p className="text-sm text-slate-600">
            {IRB_PROTOCOL} · Consent v{IRB_VERSION}. Select the approved course and
            study-information values. All surveys and eligibility questions use
            the submitted bank. English comprehension is checked after consent.
          </p>
          <label className="block text-sm font-medium">
            Course
            <select
              className="input mt-1"
              value={form.course_domain}
              onChange={(e) =>
                setForm({ ...form, course_domain: e.target.value })
              }
            >
              {APPROVED_COURSES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium">
            Specific learning topic within this course
            <input
              className="input mt-1"
              required
              minLength={2}
              maxLength={160}
              pattern="[^\[\]<>]+"
              value={form.learning_topic}
              onChange={(e) =>
                setForm({ ...form, learning_topic: e.target.value })
              }
            />
          </label>
          <div className="grid sm:grid-cols-3 gap-4">
            <label className="text-sm font-medium">
              Active study time
              <select
                className="input mt-1"
                value={form.estimated_minutes}
                onChange={(e) =>
                  setForm({
                    ...form,
                    estimated_minutes: Number(e.target.value),
                  })
                }
              >
                {ACTIVE_MINUTES.map((m) => (
                  <option value={m} key={m}>
                    {m} minutes
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium">
              Sessions
              <select
                className="input mt-1"
                value={form.session_count}
                onChange={(e) =>
                  setForm({ ...form, session_count: Number(e.target.value) })
                }
              >
                {SESSION_COUNTS.map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium">
              Materials access
              <select
                className="input mt-1"
                value={form.access_window}
                onChange={(e) =>
                  setForm({ ...form, access_window: e.target.value })
                }
              >
                {ACCESS_WINDOWS.map((w) => (
                  <option key={w}>{w}</option>
                ))}
              </select>
            </label>
          </div>
          <details className="border rounded-xl p-4">
            <summary className="cursor-pointer text-sm font-medium">
              Preview fixed participant information and consent
            </summary>
            {form.learning_topic.trim().length >= 2 &&
              !/[\[\]<>]/.test(form.learning_topic) && (
                <p className="whitespace-pre-wrap text-sm my-4">
                  {preConsentText(form)}
                </p>
              )}
            <pre className="whitespace-pre-wrap text-sm mt-4 font-sans">
              {CONSENT_TEXT}
            </pre>
          </details>
          <fieldset>
            <legend className="font-semibold mb-2">
              Appendix B instructional variations
            </legend>
            <p className="text-xs text-slate-500 mb-3">
              Select each applicable parameter. Document the planned
              implementation for every condition below before launch.
            </p>
            <div className="space-y-3">
              {VARIATIONS.map((v) => (
                <label key={v.id} className="flex items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={form.variation_ids.includes(v.id)}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        variation_ids: e.target.checked
                          ? [...form.variation_ids, v.id]
                          : form.variation_ids.filter((n) => n !== v.id),
                      })
                    }
                  />
                  <span>
                    {v.id}. {v.text}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="font-semibold mb-2">
              Features present in every condition
            </legend>
            <p className="text-xs text-slate-500 mb-2">
              Questions about feedback, practice, or examples are available only
              when that feature is present in all conditions.
            </p>
            <div className="flex gap-5">
              {['feedback', 'practice', 'examples'].map((f) => (
                <label key={f} className="text-sm capitalize">
                  <input
                    type="checkbox"
                    className="mr-2"
                    checked={form.learning_features.includes(f)}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        learning_features: e.target.checked
                          ? [...form.learning_features, f]
                          : form.learning_features.filter((v) => v !== f),
                      })
                    }
                  />
                  {f}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid sm:grid-cols-3 gap-4">
            <label className="text-sm">
              Target per condition
              <input
                type="number"
                className="input"
                required
                min={1}
                max={100000}
                value={form.target_per_condition}
                onChange={(e) =>
                  setForm({
                    ...form,
                    target_per_condition: Number(e.target.value),
                  })
                }
              />
            </label>
            <label className="text-sm">
              Enrollment opens
              <input
                type="datetime-local"
                className="input"
                value={form.enrollment_opens_at}
                onChange={(e) =>
                  setForm({ ...form, enrollment_opens_at: e.target.value })
                }
              />
            </label>
            <label className="text-sm">
              Enrollment closes
              <input
                type="datetime-local"
                className="input"
                value={form.enrollment_closes_at}
                onChange={(e) =>
                  setForm({ ...form, enrollment_closes_at: e.target.value })
                }
              />
            </label>
          </div>
          <h3 className="font-semibold">
            Instructional conditions (at least two)
          </h3>
          {conditions.map((c, i) => (
            <fieldset key={i} className="border rounded-xl p-4 space-y-3">
              <legend className="font-medium text-sm">Condition {i + 1}</legend>
              <div className="grid sm:grid-cols-2 gap-3">
                <label className="text-sm">
                  Internal label
                  <input
                    className="input mt-1"
                    required
                    type="text"
                    value={c.label}
                    onChange={(e) =>
                      setConditions(
                        conditions.map((v, idx) =>
                          idx === i ? { ...v, label: e.target.value } : v
                        )
                      )
                    }
                  />
                </label>
                <label className="text-sm">
                  Course delivery mode
                  <select
                    className="input mt-1"
                    value={c.delivery_mode}
                    onChange={(e) =>
                      setConditions(
                        conditions.map((v, idx) =>
                          idx === i
                            ? {
                                ...v,
                                delivery_mode: e.target.value as 'oli_external' | 'native_course',
                              }
                            : v
                        )
                      )
                    }
                  >
                    <option value="oli_external">CMU OLI External Course URL</option>
                    <option value="native_course">LearnLab Native Course Package</option>
                  </select>
                </label>
                {c.delivery_mode === 'oli_external' ? (
                  <label className="text-sm">
                    CMU OLI course URL
                    <input
                      className="input mt-1"
                      required
                      type="url"
                      value={c.course_url}
                      onChange={(e) =>
                        setConditions(
                          conditions.map((v, idx) =>
                            idx === i ? { ...v, course_url: e.target.value } : v
                          )
                        )
                      }
                    />
                  </label>
                ) : (
                  <label className="text-sm">
                    Native course &amp; route variant
                    <select
                      className="input mt-1"
                      value={`${c.course_package_id}:${c.route_variant}`}
                      onChange={(e) => {
                        const [pkgId, variant] = e.target.value.split(':')
                        setConditions(
                          conditions.map((v, idx) =>
                            idx === i
                              ? { ...v, course_package_id: pkgId, route_variant: variant }
                              : v
                          )
                        )
                      }}
                    >
                      {NATIVE_COURSE_OPTIONS.map((opt) => (
                        <option
                          key={`${opt.packageId}:${opt.routeVariant}`}
                          value={`${opt.packageId}:${opt.routeVariant}`}
                        >
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label className="text-sm">
                  Seat cap
                  <input
                    className="input mt-1"
                    required
                    type="number"
                    min={1}
                    value={c.max_enrollments}
                    onChange={(e) =>
                      setConditions(
                        conditions.map((v, idx) =>
                          idx === i ? { ...v, max_enrollments: Number(e.target.value) } : v
                        )
                      )
                    }
                  />
                </label>
                <label className="text-sm sm:col-span-2">
                  Planned approved variation details
                  <input
                    className="input mt-1"
                    required
                    type="text"
                    value={c.internal_notes}
                    onChange={(e) =>
                      setConditions(
                        conditions.map((v, idx) =>
                          idx === i ? { ...v, internal_notes: e.target.value } : v
                        )
                      )
                    }
                  />
                </label>
              </div>
              {conditions.length > 2 && (
                <button
                  type="button"
                  className="text-sm text-red-600"
                  onClick={() =>
                    setConditions(conditions.filter((_, n) => n !== i))
                  }
                >
                  Remove condition
                </button>
              )}
            </fieldset>
          ))}
          <button
            type="button"
            className="text-sm text-blue-600"
            onClick={() => setConditions([...conditions, emptyCondition()])}
          >
            Add condition
          </button>
          {error && (
            <p role="alert" className="text-red-700 text-sm">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-4">
            <button type="button" onClick={onClose} className="text-sm">
              Cancel
            </button>
            <button
              disabled={saving || !form.variation_ids.length}
              className="bg-blue-600 text-white px-5 py-2 rounded-lg disabled:opacity-50"
            >
              {saving ? 'Creating…' : 'Create draft'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
