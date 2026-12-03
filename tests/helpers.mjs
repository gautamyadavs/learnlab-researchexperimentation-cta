import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { createRequire } from 'node:module'
import ts from 'typescript'
const require = createRequire(import.meta.url)
export function loadTs(file, mocks = {}) {
  const loaded = { exports: {} }
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText
  vm.runInNewContext(code, { module: loaded, exports: loaded.exports, require: id => {
    if (id in mocks) return mocks[id]
    if (id === './irb-data.json') return JSON.parse(fs.readFileSync('lib/irb-data.json', 'utf8'))
    if (id.startsWith('./') || id.startsWith('../')) {
      const base = path.resolve(path.dirname(file), id)
      if (base.endsWith('.json') && fs.existsSync(base)) return JSON.parse(fs.readFileSync(base, 'utf8'))
      if (base.endsWith('.ts') && fs.existsSync(base)) return loadTs(base, mocks)
      if (fs.existsSync(`${base}.ts`)) return loadTs(`${base}.ts`, mocks)
      if (fs.existsSync(`${base}.json`)) return JSON.parse(fs.readFileSync(`${base}.json`, 'utf8'))
    }
    if (id.startsWith('@/')) {
      const aliased = path.resolve(id.slice(2))
      if (aliased.endsWith('.json') && fs.existsSync(aliased)) return JSON.parse(fs.readFileSync(aliased, 'utf8'))
      if (aliased.endsWith('.ts') && fs.existsSync(aliased)) return loadTs(aliased, mocks)
      if (fs.existsSync(`${aliased}.ts`)) return loadTs(`${aliased}.ts`, mocks)
      if (fs.existsSync(`${aliased}.json`)) return JSON.parse(fs.readFileSync(`${aliased}.json`, 'utf8'))
    }
    return require(id)
  }, Intl, URL, Date, Map, Set, console, process, Response, Request, AbortSignal, fetch }, { filename: file })
  return loaded.exports
}
export const irb = loadTs('lib/irb.ts')
export function databaseMock(results = []) {
  const calls = []
  return { calls, from(table) {
    const call = { table, methods: [] }; calls.push(call)
    const result = results.shift() ?? { data: null, error: null }
    const chain = new Proxy({}, { get(_t, key) {
      if (key === 'then') return (resolve, reject) => Promise.resolve(result).then(resolve, reject)
      return (...args) => { call.methods.push([key, ...args]); return chain }
    } })
    return chain
  } }
}
export function route(file, db) {
  return loadTs(file, {
    '@/lib/database': { createServiceClient: () => db },
    '@/lib/mysql/pool': {},
    '@/lib/server-auth': { getUserFromRequest: async () => ({ user: { id: 'student-1', email: 'learner@example.test', user_metadata: {} } }), isApprovedStudyResearcher: async () => ({ allowed: true }), getResearcherAccess: async () => ({ isApproved: true }), isStudyResearcher: async () => true, isAppAdmin: async () => true },
    '@/lib/rate-limit': { applyRateLimit: async () => null },
    '@/lib/irb': irb,
    '@/lib/oli-course': loadTs('lib/oli-course.ts'),
    '@/lib/study-disqualification': loadTs('lib/study-disqualification.ts'),
    '@/lib/learner-study-copy': loadTs('lib/learner-study-copy.ts'),
    '@/lib/enrollment': { normalizeEmail: value => value.toLowerCase().trim(), canStudentViewStudy: (status, enrolled) => status === 'active' || enrolled, getStudyAvailability: () => ({ canEnroll: true }) },
  })
}
