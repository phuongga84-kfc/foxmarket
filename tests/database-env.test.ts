import { it, expect } from 'vitest'
import mongoose from 'mongoose'
import { randomUUID } from 'node:crypto'
import { mongo } from '../tools/mongo'
import { databaseSettings, openDatabase } from '../apps/api/src/database-env'
const sample = 'mongodb+srv://cluster.example.test/'
it('Để trống URI chỉ dùng DB cục bộ trong dev và giữ URI cũ', () => {
  expect(databaseSettings({ MONGODB_DATABASE: 'foxmarket', MONGODB_URI: '' })).toBeNull()
  const uri = 'mongodb://127.0.0.1:27419/fox_old'
  expect(databaseSettings({ MONGO_URI: uri })).toEqual({ uri, options: {} })
  expect(databaseSettings({ MONGO_URI: uri, MONGODB_URI: sample })).toEqual({
    uri: sample,
    options: { dbName: 'foxmarket' },
  })
})
it('Không mở nhầm database khi thông tin xác thực chưa đầy đủ', () => {
  expect(() => databaseSettings({ MONGODB_USERNAME: 'incomplete' })).toThrow()
  expect(() => databaseSettings({ MONGODB_URI: sample, MONGODB_PASSWORD: 'partial' })).toThrow()
  expect(() => databaseSettings({ MONGODB_URI: sample, MONGODB_DATABASE: 'not/a/db' })).toThrow()
  expect(() =>
    databaseSettings({ MONGODB_URI: 'mongodb+srv://<user>:<password>@cluster.example.test/' }),
  ).toThrow()
})
it('Bốn biến xác thực đúng với user tạm và mật khẩu có ký tự đặc biệt', async () => {
  const db = await mongo(),
    database = 'fox_test_env',
    user = 'sample-' + randomUUID(),
    pass = randomUUID() + '#@:/?%'
  try {
    const client = await mongoose.createConnection(db.getUri(database)).asPromise()
    try {
      await client
        .db!.admin()
        .command({ createUser: user, pwd: pass, roles: [{ role: 'readWrite', db: database }] })
    } finally {
      await client.close()
    }
    const config = databaseSettings({
      MONGODB_URI:
        db.getUri('other') + (db.getUri('other').includes('?') ? '&' : '?') + 'authSource=admin',
      MONGODB_DATABASE: database,
      MONGODB_USERNAME: user,
      MONGODB_PASSWORD: pass,
    })
    expect(config?.uri).not.toContain(pass)
    await openDatabase(config)
    expect(mongoose.connection.name).toBe(database)
    const result = await mongoose.connection.db!.command({ connectionStatus: 1 })
    expect(result.authInfo.authenticatedUsers).toContainEqual({ user, db: 'admin' })
    expect(await mongoose.connection.db!.collection('foxCalendar').countDocuments()).toBe(1)
  } finally {
    await mongoose.disconnect()
    await db.stop()
  }
})
