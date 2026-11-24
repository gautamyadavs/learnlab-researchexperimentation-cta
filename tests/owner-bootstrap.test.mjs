import test from 'node:test'
import assert from 'node:assert/strict'
import {loadTs} from './helpers.mjs'
const owner={id:'owner',email:'gyadav@andrew.cmu.edu',emailVerified:1,accountType:'researcher'}
function fixture(user=owner,researcher={id:'owner',approval_status:'pending'},admins=[]){
  const changes=[]
  const db={execute:async(sql,values)=>{changes.push({table:'researchers',sql,values})}}
  const {approveInitialOwner}=loadTs('deploy/tools/bootstrap-owner.ts',{'../../lib/mysql/pool':{rows:async(_db,sql)=>sql.includes('FROM auth_user')?(user?[user]:[]):sql.includes('FROM researchers')?(researcher?[researcher]:[]):admins,insert:async(_db,table,data)=>{changes.push({table,data})}}})
  return {run:()=>approveInitialOwner(db),changes}
}
test('initial administrator bootstrap rejects unverified, wrong-email and learner identities',async()=>{
  for(const user of [null,{...owner,emailVerified:0},{...owner,email:'other@example.test'},{...owner,accountType:'student'}]){
    const f=fixture(user);await assert.rejects(f.run,/register as a researcher/);assert.equal(f.changes.length,0)
  }
})
test('bootstrap preserves existing admins and suspended researcher decisions',async()=>{
  for(const f of [fixture(owner,undefined,[{user_id:'someone-else'}]),fixture(owner,{id:'owner',approval_status:'suspended'})]){
    await assert.rejects(f.run);assert.equal(f.changes.length,0)
  }
})
test('verified initial owner receives one named approval and an audit; retry is idempotent',async()=>{
  const f=fixture();await f.run()
  assert.deepEqual(f.changes.map(c=>c.table),['app_admins','researchers','researcher_approval_events'])
  assert.equal(f.changes[0].data.user_id,'owner')
  assert.match(f.changes[1].sql,/protocol_personnel_name='Gautam Yadav'/)
  assert.equal(f.changes[2].data.changed_by,'owner')
  const existing=fixture(owner,{id:'owner',approval_status:'approved',protocol_personnel_name:'Gautam Yadav'},[{user_id:'owner'}])
  await existing.run();assert.equal(existing.changes.length,0)
})
