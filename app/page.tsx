import { connection } from 'next/server'
import { HomeLandingContent } from '@/components/HomeLandingContent'
import { researchCollectionEnabled } from '@/lib/deployment'

export default async function Home() {
  await connection()
  return <HomeLandingContent researchOpen={researchCollectionEnabled()} />
}
