import { sessionUser } from '@/lib/auth'
export const runtime = 'nodejs'
export async function GET(request: Request) {
  const user=await sessionUser(request.headers)
  return Response.json({ user }, { headers:{'Cache-Control':'private, no-store'} })
}
