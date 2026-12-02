export const DETECTED_BASE_PATH =
  typeof window !== 'undefined' && window.location.pathname.startsWith('/dfa-ai01-study-preview')
    ? '/dfa-ai01-study-preview'
    : ''

export const PASSCODE_STORAGE_KEY = 'learnlab_dfa_ai01_passcode_v1'
export const GEMINI_KEY_STORAGE_KEY = 'learnlab_dfa_ai01_gemini_key_v1'
export const PROXY_URL_STORAGE_KEY = 'learnlab_dfa_ai01_proxy_url_v1'
export const DEFAULT_PROXY_URL = 'https://dfa-ai01-tutor-proxy.orchhapalace-hotel.workers.dev'
export const STATE_STORAGE_KEY = 'learnlab_dfa_ai01_preview_state_v1'

export const originalFetch =
  typeof window !== 'undefined' ? window.fetch.bind(window) : globalThis.fetch.bind(globalThis)

let edgeProxyHealthyState = false

export function isEdgeProxyHealthy(): boolean {
  return edgeProxyHealthyState
}

export function setEdgeProxyHealthy(healthy: boolean): void {
  edgeProxyHealthyState = healthy
}

export function getConfiguredProxyUrl(): string {
  if (typeof window === 'undefined') return DEFAULT_PROXY_URL
  const custom = window.localStorage.getItem(PROXY_URL_STORAGE_KEY)
  return (custom !== null ? custom : DEFAULT_PROXY_URL).trim().replace(/\/+$/, '')
}

// Install dynamic process.env shim BEFORE any imported module (such as lib/base-path.ts) evaluates!
if (typeof globalThis !== 'undefined') {
  const envProxy = new Proxy({} as Record<string, string | undefined>, {
    get(_target, prop) {
      if (prop === 'NEXT_PUBLIC_BASE_PATH') return DETECTED_BASE_PATH
      if (prop === 'GEMINI_API_BASE_URL') {
        const directKey =
          typeof window !== 'undefined'
            ? (window.sessionStorage.getItem(GEMINI_KEY_STORAGE_KEY) ?? '').trim()
            : ''
        if (!directKey && edgeProxyHealthyState && getConfiguredProxyUrl()) {
          return getConfiguredProxyUrl()
        }
        return 'https://generativelanguage.googleapis.com'
      }
      if (prop === 'GEMINI_API_KEY') {
        const directKey =
          typeof window !== 'undefined'
            ? (window.sessionStorage.getItem(GEMINI_KEY_STORAGE_KEY) ?? '').trim()
            : ''
        if (directKey) return directKey
        if (edgeProxyHealthyState && getConfiguredProxyUrl()) return 'edge-worker-managed'
        return ''
      }
      if (prop === 'GEMINI_MODEL') return 'gemini-2.5-flash'
      return ''
    },
  })
  ;(globalThis as unknown as { process?: { env: Record<string, string | undefined> } }).process = {
    env: envProxy,
  }
}
