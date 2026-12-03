import mysql from 'mysql2/promise'
import { randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
async function main(){
 const url=new URL(process.env.MYSQL_URL||'')
 assert.ok(url.hostname==='127.0.0.1'&&url.pathname==='/learnlab_test')
 const admin=await mysql.createConnection(url.toString()),password=randomBytes(32).toString('hex')
 let app:mysql.Connection|undefined
 try{
  await admin.query("DROP USER IF EXISTS 'learnlab_test_runtime'@'127.0.0.1'")
  await admin.query("CREATE USER 'learnlab_test_runtime'@'127.0.0.1' IDENTIFIED BY ?",[password])
  const grants=readFileSync('deploy/mysql-grants.example.sql','utf8').replace(/--[^\n]*/g,'').replaceAll('learnlab_research.','learnlab_test.').replaceAll("'learnlab_app'@'app-host'","'learnlab_test_runtime'@'127.0.0.1'")
  for(const sql of grants.split(';'))if(sql.trim())await admin.query(sql)
  const appUrl=new URL(url);appUrl.username='learnlab_test_runtime';appUrl.password=password
  app=await mysql.createConnection(appUrl.toString())
  await app.query('SELECT id FROM study_consents LIMIT 1')
  await app.query('SELECT id FROM auth_session LIMIT 1')
  await app.query('SELECT id FROM course_page_views LIMIT 1')
  await app.query('SELECT id FROM course_quiz_attempts LIMIT 1')
  await app.query('SELECT id FROM course_item_interactions LIMIT 1')
  await app.query('SELECT id FROM course_events LIMIT 1')
  await app.query('SELECT participant_id FROM datashop_anon_map LIMIT 1')
  await app.query('SELECT id FROM research_course_page_views LIMIT 1')
  await app.query('SELECT id FROM research_course_quiz_attempts LIMIT 1')
  await app.query('SELECT id FROM research_course_item_interactions LIMIT 1')
  await app.query('SELECT id FROM research_course_events LIMIT 1')
  await app.query('SELECT id, student_id, condition_id FROM course_certificates LIMIT 1')
  await app.query('SELECT id, certificate_code, condition_id FROM research_course_certificates LIMIT 1')
  await app.query('SELECT id, status FROM course_mailing_list_subscribers LIMIT 1')
  await app.query('SELECT id, study_id FROM course_mailing_list_broadcasts LIMIT 1')
  await app.query('SELECT id, broadcast_id FROM course_mailing_list_outbox LIMIT 1')
  await assert.rejects(app.query('SELECT * FROM migration_source_records LIMIT 1'),/denied/)
  await assert.rejects(app.query("UPDATE study_consents SET consent_text_snapshot='altered' WHERE 1=0"),/denied/)
  await assert.rejects(app.query('DELETE FROM irb_consent_ledger WHERE 1=0'),/denied/)
  await assert.rejects(app.query('DELETE FROM course_item_interactions WHERE 1=0'),/denied/)
  await assert.rejects(app.query("UPDATE course_item_interactions SET feedback_shown_text='altered' WHERE 1=0"),/denied/)
  await assert.rejects(app.query('DELETE FROM course_events WHERE 1=0'),/denied/)
  await assert.rejects(app.query("UPDATE course_events SET event_type='altered' WHERE 1=0"),/denied/)
  await assert.rejects(app.query('DELETE FROM course_certificates WHERE 1=0'),/denied/)
  await assert.rejects(app.query("UPDATE course_certificates SET recipient_name='altered' WHERE 1=0"),/denied/)
  await assert.rejects(app.query('DELETE FROM course_mailing_list_broadcasts WHERE 1=0'),/denied/)
  await assert.rejects(app.query("UPDATE course_mailing_list_broadcasts SET subject='altered' WHERE 1=0"),/denied/)
  await assert.rejects(app.query('CREATE TABLE forbidden_test(id int)'),/denied/)
  console.log('Restricted MySQL runtime grants verified: auth/study/native-course reads permitted; archive, consent/interaction rewrite, ledger deletion and DDL denied.')
 }finally{
  await app?.end()
  await admin.query("DROP USER IF EXISTS 'learnlab_test_runtime'@'127.0.0.1'")
  await admin.end()
 }
}
main().catch(error=>{console.error(error.message);process.exitCode=1})
