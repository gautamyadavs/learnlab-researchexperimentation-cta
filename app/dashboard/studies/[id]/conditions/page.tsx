'use client'

import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { accountClient } from '@/lib/account-client'
import { Condition } from '@/lib/types'
import { loadResearchData } from '@/lib/research-client'
import { withBasePath } from '@/lib/base-path'
import { NATIVE_COURSE_OPTIONS } from '@/lib/oli-course'

type ConditionForm = {
  label: string
  delivery_mode: 'oli_external' | 'native_course'
  course_url: string
  course_package_id: string
  route_variant: string
  internal_notes: string
  max_enrollments: number
}

const emptyForm: ConditionForm = {
  label: '',
  delivery_mode: 'oli_external',
  course_url: '',
  course_package_id: 'theoretical_cta_v1',
  route_variant: 'passive_emphasis',
  internal_notes: '',
  max_enrollments: 500,
}

export default function ConditionsPage() {
  const { id: studyId } = useParams<{ id: string }>()
  const [conditions, setConditions] = useState<Condition[]>([])
  const [studyTitle, setStudyTitle] = useState('')
  const [studyStatus, setStudyStatus] = useState<string>('draft')
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<ConditionForm>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [editingCapId, setEditingCapId] = useState<string | null>(null)
  const [capDraft, setCapDraft] = useState<number>(500)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { study, conditions } = await loadResearchData(studyId)
      setStudyTitle(study.title)
      setStudyStatus(study.status)
      setForm(current => ({ ...current, max_enrollments: Number(study.target_per_condition ?? 500) }))
      setConditions(conditions)
    } catch (error) { setError((error as Error).message) }
    setLoading(false)
  }, [studyId])

  useEffect(() => {
    const id = window.setTimeout(() => { void load() }, 0)
    return () => window.clearTimeout(id)
  }, [load])

  async function getToken() {
    const { data: { session } } = await accountClient.auth.getSession()
    return !!session
  }

  async function saveSeatCap(conditionId: string) {
    setSaving(true)
    setError('')
    await getToken()
    const res = await fetch(withBasePath('/api/conditions'), {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: conditionId, max_enrollments: capDraft }),
    })
    setSaving(false)
    if (!res.ok) {
      const data = await res.json().catch(() => ({})) as { error?: string }
      setError(data.error || 'Could not update seat cap.')
      return
    }
    setEditingCapId(null)
    await load()
  }

  async function addCondition(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')

    await getToken()
    const res = await fetch(withBasePath('/api/conditions'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        studyId,
        label: form.label,
        delivery_mode: form.delivery_mode,
        course_url: form.course_url,
        course_package_id: form.course_package_id,
        route_variant: form.route_variant,
        internal_notes: form.internal_notes,
        max_enrollments: form.max_enrollments,
        display_order: conditions.length,
      }),
    })

    if (!res.ok) {
      const data = await res.json() as { error?: string }
      setError(data.error || 'Failed to add condition.')
      setSaving(false)
      return
    }

    setSaving(false)
    setShowForm(false)
    setForm(emptyForm)
    await load()
  }

  async function deleteCondition(id: string) {
    if (!confirm('Delete this condition and all its surveys?')) return
    await getToken()
    const res = await fetch(withBasePath(`/api/conditions?id=${id}`), {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
    })
    if (!res.ok) {
      const data = await res.json() as { error?: string }
      setError(data.error || 'Failed to delete condition.')
      return
    }
    await load()
  }

  const isDraft = studyStatus === 'draft'
  const isClosed = studyStatus === 'closed'

  return (
    <div className="max-w-3xl pb-20">
      <div className="flex items-center gap-2 text-sm text-slate-400 mb-6">
        <Link href="/dashboard" className="hover:text-blue-600">Studies</Link>
        <span>/</span>
        <span className="text-slate-600 font-medium">{studyTitle}</span>
        <span>/</span>
        <span className="text-slate-600">Conditions</span>
      </div>

      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Conditions</h1>
          <p className="text-slate-500 text-sm mt-1">At least two conditions are required. Document the approved Appendix B variations in internal notes; materials are locked after launch.</p>
        </div>
        {isDraft && (
          <button
            onClick={() => setShowForm(true)}
            className="bg-blue-600 text-white rounded-xl px-4 py-2 text-sm font-medium hover:bg-blue-700 shrink-0"
          >
            Add condition
          </button>
        )}
      </div>

      {!isDraft && (
        <p className="text-sm bg-amber-50 border border-amber-200 p-4 rounded-xl text-amber-950 mb-4">
          {isClosed
            ? 'This study is closed. Condition assignments and seat caps are locked.'
            : 'Condition definitions and course materials are locked after launch. You can still adjust condition seat caps below.'}
        </p>
      )}

      {error && <p role="alert" className="text-sm text-red-600 mb-4">{error}</p>}

      {loading ? (
        <p className="text-slate-400 text-sm py-10 text-center">Loading...</p>
      ) : conditions.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-400">
          <p className="font-medium text-slate-600">No conditions yet</p>
          <p className="text-sm mt-1">Add at least two documented instructional conditions before launching.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {conditions.map((condition, index) => (
            <div key={condition.id} className="bg-white rounded-2xl border border-slate-200 p-5">
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 flex-wrap mb-1">
                    <span className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center">
                      {String.fromCharCode(65 + index)}
                    </span>
                    <h3 className="font-semibold text-slate-900">{condition.label}</h3>
                    {editingCapId === condition.id && !isClosed ? (
                      <span className="inline-flex items-center gap-1.5">
                        <input
                          type="number"
                          min={1}
                          max={50000}
                          value={capDraft}
                          onChange={e => setCapDraft(Number(e.target.value))}
                          className="w-24 rounded-lg border border-slate-300 px-2 py-0.5 text-xs"
                        />
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void saveSeatCap(condition.id)}
                          className="rounded-lg bg-blue-600 text-white px-2.5 py-0.5 text-xs font-medium hover:bg-blue-700"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingCapId(null)}
                          className="text-xs text-slate-500 hover:text-slate-700 px-1"
                        >
                          Cancel
                        </button>
                      </span>
                    ) : isClosed ? (
                      <span className="text-xs bg-slate-100 text-slate-600 rounded-full px-2.5 py-0.5">
                        cap {condition.max_enrollments ?? 'open'}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCapId(condition.id)
                          setCapDraft(condition.max_enrollments ?? 500)
                        }}
                        className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-full px-2.5 py-0.5 transition-colors"
                        title="Click to adjust condition seat cap"
                      >
                        cap {condition.max_enrollments ?? 'open'} · Edit
                      </button>
                    )}
                    {condition.delivery_mode === 'native_course' && (
                      <span className="text-xs bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-full px-2 py-0.5 font-medium">
                        Native LearnLab Course · {condition.course_package_id} ({condition.route_variant})
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-blue-600 break-all ml-10">{condition.course_url}</p>
                  {condition.internal_notes && (
                    <p className="text-xs text-slate-400 mt-1 ml-10 italic">{condition.internal_notes}</p>
                  )}
                </div>
                {isDraft && conditions.length > 2 && (
                  <button
                    onClick={() => deleteCondition(condition.id)}
                    className="text-xs text-red-500 hover:text-red-700 ml-4"
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-7">
            <h2 className="text-lg font-bold text-slate-900 mb-5">Add condition</h2>
            <form onSubmit={addCondition} className="space-y-4">
              <FormField label="Label">
                <input required value={form.label} onChange={event => setForm(current => ({ ...current, label: event.target.value }))} className="input" />
              </FormField>
              <FormField label="Delivery mode">
                <select
                  value={form.delivery_mode}
                  onChange={event =>
                    setForm(current => ({
                      ...current,
                      delivery_mode: event.target.value as 'oli_external' | 'native_course',
                    }))
                  }
                  className="input"
                >
                  <option value="oli_external">CMU OLI External Course URL</option>
                  <option value="native_course">LearnLab Native Course Package</option>
                </select>
              </FormField>
              {form.delivery_mode === 'oli_external' ? (
                <FormField label="CMU OLI course URL">
                  <p className="text-xs text-slate-600 mb-2">Verify the approved OLI course and section, same-email matching, and continued material access after research withdrawal for the displayed period.</p>
                  <input required type="url" placeholder="https://oli.cmu.edu/..." value={form.course_url} onChange={event => setForm(current => ({ ...current, course_url: event.target.value }))} className="input" />
                </FormField>
              ) : (
                <FormField label="Native course package &amp; emphasis route">
                  <select
                    value={`${form.course_package_id}:${form.route_variant}`}
                    onChange={event => {
                      const [pkgId, variant] = event.target.value.split(':')
                      setForm(current => ({
                        ...current,
                        course_package_id: pkgId,
                        route_variant: variant,
                      }))
                    }}
                    className="input"
                  >
                    {NATIVE_COURSE_OPTIONS.map(opt => (
                      <option
                        key={`${opt.packageId}:${opt.routeVariant}`}
                        value={`${opt.packageId}:${opt.routeVariant}`}
                      >
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </FormField>
              )}
              <FormField label="Max enrollments">
                <input type="number" min={1} value={form.max_enrollments} onChange={event => setForm(current => ({ ...current, max_enrollments: Number(event.target.value) }))} className="input" />
              </FormField>
              <FormField label="Internal notes">
                <textarea required rows={2} value={form.internal_notes} onChange={event => setForm(current => ({ ...current, internal_notes: event.target.value }))} className="input resize-none" />
              </FormField>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => { setShowForm(false); setError('') }} className="text-sm text-slate-500 hover:text-slate-700 px-4 py-2">Cancel</button>
                <button type="submit" disabled={saving} className="bg-blue-600 text-white rounded-lg px-5 py-2 text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
                  {saving ? 'Adding...' : 'Add condition'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Link href="/dashboard"
        className="fixed bottom-6 left-4 md:left-60 inline-flex items-center gap-2 text-sm font-medium text-slate-600 bg-white border border-slate-200 hover:border-blue-400 hover:text-blue-600 rounded-lg px-4 py-2 shadow-sm z-10">
        Back to studies
      </Link>
    </div>
  )
}

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-slate-700 mb-1">{label}</span>
      {children}
    </label>
  )
}
