import Link from 'next/link'
import { AccountPrivacyNotice } from '@/components/AccountPrivacyNotice'
import { connection } from 'next/server'
import { googleEnabled } from '@/lib/auth-options'

export default async function AccountPrivacy() {
  await connection()
  return <main className="mx-auto max-w-3xl px-6 py-12 text-slate-800">
    <Link href="/" className="text-blue-700 underline">LearnLab home</Link>
    <h1 className="mt-6 text-3xl font-bold">LearnLab account privacy</h1>
    <div className="mt-6 space-y-5 leading-7">
      <AccountPrivacyNotice />
      <p>Your LearnLab account lets you sign in and browse available studies. Creating an account does not enroll you in research or indicate research consent. Study information and consent are presented separately before eligibility questions or research activities.</p>
      <p>LearnLab stores your name, email address, password hash, verification and recovery records, and protected login sessions in an HCII-administered MariaDB database at Carnegie Mellon University. Your plaintext password is not stored. The application, login service and API run on CMU-managed systems. Use the same email address for LearnLab and your separate OLI account if you later join a study.</p>
      <p>Verification and recovery messages pass through CMU&apos;s mail relay and the recipient email provider. Necessary security and operational records may include network addresses and request metadata. Authorized CMU personnel may access account information for administration, security, support and research oversight. Researcher permissions require separate approval.</p>
      {googleEnabled() && <p>If you choose Google sign-in, Google processes authentication and supplies your verified email and basic profile. Google manages recovery of that account. This option does not grant access to Gmail or Drive and does not provide study answers to Google.</p>}
      <p>Account records are retained as needed to administer LearnLab and meet applicable CMU requirements. Study-specific consent explains research retention and withdrawal. Encrypted database backups currently reside on the same HCII server. No learning-performance data is sent to DataShop by creating an account.</p>
      <p>For account questions or to request closure, contact <a className="text-blue-700 underline" href="mailto:gyadav@andrew.cmu.edu">gyadav@andrew.cmu.edu</a>. Account closure and research withdrawal are separate requests; necessary consent and administration history may need to be retained.</p>
    </div>
  </main>
}
