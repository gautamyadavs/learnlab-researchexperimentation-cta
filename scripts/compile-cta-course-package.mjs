import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

const manifestPath = path.resolve('lib/courses/theoretical-cta-v1.json')
if (!fs.existsSync(manifestPath)) {
  throw new Error(`Missing compiled manifest at ${manifestPath}`)
}
const raw = fs.readFileSync(manifestPath)
const pkg = JSON.parse(raw.toString('utf8'))
const sha = crypto.createHash('sha256').update(raw).digest('hex')
console.log(JSON.stringify({
  packageId: pkg.packageId,
  version: pkg.version,
  pages: Object.keys(pkg.pages).length,
  activities: Object.keys(pkg.activities).length,
  quizForms: pkg.quizForms.map(f => f.formId),
  sha256: sha,
}, null, 2))
