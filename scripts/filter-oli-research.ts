// Controlled CMU intermediate only. This does not anonymize or upload to DataShop.
import { readFileSync,openSync,closeSync,writeFileSync } from 'node:fs'
import { getPool,rows } from '../lib/mysql/pool'
import { filterOliResearch,type OliResearchLink } from '../lib/mysql/oli-research'
async function main(){
 const [input,output]=process.argv.slice(2)
 if(!input||!output)throw new Error('Provide a canonical OLI input JSON and a new restricted output file.')
 const source=JSON.parse(readFileSync(input,'utf8'))
 if(source.format!=='learnlab-oli-performance-v1')throw new Error('Map the verified OLI source format to learnlab-oli-performance-v1 before filtering.')
 const links=await rows(getPool(),`SELECT p.study_id,l.oli_account_id,l.matching_email,p.created_at,p.access_expires_at,p.withdrawn_at
  FROM oli_linkage l JOIN participants p ON p.id=l.participant_id
  JOIN study_consents c ON c.study_id=p.study_id AND c.student_id=p.student_auth_id AND c.consent_version=p.consent_version
  WHERE EXISTS (SELECT 1 FROM linkage_events v WHERE v.participant_id=l.participant_id AND v.action='verify'
    AND v.source_oli_account_id=l.oli_account_id AND v.source_email=l.matching_email
    AND v.verification_reference IS NOT NULL AND LENGTH(TRIM(v.verification_reference))>0)`)
 const result=filterOliResearch(source.events,links as OliResearchLink[])
 const fd=openSync(output,'wx',0o600)
 try{writeFileSync(fd,JSON.stringify({format:'learnlab-oli-research-cmu-only-v1',...result},null,2))}finally{closeSync(fd)}
 console.log(JSON.stringify({included:result.events.length,excluded:result.excluded,identifiable:true,destination:'controlled CMU intermediate; anonymization review required before DataShop'}))
}
main().catch(()=>{console.error('OLI filtering failed. No source records were changed; do not use a partial output.');process.exitCode=1}).finally(()=>getPool().end())
