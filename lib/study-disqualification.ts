import type { DatabaseClient } from '@/lib/database'

// Keep the account ID and email checks separate so an email value never becomes
// part of database filter syntax. Either identity preserves the first decision.
export async function disqualifiedStudyIds(db: DatabaseClient, userId: string, email: string, studyId?: string) {
  const queries = [
    userId ? db.from('study_disqualifications').select('study_id').eq('student_id', userId) : null,
    email ? db.from('study_disqualifications').select('study_id').eq('student_email', email.toLowerCase().trim()) : null,
  ].filter(q => q !== null).map(q => studyId ? q.eq('study_id', studyId) : q)
  const results = await Promise.all(queries)
  if (results.some(result => result.error)) throw new Error('Could not verify the saved study decision. Please try again later.')
  return new Set(results.flatMap(result => (result.data ?? []).map(row => row.study_id as string)))
}
