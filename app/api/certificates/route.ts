import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/database'
import { getUserFromRequest } from '@/lib/server-auth'
import { applyRateLimit } from '@/lib/rate-limit'
import {
  getStudentCertificateByCode,
  getStudyCertificateStatusForStudent,
  listStudentCertificates,
} from '@/lib/certificates'
import {
  renderCertificateSvg,
  renderPrintableCertificateHtml,
} from '@/lib/certificate-template'

export async function GET(req: NextRequest) {
  const limited = await applyRateLimit(req, {
    name: 'student:certificates',
    limit: 60,
    windowMs: 60 * 1000,
  })
  if (limited) return limited

  const db = createServiceClient()
  const { user, error: authError } = await getUserFromRequest(req, db)
  if (!user?.email) {
    return NextResponse.json({ error: authError }, { status: 401 })
  }

  const certificateCode = req.nextUrl.searchParams.get('certificateCode')?.trim()
  const format = req.nextUrl.searchParams.get('format')?.trim()
  const studyId = req.nextUrl.searchParams.get('studyId')?.trim()

  try {
    if (certificateCode) {
      const cert = await getStudentCertificateByCode({
        certificateCode,
        userId: user.id,
        userEmail: user.email,
      })
      if (!cert) {
        return NextResponse.json({ error: 'Certificate not found.' }, { status: 404 })
      }
      if (format === 'svg') {
        const svg = renderCertificateSvg(cert)
        return new NextResponse(svg, {
          headers: {
            'Content-Type': 'image/svg+xml; charset=utf-8',
            'Content-Disposition': `attachment; filename="${cert.certificateCode}.svg"`,
            'Cache-Control': 'private, no-store',
          },
        })
      }
      if (format === 'html') {
        const html = renderPrintableCertificateHtml(cert)
        return new NextResponse(html, {
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'private, no-store',
          },
        })
      }
      return NextResponse.json({ certificate: cert }, { headers: { 'Cache-Control': 'private, no-store' } })
    }

    if (studyId) {
      const status = await getStudyCertificateStatusForStudent({
        studyId,
        userId: user.id,
        userEmail: user.email,
      })
      return NextResponse.json({ status }, { headers: { 'Cache-Control': 'private, no-store' } })
    }

    const certificates = await listStudentCertificates({
      userId: user.id,
      userEmail: user.email,
    })
    return NextResponse.json(
      { certificates },
      { headers: { 'Cache-Control': 'private, no-store' } }
    )
  } catch {
    return NextResponse.json(
      { error: 'Could not load certificate records.' },
      { status: 500 }
    )
  }
}
