import { googleEnabled } from '@/lib/auth-options'
export async function GET() {
  return Response.json({ google:googleEnabled(),emailPassword:true },{headers:{'Cache-Control':'no-store'}})
}
