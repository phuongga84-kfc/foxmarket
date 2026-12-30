import { readDatabaseEnv, openDatabase } from '../apps/api/src/database-env'
import { mongo } from './mongo'
import { server } from '../apps/api/src/server'
import { connect } from '../apps/api/src/db'
import mongoose from 'mongoose'
import { readFileSync } from 'node:fs'
const test = process.argv.includes('--test')
if (test) delete process.env.REDIS_URL
const config = test ? null : readDatabaseEnv()
const db = config ? null : await mongo(!test)
if (db) await connect(db.getUri(test ? 'fox_test_e2e' : 'foxmarket'))
else await openDatabase(config)
if (test) {
  const { fixture } = await import('./community-fixture')
  await fixture(Date.now(), 40, 'Hoi-Thu-Local-03!')
}
const http = server(
  test ? () => Date.now() + Number(readFileSync('.local/test-time', 'utf8')) : undefined,
  true,
).listen(test ? 4191 : Number(process.env.API_PORT || 4100), '127.0.0.1', () =>
  console.log('FoxMarket local API ready'),
)
async function shutdown() {
  http.close()
  await mongoose.disconnect()
  await db?.stop({ doCleanup: test, force: false })
  process.exit(0)
}
process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)
