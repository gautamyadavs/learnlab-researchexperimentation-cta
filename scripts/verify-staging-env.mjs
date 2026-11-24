import fs from 'node:fs'
import { parseEnv,validateEnvironment } from './verify-production-env.mjs'
export function validateStagingEnvironment(values){return [...validateEnvironment(values),...(values.NEXT_PUBLIC_APP_ENV!=='staging'?['NEXT_PUBLIC_APP_ENV must be staging']:[])]}
if(process.argv[1]?.endsWith('verify-staging-env.mjs')){
  const file=process.argv[2]||'.env.staging'
  const errors=validateStagingEnvironment(parseEnv(fs.readFileSync(file,'utf8')))
  if(errors.length){console.error(errors.join('\n'));process.exit(1)}
  console.log('Staging environment valid. Use a separate test database and email sink.')
}
