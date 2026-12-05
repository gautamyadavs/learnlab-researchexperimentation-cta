import { createCipheriv, createDecipheriv, createHash, randomBytes, randomUUID } from 'node:crypto'
import { insert, getPool, type Connection } from './pool'

function key() {
  const secret=process.env.MAIL_ENCRYPTION_KEY
  if(!secret || Buffer.from(secret,'base64').length!==32)throw new Error('MAIL_ENCRYPTION_KEY must encode 32 random bytes.')
  return Buffer.from(secret,'base64')
}
export function hasMailEncryptionKey(): boolean {
  const secret = process.env.MAIL_ENCRYPTION_KEY
  if (!secret) return false
  try {
    return Buffer.from(secret, 'base64').length === 32
  } catch {
    return false
  }
}
export function protectMail(value: string) {
  const iv=randomBytes(12), cipher=createCipheriv('aes-256-gcm',key(),iv)
  const data=Buffer.concat([cipher.update(value,'utf8'),cipher.final()])
  return Buffer.concat([iv,cipher.getAuthTag(),data]).toString('base64')
}
export function unprotectMail(value: string) {
  const data=Buffer.from(value,'base64'), cipher=createDecipheriv('aes-256-gcm',key(),data.subarray(0,12))
  cipher.setAuthTag(data.subarray(12,28))
  return Buffer.concat([cipher.update(data.subarray(28)),cipher.final()]).toString('utf8')
}
export async function queueAuthEmail(to:string, subject:string, url:string) {
  // No tokens, recipient addresses or message bodies in application logs.
  await insert(getPool(),'auth_mail_outbox',{id:randomUUID(),payload:protectMail(JSON.stringify({to,subject,url})),message_key:createHash('sha256').update(randomBytes(32)).digest('hex')})
}
export async function queueManualGradeNotificationEmailInTx(
  db: Connection,
  params: {
    to: string
    subject: string
    text: string
    html?: string
    url: string
  }
): Promise<boolean> {
  if (!hasMailEncryptionKey()) return false
  await insert(db, 'auth_mail_outbox', {
    id: randomUUID(),
    payload: protectMail(
      JSON.stringify({
        kind: 'manual_grade_notification',
        to: params.to,
        subject: params.subject,
        text: params.text,
        html: params.html,
        url: params.url,
      })
    ),
    message_key: createHash('sha256').update(randomBytes(32)).digest('hex'),
  })
  return true
}

