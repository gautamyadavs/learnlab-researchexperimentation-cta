import {deliverPendingMail} from '../../scripts/send-auth-mail'
import {getPool} from '../../lib/mysql/pool'
deliverPendingMail().catch(()=>{console.error('Authentication mail worker failed.');process.exitCode=1}).finally(()=>getPool().end())
