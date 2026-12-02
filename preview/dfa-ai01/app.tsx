/* eslint-disable @next/next/no-img-element */
import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { NativeCoursePlayer } from '@/components/course/NativeCoursePlayer'
import { evaluateWithGeminiTutor } from '@/lib/courses/gemini-tutor'
import type {
  AiTutorActivitySpec,
  ClientSafeActivity,
  CourseActivitySpec,
  CoursePackageSpec,
  CoursePageSpec,
  McqActivitySpec,
  NativeRouteVariant,
  PageBlock,
  QuizFormSpec,
  WorkedRedesignCard,
} from '@/lib/courses/registry'
import type {
  AiArenaClientState,
  AiTurnClientRecord,
  EvaluatedQuizItemReview,
  PreTestClientView,
  QuizAttemptClientView,
} from '@/lib/courses/engine'

const DETECTED_BASE_PATH =
  typeof window !== 'undefined' && window.location.pathname.startsWith('/dfa-ai01-study-preview')
    ? '/dfa-ai01-study-preview'
    : ''

const PASSCODE_STORAGE_KEY = 'learnlab_dfa_ai01_passcode_v1'
const GEMINI_KEY_STORAGE_KEY = 'learnlab_dfa_ai01_gemini_key_v1'
const PROXY_URL_STORAGE_KEY = 'learnlab_dfa_ai01_proxy_url_v1'
const DEFAULT_PROXY_URL = 'https://dfa-ai01-tutor-proxy.orchhapalace-hotel.workers.dev'
const STATE_STORAGE_KEY = 'learnlab_dfa_ai01_preview_state_v1'

let edgeProxyHealthy = false

function getConfiguredProxyUrl(): string {
  if (typeof window === 'undefined') return DEFAULT_PROXY_URL
  const custom = window.localStorage.getItem(PROXY_URL_STORAGE_KEY)
  return (custom !== null ? custom : DEFAULT_PROXY_URL).trim().replace(/\/+$/, '')
}

// Configure dynamic process.env shim in browser before any runtime calls
if (typeof globalThis !== 'undefined') {
  const envProxy = new Proxy({} as Record<string, string | undefined>, {
    get(_target, prop) {
      if (prop === 'NEXT_PUBLIC_BASE_PATH') return DETECTED_BASE_PATH
      if (prop === 'GEMINI_API_BASE_URL') {
        const directKey =
          typeof window !== 'undefined'
            ? (window.sessionStorage.getItem(GEMINI_KEY_STORAGE_KEY) ?? '').trim()
            : ''
        if (!directKey && edgeProxyHealthy && getConfiguredProxyUrl()) {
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
        if (edgeProxyHealthy && getConfiguredProxyUrl()) return 'edge-worker-managed'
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

type ArmVariant = 'early_worked' | 'socratic'

interface StoredQuizAttempt {
  id: string
  phase: 'pre_test' | 'post_test'
  attemptNumber: number
  formId: string
  itemIds: string[]
  status: 'in_progress' | 'evaluated'
  draftAnswers: Record<string, string>
  rawScore: number | null
  scorePct: number | null
  startedAt: string
  submittedAt: string | null
}

interface StoredAiTurn extends AiTurnClientRecord {
  activityId: string
  tutorMode: ArmVariant
  satisfiedKcIds: string[]
  missingKcIds: string[]
  modelId: string
  promptVersion: string
  latencyMs: number
  fallbackUsed: boolean
  activeClockElapsedMs: number
}

interface ArmSessionState {
  variant: ArmVariant
  currentSlug: string
  visitedSlugs: string[]
  preTestBypassed: boolean
  completedCourse: boolean
  arenaElapsedMs: number
  arenaStatus: 'active' | 'completed'
  arenaCompletedReason: string | null
  currentScenarioIndex: number
  completedScenarioIds: string[]
  aiTurns: StoredAiTurn[]
  quizAttempts: StoredQuizAttempt[]
  events: Array<{
    occurredAt: string
    event: string
    pageSlug: string
    metadata?: Record<string, unknown> | null
  }>
}

interface PreviewStore {
  activeArm: ArmVariant
  arms: Record<ArmVariant, ArmSessionState>
}

interface EncryptedVaultFile {
  v: number
  kdf: string
  iterations: number
  saltB64: string
  ivB64: string
  ciphertextB64: string
}

let decryptedPackage: CoursePackageSpec | null = null
let cachedVaultFile: EncryptedVaultFile | null = null

function createFreshArmState(variant: ArmVariant): ArmSessionState {
  const welcomeSlug = variant === 'socratic' ? 'welcome_socratic' : 'welcome_early_worked'
  return {
    variant,
    currentSlug: welcomeSlug,
    visitedSlugs: [welcomeSlug],
    preTestBypassed: false,
    completedCourse: false,
    arenaElapsedMs: 0,
    arenaStatus: 'active',
    arenaCompletedReason: null,
    currentScenarioIndex: 0,
    completedScenarioIds: [],
    aiTurns: [],
    quizAttempts: [],
    events: [],
  }
}

function createFreshStore(): PreviewStore {
  return {
    activeArm: 'socratic',
    arms: {
      early_worked: createFreshArmState('early_worked'),
      socratic: createFreshArmState('socratic'),
    },
  }
}

function loadStore(): PreviewStore {
  if (typeof window === 'undefined') return createFreshStore()
  try {
    const raw = window.localStorage.getItem(STATE_STORAGE_KEY)
    if (!raw) return createFreshStore()
    const parsed = JSON.parse(raw) as Partial<PreviewStore>
    if (!parsed.arms?.early_worked || !parsed.arms?.socratic) return createFreshStore()
    return {
      activeArm: parsed.activeArm === 'early_worked' ? 'early_worked' : 'socratic',
      arms: {
        early_worked: { ...createFreshArmState('early_worked'), ...parsed.arms.early_worked },
        socratic: { ...createFreshArmState('socratic'), ...parsed.arms.socratic },
      },
    }
  } catch {
    return createFreshStore()
  }
}

function saveStore(store: PreviewStore): void {
  if (typeof window === 'undefined') return
  window.localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(store))
}

function base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const bin = window.atob(b64)
  const buf = new ArrayBuffer(bin.length)
  const arr = new Uint8Array(buf)
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i)
  return arr
}

async function fetchEncryptedVault(): Promise<EncryptedVaultFile> {
  if (cachedVaultFile) return cachedVaultFile
  const res = await originalFetch(`${DETECTED_BASE_PATH}/course-vault.enc.json`, {
    cache: 'no-cache',
  })
  if (!res.ok) {
    throw new Error(`Could not load encrypted course vault (HTTP ${res.status}).`)
  }
  cachedVaultFile = (await res.json()) as EncryptedVaultFile
  return cachedVaultFile
}

async function decryptCourseVault(
  vault: EncryptedVaultFile,
  passcode: string
): Promise<CoursePackageSpec> {
  const enc = new TextEncoder()
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(passcode.trim()),
    'PBKDF2',
    false,
    ['deriveKey']
  )
  const aesKey = await window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: base64ToBytes(vault.saltB64),
      iterations: vault.iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  )
  const plainBuf = await window.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: base64ToBytes(vault.ivB64) },
    aesKey,
    base64ToBytes(vault.ciphertextB64)
  )
  const decoded = JSON.parse(new TextDecoder().decode(plainBuf)) as CoursePackageSpec
  if (!decoded || decoded.packageId !== 'dfa_ai01_v1') {
    throw new Error('Decrypted course package is invalid.')
  }
  return decoded
}

function sanitizeActivity(act: CourseActivitySpec): ClientSafeActivity {
  if (act.subtype === 'oli_ai_tutor') {
    return {
      activityId: act.activityId,
      title: act.title,
      subtype: act.subtype,
      tutorFlag: act.tutorFlag,
      stem: act.stem,
      choices: [],
      kcLabels: act.kcLabels,
      domainBadge: act.domainBadge,
      maxSocraticTurns: act.maxSocraticTurns,
    }
  }
  return {
    activityId: act.activityId,
    title: act.title,
    subtype: act.subtype,
    tutorFlag: act.tutorFlag,
    stem: act.stem,
    choices: act.choices.map(c => ({ id: c.id, text: c.text })),
    kcLabels: act.kcLabels,
  }
}

function collectPageActivities(
  pkg: CoursePackageSpec,
  pageSpec: CoursePageSpec
): Record<string, ClientSafeActivity> {
  const ids = new Set<string>()
  const scan = (blocks: PageBlock[]) => {
    for (const b of blocks) {
      if (b.kind === 'activity') ids.add(b.activityId)
      else if (b.kind === 'activity_carousel') {
        for (const c of b.cards) ids.add(c.activityId)
      } else if (b.kind === 'timed_ai_arena') {
        for (const sid of b.scenarioIds) ids.add(sid)
      }
    }
  }
  scan(pageSpec.blocks)
  if (pageSpec.optionalDrawer) scan(pageSpec.optionalDrawer.blocks)
  const out: Record<string, ClientSafeActivity> = {}
  for (const id of ids) {
    const act = pkg.activities[id]
    if (act) out[id] = sanitizeActivity(act)
  }
  return out
}

function resolveQuizForm(pkg: CoursePackageSpec, attemptNumber: number): QuizFormSpec {
  return pkg.quizForms[(attemptNumber - 1) % pkg.quizForms.length]
}

function computeNudgeMode(
  evaluatedCount: number,
  currentScorePct: number,
  bestScorePct: number,
  thresholdPct: number
): 'encourage_retry' | 'equal_emphasis' {
  if (evaluatedCount <= 1 || currentScorePct <= thresholdPct) return 'encourage_retry'
  return bestScorePct > thresholdPct ? 'equal_emphasis' : 'encourage_retry'
}

function buildEvaluatedItems(
  pkg: CoursePackageSpec,
  itemIds: string[],
  answers: Record<string, string>
): EvaluatedQuizItemReview[] {
  return itemIds.map(aid => {
    const act = pkg.activities[aid] as McqActivitySpec
    const selectedId = answers[aid] ?? ''
    const selectedChoice = act.choices.find(c => c.id === selectedId)
    const correctChoice = act.choices.find(c => c.isCorrect)!
    return {
      activityId: act.activityId,
      stem: act.stem,
      choices: act.choices.map(c => ({ id: c.id, text: c.text })),
      selectedChoiceId: selectedId,
      correctChoiceId: correctChoice.id,
      isCorrect: Boolean(selectedChoice?.isCorrect),
      feedbackShownText: selectedChoice?.feedback ?? '',
      explanationText: act.explanation,
      kcLabels: act.kcLabels,
    }
  })
}

function buildPreTestView(
  pkg: CoursePackageSpec,
  arm: ArmSessionState
): { completed: boolean; view: PreTestClientView | null } {
  const preRow = arm.quizAttempts.find(q => q.phase === 'pre_test')
  if (!preRow) {
    return { completed: arm.preTestBypassed, view: null }
  }
  return {
    completed: preRow.status === 'evaluated' || arm.preTestBypassed,
    view: {
      id: preRow.id,
      phase: 'pre_test',
      attemptNumber: 1,
      status: preRow.status,
      startedAt: preRow.startedAt,
      submittedAt: preRow.submittedAt,
      maxScore: preRow.itemIds.length,
      draftAnswers: preRow.status === 'in_progress' ? preRow.draftAnswers : {},
      questions:
        preRow.status === 'in_progress'
          ? preRow.itemIds.map(aid => sanitizeActivity(pkg.activities[aid]))
          : [],
    },
  }
}

function buildPostQuizViews(pkg: CoursePackageSpec, arm: ArmSessionState): QuizAttemptClientView[] {
  const postRows = arm.quizAttempts
    .filter(q => q.phase === 'post_test')
    .sort((a, b) => a.attemptNumber - b.attemptNumber)
  let runningBest = 0
  let runningEval = 0
  return postRows.map(q => {
    const curForm = resolveQuizForm(pkg, q.attemptNumber)
    const nextForm = resolveQuizForm(pkg, q.attemptNumber + 1)
    let nudgeMode: 'encourage_retry' | 'equal_emphasis' | null = null
    if (q.status === 'evaluated' && q.scorePct != null) {
      runningEval += 1
      runningBest = Math.max(runningBest, q.scorePct)
      nudgeMode = computeNudgeMode(runningEval, q.scorePct, runningBest, pkg.masteryThresholdPct)
    }
    return {
      id: q.id,
      phase: 'post_test',
      attemptNumber: q.attemptNumber,
      formId: q.formId,
      formLabel: curForm.label,
      status: q.status,
      startedAt: q.startedAt,
      submittedAt: q.submittedAt,
      rawScore: q.rawScore,
      maxScore: q.itemIds.length,
      scorePct: q.scorePct,
      referenceVisited: false,
      nudgeMode,
      nextRetryFormLabel: nextForm.label,
      draftAnswers: q.draftAnswers,
      questions: q.itemIds.map(aid => sanitizeActivity(pkg.activities[aid])),
      evaluatedItems:
        q.status === 'evaluated' ? buildEvaluatedItems(pkg, q.itemIds, q.draftAnswers) : null,
    }
  })
}

function buildAiArenaState(pkg: CoursePackageSpec, arm: ArmSessionState): AiArenaClientState {
  const arenaPage = pkg.pages.practice_arena
  const arenaBlock = arenaPage.blocks.find(b => b.kind === 'timed_ai_arena')!
  if (arenaBlock.kind !== 'timed_ai_arena') {
    throw new Error('Missing timed_ai_arena block')
  }
  const turnsByScenario: Record<string, AiTurnClientRecord[]> = {}
  const resolvedRedesigns: Record<string, WorkedRedesignCard> = {}
  for (const t of arm.aiTurns) {
    if (!turnsByScenario[t.activityId]) turnsByScenario[t.activityId] = []
    turnsByScenario[t.activityId].push({
      turnNumber: t.turnNumber,
      learnerDiagnosisText: t.learnerDiagnosisText,
      learnerRedesignText: t.learnerRedesignText,
      allCriteriaMet: t.allCriteriaMet,
      errorLabel: t.errorLabel,
      tutorMessageText: t.tutorMessageText,
      workedSolutionShown: t.workedSolutionShown,
      scenarioResolved: t.scenarioResolved,
      occurredAt: t.occurredAt,
    })
    if (t.workedSolutionShown) {
      const act = pkg.activities[t.activityId]
      if (act && act.subtype === 'oli_ai_tutor') {
        resolvedRedesigns[t.activityId] = act.workedRedesign
      }
    }
  }
  return {
    arenaId: arenaBlock.arenaId,
    tutorMode: arm.variant,
    durationLimitMs: arenaBlock.durationSeconds * 1000,
    elapsedActiveMs: arm.arenaElapsedMs,
    status: arm.arenaStatus,
    completedReason: arm.arenaCompletedReason,
    currentScenarioIndex: arm.currentScenarioIndex,
    completedScenarioIds: arm.completedScenarioIds,
    turnsByScenario,
    resolvedRedesigns,
  }
}

function armFromParticipantId(pid: string | null, fallback: ArmVariant): ArmVariant {
  if (pid?.includes('early_worked')) return 'early_worked'
  if (pid?.includes('socratic')) return 'socratic'
  return fallback
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

const originalFetch = window.fetch.bind(window)

async function handleLocalApiRequest(
  url: URL,
  method: string,
  rawBody: string | null
): Promise<Response> {
  if (!decryptedPackage) {
    return jsonResponse({ error: 'Preview vault is locked.' }, 401)
  }
  const pkg = decryptedPackage
  const store = loadStore()
  const apiSubpath = url.pathname.slice(`${DETECTED_BASE_PATH}/api`.length)

  if (apiSubpath === '/course-session' && method === 'GET') {
    const pid = url.searchParams.get('participantId')
    const requestedSlug = url.searchParams.get('slug')
    const armKey = armFromParticipantId(pid, store.activeArm)
    const arm = store.arms[armKey]
    const route = pkg.routes[arm.variant as NativeRouteVariant]
    const preInfo = buildPreTestView(pkg, arm)

    let targetSlug =
      requestedSlug && route.primarySequence.includes(requestedSlug)
        ? requestedSlug
        : arm.currentSlug
    if (!route.primarySequence.includes(targetSlug)) {
      targetSlug = route.entryPageSlug
    }
    // Enforce Pre-Test before learning pages unless bypassed via Think-Aloud stage jumper
    const welcomeSlug = route.entryPageSlug
    if (!preInfo.completed && targetSlug !== welcomeSlug && targetSlug !== 'pre_test') {
      targetSlug = 'pre_test'
    }

    arm.currentSlug = targetSlug
    if (!arm.visitedSlugs.includes(targetSlug)) {
      arm.visitedSlugs.push(targetSlug)
    }
    saveStore(store)

    const activePage = pkg.pages[targetSlug]
    const postQuizViews = buildPostQuizViews(pkg, arm)
    const evalPostScores = postQuizViews
      .filter(q => q.status === 'evaluated' && q.scorePct != null)
      .map(q => q.scorePct!)

    return jsonResponse({
      packageId: pkg.packageId,
      courseTitle: pkg.title,
      practiceFeedbackMode: pkg.practiceFeedbackMode,
      contactEmail: pkg.contactEmail,
      masteryThresholdPct: pkg.masteryThresholdPct,
      variant: arm.variant,
      routeLabel: route.label,
      primarySequence: route.primarySequence.map(slug => ({
        slug,
        title: pkg.pages[slug].title,
        routeKind: pkg.pages[slug].routeKind,
      })),
      visitedSlugs: arm.visitedSlugs,
      isWithdrawn: false,
      completedCourse: arm.completedCourse,
      preTestCompleted: preInfo.completed,
      preTestAttempt: preInfo.view,
      evaluatedQuizCount: evalPostScores.length,
      bestQuizScorePct: evalPostScores.length > 0 ? Math.max(...evalPostScores) : null,
      activePage,
      pageActivities: collectPageActivities(pkg, activePage),
      aiArenaState: targetSlug === 'practice_arena' ? buildAiArenaState(pkg, arm) : null,
      tutorProgress: {},
      quizAttempts: postQuizViews,
    })
  }

  if (apiSubpath === '/course-telemetry' && method === 'POST') {
    const body = rawBody ? (JSON.parse(rawBody) as Record<string, unknown>) : {}
    const armKey = armFromParticipantId(String(body.participantId ?? ''), store.activeArm)
    const arm = store.arms[armKey]
    arm.events.push({
      occurredAt: new Date().toISOString(),
      event: String(body.event ?? 'unknown'),
      pageSlug: String(body.pageSlug ?? arm.currentSlug),
      metadata: (body.metadata as Record<string, unknown> | null) ?? null,
    })
    saveStore(store)
    return jsonResponse({
      ok: true,
      pageViewId: String(body.pageViewId || `pv_${Date.now().toString(36)}`),
      operationalOnly: false,
    })
  }

  if (apiSubpath === '/course-interaction' && method === 'POST') {
    const body = rawBody ? (JSON.parse(rawBody) as Record<string, unknown>) : {}
    const armKey = armFromParticipantId(String(body.participantId ?? ''), store.activeArm)
    const arm = store.arms[armKey]
    const action = String(body.action ?? '')

    if (action === 'practice_timer_sync') {
      const arenaBlock = pkg.pages.practice_arena.blocks.find(b => b.kind === 'timed_ai_arena')!
      const limitMs = arenaBlock.kind === 'timed_ai_arena' ? arenaBlock.durationSeconds * 1000 : 1200_000
      const incoming = Math.max(0, Math.round(Number(body.elapsedActiveMs ?? 0)))
      arm.arenaElapsedMs = Math.min(limitMs, Math.max(arm.arenaElapsedMs, incoming))
      if (typeof body.currentScenarioIndex === 'number') {
        arm.currentScenarioIndex = Math.max(0, Math.round(body.currentScenarioIndex))
      }
      if (body.markExpired || arm.arenaElapsedMs >= limitMs) {
        arm.arenaElapsedMs = limitMs
        arm.arenaStatus = 'completed'
        arm.arenaCompletedReason = arm.arenaCompletedReason ?? 'timer_expired'
      }
      saveStore(store)
      return jsonResponse({
        operationalOnly: false,
        status: arm.arenaStatus,
        elapsedActiveMs: arm.arenaElapsedMs,
        currentScenarioIndex: arm.currentScenarioIndex,
      })
    }

    if (action === 'ai_tutor_turn') {
      const cleanDiagnosis = String(body.learnerDiagnosis ?? '').trim()
      const cleanRedesign = String(body.learnerRedesign ?? '').trim()
      if (cleanDiagnosis.length < 10) {
        return jsonResponse(
          { error: 'Please describe both validity flaws in at least a full phrase before submitting.' },
          400
        )
      }
      if (cleanRedesign.length < 10) {
        return jsonResponse(
          { error: 'Please describe your experimental redesign in at least a full phrase before submitting.' },
          400
        )
      }
      const activityId = String(body.activityId ?? '')
      const act = pkg.activities[activityId] as AiTutorActivitySpec | undefined
      if (!act || act.subtype !== 'oli_ai_tutor') {
        return jsonResponse({ error: 'Scenario not found.' }, 400)
      }
      const arenaBlock = pkg.pages.practice_arena.blocks.find(b => b.kind === 'timed_ai_arena')!
      const limitMs = arenaBlock.kind === 'timed_ai_arena' ? arenaBlock.durationSeconds * 1000 : 1200_000
      const scenarioIds = arenaBlock.kind === 'timed_ai_arena' ? arenaBlock.scenarioIds : []
      const incomingMs = Math.max(0, Math.round(Number(body.elapsedActiveMs ?? 0)))
      const clampedMs = Math.min(limitMs, Math.max(arm.arenaElapsedMs, incomingMs))
      if (arm.arenaStatus === 'completed' || clampedMs >= limitMs) {
        arm.arenaElapsedMs = limitMs
        arm.arenaStatus = 'completed'
        arm.arenaCompletedReason = arm.arenaCompletedReason ?? 'timer_expired'
        saveStore(store)
        return jsonResponse(
          { error: 'The 20-minute practice window has ended. Please proceed to the Post-Quiz.' },
          400
        )
      }

      const priorForScenario = arm.aiTurns.filter(t => t.activityId === activityId)
      if (priorForScenario.some(t => t.scenarioResolved)) {
        return jsonResponse(
          { error: 'This scenario is already resolved. Continue to the next scenario.' },
          400
        )
      }
      const turnNumber = priorForScenario.length + 1
      const evalResult = await evaluateWithGeminiTutor({
        activity: act,
        tutorMode: arm.variant,
        turnNumber,
        learnerDiagnosis: cleanDiagnosis,
        learnerRedesign: cleanRedesign,
        priorTurns: priorForScenario.map(p => ({
          turnNumber: p.turnNumber,
          learnerDiagnosis: p.learnerDiagnosisText,
          learnerRedesign: p.learnerRedesignText,
          tutorMessage: p.tutorMessageText,
        })),
      })

      // Re-load store after async Gemini network call
      const freshStore = loadStore()
      const freshArm = freshStore.arms[armKey]
      const nowIso = new Date().toISOString()
      const newTurn: StoredAiTurn = {
        activityId,
        tutorMode: freshArm.variant,
        turnNumber,
        learnerDiagnosisText: cleanDiagnosis,
        learnerRedesignText: cleanRedesign,
        allCriteriaMet: evalResult.allCriteriaMet,
        satisfiedKcIds: evalResult.satisfiedKcIds,
        missingKcIds: evalResult.missingKcIds,
        errorLabel: evalResult.errorLabel,
        tutorMessageText: evalResult.tutorMessage,
        workedSolutionShown: evalResult.workedSolutionShown,
        scenarioResolved: evalResult.scenarioResolved,
        modelId: evalResult.modelId,
        promptVersion: evalResult.promptVersion,
        latencyMs: evalResult.latencyMs,
        fallbackUsed: evalResult.fallbackUsed,
        activeClockElapsedMs: clampedMs,
        occurredAt: nowIso,
      }
      freshArm.aiTurns.push(newTurn)
      freshArm.arenaElapsedMs = Math.max(freshArm.arenaElapsedMs, clampedMs)
      if (evalResult.scenarioResolved && !freshArm.completedScenarioIds.includes(activityId)) {
        freshArm.completedScenarioIds.push(activityId)
      }
      if (scenarioIds.length > 0 && scenarioIds.every(sid => freshArm.completedScenarioIds.includes(sid))) {
        freshArm.arenaStatus = 'completed'
        freshArm.arenaCompletedReason = 'all_scenarios_completed'
      }
      saveStore(freshStore)
      window.dispatchEvent(new CustomEvent('learnlab:preview-state-updated'))

      return jsonResponse({
        operationalOnly: false,
        turn: {
          turnNumber: newTurn.turnNumber,
          learnerDiagnosisText: newTurn.learnerDiagnosisText,
          learnerRedesignText: newTurn.learnerRedesignText,
          allCriteriaMet: newTurn.allCriteriaMet,
          errorLabel: newTurn.errorLabel,
          tutorMessageText: newTurn.tutorMessageText,
          workedSolutionShown: newTurn.workedSolutionShown,
          scenarioResolved: newTurn.scenarioResolved,
          occurredAt: newTurn.occurredAt,
        },
        workedRedesign: evalResult.workedSolutionShown ? act.workedRedesign : null,
        timerStatus: freshArm.arenaStatus,
        elapsedActiveMs: freshArm.arenaElapsedMs,
        completedScenarioIds: freshArm.completedScenarioIds,
      })
    }

    if (action === 'quiz_start') {
      const phase: 'pre_test' | 'post_test' = body.phase === 'pre_test' ? 'pre_test' : 'post_test'
      if (phase === 'pre_test') {
        let existing = arm.quizAttempts.find(q => q.phase === 'pre_test')
        if (!existing) {
          existing = {
            id: `pre_${Date.now().toString(36)}`,
            phase: 'pre_test',
            attemptNumber: 1,
            formId: pkg.preTestForm.formId,
            itemIds: [...pkg.preTestForm.activityIds],
            status: 'in_progress',
            draftAnswers: {},
            rawScore: null,
            scorePct: null,
            startedAt: new Date().toISOString(),
            submittedAt: null,
          }
          arm.quizAttempts.push(existing)
          saveStore(store)
        }
        return jsonResponse({
          operationalOnly: false,
          preTest: buildPreTestView(pkg, arm).view,
          serverTime: Date.now(),
        })
      }

      let inProg = arm.quizAttempts.find(q => q.phase === 'post_test' && q.status === 'in_progress')
      if (!inProg) {
        const postCount = arm.quizAttempts.filter(q => q.phase === 'post_test').length
        const nextNum = postCount + 1
        const formSpec = resolveQuizForm(pkg, nextNum)
        inProg = {
          id: `post_${nextNum}_${Date.now().toString(36)}`,
          phase: 'post_test',
          attemptNumber: nextNum,
          formId: formSpec.formId,
          itemIds: [...formSpec.activityIds],
          status: 'in_progress',
          draftAnswers: {},
          rawScore: null,
          scorePct: null,
          startedAt: new Date().toISOString(),
          submittedAt: null,
        }
        arm.quizAttempts.push(inProg)
        saveStore(store)
      }
      const views = buildPostQuizViews(pkg, arm)
      return jsonResponse({
        operationalOnly: false,
        attempt: views.find(v => v.id === inProg!.id),
        serverTime: Date.now(),
      })
    }

    if (action === 'quiz_draft') {
      const attemptId = String(body.quizAttemptId ?? '')
      const target = arm.quizAttempts.find(q => q.id === attemptId)
      if (!target) return jsonResponse({ error: 'Quiz attempt not found.' }, 404)
      const incoming = (body.answers as Record<string, string>) ?? {}
      target.draftAnswers = { ...target.draftAnswers, ...incoming }
      saveStore(store)
      return jsonResponse({ ok: true, draftAnswers: target.draftAnswers })
    }

    if (action === 'quiz_submit') {
      const attemptId = String(body.quizAttemptId ?? '')
      const target = arm.quizAttempts.find(q => q.id === attemptId)
      if (!target) return jsonResponse({ error: 'Quiz attempt not found.' }, 404)
      if (target.status === 'evaluated') {
        return jsonResponse({ error: 'This attempt has already been submitted.' }, 400)
      }
      const incoming = (body.answers as Record<string, string>) ?? {}
      const finalAnswers = { ...target.draftAnswers, ...incoming }
      for (const aid of target.itemIds) {
        const act = pkg.activities[aid] as McqActivitySpec
        const cid = finalAnswers[aid]
        if (!cid || !act.choices.some(c => c.id === cid)) {
          return jsonResponse({ error: 'Please answer all 10 questions before submitting.' }, 400)
        }
      }
      let rawScore = 0
      for (const aid of target.itemIds) {
        const act = pkg.activities[aid] as McqActivitySpec
        const chosen = act.choices.find(c => c.id === finalAnswers[aid])
        if (chosen?.isCorrect) rawScore += 1
      }
      target.draftAnswers = finalAnswers
      target.rawScore = rawScore
      target.scorePct = Math.round((rawScore / target.itemIds.length) * 10000) / 100
      target.status = 'evaluated'
      target.submittedAt = new Date().toISOString()
      saveStore(store)
      window.dispatchEvent(new CustomEvent('learnlab:preview-state-updated'))

      if (target.phase === 'pre_test') {
        return jsonResponse({
          operationalOnly: false,
          preTest: buildPreTestView(pkg, arm).view,
        })
      }
      const views = buildPostQuizViews(pkg, arm)
      return jsonResponse({
        operationalOnly: false,
        attempt: views.find(v => v.id === target.id),
      })
    }
  }

  return jsonResponse({ error: `Unhandled preview endpoint ${method} ${apiSubpath}` }, 404)
}

// Install window.fetch interceptor for local /api/* routes and server-side Edge Proxy header swap
window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const urlStr =
    typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
  const parsed = new URL(urlStr, window.location.origin)
  const apiPrefix = `${DETECTED_BASE_PATH}/api/`
  if (
    parsed.origin === window.location.origin &&
    (parsed.pathname === `${DETECTED_BASE_PATH}/api` || parsed.pathname.startsWith(apiPrefix))
  ) {
    const method = (init?.method || (input instanceof Request ? input.method : 'GET')).toUpperCase()
    let bodyText: string | null = null
    if (typeof init?.body === 'string') {
      bodyText = init.body
    } else if (input instanceof Request) {
      try {
        bodyText = await input.clone().text()
      } catch {
        bodyText = null
      }
    }
    return handleLocalApiRequest(parsed, method, bodyText)
  }

  const proxyBase = getConfiguredProxyUrl()
  if (proxyBase && urlStr.startsWith(proxyBase)) {
    const headers = new Headers(init?.headers)
    headers.delete('x-goog-api-key')
    headers.set('X-DFA-Access-Code', window.sessionStorage.getItem(PASSCODE_STORAGE_KEY) ?? '')
    return originalFetch(input, { ...init, headers })
  }

  return originalFetch(input, init)
}

async function probeEdgeWorkerHealth(): Promise<boolean> {
  const proxyBase = getConfiguredProxyUrl()
  if (!proxyBase) {
    edgeProxyHealthy = false
    return false
  }
  try {
    const res = await originalFetch(`${proxyBase}/health`, {
      method: 'GET',
      signal: AbortSignal.timeout(3500),
    })
    if (!res.ok) {
      edgeProxyHealthy = false
      return false
    }
    const data = (await res.json()) as { ok?: boolean; geminiConfigured?: boolean }
    edgeProxyHealthy = Boolean(data.ok && data.geminiConfigured)
    return edgeProxyHealthy
  } catch {
    edgeProxyHealthy = false
    return false
  }
}

async function tryAutoUnlockFromSessionOrHash(): Promise<boolean> {
  let passcode = window.sessionStorage.getItem(PASSCODE_STORAGE_KEY) ?? ''
  if (window.location.hash.startsWith('#unlock=')) {
    const rawHash = window.location.hash.slice(1)
    const params = new URLSearchParams(rawHash)
    const hashUnlock = params.get('unlock') ?? ''
    const hashArm = params.get('arm') ?? ''
    const hashPage = params.get('page') ?? ''
    if (hashUnlock) passcode = hashUnlock
    if (hashArm === 'early_worked' || hashArm === 'socratic') {
      const store = loadStore()
      store.activeArm = hashArm
      if (hashPage) {
        store.arms[hashArm].currentSlug = hashPage
        if (
          hashPage !== 'welcome_early_worked' &&
          hashPage !== 'welcome_socratic' &&
          hashPage !== 'pre_test'
        ) {
          store.arms[hashArm].preTestBypassed = true
        }
      }
      saveStore(store)
    }
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`)
  }
  if (!passcode.trim()) return false
  try {
    const vault = await fetchEncryptedVault()
    decryptedPackage = await decryptCourseVault(vault, passcode)
    window.sessionStorage.setItem(PASSCODE_STORAGE_KEY, passcode.trim())
    await probeEdgeWorkerHealth()
    return true
  } catch {
    window.sessionStorage.removeItem(PASSCODE_STORAGE_KEY)
    return false
  }
}

function UnlockGate({ onUnlocked }: { onUnlocked: () => void }) {
  const [passcode, setPasscode] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!passcode.trim()) {
      setErr('Enter the preview passcode shared for this think-aloud session.')
      return
    }
    setBusy(true)
    setErr('')
    try {
      const vault = await fetchEncryptedVault()
      decryptedPackage = await decryptCourseVault(vault, passcode)
      window.sessionStorage.setItem(PASSCODE_STORAGE_KEY, passcode.trim())
      await probeEdgeWorkerHealth()
      onUnlocked()
    } catch {
      setErr('Incorrect passcode. Please check the passcode and try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-sm p-7 sm:p-8 space-y-6">
        <div className="space-y-2">
          <img
            src={`${DETECTED_BASE_PATH}/brand/learnlab-wordmark.png`}
            alt="LearnLab"
            className="h-8 w-auto"
          />
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-700 pt-2">
            Zero-Login Think-Aloud Preview
          </p>
          <h1 className="text-xl font-bold text-slate-950">
            Study AI 01: Quantitative CTA (DFA v1.3)
          </h1>
          <p className="text-xs leading-5 text-slate-600">
            Course materials, hidden tutor rubrics, and the 40-item Pre-Test / Post-Quiz bank
            (Forms A-D) are encrypted with AES-256-GCM to protect live assessment security. No
            LearnLab account or survey is required.
          </p>
        </div>

        <form onSubmit={e => void handleSubmit(e)} className="space-y-4">
          <div>
            <label htmlFor="preview-passcode" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Preview passcode
            </label>
            <input
              id="preview-passcode"
              type="password"
              autoFocus
              value={passcode}
              onChange={e => {
                setPasscode(e.target.value)
                setErr('')
              }}
              placeholder="Enter preview passcode..."
              className="input"
            />
          </div>

          {err && (
            <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">
              {err}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl py-2.5 px-4 text-sm font-semibold transition-colors"
          >
            {busy ? 'Decrypting Study AI 01...' : 'Start Think-Aloud Preview'}
          </button>
        </form>
      </div>
    </div>
  )
}

function ThinkAloudControls({
  store,
  onStoreChange,
  onForceRemount,
}: {
  store: PreviewStore
  onStoreChange: (next: PreviewStore) => void
  onForceRemount: () => void
}) {
  const [open, setOpen] = useState(false)
  const [proxyDraft, setProxyDraft] = useState(() => getConfiguredProxyUrl())
  const [probeStatus, setProbeStatus] = useState('')
  const [probing, setProbing] = useState(false)

  const activeArmState = store.arms[store.activeArm]
  const hasLiveConnection =
    edgeProxyHealthy || Boolean((window.sessionStorage.getItem(GEMINI_KEY_STORAGE_KEY) ?? '').trim())

  function switchArm(arm: ArmVariant) {
    const next = loadStore()
    next.activeArm = arm
    saveStore(next)
    onStoreChange(next)
    onForceRemount()
  }

  function jumpToStage(slug: string) {
    const next = loadStore()
    const arm = next.arms[next.activeArm]
    const targetSlug =
      slug === 'welcome'
        ? arm.variant === 'socratic'
          ? 'welcome_socratic'
          : 'welcome_early_worked'
        : slug
    arm.currentSlug = targetSlug
    if (!arm.visitedSlugs.includes(targetSlug)) arm.visitedSlugs.push(targetSlug)
    if (targetSlug !== 'welcome_early_worked' && targetSlug !== 'welcome_socratic' && targetSlug !== 'pre_test') {
      arm.preTestBypassed = true
    }
    saveStore(next)
    onStoreChange(next)
    onForceRemount()
    setOpen(false)
  }

  function quickFillActiveQuiz(correctTarget: number) {
    if (!decryptedPackage) return
    const next = loadStore()
    const arm = next.arms[next.activeArm]
    const openAttempt = [...arm.quizAttempts].reverse().find(q => q.status === 'in_progress')
    if (!openAttempt) {
      setProbeStatus('Open Pre-Test or start a Quiz attempt first, then click Quick-Fill.')
      return
    }
    let correctAssigned = 0
    const filled: Record<string, string> = {}
    for (const aid of openAttempt.itemIds) {
      const act = decryptedPackage.activities[aid] as McqActivitySpec
      const pickCorrect = correctAssigned < correctTarget
      const choice = pickCorrect
        ? act.choices.find(c => c.isCorrect)!
        : act.choices.find(c => !c.isCorrect)!
      if (pickCorrect) correctAssigned += 1
      filled[aid] = choice.id
    }
    openAttempt.draftAnswers = filled
    saveStore(next)
    onStoreChange(next)
    onForceRemount()
    setOpen(false)
  }

  function adjustArenaClock(mode: 'expire' | 'reset') {
    const next = loadStore()
    const arm = next.arms[next.activeArm]
    if (mode === 'expire') {
      arm.arenaElapsedMs = 1200_000
      arm.arenaStatus = 'completed'
      arm.arenaCompletedReason = 'timer_expired'
    } else {
      arm.arenaElapsedMs = 0
      arm.arenaStatus = 'active'
      arm.arenaCompletedReason = null
    }
    saveStore(next)
    onStoreChange(next)
    onForceRemount()
    setOpen(false)
  }

  async function saveAndProbeProxy() {
    const trimmed = proxyDraft.trim().replace(/\/+$/, '')
    window.localStorage.setItem(PROXY_URL_STORAGE_KEY, trimmed)
    if (!trimmed) {
      edgeProxyHealthy = false
      setProbeStatus('Using built-in v2.0 Misconception-Aware Socratic & Rubric engine.')
      onForceRemount()
      return
    }
    setProbing(true)
    setProbeStatus('Checking Edge Worker proxy...')
    const started = Date.now()
    const ok = await probeEdgeWorkerHealth()
    setProbing(false)
    if (ok) {
      setProbeStatus(`Pilot Gemini 2.5 Flash Proxy connected (${Date.now() - started} ms).`)
    } else {
      setProbeStatus(
        'Worker not deployed yet; running v2.0 Misconception-Aware Socratic engine (deploy preview/dfa-ai01/proxy with wrangler to enable live Gemini).'
      )
    }
    onForceRemount()
  }

  function exportSessionLog() {
    const current = loadStore()
    const blob = new Blob([JSON.stringify(current, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `dfa-ai01-think-aloud-${new Date().toISOString().replace(/[:.]/g, '-')}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (!open) {
    return (
      <div className="fixed bottom-4 right-4 z-50">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-full bg-slate-900 hover:bg-slate-800 text-white shadow-lg px-4 py-2.5 text-xs font-semibold flex items-center gap-2 border border-slate-700"
        >
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              hasLiveConnection ? 'bg-emerald-400' : 'bg-blue-400'
            }`}
          />
          <span>
            Think-Aloud Controls ({store.activeArm === 'socratic' ? 'Socratic' : 'Early Worked'})
          </span>
        </button>
      </div>
    )
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 w-[360px] max-w-[calc(100vw-2rem)] rounded-2xl bg-white border border-slate-300 shadow-2xl p-4 space-y-3.5 text-xs">
      <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
        <div>
          <p className="font-bold text-slate-900 text-sm">Think-Aloud Controls</p>
          <p className="text-[11px] text-slate-500">
            Zero-login sandbox · {activeArmState.aiTurns.length} AI turns logged
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-600 hover:bg-slate-50"
        >
          Close
        </button>
      </div>

      <div className="space-y-1.5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          1. Experimental Condition Arm
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => switchArm('socratic')}
            className={`rounded-lg border px-2.5 py-2 font-semibold text-left transition-colors ${
              store.activeArm === 'socratic'
                ? 'border-blue-600 bg-blue-50 text-blue-900'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            Arm B: Socratic
            <span className="block text-[10px] font-normal opacity-80">Up to 3 probing turns</span>
          </button>
          <button
            type="button"
            onClick={() => switchArm('early_worked')}
            className={`rounded-lg border px-2.5 py-2 font-semibold text-left transition-colors ${
              store.activeArm === 'early_worked'
                ? 'border-blue-600 bg-blue-50 text-blue-900'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            Arm A: Early Worked
            <span className="block text-[10px] font-normal opacity-80">1-turn + Worked card</span>
          </button>
        </div>
      </div>

      <div className="space-y-1.5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          2. Jump Directly to Stage (Skips Gates)
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => jumpToStage('welcome')}
            className="rounded-lg border border-slate-200 hover:bg-slate-50 px-2.5 py-1.5 font-medium text-slate-800 text-left"
          >
            1. Welcome
          </button>
          <button
            type="button"
            onClick={() => jumpToStage('pre_test')}
            className="rounded-lg border border-slate-200 hover:bg-slate-50 px-2.5 py-1.5 font-medium text-slate-800 text-left"
          >
            2. Pre-Test (Form A)
          </button>
          <button
            type="button"
            onClick={() => jumpToStage('how_dfa_works')}
            className="rounded-lg border border-slate-200 hover:bg-slate-50 px-2.5 py-1.5 font-medium text-slate-800 text-left"
          >
            3. DFA Principles
          </button>
          <button
            type="button"
            onClick={() => jumpToStage('practice_arena')}
            className="rounded-lg border border-blue-300 bg-blue-50/70 hover:bg-blue-100/70 px-2.5 py-1.5 font-semibold text-blue-900 text-left"
          >
            4. 20:00 AI Arena
          </button>
          <button
            type="button"
            onClick={() => jumpToStage('post_quiz')}
            className="col-span-2 rounded-lg border border-slate-200 hover:bg-slate-50 px-2.5 py-1.5 font-medium text-slate-800 text-left"
          >
            5. Post-Quiz (Forms B–D)
          </button>
        </div>
      </div>

      <div className="space-y-1.5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          3. Server-Side Gemini Worker Proxy URL
        </p>
        <div className="flex gap-1.5">
          <input
            type="url"
            value={proxyDraft}
            onChange={e => setProxyDraft(e.target.value)}
            placeholder="https://dfa-ai01-tutor-proxy...workers.dev"
            className="flex-1 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-blue-600"
          />
          <button
            type="button"
            disabled={probing}
            onClick={() => void saveAndProbeProxy()}
            className="rounded-lg bg-slate-900 hover:bg-slate-800 text-white px-3 py-1.5 font-semibold disabled:opacity-50"
          >
            {probing ? '...' : 'Connect'}
          </button>
        </div>
        {probeStatus && <p className="text-[11px] text-slate-600 leading-4">{probeStatus}</p>}
      </div>

      <div className="space-y-1.5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          4. Timer & Quiz Shortcuts
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => quickFillActiveQuiz(7)}
            className="rounded-lg border border-slate-200 hover:bg-slate-50 px-2.5 py-1.5 font-medium text-slate-700"
          >
            Fill Open Quiz 7/10
          </button>
          <button
            type="button"
            onClick={() => quickFillActiveQuiz(9)}
            className="rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1.5 font-medium text-emerald-900"
          >
            Fill Open Quiz 9/10
          </button>
          <button
            type="button"
            onClick={() => adjustArenaClock('expire')}
            className="rounded-lg border border-slate-200 hover:bg-slate-50 px-2.5 py-1.5 font-medium text-slate-700"
          >
            Expire 20:00 Clock
          </button>
          <button
            type="button"
            onClick={() => adjustArenaClock('reset')}
            className="rounded-lg border border-slate-200 hover:bg-slate-50 px-2.5 py-1.5 font-medium text-slate-700"
          >
            Reset 20:00 Clock
          </button>
        </div>
      </div>

      <div className="flex items-center gap-1.5 pt-2 border-t border-slate-100">
        <button
          type="button"
          onClick={exportSessionLog}
          className="flex-1 rounded-lg border border-blue-300 bg-blue-50 hover:bg-blue-100 px-2.5 py-1.5 font-semibold text-blue-900"
        >
          Export Log JSON
        </button>
        <button
          type="button"
          onClick={() => {
            const next = loadStore()
            next.arms[next.activeArm] = createFreshArmState(next.activeArm)
            saveStore(next)
            onStoreChange(next)
            onForceRemount()
            setOpen(false)
          }}
          className="rounded-lg border border-slate-200 hover:bg-slate-50 px-2.5 py-1.5 font-medium text-slate-700"
        >
          Reset Arm
        </button>
        <button
          type="button"
          onClick={() => {
            const fresh = createFreshStore()
            saveStore(fresh)
            onStoreChange(fresh)
            onForceRemount()
            setOpen(false)
          }}
          className="rounded-lg border border-red-200 text-red-700 hover:bg-red-50 px-2.5 py-1.5 font-medium"
        >
          Reset All
        </button>
      </div>
    </div>
  )
}

function PreviewApp() {
  const [booting, setBooting] = useState(true)
  const [unlocked, setUnlocked] = useState(false)
  const [store, setStore] = useState<PreviewStore>(() => loadStore())
  const [remountSeed, setRemountSeed] = useState(1)

  useEffect(() => {
    tryAutoUnlockFromSessionOrHash()
      .then(ok => {
        setStore(loadStore())
        setUnlocked(ok)
      })
      .finally(() => setBooting(false))
  }, [])

  useEffect(() => {
    const sync = () => setStore(loadStore())
    window.addEventListener('learnlab:preview-state-updated', sync)
    return () => window.removeEventListener('learnlab:preview-state-updated', sync)
  }, [])

  if (booting) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
        Loading Study AI 01 preview...
      </div>
    )
  }

  if (!unlocked) {
    return (
      <UnlockGate
        onUnlocked={() => {
          setStore(loadStore())
          setUnlocked(true)
        }}
      />
    )
  }

  const activeArm = store.activeArm
  const armState = store.arms[activeArm]
  const hasLiveConnection =
    edgeProxyHealthy || Boolean((window.sessionStorage.getItem(GEMINI_KEY_STORAGE_KEY) ?? '').trim())

  return (
    <div className="min-h-screen bg-slate-50 text-slate-950">
      <header className="border-b border-slate-200 bg-white px-4 sm:px-6 py-3">
        <div className="mx-auto max-w-5xl flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src={`${DETECTED_BASE_PATH}/brand/learnlab-wordmark.png`}
              alt="LearnLab"
              className="h-7 w-auto"
            />
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
              Think-Aloud Sandbox (No Login / Surveys)
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-full font-semibold bg-blue-50 text-blue-900 border border-blue-200">
              {activeArm === 'socratic' ? 'Arm B: Socratic (3-Turn)' : 'Arm A: Early Worked (1-Turn)'}
            </span>
            <span
              className={`px-2.5 py-1 rounded-full font-semibold border ${
                hasLiveConnection
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-slate-100 text-slate-800 border-slate-300'
              }`}
            >
              {hasLiveConnection ? 'Gemini 2.5 Flash Proxy Connected' : 'Socratic Engine v2.0 Ready'}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 sm:px-6 py-6 sm:py-8">
        {armState.completedCourse && (
          <div className="mb-6 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-950 flex flex-wrap items-center justify-between gap-3">
            <span>
              <strong>Think-Aloud Course Complete!</strong> In production LearnLab, this button advances
              to the Post-Survey. Use Think-Aloud Controls below to export your session log or switch
              arms.
            </span>
          </div>
        )}
        <NativeCoursePlayer
          key={`player-${activeArm}-${remountSeed}`}
          participantId={`preview_${activeArm}`}
          mode="active_study"
          onFinishCourse={() => {
            const next = loadStore()
            next.arms[next.activeArm].completedCourse = true
            saveStore(next)
            setStore(next)
          }}
        />
      </main>

      <ThinkAloudControls
        store={store}
        onStoreChange={setStore}
        onForceRemount={() => setRemountSeed(s => s + 1)}
      />
    </div>
  )
}

const mountEl = document.getElementById('root')
if (mountEl) {
  createRoot(mountEl).render(<PreviewApp />)
}
