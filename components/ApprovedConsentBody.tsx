import { CONSENT_BLOCKS } from '@/lib/irb'
import { PrivacyLinkedText } from './AccountPrivacyNotice'

// Preserve approved paragraph/heading boundaries. The final consent questions
// are rendered as accessible interactive fields immediately after this body.
export function ApprovedConsentBody() {
  const end = CONSENT_BLOCKS.findIndex(p => p.text === 'Consent to Participate in the Research')
  const subheadings = ['If you agree to participate:', 'Consent with respect to EU and UK Personal Information', 'Data Controller: Carnegie Mellon University']
  return <div className="approved-consent space-y-3 text-sm leading-7 break-words">
    {CONSENT_BLOCKS.slice(0,end).map((p,index) => p.heading
      ? <h3 key={index} className="font-semibold text-base mt-6 whitespace-pre-line"><PrivacyLinkedText text={p.text} /></h3>
      : subheadings.includes(p.text)
        ? <h4 key={index} className="font-semibold mt-4"><PrivacyLinkedText text={p.text} /></h4>
        : <p key={index} className="whitespace-pre-line"><PrivacyLinkedText text={p.text} /></p>)}
  </div>
}
