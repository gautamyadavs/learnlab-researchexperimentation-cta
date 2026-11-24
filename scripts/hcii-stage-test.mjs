// Uses only a user-authenticated SSH control connection and the isolated HCII
// staging schema. No source/WordPress database access or real email delivery.
import {spawnSync} from 'node:child_process'
import {parseEnv} from 'node:util'
const socket=process.env.HCII_SSH_CONTROL
if(!socket)throw new Error('HCII_SSH_CONTROL must select the temporary SSH connection authenticated by the user.')
const host='gyadav@hcii-simon-02.andrew.cmu.edu'
const mode=process.argv[2]||'integration'
if(!['integration','http'].includes(mode))throw new Error('Choose integration or http for the isolated HCII staging tests.')
const ssh=['-S',socket,'-o','BatchMode=yes',host]
const config=spawnSync('ssh',[...ssh,'cat /home/gyadav/learnlab-research-stage/stage.env'],{encoding:'utf8'})
if(config.status!==0)throw new Error('Private HCII staging configuration is not available. Complete the staging bootstrap first.')
const parsed=parseEnv(config.stdout),url=new URL(parsed.MYSQL_URL||'')
if(url.hostname!=='localhost'||url.pathname!=='/learnlab_research_stage')throw new Error('Refusing to use a non-staging database.')
const forwarded=spawnSync('ssh',['-S',socket,'-O','forward','-L','127.0.0.1:43307:127.0.0.1:3306',host],{encoding:'utf8'})
if(forwarded.status!==0)throw new Error('Could not establish the temporary staging database SSH tunnel.')
url.hostname='127.0.0.1';url.port='43307'
try{
 const env={...process.env,MYSQL_TEST_URL:url.toString(),HCII_STAGE_TEST:'true',...(mode==='http'?{MYSQL_URL:url.toString(),HCII_STAGE_BASE_URL:'http://127.0.0.1:43101/researchexperimentation'}:{})}
 delete env.MYSQL_SOCKET_PATH
 const args=mode==='http'?['--import','tsx','scripts/mysql-http-smoke.ts','docs/testing/hcii-mariadb-http-10000.json']:['--import','tsx','--test','tests/mysql-integration.test.ts']
 const result=spawnSync(process.execPath,args,{env,encoding:'utf8',timeout:180000})
 const log=result.stdout+result.stderr
 // Tests contain synthetic data only; redact credential-shaped URLs if a
 // dependency unexpectedly includes connection details in an error.
 const safe=log.replace(/mysql:\/\/[^\s'"`]+/g,'[redacted connection]')
 process.stdout.write(safe)
 process.exitCode=result.status??1
}catch{console.error('HCII staging tests failed; do not activate production.');process.exitCode=1}
finally{spawnSync('ssh',['-S',socket,'-O','cancel','-L','127.0.0.1:43307:127.0.0.1:3306',host],{stdio:'ignore'})}
