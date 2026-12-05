import nodemailer from 'nodemailer'
import { transaction, getPool, rows } from '../lib/mysql/pool'
import { unprotectMail } from '../lib/mysql/mail'

export async function deliverPendingMail() {
  if (!process.env.SMTP_FROM) throw new Error('SMTP_FROM is required.')
  const localTransport = process.env.SMTP_TRANSPORT === 'sendmail'
  if (!localTransport && !process.env.SMTP_HOST) {
    throw new Error('SMTP_HOST is required for SMTP delivery.')
  }
  const transport = localTransport
    ? nodemailer.createTransport({
        sendmail: true,
        newline: 'unix',
        path: process.env.SENDMAIL_PATH || '/usr/sbin/sendmail',
      })
    : nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: process.env.SMTP_PORT === '465',
        requireTLS: true,
        auth: process.env.SMTP_USER
          ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
          : undefined,
        tls: { rejectUnauthorized: true },
      })

  for (let i = 0; i < 50; i++) {
    const found = await transaction(async db => {
      const [entry] = await rows(
        db,
        'SELECT * FROM auth_mail_outbox WHERE sent_at IS NULL AND available_at<=UTC_TIMESTAMP(6) AND attempts<8 ORDER BY created_at LIMIT 1 FOR UPDATE SKIP LOCKED'
      )
      if (!entry) return false
      const message = JSON.parse(unprotectMail(String(entry.payload))) as {
        kind?: string
        to: string
        subject: string
        url?: string
        text?: string
        html?: string
      }
      const maxAgeMs =
        message.kind === 'manual_grade_notification' ? 7 * 24 * 3600000 : 3600000
      // Expired links are discarded; a new sign-in/recovery request queues a fresh one.
      if (Date.now() - Date.parse(String(entry.created_at)) > maxAgeMs) {
        await db.query('UPDATE auth_mail_outbox SET payload=NULL,sent_at=UTC_TIMESTAMP(6) WHERE id=?', [
          entry.id,
        ])
        return true
      }
      try {
        const bodyText =
          typeof message.text === 'string' && message.text.trim()
            ? message.text
            : `${message.subject}\n\n${message.url ?? ''}\n\nIf you did not request this, you can ignore this message.`
        await transport.sendMail({
          from: process.env.SMTP_FROM,
          to: message.to,
          subject: message.subject,
          text: bodyText,
          ...(typeof message.html === 'string' && message.html.trim() ? { html: message.html } : {}),
          messageId: `<${entry.message_key}@learnlab.org>`,
        })
        await db.query('UPDATE auth_mail_outbox SET payload=NULL,sent_at=UTC_TIMESTAMP(6) WHERE id=?', [
          entry.id,
        ])
      } catch {
        await db.query(
          'UPDATE auth_mail_outbox SET attempts=attempts+1,available_at=DATE_ADD(UTC_TIMESTAMP(6),INTERVAL 5 MINUTE) WHERE id=?',
          [entry.id]
        )
      }
      return true
    })
    if (!found) break
  }

  // Drain pending research course mailing list launch announcements (up to 100 per tick)
  for (let i = 0; i < 100; i++) {
    const found = await transaction(async db => {
      const [entry] = await rows(
        db,
        `SELECT o.*
         FROM course_mailing_list_outbox o
         WHERE o.sent_at IS NULL
           AND o.canceled_at IS NULL
           AND o.available_at<=UTC_TIMESTAMP(6)
           AND o.attempts<8
         ORDER BY o.created_at ASC
         LIMIT 1
         FOR UPDATE SKIP LOCKED`
      )
      if (!entry) return false

      // Honor unsubscribe requests received before delivery
      const [sub] = await rows(
        db,
        'SELECT status FROM course_mailing_list_subscribers WHERE id=? LIMIT 1',
        [entry.subscriber_id]
      )
      if (!sub || String(sub.status) !== 'subscribed' || !entry.payload) {
        await db.query(
          'UPDATE course_mailing_list_outbox SET payload=NULL,canceled_at=UTC_TIMESTAMP(6) WHERE id=?',
          [entry.id]
        )
        return true
      }

      // Discard stale announcements older than 7 days
      if (Date.now() - Date.parse(String(entry.created_at)) > 7 * 24 * 3600000) {
        await db.query(
          'UPDATE course_mailing_list_outbox SET payload=NULL,canceled_at=UTC_TIMESTAMP(6) WHERE id=?',
          [entry.id]
        )
        return true
      }

      const message = JSON.parse(unprotectMail(String(entry.payload))) as {
        to: string
        subject: string
        text: string
        html?: string
        unsubscribeUrl?: string
      }

      try {
        const listUnsubHeader = message.unsubscribeUrl
          ? `<${message.unsubscribeUrl}>, <mailto:gyadav@andrew.cmu.edu?subject=Unsubscribe>`
          : '<mailto:gyadav@andrew.cmu.edu?subject=Unsubscribe>'
        await transport.sendMail({
          from: process.env.SMTP_FROM,
          to: message.to,
          subject: message.subject,
          text: message.text,
          html: message.html,
          messageId: `<${entry.message_key}@learnlab.org>`,
          headers: {
            'List-Unsubscribe': listUnsubHeader,
          },
        })
        await db.query(
          'UPDATE course_mailing_list_outbox SET payload=NULL,sent_at=UTC_TIMESTAMP(6) WHERE id=?',
          [entry.id]
        )
      } catch {
        await db.query(
          'UPDATE course_mailing_list_outbox SET attempts=attempts+1,available_at=DATE_ADD(UTC_TIMESTAMP(6),INTERVAL 5 MINUTE) WHERE id=?',
          [entry.id]
        )
      }
      return true
    })
    if (!found) break
  }

  transport.close()
}

if (process.argv[1]?.endsWith('send-auth-mail.ts')) {
  deliverPendingMail()
    .catch(() => {
      console.error(
        'Mail delivery worker failed; inspect mail queue health without logging message contents.'
      )
      process.exitCode = 1
    })
    .finally(() => getPool().end())
}
