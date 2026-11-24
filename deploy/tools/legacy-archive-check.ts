import {createHash} from 'node:crypto'
let content=''
process.stdin.setEncoding('utf8')
process.stdin.on('data',chunk=>{content+=chunk})
process.stdin.on('end',()=>{
  try{
    const snapshot=JSON.parse(content)
    if(snapshot.format!=='learnlab-supabase-v1'||!snapshot.tables||!Array.isArray(snapshot.tables['auth.users']))throw new Error('Invalid archive')
    const tableCounts=Object.fromEntries(Object.entries(snapshot.tables).map(([table,records])=>{if(!Array.isArray(records))throw new Error('Invalid table');return [table,records.length]}))
    console.log(JSON.stringify({verified:true,format:snapshot.format,exportedAt:snapshot.exportedAt,tableCounts,plaintextSha256:createHash('sha256').update(content).digest('hex')}))
  }catch{console.error('Source archive validation failed; no source records were printed.');process.exitCode=1}
})
