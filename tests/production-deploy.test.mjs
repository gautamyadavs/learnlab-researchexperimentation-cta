import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {loadTs} from './helpers.mjs'

test('IRB update reuses existing MariaDB permissions and preserves failed release directories',()=>{
  const source=readFileSync('deploy/scripts/update-hcii-irb-materials.sh','utf8')
  assert.doesNotMatch(source,/GRANT |\-uroot|DROP DATABASE/)
  assert.match(source,/expected:0:12/)
  assert.match(source,/LEARNLAB_RESEARCH_ENABLED!=="false"/)
  assert.ok(source.indexOf('start learnlab-mysql-backup.service')<source.indexOf('migration.env migrate.cjs'))
})

test('synthetic restore preparation refuses production, unrelated schemas and remote database URLs',()=>{
  const {restoreTarget}=loadTs('scripts/prepare-hcii-synthetic-restore.ts')
  for(const value of ['mysql://test@localhost/learnlab_research','mysql://test@localhost/learnlab_research_stage_restore','mysql://test@db.example.test/learnlab_research_stage'])assert.throws(()=>restoreTarget(value,'true'),/Only the explicitly selected/)
  assert.throws(()=>restoreTarget('mysql://test@localhost/learnlab_research_stage','false'))
  assert.equal(restoreTarget('mysql://test@localhost/learnlab_research_stage','true').target,'learnlab_research_stage_restore')
})

test('Apache proxy target parses before substitution and preserves exact path boundaries',()=>{
  const source=readFileSync('deploy/apache/researchexperimentation-mysql.inc','utf8')
  const [,pattern,target]=source.match(/ProxyPassMatch "([^"]+)" "([^"]+)"/)
  const parsed=new URL(target)
  assert.equal(parsed.hostname,'127.0.0.1')
  assert.equal(parsed.port,'3000')
  const matcher=new RegExp(pattern)
  for(const path of ['/researchexperimentation','/researchexperimentation/api/auth/get-session']){
    const match=path.match(matcher)
    assert.ok(match)
    assert.equal(new URL(target.replace('$1',match[1])).pathname,path)
  }
  assert.equal(matcher.test('/researchexperimentation-other'),false)
  assert.equal(matcher.test('/certificate'),false)
  assert.equal(matcher.test('/'),false)
})

test('Apache cutover preserves other sites and rejects ambiguous or repeated edits',()=>{
  const code=String.raw`
import importlib.util
spec=importlib.util.spec_from_file_location('configure_apache','deploy/tools/configure-apache.py')
module=importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
other='<VirtualHost *:443>\n    ServerName other.example.test\n    CustomLog logs/other combined\n</VirtualHost>'
learnlab='<VirtualHost *:443>\n    DocumentRoot "/var/www/html/learnlab"\n    ServerName learnlab.org\n    CustomLog /var/log/httpd/learnlab.net_access.log combined\n</VirtualHost>'
original=other+'\n'+learnlab
updated=module.updated_configuration(original)
assert updated.split('\n<VirtualHost')[0]==other
assert 'DocumentRoot "/var/www/html/learnlab"' in updated
assert 'combined env=!learnlab_research_request' in updated
assert updated.count('Include /etc/learnlab/researchexperimentation.conf')==1
for invalid in (updated,original+'\n'+learnlab,other):
    try:
        module.updated_configuration(invalid)
    except ValueError:
        pass
    else:
        raise AssertionError('Unsafe configuration edit accepted')
`
  const result=spawnSync('python3',['-c',code],{encoding:'utf8',env:{...process.env,PYTHONDONTWRITEBYTECODE:'1'}})
  assert.equal(result.status,0,result.stderr)
})
