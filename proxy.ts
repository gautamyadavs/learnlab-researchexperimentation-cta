import { NextRequest, NextResponse } from 'next/server'
import { researchCollectionEnabled } from '@/lib/deployment'

export function proxy(request: NextRequest) {
  if(process.env.NODE_ENV==='production' && process.env.LEARNLAB_WRITES_ENABLED!=='true' && !['GET','HEAD','OPTIONS'].includes(request.method)) return NextResponse.json({error:'LearnLab is temporarily read-only.'},{status:503})
  if(!['GET','HEAD','OPTIONS'].includes(request.method)) {
    if(!researchCollectionEnabled() && ['/api/student-consent','/api/student-enroll','/api/student-progress','/api/course-telemetry','/api/course-interaction'].some(path=>request.nextUrl.pathname.endsWith(path)))return NextResponse.json({error:'Studies are not currently accepting research participation.'},{status:503})
    const origin=request.headers.get('origin')
    const expected=process.env.BETTER_AUTH_URL ? new URL(process.env.BETTER_AUTH_URL).origin : null
    if(!expected || origin!==expected || request.headers.get('sec-fetch-site')==='cross-site')return NextResponse.json({error:'Request origin is not allowed.'},{status:403})
    if(!request.headers.get('content-type')?.includes('application/json'))return NextResponse.json({error:'JSON requests are required.'},{status:415})
  }
  const response=NextResponse.next()
  response.headers.set('Cache-Control','private, no-store')
  response.headers.set('Referrer-Policy','no-referrer')
  response.headers.set('X-Content-Type-Options','nosniff')
  return response
}
export const config={matcher:['/api/:path*','/auth/:path*','/dashboard/:path*','/student/:path*','/admin/:path*','/courses/:path*','/mailing-list/:path*','/verify-certificate']}
