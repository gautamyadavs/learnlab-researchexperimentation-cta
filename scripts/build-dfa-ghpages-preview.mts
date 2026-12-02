import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createHash, pbkdf2Sync, randomBytes, createCipheriv } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import postcss from 'postcss'
import tailwindcss from '@tailwindcss/postcss'

const repoRoot = resolve(import.meta.dirname, '..')
const outDir = resolve(process.argv[2] || '/tmp/dfa-ai01-study-preview-dist')
const passcode = (process.env.DFA_PREVIEW_PASSCODE || process.argv[3] || '').trim()

if (passcode.length < 8) {
  console.error('Provide a preview passcode (>= 8 chars) via DFA_PREVIEW_PASSCODE or argv[3].')
  process.exit(1)
}

mkdirSync(outDir, { recursive: true })

// 1. Encrypt lib/courses/dfa-ai01-v1.json with PBKDF2-SHA256 (150,000 iter) + AES-256-GCM
const rawCourseJson = readFileSync(join(repoRoot, 'lib/courses/dfa-ai01-v1.json'), 'utf8')
const salt = randomBytes(16)
const iv = randomBytes(12)
const key = pbkdf2Sync(Buffer.from(passcode, 'utf8'), salt, 150_000, 32, 'sha256')
const cipher = createCipheriv('aes-256-gcm', key, iv)
const encrypted = Buffer.concat([cipher.update(rawCourseJson, 'utf8'), cipher.final()])
const authTag = cipher.getAuthTag()
const ciphertextWithTag = Buffer.concat([encrypted, authTag])

const vaultPayload = {
  v: 1,
  kdf: 'PBKDF2-SHA256',
  iterations: 150_000,
  saltB64: salt.toString('base64'),
  ivB64: iv.toString('base64'),
  ciphertextB64: ciphertextWithTag.toString('base64'),
}
writeFileSync(join(outDir, 'course-vault.enc.json'), JSON.stringify(vaultPayload))

// 2. Bundle preview/dfa-ai01/app.tsx with esbuild (guaranteeing globalThis.process.env at byte 0)
execFileSync(
  join(repoRoot, 'node_modules/.bin/esbuild'),
  [
    join(repoRoot, 'preview/dfa-ai01/app.tsx'),
    '--bundle',
    '--format=esm',
    '--platform=browser',
    '--target=es2022',
    '--minify',
    '--jsx=automatic',
    '--banner:js=globalThis.process??={env:{}};',
    `--outfile=${join(outDir, 'app.js')}`,
  ],
  { cwd: repoRoot, stdio: 'inherit' }
)

// Security gate: ensure zero plaintext assessment items, keys, or scenario stems leaked into app.js
const bundledJs = readFileSync(join(outDir, 'app.js'), 'utf8')
for (const forbidden of [
  'DFA_Q01',
  'CTA_Q01',
  'Waiter Ted',
  'Campus Coffee Shop',
  '"correctChoiceId":',
  '"detectionKeywords":',
]) {
  if (bundledJs.includes(forbidden)) {
    throw new Error(`Security check failed: ${forbidden} leaked into app.js!`)
  }
}

// 3. Compile Tailwind v4 CSS
const cssInput = readFileSync(join(repoRoot, 'app/globals.css'), 'utf8')
const cssResult = await postcss([tailwindcss({ base: repoRoot })]).process(cssInput, {
  from: join(repoRoot, 'app/globals.css'),
  to: join(outDir, 'styles.css'),
})
writeFileSync(join(outDir, 'styles.css'), cssResult.css)

// 4. Copy brand assets and write cache-busted index.html + 404.html + .nojekyll
if (existsSync(join(repoRoot, 'public/brand'))) {
  cpSync(join(repoRoot, 'public/brand'), join(outDir, 'brand'), { recursive: true })
}

const bundleHash = createHash('sha256').update(bundledJs).digest('hex').slice(0, 10)
const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow, noarchive" />
  <title>LearnLab Study AI 01: Quantitative CTA (DFA v1.3) Think-Aloud Preview</title>
  <link rel="icon" type="image/png" href="/dfa-ai01-study-preview/brand/learnlab-favicon.png" />
  <link rel="stylesheet" href="/dfa-ai01-study-preview/styles.css?v=${bundleHash}" />
</head>
<body>
  <div id="root"></div>
  <script type="module" src="/dfa-ai01-study-preview/app.js?v=${bundleHash}"></script>
</body>
</html>
`
writeFileSync(join(outDir, 'index.html'), html)
writeFileSync(join(outDir, '404.html'), html)
writeFileSync(join(outDir, '.nojekyll'), '')

console.log(`Built Study AI 01 static preview cleanly into ${outDir} (zero plaintext item/key leaks).`)
