import { getAuth } from '@/lib/auth'
export const runtime = 'nodejs'
function publicAuthRequest(request: Request) {
  // Next normalizes the application prefix out of route-handler URLs. Better
  // Auth needs the public path for routing, cookies and verification links.
  const basePath=process.env.NEXT_PUBLIC_BASE_PATH || ''
  const url=new URL(request.url)
  if(basePath && url.pathname.startsWith('/api/auth/')) {
    url.pathname=basePath+url.pathname
    return new Request(url,request)
  }
  return request
}
export async function GET(request: Request) { return getAuth().handler(publicAuthRequest(request)) }
export async function POST(request: Request) { return getAuth().handler(publicAuthRequest(request)) }
