import { NextResponse } from 'next/server'

// Obsolete public aliases must not deliver old forms under the current consent.
// Historical files and saved snapshots remain outside the public download tree.
export async function GET(_request: Request, context: { params: Promise<{ document: string }> }) {
  const { document } = await context.params
  const retired = /LearnLab.*Consent.*v1\.[12]\.pdf$/i.test(document)
  return new NextResponse(retired
    ? 'This consent download has been retired. Return to the study to review and save its current consent information.'
    : 'Document not found.', {
    status: retired ? 410 : 404,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store, max-age=0' },
  })
}
