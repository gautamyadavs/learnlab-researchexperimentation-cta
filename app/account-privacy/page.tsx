import Link from 'next/link'
import { connection } from 'next/server'
import { AccountPrivacyNotice } from '@/components/AccountPrivacyNotice'
import { LearnLabLogo } from '@/components/LearnLabLogo'
import { googleEnabled } from '@/lib/auth-options'
import { MAILING_LIST_CONTACT_EMAIL } from '@/lib/mailing-list-copy'

export default async function AccountPrivacy() {
  await connection()
  return (
    <div className="min-h-screen bg-[#faf9f7] text-slate-950">
      <header className="border-b border-slate-200/90 bg-white">
        <div className="mx-auto flex h-16 sm:h-[72px] w-full max-w-5xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link
            href="/"
            aria-label="LearnLab Research Experimentation home"
            className="flex items-center gap-3"
          >
            <LearnLabLogo priority className="h-7 sm:h-8 w-auto" />
          </Link>
          <Link
            href="/"
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            LearnLab home
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-10 sm:px-8 sm:py-14">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-9 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">
            Carnegie Mellon University · LearnLab
          </p>
          <h1 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-950">
            Account &amp; mailing list privacy
          </h1>

          <div className="mt-6 space-y-6 text-sm sm:text-[15px] leading-7 text-slate-700">
            <AccountPrivacyNotice />

            <section className="space-y-3">
              <h2 className="text-base font-semibold text-slate-950">
                Course delivery &amp; authentication
              </h2>
              <p>
                LearnLab stores no plaintext passwords, and creating an account sends no learning-performance data to DataShop. Some studies run directly inside LearnLab, while others link to Carnegie Mellon University’s Open Learning Initiative (OLI); when a study uses OLI, sign in or register on OLI with the same email address as your LearnLab account.
              </p>
              {googleEnabled() && (
                <p>
                  If you choose Google sign-in, Google processes authentication and supplies your verified email and basic profile. Google manages recovery of that account. This option does not grant access to Gmail or Drive and does not provide study answers to Google.
                </p>
              )}
              <p>
                Authorized CMU personnel may access account records for administration, security, support, and research oversight; researcher access requires separate protocol approval. Account records are retained as needed to administer LearnLab and meet CMU requirements, while study-specific informed consent governs research retention and withdrawal.
              </p>
            </section>

            <section className="space-y-3 border-t border-slate-100 pt-5">
              <h2 className="text-base font-semibold text-slate-950">
                Optional course announcement mailing list
              </h2>
              <p>
                If you join the optional homepage mailing list, your email address is encrypted with AES-256-GCM and stored in an isolated table on CMU-managed HCII servers solely to send announcements when new, no-cost LearnLab research courses open. Mailing-list records are never linked to LearnLab accounts, study consent records, or research datasets, and account holders or study participants are never subscribed automatically.
              </p>
              <p>
                You can unsubscribe at any time using the personal one-click unsubscribe link included in every announcement email or by emailing{' '}
                <a
                  className="text-blue-700 underline underline-offset-4"
                  href={`mailto:${MAILING_LIST_CONTACT_EMAIL}?subject=Unsubscribe`}
                >
                  {MAILING_LIST_CONTACT_EMAIL}
                </a>{' '}
                with “Unsubscribe” in the subject line. Unsubscribing immediately clears your stored email ciphertext and cancels any unsent announcements.
              </p>
            </section>

            <section className="border-t border-slate-100 pt-5">
              <p className="text-xs sm:text-sm leading-6 text-slate-600">
                For account questions or to request account closure, contact{' '}
                <a
                  className="text-blue-700 underline underline-offset-4"
                  href={`mailto:${MAILING_LIST_CONTACT_EMAIL}`}
                >
                  {MAILING_LIST_CONTACT_EMAIL}
                </a>
                . Account closure, mailing-list unsubscription, and research study withdrawal are separate requests; necessary consent and administration history may need to be retained.
              </p>
            </section>
          </div>
        </div>
      </main>
    </div>
  )
}
