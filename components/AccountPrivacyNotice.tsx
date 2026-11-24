import data from '@/lib/irb-data.json'

const links: Record<string, string> = {
  "CMU's Privacy Notice": 'https://www.cmu.edu/legal/privacy-notice',
  'international-transfer notice': 'https://www.cmu.edu/legal/transfer-personal-information-between-countries',
  'privacy@andrew.cmu.edu': 'mailto:privacy@andrew.cmu.edu',
}

export function PrivacyLinkedText({ text }: { text: string }) {
  return <>{text.split(/(CMU's Privacy Notice|international-transfer notice|https?:\/\/[^\s]+|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/g).map((part, index) => {
    const value = part.replace(/[.,;]+$/, '')
    // Keep the approved visible URL; its HTTPS equivalent follows the current EU redirect.
    const target = value === 'http://ec.europa.eu/justice/data-protection/bodies/authorities/index_en.htm' ? value.replace('http:','https:') : value
    const href = links[part] ?? (/^https?:\/\//.test(value) ? target : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? `mailto:${value}` : null)
    return href ? <span key={index}><a className="text-blue-700 underline break-words" href={href}>{value}</a>{part.slice(value.length)}</span> : part
  })}</>
}

export function AccountPrivacyNotice() {
  return <aside className="mb-6 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700" aria-label="Account privacy notice">
    <p><PrivacyLinkedText text={data.accountPrivacyNotice} /></p>
  </aside>
}
