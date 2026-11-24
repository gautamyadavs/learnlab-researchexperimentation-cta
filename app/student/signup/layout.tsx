import { connection } from 'next/server'

// Render the notice and account form on the request, including the initial
// document response, before client-side search-parameter handling hydrates.
export default async function SignupLayout({ children }: { children: React.ReactNode }) {
  await connection()
  return children
}
