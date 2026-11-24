// Root operator only, after the owner has registered and verified the exact
// institutional email. Never invoked by the web app or public registration.
import {randomUUID} from 'node:crypto'
import {getPool,rows,insert,transaction,type Connection} from '../../lib/mysql/pool'
export async function approveInitialOwner(db:Connection){
  const [user]=await rows(db,"SELECT id,email,emailVerified,accountType FROM auth_user WHERE email='gyadav@andrew.cmu.edu' FOR UPDATE")
  if(!user||user.email!=='gyadav@andrew.cmu.edu'||Number(user.emailVerified)!==1||user.accountType!=='researcher')throw new Error('The owner must first register as a researcher and verify the exact CMU email.')
  const [researcher]=await rows(db,'SELECT id,approval_status,protocol_personnel_name FROM researchers WHERE id=? FOR UPDATE',[user.id])
  if(!researcher)throw new Error('Researcher profile is missing.')
  const admins=await rows(db,'SELECT user_id FROM app_admins FOR UPDATE')
  if(admins.length===1&&admins[0].user_id===user.id&&researcher.approval_status==='approved'&&researcher.protocol_personnel_name==='Gautam Yadav')return
  if(admins.length)throw new Error('An administrator already exists. Use the existing reviewed approval workflow.')
  if(researcher.approval_status!=='pending')throw new Error('Unexpected researcher status; preserve it for review.')
  await insert(db,'app_admins',{user_id:user.id,created_by:user.id})
  await db.execute("UPDATE researchers SET approval_status='approved',protocol_personnel_name='Gautam Yadav',approved_at=UTC_TIMESTAMP(6),approved_by=? WHERE id=?",[user.id,user.id])
  await insert(db,'researcher_approval_events',{id:randomUUID(),researcher_id:user.id,changed_by:user.id,status:'approved',note:'Initial owner bootstrap by authenticated HCII root operator after verification of gyadav@andrew.cmu.edu; named protocol personnel: Gautam Yadav.'})
}
async function main(){
  if(new URL(process.env.MYSQL_URL||'').pathname!=='/learnlab_research')throw new Error('Production schema required.')
  await transaction(approveInitialOwner)
  console.log('Verified Gautam Yadav researcher account approved as the initial administrator. Research collection remains disabled.')
}
if(process.argv[1]?.endsWith('bootstrap-owner.ts')||process.argv[1]?.endsWith('bootstrap-owner.cjs'))main().catch(error=>{console.error(error.message);process.exitCode=1}).finally(()=>getPool().end())
