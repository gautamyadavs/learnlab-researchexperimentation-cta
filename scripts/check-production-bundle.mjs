import fs from 'node:fs'
import path from 'node:path'
import { parseEnv } from './verify-production-env.mjs'

const args = process.argv.slice(2)
// The MySQL runtime must contain no concrete Supabase service URLs. Historical consent prose remains intact.
const allowSupabaseCloud = args.includes('--allow-legacy-cloud')
const positional = args.filter(arg => !arg.startsWith('--'))
const bundleRoot = path.resolve(positional[0] || '.next')
const envPath = path.resolve(positional[1] || '.env.production')

if (!fs.existsSync(bundleRoot)) {
  console.error(`Build output not found: ${bundleRoot}`)
  process.exit(1)
}

const envValues = fs.existsSync(envPath) ? parseEnv(fs.readFileSync(envPath, 'utf8')) : {}
const serviceKey = envValues.SUPABASE_SERVICE_ROLE_KEY || ''
const secrets = Object.entries(envValues).filter(([key,value]) => /MYSQL_URL|SECRET|SMTP_PASSWORD|ENCRYPTION_KEY|GEMINI_API_KEY/.test(key) && value.length >= 20).map(([,value])=>value)
const findings = []
const cloudProjectHostname = /(?<!\*)\b[a-z0-9-]+\.supabase\.co\b/i

function walk(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name)
    if (entry.isDirectory()) {
      walk(target)
      continue
    }
    if (entry.size > 20 * 1024 * 1024) continue

    const contents = fs.readFileSync(target)
    const text = contents.toString('utf8')
    if (!allowSupabaseCloud && cloudProjectHostname.test(text)) {
      findings.push(`${target}: contains a Supabase Cloud project hostname`)
    }
    const embeddedServiceToken = [...text.matchAll(/eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g)].some(match => {
      try { return JSON.parse(Buffer.from(match[0].split('.')[1], 'base64url').toString()).role === 'service_role' } catch { return false }
    })
    if (embeddedServiceToken || /sb_secret_[A-Za-z0-9_-]{20,}/.test(text)) {
      findings.push(`${target}: contains a server credential`)
    }
    if (target.includes(`${path.sep}static${path.sep}`) && (secrets.some(secret=>text.includes(secret)) || /mysql:\/\//.test(text))) findings.push(`${target}: contains server-only configuration`)
    if (serviceKey && serviceKey.length >= 20 && text.includes(serviceKey)) {
      findings.push(`${target}: contains the service-role key`)
    }
  }
}

const deployableRoots = ['server', 'static', 'standalone']
  .map(directory => path.join(bundleRoot, directory))
  .filter(directory => fs.existsSync(directory))

for (const directory of deployableRoots) walk(directory)

if (findings.length > 0) {
  console.error(findings.join('\n'))
  process.exit(1)
}

console.log(allowSupabaseCloud
  ? 'Production bundle contains no service-role key or embedded server credential.'
  : 'Production bundle contains no Supabase Cloud hostname or service-role key.')
