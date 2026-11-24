import fs from 'node:fs'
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
    return require(id)
  }, Intl, URL, Date, Map, Set, console, process, Response, Request }, { filename: file })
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
