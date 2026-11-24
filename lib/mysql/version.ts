export function supportedServer(version: string) {
  if(/mariadb/i.test(version)){
    const match=version.match(/(\d+)\.(\d+)\.(\d+)-MariaDB/i)
    return !!match && Number(match[1])===10 && Number(match[2])===11 && Number(match[3])>=18
  }
  const [major,minor,patch]=version.split(/[.-]/).map(Number)
  return major>8 || (major===8 && (minor>0 || (minor===0 && patch>=16)))
}
export function isLocalTestDatabase() {
  const url=new URL(process.env.MYSQL_URL || '')
  return ['localhost','127.0.0.1'].includes(url.hostname) && /^\/learnlab_test(?:_restore)?$/.test(url.pathname)
}
