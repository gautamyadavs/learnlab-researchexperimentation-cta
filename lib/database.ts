// Server repository. This is never exposed as an arbitrary-query HTTP endpoint.
import { randomUUID } from 'node:crypto'
import { getPool, rows, insert, sqlValue, transaction, type Connection, type Row } from './mysql/pool'
import { captureConsent, createStudy, enrollStudent, recordProgress, takeRateLimit, validateLaunch, StudyError } from './mysql/operations'
import { isValidCourseCondition, normalizeCourseConditionFields } from './oli-course'
import { canonicalQuestion, QUESTION_BANK } from './irb'

const tables = new Set(['researchers','students','app_admins','researcher_approval_events','studies','study_researchers','conditions','survey_questions','background_check_questions','participants','study_consents','study_consent_declines','study_disqualifications','screening_attempts','survey_responses','background_check_responses','research_survey_responses','research_background_check_responses','course_certificates','research_course_certificates'])
function identifier(value: string) {
  if (!/^[a-z_][a-z_0-9]*$/.test(value)) throw new Error('Invalid database identifier.')
  return `\`${value}\``
}
tables.add('irb_consent_ledger')
function scalar(value: unknown) {
  if(value!==null && !['string','number','boolean'].includes(typeof value))throw new StudyError('Invalid query value.')
  return value
}
type Result = { data: Row[] | null; error: { message: string; code?: string } | null; count?: number }
const relationMap: Record<string, Record<string, [string,string,boolean]>> = {
  participants: { studies:['study_id','id',false], conditions:['condition_id','id',false] },
  survey_questions: { conditions:['condition_id','id',false] },
  survey_responses: { participants:['participant_id','id',false] },
  background_check_responses: { participants:['participant_id','id',false] },
  research_survey_responses: { participants:['participant_id','id',false] },
  research_background_check_responses: { participants:['participant_id','id',false] },
  course_certificates: { participants:['participant_id','id',false], studies:['study_id','id',false], conditions:['condition_id','id',false] },
  research_course_certificates: { participants:['participant_id','id',false], studies:['study_id','id',false], conditions:['condition_id','id',false] },
  conditions: { survey_questions:['id','condition_id',true] },
}
function selections(text: string) { return text.split(/,(?![^()]*\))/).map(s=>s.trim()).filter(Boolean) }

class Query implements PromiseLike<Result> {
  private fields = '*'
  private action = 'select'
  private values: Row[] = []
  private filters: [string,string,unknown][] = []
  private orders: [string,boolean][] = []
  private offset = 0
  private length: number | undefined
  private returning = false
  private counting = false
  private head = false
  private conflict = 'id'
  private ignore = false
  constructor(private table: string, private connection?: Connection) { if (!tables.has(table)) throw new Error('Unknown table.') }
  select(fields = '*', options?: { count?: string; head?: boolean }) { this.fields=fields;this.returning=true;this.counting=!!options?.count;this.head=!!options?.head;return this }
  eq(column: string,value: unknown) { this.filters.push([column,'=',scalar(value)]);return this }
  is(column: string,value: null) { this.filters.push([column,'IS',value]);return this }
  in(column: string,value: unknown[]) { this.filters.push([column,'IN',value.map(scalar)]);return this }
  order(column: string,options?: { ascending?: boolean }) { this.orders.push([column,options?.ascending!==false]);return this }
  range(from: number,to: number) { this.offset=from;this.length=to-from+1;return this }
  limit(size: number) { this.length=size;return this }
  insert(value: Row | Row[]) { this.action='insert';this.values=Array.isArray(value)?value:[value];return this }
  upsert(value: Row | Row[],options?: { onConflict?: string; ignoreDuplicates?: boolean }) { this.action='upsert';this.values=Array.isArray(value)?value:[value];this.conflict=options?.onConflict??'id';this.ignore=!!options?.ignoreDuplicates;return this }
  update(value: Row) { this.action='update';this.values=[value];return this }
  delete() { this.action='delete';return this }
  async maybeSingle() { const result=await this.run();return { ...result,data:result.data?.[0]??null,error:result.data && result.data.length>1?{message:'Expected at most one row.'}:result.error } }
  async single() { const result=await this.maybeSingle();return result.data?result:{...result,error:result.error??{message:'Row not found.'}} }
  then<T = Result, U = never>(resolve?: ((value: Result)=>T|PromiseLike<T>)|null,reject?: ((reason: unknown)=>U|PromiseLike<U>)|null) { return this.run().then(resolve,reject) }
  private async run(): Promise<Result> {
    try {
      if (this.action!=='select') return await this.mutate()
      return await this.read(this.connection??getPool())
    } catch(error) {
      const code=(error as {code?:string}).code
      return { data:null,error:{ message:error instanceof StudyError?error.message:code==='ER_DUP_ENTRY'?'This record already exists.':'The database operation could not be completed.',code } }
    }
  }
  private where() {
    const parameters: unknown[] = [], joins=new Set<string>()
    const sql=this.filters.map(([column,operator,value])=>{
      const parts=column.split('.')
      let field: string
      if(parts.length===2){
        const [target,key]=parts, rel=relationMap[this.table]?.[target]
        if(!rel)throw new Error('Unknown relation.')
        joins.add(`JOIN ${identifier(target)} ON ${identifier(target)}.${identifier(rel[1])}=t.${identifier(rel[0])}`)
        field=`${identifier(target)}.${identifier(key)}`
      } else field=`t.${identifier(column)}`
      if(operator==='IS')return `${field} IS NULL`
      if(operator==='IN') {
        const values=value as unknown[]
        parameters.push(...values)
        return values.length?`${field} IN (${values.map(()=>'?').join(',')})`:'FALSE'
      }
      parameters.push(value);return `${field}=?`
    }).join(' AND ')
    return { sql:sql?` WHERE ${sql}`:'',parameters,joins:[...joins].join(' ') }
  }
  private async read(db: Connection): Promise<Result> {
    const {sql,parameters,joins}=this.where()
    const from=`FROM ${identifier(this.table)} t ${joins}${sql}`
    let count: number|undefined
    if(this.counting) count=Number((await rows(db,`SELECT COUNT(*) AS n ${from}`,parameters))[0].n)
    if(this.head)return { data:null,error:null,count }
    const projection=selections(this.fields), columns=projection.filter(f=>!f.includes('('))
    const relations=projection.filter(f=>f.includes('('))
    const selected=columns.includes('*')?'t.*':columns.length?columns.map(c=>`t.${identifier(c)}`).join(','):'t.id'
    // Include relation keys without returning unrequested base columns.
    const extra=relations.map(r=>relationMap[this.table]?.[r.split(/[!(]/)[0]]?.[0]).filter((v):v is string=>!!v && !columns.includes(v) && !columns.includes('*'))
    const order=this.orders.length?' ORDER BY '+this.orders.map(([c,asc])=>`t.${identifier(c)} ${asc?'ASC':'DESC'}`).join(','):''
    const limit=this.length!==undefined?' LIMIT ? OFFSET ?':''
    const data=await rows(db,`SELECT ${selected}${extra.map(c=>`,t.${identifier(c)} AS ${identifier('_relation_'+c)}`).join('')} ${from}${order}${limit}`,[...parameters,...(this.length!==undefined?[this.length,this.offset]:[])])
    for(const r of relations) {
      const match=r.match(/^(\w+)(?:!inner)?\((.*)\)$/)
      if(!match)throw new Error('Invalid relation projection.')
      const [,target,fields]=match, rel=relationMap[this.table]?.[target]
      if(!rel)throw new Error('Unknown relation.')
      const keys = [...new Set(data.map(row => row[rel[0]] ?? row['_relation_'+rel[0]]).filter(Boolean))]
      const result = keys.length ? await new Query(target,db).select(fields === '*' ? '*' : `${fields},${rel[1]}`).in(rel[1], keys) : {data:[],error:null}
      if(result.error)throw new Error(result.error.message)
      const grouped = new Map<unknown,Row[]>()
      for(const child of result.data ?? []) {
        const key=child[rel[1]], value={...child}
        if(fields!=='*' && !selections(fields).includes(rel[1]))delete value[rel[1]]
        grouped.set(key,[...(grouped.get(key)??[]),value])
      }
      for(const row of data) {
        const value=row[rel[0]]??row['_relation_'+rel[0]]
        row[target]=rel[2]?grouped.get(value)??[]:grouped.get(value)?.[0]??null
      }

    }
    for(const row of data)for(const key of Object.keys(row))if(key.startsWith('_relation_'))delete row[key]
    return {data,error:null,count}
  }
  private async mutate(): Promise<Result> {
    if (this.table === 'irb_consent_ledger') throw new StudyError('The consent capacity ledger is managed only by consent capture.')
    if (this.table==='study_consents' || this.table==='study_consent_declines') {
      if(!['insert','upsert'].includes(this.action))throw new StudyError('Consent history is immutable. Use the withdrawal operation.')
      const result=await captureConsent(this.values[0],this.table==='study_consent_declines')
      return {data:this.returning?[result]:null,error:null}
    }
    return transaction(async db=>{
      const {sql,parameters}=this.where()
      if(this.action==='update'||this.action==='delete') {
        if(!sql)throw new Error('A mutation requires a filter.')
        if(!['studies','conditions','survey_questions','background_check_questions','researchers','students'].includes(this.table))throw new StudyError('This record is immutable.')
        const before=await rows(db,`SELECT t.* FROM ${identifier(this.table)} t${sql} FOR UPDATE`,parameters)
        if(['conditions','survey_questions','background_check_questions'].includes(this.table))await this.lockMaterials(db,before)
        if(this.table==='studies')for(const study of before){
          if(this.action==='delete')throw new StudyError('Study deletion is disabled to preserve history.')
          if(Object.keys(this.values[0]).some(k=>!['status','has_background_check'].includes(k)) || (study.materials_locked_at && Object.keys(this.values[0]).some(k=>k!=='status')))throw new StudyError('Study materials are locked after launch.')
          if(this.values[0].status==='active') { await validateLaunch(db,study);this.values[0].materials_locked_at=study.materials_locked_at??new Date().toISOString() }
        }
        if(this.action==='delete')await db.query(`DELETE t FROM ${identifier(this.table)} t${sql}`,parameters)
        else {
          const keys=Object.keys(this.values[0]).filter(k=>this.values[0][k]!==undefined)
          await db.query(`UPDATE ${identifier(this.table)} t SET ${keys.map(k=>`${identifier(k)}=?`).join(',')}${sql}`,[...keys.map(k=>sqlValue(k,this.values[0][k])),...parameters])
        }
        if(this.returning && this.action==='update')return this.read(db)
        return {data:null,error:null}
      }
      const output:Row[]=[]
      for(const raw of this.values){
        const value={...raw}
        if(!['study_researchers','app_admins'].includes(this.table))value.id??=randomUUID()
        if(['conditions','survey_questions','background_check_questions'].includes(this.table)) await this.lockMaterials(db,[value])
        if(this.action==='upsert') {
          if(!['students','researchers'].includes(this.table))throw new StudyError('Upsert is not available for this record.')
          const keys=Object.keys(value).filter(k=>value[k]!==undefined)
          const updates=keys.filter(k=>k!==this.conflict && !['approval_status','protocol_personnel_name'].includes(k))
          await db.query(`INSERT INTO ${identifier(this.table)} (${keys.map(identifier).join(',')}) VALUES (${keys.map(()=>'?').join(',')}) ON DUPLICATE KEY UPDATE ${this.ignore?'id=id':updates.map(k=>`${identifier(k)}=VALUES(${identifier(k)})`).join(',')}` ,keys.map(k=>sqlValue(k,value[k])))
        }else await insert(db,this.table,value)
        output.push(value)
      }
      return {data:this.returning?output:null,error:null}
    })
  }
  private async lockMaterials(db: Connection, values: Row[]) {
    for(const value of values) {
      const studyId=value.study_id??(await rows(db,'SELECT study_id FROM conditions WHERE id=?',[value.condition_id]))[0]?.study_id
      const [study]=await rows(db,'SELECT materials_locked_at,learning_features FROM studies WHERE id=? FOR UPDATE',[studyId])
      if(!study || study.materials_locked_at)throw new StudyError('Study materials are locked after launch.')
      if(this.action!=='delete') {
        if(this.table==='conditions') {
          if(!String(value.internal_notes??'').trim() || !isValidCourseCondition(value))throw new StudyError('Document the approved variations and provide a CMU OLI course URL or registered LearnLab native course.')
          Object.assign(value, normalizeCourseConditionFields(value))
        } else {
          const screening=this.table==='background_check_questions'
          Object.assign(value,canonicalQuestion(value.bank_id,screening,screening ? undefined : value.survey_type))
          const entry=QUESTION_BANK.find(q=>q.id===value.bank_id)!
          if(value.bank_id===3 && !['enrollment_administration','compliance'].includes(value.administration_purpose))throw new StudyError('Jurisdiction requires an administration or compliance purpose.')
          if (value.bank_id === 3 && value.correct_answer) throw new StudyError('Country is collected for administration or compliance, without an exclusion rule.')
          if (screening || value.survey_type === 'pre') {
            const duplicate = screening
              ? await rows(db, "SELECT q.id FROM survey_questions q JOIN conditions c ON c.id=q.condition_id WHERE c.study_id=? AND q.survey_type='pre' AND q.bank_id=?", [studyId,value.bank_id])
              : await rows(db, 'SELECT id FROM background_check_questions WHERE study_id=? AND bank_id=?', [studyId,value.bank_id])
            if (duplicate.length) throw new StudyError('A screening question cannot also be asked in the pre-learning survey.')
          }
          if(screening) {
            if(value.bank_id >= 4 && value.bank_id <= 7 && !value.correct_answer?.trim())throw new StudyError('Prior-knowledge screening requires predefined entry criteria; otherwise use the background survey.')
            if(value.bank_id===2 && value.correct_answer!=='Yes')throw new StudyError('English comprehension requires Yes.')
            if(value.correct_answer && value.correct_answer.split('||').some((v:string)=>!value.options_json?.choices.includes(v)))throw new StudyError('Eligibility rules must use bank options.')
          } else {
            if(entry.parentId && !(await rows(db,'SELECT id FROM survey_questions WHERE condition_id=? AND survey_type=? AND bank_id=?',[value.condition_id,value.survey_type,entry.parentId])).length)throw new StudyError('Add the parent question first.')
            if(entry.feature && !study.learning_features?.includes(entry.feature))throw new StudyError('This item requires the corresponding learning activity feature.')
          }
        }
      }
      if(this.action==='delete' && ((this.table==='background_check_questions' && value.bank_id===2) || (this.table==='survey_questions' && [33,35].includes(value.bank_id) && (await rows(db,'SELECT id FROM survey_questions WHERE condition_id=? AND survey_type=? AND bank_id=?',[value.condition_id,value.survey_type,value.bank_id+1])).length)))throw new StudyError('Remove the dependent question first. English comprehension is required.')
    }
  }
}
export type DatabaseClient = ReturnType<typeof createServiceClient>
export function createServiceClient() {
  return {
    from:(table:string)=>new Query(table),
    async operation(name:string,p:Row) {
      try {
        const operation={ enroll_student:enrollStudent,record_student_progress:recordProgress,create_irb_study:createStudy,take_api_rate_limit:takeRateLimit }[name]
        if(!operation)throw new Error('Unknown operation.')
        return {data:await operation(p),error:null}
      } catch(error) { return {data:null,error:{message:error instanceof StudyError?error.message:'The database operation could not be completed.',code:(error as {code?:string}).code}} }
    },
  }
}
