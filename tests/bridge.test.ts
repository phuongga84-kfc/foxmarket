import { it, expect, afterAll, beforeAll } from 'vitest'
import { randomUUID } from 'node:crypto'
import request from 'supertest'
import mongoose from 'mongoose'
import { server } from '../apps/api/src/server'
import {
  connect,
  Config,
  Profile,
  migrate,
  restore,
  Backup,
  catalog,
  Tx,
  Discovery,
  User,
  Volume,
} from '../apps/api/src/db'
import { initial, put } from '../apps/api/src/economy'
import { starter, type State } from '../packages/shared'
import { seed } from '../packages/game-config'
import { expanded as c } from '../packages/game-config/expansion'
import { mongo } from '../tools/mongo'
let db: Awaited<ReturnType<typeof mongo>>,
  time = Date.now()
const http = server(() => time)
const cookies: string[] = [],
  players: string[] = []
const post = (cookie: string, action: string, data: object = {}) =>
  request(http)
    .post('/api/game/' + action)
    .set('Cookie', cookie)
    .set('X-Fox', '1')
    .set('Idempotency-Key', randomUUID())
    .send(data)
const auth = (i: number) => ({
  email: 'phase2-' + String(i + 1).padStart(2, '0') + '@example.test',
  password: 'Fox-Test-1234!',
})
beforeAll(async () => {
  db = await mongo()
  const uri = db.getUri('fox_phase2_test')
  await mongoose.connect(uri)
  const old = structuredClone(seed)
  old.items[0].price = 105
  await Config.create({ key: 'phase1', content: old, version: 1 })
  const p = initial('legacy', time)
  p.coins = 23568
  p.xp = 170
  p.level = 2
  p.quest = 10
  p.trade = 1
  p.recipes.mum = { found: true, made: 40, score: 91 }
  put(p, { itemId: 'mum', cost: 5, qty: 40, quality: 78 })
  p.offlineStartedAt = time - 3600000
  p.report = {
    id: randomUUID(),
    actual: 3600000,
    credited: 3600000,
    revenue: 400,
    cost: 90,
    inputs: 30,
    xp: 7,
    sold: { mum: 1 },
    made: {},
    left: { mum: 40 },
    reason: 'Đang chờ nhận',
  }
  const { ops: _ops, ...legacy } = p
  await Profile.create(legacy)
  await mongoose.disconnect()
  await connect(uri)
})
afterAll(async () => {
  await mongoose.disconnect()
  await db?.stop()
})
it('Bảo toàn ví, nghề, kho, cấu hình, ảnh chụp và khôi phục có chốt phiên bản', async () => {
  const userId = 'legacy',
    p = await Profile.findOne({ userId }).lean().orFail()
  expect(p.coins).toBe(23568)
  expect(p.report?.careerXp?.[1]).toBe(7)
  expect(p.ops.offlineCutoffAt).toBe(p.lastSeenAt + 10800000)
  expect(p.ops.careers[1].xp).toBe(170)
  expect(p.inventory[0].qty).toBe(40)
  expect(p.recipes.mum.score).toBe(91)
  const c = await catalog()
  expect(c.items[0].price).toBe(105)
  await migrate(userId, c)
  expect(await Backup.countDocuments()).toBe(1)
  await restore(userId)
  expect((await Profile.findOne({ userId }).lean())?.ops).toBeUndefined()
  await migrate(userId, c)
  await Profile.updateOne({ userId }, { $inc: { rev: 1 } })
  await expect(restore(userId)).rejects.toThrow()
})
for (let i = 0; i < 16; i++)
  it('Người chơi ' + (i + 1) + ' · nghề ' + (i % 8), async () => {
    const trade = i % 8,
      id = starter[trade],
      r = c.recipes.find((r) => r.id === id)!
    const reg = await request(http)
      .post('/api/auth/register')
      .set('X-Fox', '1')
      .send(auth(i))
      .expect(200)
    const cookie = reg.headers['set-cookie'][0].split(';')[0]
    cookies.push(cookie)
    await post(cookie, 'profile', { name: 'Tiệm ' + i, avatar: trade }).expect(200)
    await post(cookie, 'trade', { trade }).expect(200)
    const started: State = (await post(cookie, 'start').expect(200)).body
    players.push(started.player.userId)
    expect(started.recipes.filter((r) => r.secret).every((r) => !r.needs && !r.tech)).toBe(true)
    await post(cookie, 'buy', { id: Object.keys(r.needs)[0], qty: 1 }).expect(200)
    let s: State = (await post(cookie, 'research', { needs: r.needs, tech: r.tech }).expect(200)).body
    for (let j = 0; j < 4; j++) {
      const g = s.player.game!,
        step = g.step
      time += step.type === 'time' ? Math.round((step.period * (1 + step.target / 100)) / 2) : 500
      s = (await post(cookie, 'move', { id: g.id, token: step.token, value: step.target }).expect(200))
        .body
    }
    expect(s.player.result?.score).toBe(100)
    const a = s.candidates[1]
    await post(cookie, 'hire', { id: a.id, wage: 0 }).expect(400)
    const hire = await Promise.all([
      post(cookie, 'hire', { id: a.id }),
      post(cookie, 'hire', { id: a.id }),
    ])
    expect(hire.map((r) => r.status).sort()).toEqual([200, 409])
    await post(cookie, 'assign', {
      id: a.id,
      recipe: id,
      machine: '',
      limit: 25,
      target: 30,
      minQuality: 0,
      priority: 1,
      minutes: 120,
      offline: true,
    }).expect(200)
    await post(cookie, 'settings', {
      autoSellEnabled: true,
      autoProductionEnabled: true,
      produce: [id],
      sell: [{ id, keep: 0, price: 250 }],
    }).expect(200)
  })
it('16 phiên đăng nhập, báo cáo đồng thời, làm mới, nhận lại và lịch sử giao dịch', async () => {
  expect(await Discovery.countDocuments()).toBe(8)
  expect(await User.countDocuments()).toBe(16)
  time += 86400000
  const start = performance.now()
  const login = await Promise.all(
    cookies.map((_, i) =>
      request(http).post('/api/auth/login').set('X-Fox', '1').send(auth(i)).expect(200),
    ),
  )
  const reboot = server(() => time)
  const state = (cookie: string) => request(reboot).get('/api/state').set('Cookie', cookie).expect(200)
  const reports = await Promise.all(login.map((r) => state(r.headers['set-cookie'][0].split(';')[0])))
  const elapsed = performance.now() - start
  for (const r of reports) {
    expect(r.body.player.report.credited).toBe(14400000)
    expect(r.body.player.report.revenue).toBeGreaterThan(0)
  }
  const id = reports[0].body.player.report.id
  await post(cookies[0], 'claim', { id, coins: 900000 }).expect(400)
  expect((await state(cookies[0])).body.player.report.id).toBe(id)
  await Promise.all(
    cookies.map((cookie, i) =>
      post(cookie, 'claim', { id: reports[i].body.player.report.id }).expect(200),
    ),
  )
  for (let n = 0; n < 3; n++) {
    time += 60000
    const session = await request(reboot)
      .post('/api/auth/login')
      .set('X-Fox', '1')
      .send(auth(0))
      .expect(200)
    const sid = session.headers['set-cookie'][0].split(';')[0]
    expect((await state(sid)).body.player.report).toBeUndefined()
    await request(reboot)
      .post('/api/auth/logout')
      .set('Cookie', sid)
      .set('X-Fox', '1')
      .send({})
      .expect(200)
  }
  await Promise.all(players.map((userId) => Tx.find({ userId }).sort({ at: -1 }).limit(30).lean()))
  expect(await Volume.countDocuments()).toBeGreaterThan(0)
  expect(await Tx.countDocuments({ action: 'claim' })).toBe(16)
  console.info('16 phiên đăng nhập và mô phỏng đồng thời (ms)', Math.round(elapsed))
})

it('Mở lại sau hoạt động có chủ đích', async () => {
  const cookie = cookies[0]
  const s: State = (await post(cookie, 'buy', { id: 'sugar', qty: 1 }).expect(200)).body
  expect(s.player.offlineSessionId).toBe('')
  time += 3600000
  const back = await request(http).get('/api/state').set('Cookie', cookie).expect(200)
  expect(back.body.player.report.credited).toBe(3600000)
})
