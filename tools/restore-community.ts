import mongoose from 'mongoose'
import { z } from 'zod'
import { communityMigration } from '../apps/api/src/town/migration'
const userId = z.uuid().parse(process.argv[2])
if (process.env.NODE_ENV === 'production') throw Error('Chỉ dùng với bản sao local.')
await mongoose.connect('mongodb://127.0.0.1:27419/foxmarket?replicaSet=testset')
try {
  await communityMigration(userId, 'down')
  console.log('Đã trả về hồ sơ đợt 2 chưa phát sinh thay đổi.')
} finally {
  await mongoose.disconnect()
}
