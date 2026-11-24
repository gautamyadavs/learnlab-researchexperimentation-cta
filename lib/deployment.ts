export function researchCollectionEnabled(env: Record<string, string | undefined> = process.env) {
  return env.NODE_ENV !== 'production' || env.LEARNLAB_RESEARCH_ENABLED === 'true'
}
