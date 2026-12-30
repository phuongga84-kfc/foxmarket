import { readDatabaseEnv, openDatabase } from './database-env'
import { server } from './server'
import mongoose from 'mongoose'
await openDatabase(readDatabaseEnv())
const http = server(undefined, true).listen(
  Number(process.env.API_PORT || 4100),
  '127.0.0.1',
  1024,
  () => console.log('FoxMarket API ready'),
)
process.on('SIGTERM', () =>
  http.close(async () => {
    await mongoose.disconnect()
  }),
)
