import { readDatabaseEnv, openDatabase } from '../apps/api/src/database-env'
import mongoose from 'mongoose'
import { User } from '../apps/api/src/db'
const config = readDatabaseEnv()
if (config && !/^mongodb:\/\/(127\.0\.0\.1|localhost)(:|\/)/.test(config.uri))
  throw Error('Chỉ cho phép seed trên MongoDB local.')
await openDatabase(
  config ?? { uri: 'mongodb://127.0.0.1:27419/foxmarket?replicaSet=testset', options: {} },
)
if (process.argv[2]) {
  const result = await User.updateOne(
    { email: process.argv[2].toLowerCase() },
    { $set: { admin: true } },
  )
  console.log('Matched', result.matchedCount)
}
await mongoose.disconnect()
