'use client'

import Link from 'next/link'

type LegacyStudy = {
  id: string
  title: string
  description?: string
}

export default function EnrollmentWizard({ study }: { study: LegacyStudy }) {
  return (
    <div className="max-w-xl mx-auto bg-white rounded-2xl border border-blue-100 p-8 text-center">
      <h2 className="text-xl font-bold text-slate-900 mb-2">{study.title}</h2>
      {study.description && <p className="text-sm text-slate-500 mb-6">{study.description}</p>}
      <p className="text-sm text-slate-500 mb-6">
        Enrollment now uses the authenticated student portal so your responses, consent, and course access stay protected.
      </p>
      <Link
        href={`/student/courses/${study.id}`}
        className="inline-block bg-blue-600 text-white rounded-xl px-5 py-2.5 text-sm font-medium hover:bg-blue-700"
      >
        Continue in student portal
      </Link>
    </div>
  )
}
