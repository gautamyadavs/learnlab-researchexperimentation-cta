import mysql from 'mysql2/promise'
async function main() {
const url=new URL(process.env.MYSQL_URL || '')
if(!['localhost','127.0.0.1'].includes(url.hostname) || !/^learnlab_test(?:_restore)?$/.test(url.pathname.slice(1)))throw new Error('Only isolated local learnlab_test databases can be reset.')
const name=url.pathname.slice(1)
url.pathname='/'
const db=await mysql.createConnection(url.toString())
await db.query(`DROP DATABASE IF EXISTS \`${name}\``)
await db.query(`CREATE DATABASE \`${name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_bin`)
await db.end()

}
main().catch(()=>{console.error("Local test reset failed.");process.exitCode=1})
