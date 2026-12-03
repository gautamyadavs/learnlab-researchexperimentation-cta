'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { accountClient } from '@/lib/account-client'
import { Researcher, ResearcherApprovalStatus } from '@/lib/types'
import { STUDY_PERSONNEL } from '@/lib/irb'
import { withBasePath } from '@/lib/base-path'

export default function ResearcherAdminPage() {
  const router = useRouter()
  const [researchers, setResearchers] = useState<Researcher[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [people, setPeople] = useState<Record<string, string>>({})
  const [verified, setVerified] = useState<Record<string, boolean>>({})
  const [updating, setUpdating] = useState<string | null>(null)

  const load = useCallback(async () => {
    const { data: { session } } = await accountClient.auth.getSession()
    if (!session) {
      router.replace('/auth/login')
      return
    }

    const res = await fetch(withBasePath('/api/admin/researchers'), {
      headers: {  },
    })
    if (res.status === 403) {
      router.replace('/dashboard')
      return
    }
    if (!res.ok) {
      setError('Unable to load researcher accounts.')
      setLoading(false)
      return
    }

    const data = await res.json() as { researchers: Researcher[] }
    setResearchers(data.researchers)
    setLoading(false)
  }, [router])

  useEffect(() => {
    const timer = window.setTimeout(() => { void load() }, 0)
    return () => window.clearTimeout(timer)
  }, [load])

  async function updateStatus(researcherId: string, status: ResearcherApprovalStatus) {
    setUpdating(researcherId)
    setError('')
    const { data: { session } } = await accountClient.auth.getSession()
    if (!session) return

    const res = await fetch(withBasePath('/api/admin/researchers'), {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',

      },
      body: JSON.stringify({ researcherId, status, protocolPerson: people[researcherId], personnelVerified: verified[researcherId] }),
    })
    setUpdating(null)

    if (!res.ok) {
      const payload = (await res.json().catch(() => ({}))) as { error?: string }
      setError(payload.error || 'The researcher status could not be updated.')
      return
    }
    await load()
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="max-w-5xl mx-auto px-6 py-10">
        <div className="flex items-center justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold text-blue-600 uppercase mb-2">LearnLab administration</p>
            <h1 className="text-2xl font-bold text-slate-900">Researcher access</h1>
            <p className="text-sm text-slate-500 mt-1">Under STUDY2026_00000371, studies may be conducted only by Gautam Yadav, Ken Koedinger, Elizabeth McLaughlin, and Yue Wang. Verify account identity before approval. Outside researchers require a separate protocol.</p>
          </div>
          <Link href="/dashboard" className="border border-slate-300 bg-white rounded-lg px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">
            Back to dashboard
          </Link>
        </div>

        {error && <p role="alert" className="mb-4 border border-red-200 bg-red-50 rounded-lg p-3 text-sm text-red-700">{error}</p>}

        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          {loading ? (
            <p className="p-6 text-sm text-slate-500">Loading researcher accounts...</p>
          ) : researchers.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">No researcher accounts yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Researcher</th>
                    <th className="px-5 py-3 font-semibold">Registered</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {researchers.map(researcher => (
                    <tr key={researcher.id}>
                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-900">{researcher.full_name || 'Unnamed researcher'}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{researcher.email}</p>
                        {researcher.protocol_personnel_name && (
                          <p className="text-xs text-slate-600 mt-1">
                            Verified IRB person: <strong>{researcher.protocol_personnel_name}</strong>
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-4 text-slate-600">{new Date(researcher.created_at).toLocaleDateString()}</td>
                      <td className="px-5 py-4"><StatusBadge status={researcher.approval_status} /></td>
                      <td className="px-5 py-4">
                        <div className="flex flex-col items-end gap-2">
                          {(researcher.approval_status !== 'approved' || !researcher.protocol_personnel_name) && <><select aria-label={`Protocol personnel for ${researcher.email}`} className="border rounded p-1 text-xs" value={people[researcher.id] ?? ''} onChange={e => { setPeople({ ...people, [researcher.id]: e.target.value }); setVerified({ ...verified, [researcher.id]: false }) }}><option value="">Select named study person</option>{STUDY_PERSONNEL.map(name => <option key={name}>{name}</option>)}</select><label className="text-xs text-slate-600"><input type="checkbox" className="mr-2" checked={verified[researcher.id] ?? false} onChange={e => setVerified({ ...verified, [researcher.id]: e.target.checked })} />I verified this CMU account identity</label></>}

                          {(researcher.approval_status !== 'approved' || !researcher.protocol_personnel_name) && (
                            <button disabled={updating === researcher.id || !people[researcher.id] || !verified[researcher.id]} onClick={() => updateStatus(researcher.id, 'approved')} className="bg-emerald-600 text-white rounded-lg px-3 py-1.5 text-xs font-medium disabled:opacity-50">
                              {researcher.approval_status === 'approved' ? 'Verify protocol identity' : 'Approve'}
                            </button>
                          )}
                          {researcher.approval_status === 'approved' && (
                            <button disabled={updating === researcher.id} onClick={() => updateStatus(researcher.id, 'suspended')} className="border border-red-200 text-red-700 rounded-lg px-3 py-1.5 text-xs font-medium disabled:opacity-50">
                              Suspend
                            </button>
                          )}
                          {researcher.approval_status === 'suspended' && (
                            <button disabled={updating === researcher.id} onClick={() => updateStatus(researcher.id, 'pending')} className="border border-slate-300 text-slate-700 rounded-lg px-3 py-1.5 text-xs font-medium disabled:opacity-50">
                              Return to pending
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}

function StatusBadge({ status }: { status: ResearcherApprovalStatus }) {
  const styles = status === 'approved'
    ? 'bg-emerald-100 text-emerald-700'
    : status === 'suspended'
      ? 'bg-red-100 text-red-700'
      : 'bg-amber-100 text-amber-700'

  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${styles}`}>{status}</span>
}
