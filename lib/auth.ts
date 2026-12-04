import { betterAuth } from 'better-auth'
import { APIError, createAuthMiddleware } from 'better-auth/api'
import { Kysely, MysqlDialect } from 'kysely'
import { randomUUID } from 'node:crypto'
import { getPool } from './mysql/pool'
import { queueAuthEmail } from './mysql/mail'
import { googleEnabled } from './auth-options'

let instance: ReturnType<typeof makeAuth> | undefined
function makeAuth() {
  const baseURL = process.env.BETTER_AUTH_URL
  const secret = process.env.BETTER_AUTH_SECRET
  if (!baseURL || !secret || secret.length < 32) throw new Error('BETTER_AUTH_URL and a strong BETTER_AUTH_SECRET are required.')
  const basePath = `${process.env.NEXT_PUBLIC_BASE_PATH || ''}/api/auth`
  return betterAuth({
    // Better Auth treats a path in baseURL as the auth endpoint. Supply the
    // origin separately so the application prefix is included exactly once.
    appName: 'LearnLab', baseURL: new URL(baseURL).origin, basePath, secret,
    database: { db: new Kysely({ dialect: new MysqlDialect({ pool: getPool().pool }) }), type: 'mysql', transaction: true },
    user: { modelName: 'auth_user', additionalFields: { accountType: { type: 'string', required: false, defaultValue: 'student', input: true } } },
    session: { modelName: 'auth_session', expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24, cookieCache: { enabled: false } },
    account: { modelName: 'auth_account', accountLinking: { enabled: false }, encryptOAuthTokens:true },
    socialProviders: googleEnabled() ? {
      google: {
        clientId:process.env.GOOGLE_CLIENT_ID!, clientSecret:process.env.GOOGLE_CLIENT_SECRET!,
        disableDefaultScope:true,scope:['openid','email','profile'], accessType:'online', prompt:'select_account', includeGrantedScopes:false,
      },
    } : {},
    hooks:{before:createAuthMiddleware(async context=>{
      if(context.path==='/sign-in/social' && context.body?.provider==='google'){
        if(context.body.scopes?.some((scope:string)=>!['openid','email','profile'].includes(scope)) ||
          Object.keys(context.body.additionalParams??{}).length){
          throw new APIError('BAD_REQUEST',{message:'Google login requests only basic identity information.'})
        }
      }
    })},
    verification: { modelName: 'auth_verification', storeIdentifier: 'hashed' },
    emailAndPassword: {
      enabled: true, requireEmailVerification: true, autoSignIn: false, minPasswordLength: 12,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => { await queueAuthEmail(user.email, 'Reset your LearnLab password', url) },
    },
    emailVerification: {
      sendOnSignUp: true, sendOnSignIn: true, autoSignInAfterVerification: false, expiresIn: 3600,
      sendVerificationEmail: async ({ user, url }) => { await queueAuthEmail(user.email, 'Verify your LearnLab email', url) },
    },
    databaseHooks: { user: { create: { before: async user => {
      const accountType = (user as typeof user & { accountType?: string }).accountType ?? 'student'
      if (!['student','researcher'].includes(accountType) || !user.name.trim() || user.name.length>255) throw new APIError('BAD_REQUEST', { message:'Invalid account details.' })
      return { data: { ...user, email: user.email.toLowerCase().trim() } }
    } }, update: { before: async user => {
      if ('accountType' in user) throw new APIError('BAD_REQUEST', { message:'Account type cannot be changed.' })
      return { data: user }
    } } } },
    advanced: {
      database: { generateId: () => randomUUID() },
      useSecureCookies: new URL(baseURL).protocol === 'https:',
      defaultCookieAttributes: { httpOnly: true, sameSite: 'lax', path: `${process.env.NEXT_PUBLIC_BASE_PATH || ''}/` },
      ipAddress: { ipAddressHeaders: process.env.TRUST_PROXY === 'true' ? ['x-real-ip'] : [] },
    },
    rateLimit: { enabled: true, storage: 'database', modelName: 'auth_rate_limit', window: 60, max: 60,
      customRules: { '/get-session': false, '/sign-in/email': { window: 60, max: 10 }, '/sign-up/email': { window: 60, max: 5 }, '/request-password-reset': { window: 60, max: 3 }, '/change-password': { window: 60, max: 5 }, '/send-verification-email': { window: 60, max: 3 } } },
    telemetry: { enabled: false },
    logger: { disabled: true },
  })
}
export function getAuth() { return instance ??= makeAuth() }
export type AppUser = { id: string; email: string; user_metadata: { full_name: string; account_type: string } }
export async function sessionUser(headers: Headers): Promise<AppUser | null> {
  const session = await getAuth().api.getSession({ headers })
  if (!session?.user.emailVerified) return null
  return { id: session.user.id, email: session.user.email, user_metadata: { full_name: session.user.name, account_type: session.user.accountType ?? 'student' } }
}
