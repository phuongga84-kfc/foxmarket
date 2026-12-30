import mongoose from 'mongoose'
import { z } from 'zod'
import { restore } from '../apps/api/src/db'
const userId = z.uuid().parse(process.argv[2])
if (process.env.NODE_ENV === 'production') throw Error('Chỉ dùng với bản sao local.')
await mongoose.connect('mongodb://127.0.0.1:27419/foxmarket?replicaSet=testset')
try {
  await restore(userId)
  console.log('Đã phục hồi hồ sơ trước chuyển đổi.')
} finally {
  await mongoose.disconnect()
}
