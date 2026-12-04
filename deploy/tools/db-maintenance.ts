import { pruneEphemeralScratchpad } from '../../scripts/mysql-maintenance'
import { getPool } from '../../lib/mysql/pool'

pruneEphemeralScratchpad()
  .then(report => {
    console.log(JSON.stringify(report))
  })
  .catch(() => {
    console.error('HCII database scratchpad maintenance failed.')
    process.exitCode = 1
  })
  .finally(() => getPool().end())
