import {migrate} from '../../scripts/mysql-migrate'
import {getPool} from '../../lib/mysql/pool'
migrate().then(()=>console.log('Versioned production migrations complete.')).catch(()=>{console.error('Migration failed; preserve the database and inspect the private migration state.');process.exitCode=1}).finally(()=>getPool().end())
