import { spawn, type ChildProcess } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { resolve } from 'node:path'
import { createServer } from 'node:net'
import { setTimeout as sleep } from 'node:timers/promises'
import assert from 'node:assert/strict'
import { Redis } from 'ioredis'
import mongoose from 'mongoose'
import { connect, Profile, Tx } from '../apps/api/src/db'
import { server } from '../apps/api/src/server'
import { Context } from '../apps/api/src/town/context'
import { stores } from '../apps/api/src/town/store'
import { sweep } from '../apps/api/src/town/routes'
import { fixture } from './community-fixture'
import { mongo } from './mongo'
import { quantity } from '../packages/shared'
import request from 'supertest'
if (process.env.NODE_ENV === 'production' || !process.argv[2])
  throw Error('Cần đường dẫn Redis local dùng riêng cho thử nghiệm')
const probe = createServer().listen(0, '127.0.0.1')
await once(probe, 'listening')
const addr = probe.address()
assert(addr && typeof addr !== 'string')
const port = addr.port
await new Promise<void>((done) => probe.close(() => done()))
const bin = resolve(process.argv[2])
process.env.REDIS_URL = 'redis://127.0.0.1:' + port + '/9'
const db = await mongo()
let now = Date.now(),
  proc: ChildProcess | undefined
async function stop() {
  if (proc && proc.exitCode === null && proc.signalCode === null) {
    const exit = once(proc, 'exit')
    proc.kill()
    await exit
  }
}
async function spin() {
  proc = spawn(
    bin,
    [
      '--bind',
      '127.0.0.1',
      '--port',
      String(port),
      '--appendonly',
      'no',
      '--save',
      '',
      '--dbfilename',
      'unused-' + randomUUID() + '.rdb',
    ],
    { windowsHide: true, cwd: resolve('.local'), stdio: 'ignore' },
  )
  await once(proc, 'spawn')
  await sleep(1500)
  assert.equal(proc.exitCode, null)
}
async function until(fn: () => Promise<boolean>) {
  for (let i = 0; i < 65; i++) {
    if (await fn()) return
    await sleep(1000)
  }
  throw Error('Chưa phục hồi sau 65 giây')
}
const http = () => server(() => now, true)
let api: ReturnType<typeof http> | undefined
try {
  await connect(db.getUri('fox_test_resume'))
  const [person, other] = await fixture(now)
  const userId = person.userId
  const key = randomUUID()
  const timeout = new Error('Mô phỏng timeout trong transaction trước commit')
  await assert.rejects(
    mongoose.connection.transaction(async (session) => {
      const x = await new Context(session, now, userId).init()
      const p = await x.get(userId)
      p.coins -= 100
      await x.save('spring', key, 'Thử rollback')
      throw timeout
    }),
    timeout,
  )
  assert.equal((await Profile.findOne({ userId }))!.coins, person.p.coins)
  assert.equal(await Tx.countDocuments({ key }), 0)
  console.log('Đã rollback cả ví và nhật ký khi phát sinh lỗi trước commit')
  await spin()
  api = http()
  api.listen(0, '127.0.0.1')
  await once(api, 'listening')
  async function list(u: typeof person) {
    await request(api!)
      .post('/api/town/listing')
      .set('Cookie', u.cookie)
      .set('X-Fox', '1')
      .set('Idempotency-Key', randomUUID())
      .send({ lot: u.p.inventory[0].lot, qty: 2, price: 80, minutes: 60 })
      .expect((r) => assert.equal(r.status, 200, r.body.error))
      .expect(200)
  }
  await list(person)
  const checkQueue = async () => {
    const client = new Redis(process.env.REDIS_URL!, { maxRetriesPerRequest: 1 })
    try {
      return Number(await client.get('bull:foxmarket-v3:id')) > 0
    } finally {
      client.disconnect()
    }
  }
  await until(checkQueue)
  await stop()
  now += 3600001
  await until(async () => (await stores().deals.countDocuments({ state: 'open' })) === 0)
  assert.equal(quantity((await Profile.findOne({ userId }))!, 'rice'), 12)
  console.log('Redis tắt · đối soát MongoDB hoàn ký quỹ một lần')
  await spin()
  // Allow the disconnected clients to reconnect before asking the first worker to close.
  await sleep(6000)
  await new Promise<void>((done) => api!.close(() => done()))
  await sleep(4500)
  api = http()
  api.listen(0, '127.0.0.1')
  await once(api, 'listening')
  await until(checkQueue)
  // Time advanced one hour while the second player was away. Settle their pending report first.
  const state = await request(api).get('/api/state').set('Cookie', other.cookie).expect(200)
  const receipt = state.body.player.report
  if (receipt)
    await request(api)
      .post('/api/game/claim')
      .set('Cookie', other.cookie)
      .set('X-Fox', '1')
      .set('Idempotency-Key', randomUUID())
      .send({ id: receipt.id })
      .expect(200)
  await list(other)
  now += 3600001
  await until(async () => (await stores().deals.countDocuments({ state: 'open' })) === 0)
  await Promise.all([sweep(now), sweep(now)])
  assert.equal(quantity((await Profile.findOne({ userId: other.userId }))!, 'rice'), 12)
  assert.equal(await stores().deals.countDocuments({ state: 'expired' }), 2)
  console.log('Khởi động lại Redis và worker · 2 phiếu hết hạn, không nhân hàng')
} finally {
  if (api?.listening) await new Promise<void>((done) => api!.close(() => done()))
  // BullMQ closes its blocking connection asynchronously after HTTP has stopped.
  await sleep(5500)
  await stop()
  await mongoose.disconnect()
  await db.stop()
}
