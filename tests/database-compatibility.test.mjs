import test from 'node:test'
import assert from 'node:assert/strict'
import { loadTs } from './helpers.mjs'
const {supportedServer}=loadTs('lib/mysql/version.ts')
const {rows}=loadTs('lib/mysql/pool.ts',{'mysql2/promise':{createPool(){throw new Error('No real database connection in this unit test.')}}})
test('accepts the observed HCII MariaDB release and rejects unsupported or ambiguous servers',()=>{
 assert.equal(supportedServer('10.11.18-MariaDB'),true)
 assert.equal(supportedServer('5.5.5-10.11.18-MariaDB'),true)
 assert.equal(supportedServer('10.11.19-MariaDB'),true)
 assert.equal(supportedServer('10.5.27-MariaDB'),false)
 assert.equal(supportedServer('8.0.13'),false)
 assert.equal(supportedServer('8.0.16'),true)
 assert.equal(supportedServer('8.4.1'),true)
})
test('normalizes MariaDB JSON aliases without altering exact consent text',async()=>{
 const consent='Exact consent\n["Yes","Yes","Yes"] — café'
 const db={async execute(){return [[{affirmations:'["Yes","Yes","Yes"]',options_json:'{"choices":["Yes","No"]}',consent_text_snapshot:consent,answers_json:{a:'Yes'},completed_course:0}],[]]}}
 const [record]=await rows(db,'SELECT synthetic')
 assert.deepEqual(Array.from(record.affirmations),['Yes','Yes','Yes'])
 assert.deepEqual(Array.from(record.options_json.choices),['Yes','No'])
 assert.equal(record.consent_text_snapshot,consent)
 assert.equal(record.answers_json.a,'Yes')
 assert.equal(record.completed_course,false)
})
