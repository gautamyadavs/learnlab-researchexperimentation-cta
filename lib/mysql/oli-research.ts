export type OliResearchLink={study_id:string;oli_account_id:string;matching_email:string;created_at:string;access_expires_at:string|null;withdrawn_at:string|null}
export type OliEvent={studyId:string;oliAccountId:string;email:string;occurredAt:string;[key:string]:unknown}
// Require canonical UTC, retaining microseconds at the withdrawal boundary.
function timestamp(value:string){
 const match=/^(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d)(?:\.(\d{1,6}))?Z$/.exec(value)
 if(!match||!Number.isFinite(Date.parse(value))||new Date(value).toISOString().slice(0,19)!==match[1])throw new Error('OLI research filtering requires valid UTC event and linkage timestamps.')
 return `${match[1]}.${(match[2]||'').padEnd(6,'0')}Z`
}
export function filterOliResearch(events:unknown,links:OliResearchLink[]){
 if(!Array.isArray(events))throw new Error('Expected an OLI event array.')
 const byAccount=new Map<string,OliResearchLink>()
 for(const link of links){
  const key=`${link.study_id}:${link.oli_account_id}`
  if(byAccount.has(key))throw new Error('Ambiguous OLI linkage requires review before research export.')
  byAccount.set(key,link)
 }
 const included:OliEvent[]=[],excluded={unmatched:0,beforeEnrollment:0,afterWithdrawal:0,accessEnded:0}
 for(const raw of events){
  if(!raw||typeof raw!=='object'||!['studyId','oliAccountId','email','occurredAt'].every(key=>typeof raw[key]==='string'))throw new Error('OLI events require study, account, email and event timestamp. No partial output was produced.')
  const event=raw as OliEvent, at=timestamp(event.occurredAt),link=byAccount.get(`${event.studyId}:${event.oliAccountId}`)
  if(!link||event.email.trim().toLowerCase()!==link.matching_email.trim().toLowerCase()){excluded.unmatched++;continue}
  if(at<timestamp(link.created_at)){excluded.beforeEnrollment++;continue}
  if(link.withdrawn_at&&at>=timestamp(link.withdrawn_at)){excluded.afterWithdrawal++;continue}
  if(!link.access_expires_at||at>=timestamp(link.access_expires_at)){excluded.accessEnded++;continue}
  included.push(event)
 }
 return {events:included,excluded,identifiable:true as const,dataShopTransferAllowed:false as const,classification:'restricted_identifiable_research' as const}
}
