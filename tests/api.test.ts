import { randomUUID } from 'node:crypto'
import mongoose from 'mongoose'
import request from 'supertest'
import { it, expect, beforeAll, afterAll } from 'vitest'
import { server } from '../apps/api/src/server'
import { mongo } from '../tools/mongo'
import { connect, Profile, Tx, User, Audit } from '../apps/api/src/db'
import { starter, quantity, type State } from '../packages/shared'
import { seed } from '../packages/game-config'
let db: Awaited<ReturnType<typeof mongo>>,
  time = Date.now()
let http = server(() => time)
const password = 'ChoXuan!2026'
const sessions: string[] = []
function post(cookie: string, action: string, body: object = {}, key: string = randomUUID()) {
  return request(http)
    .post('/api/game/' + action)
    .set('Cookie', cookie)
    .set('X-Fox', '1')
    .set('Idempotency-Key', key)
    .send(body)
}
const state = async (cookie: string): Promise<State> =>
  (await request(http).get('/api/state').set('Cookie', cookie).expect(200)).body
beforeAll(async () => {
  db = await mongo()
  await connect(db.getUri('fox_test'))
})
afterAll(async () => {
  await mongoose.disconnect()
  await db?.stop()
})
for (let index = 0; index < 6; index++)
  it('tài khoản ' + (index + 1) + ' · nghề ' + (index % 3), async () => {
    const trade = index % 3,
      id = starter[trade],
      r = seed.recipes.find((r) => r.id === id)!
    const a = await request(http)
      .post('/api/auth/register')
      .set('X-Fox', '1')
      .send({ email: 'fox' + (index + 1) + '@example.test', password })
      .expect(200)
    const cookie = a.headers['set-cookie'][0].split(';')[0]
    sessions.push(cookie)
    await post(cookie, 'profile', { name: 'Cáo ' + index, avatar: index }).expect(200)
    await post(cookie, 'trade', { trade }).expect(200)
    const start = await Promise.all([post(cookie, 'start'), post(cookie, 'start')])
    expect(start.map((r) => r.status).sort()).toEqual([200, 409])
    const initial = await state(cookie)
    expect(initial.player.coins).toBe(10000)
    expect(initial.recipes.filter((r) => r.needs)).toHaveLength(1)
    const raw = Object.keys(r.needs)[0]
    await post(cookie, 'produce', { id, qty: 1 }).expect(409)
    await post(cookie, 'buy', { id: raw, qty: 50 }).expect(409)
    const key = randomUUID()
    await Promise.all([
      post(cookie, 'buy', { id: raw, qty: 2 }, key).expect(200),
      post(cookie, 'buy', { id: raw, qty: 2 }, key).expect(200),
    ])
    expect(quantity((await state(cookie)).player, raw)).toBe(quantity(initial.player, raw) + 2)
    await post(cookie, 'research', { needs: { [raw]: 1 }, tech: 'Kho' }).expect(200)
    expect((await state(cookie)).player.game).toBeUndefined()
    await post(cookie, 'research', { needs: r.needs, tech: r.tech }).expect(200)
    const fail = async (win: boolean) => {
      let s = await state(cookie)
      const first = s.player.game!
      await post(cookie, 'move', { id: first.id, token: first.step.token, score: 100 }).expect(400)
      if (index)
        await post(sessions[0], 'move', { id: first.id, token: first.step.token, value: 0 }).expect(409)
      for (let i = 0; i < 4; i++) {
        const g = s.player.game!,
          step = g.step
        time +=
          step.type === 'time' && win
            ? Math.round(((1 - step.target / 100) * step.period) / 2)
            : win
              ? 500
              : step.type === 'time'
                ? step.period
                : 500
        const move = {
          id: g.id,
          token: step.token,
          value: win
            ? step.target
            : step.options.length
              ? (step.target + 1) % 3
              : step.target < 50
                ? 100
                : 0,
        }
        s = (await post(cookie, 'move', move).expect(200)).body
        if (i === 0) await post(cookie, 'move', move).expect(409)
      }
      expect(s.player.result?.win).toBe(win)
    }
    await fail(false)
    await post(cookie, 'produce', { id, qty: 1 }).expect(409)
    await post(cookie, 'play', { id, practice: false }).expect(200)
    await fail(true)
    await post(cookie, 'produce', { id, qty: 50 }).expect(409)
    const job = (await post(cookie, 'produce', { id, qty: 1 }).expect(200)).body.player.jobs[0]
    await post(cookie, 'collect', { id: job.id }).expect(409)
    const order = (await state(cookie)).player.orders[0]
    await post(cookie, 'order', { id: order.id, decision: 'accept' }).expect(200)
    await post(cookie, 'deliver', { id: order.id, price: order.budget }).expect(409)
    time += 11000
    expect((await state(cookie)).player.jobs).toHaveLength(1)
    const claims = await Promise.all([
      post(cookie, 'collect', { id: job.id }),
      post(cookie, 'collect', { id: job.id }),
    ])
    expect(claims.map((r) => r.status).sort()).toEqual([200, 409])
    await post(cookie, 'deliver', { id: order.id, price: order.budget + 1 }).expect(409)
    await post(cookie, 'deliver', { id: order.id, price: order.budget }).expect(200)
    await post(cookie, 'deliver', { id: order.id, price: order.budget }).expect(409)
    await post(cookie, 'reward').expect(200)
    await post(cookie, 'reward').expect(409)
    await post(cookie, 'upgrade').expect(200)
    const p = (await state(cookie)).player
    expect(p.stats.sold).toBe(1)
    expect(p.level).toBe(2)
    expect(p.quest).toBe(10)
    await post(cookie, 'buy', { id: 'plant', qty: 30 }).expect(409)
    await request(http).get('/api/admin').set('Cookie', cookie).expect(403)
  })
it('phiên khác, khởi động lại API, nhận báo cáo đồng thời', async () => {
  http = server(() => time)
  const cookie = sessions[0]
  await post(cookie, 'settings', {
    autoSellEnabled: true,
    autoProductionEnabled: true,
    produce: ['gingerjam'],
    sell: [{ id: 'gingerjam', price: 400, keep: 0 }],
  }).expect(200)
  time += 86400000
  const restarted = server(() => time)
  const a = await request(restarted)
    .post('/api/auth/login')
    .set('X-Fox', '1')
    .send({ email: 'fox1@example.test', password })
    .expect(200)
  const other = a.headers['set-cookie'][0].split(';')[0]
  const pair = await Promise.all([
    request(restarted).get('/api/state').set('Cookie', other).expect(200),
    request(http).get('/api/state').set('Cookie', cookie).expect(200),
  ])
  const report = pair[0].body.player.report
  expect(report.id).toBe(pair[1].body.player.report.id)
  expect(report.revenue).toBe(400)
  const receipts = await Promise.all([
    post(other, 'claim', { id: report.id }),
    post(cookie, 'claim', { id: report.id }),
  ])
  expect(receipts.map((r) => r.status).sort()).toEqual([200, 409])
  expect((await state(cookie)).player.report).toBeUndefined()
  await request(http)
    .post('/api/auth/logout')
    .set('X-Fox', '1')
    .set('Cookie', other)
    .send({})
    .expect(200)
  await request(http).get('/api/state').set('Cookie', other).expect(401)
})
it('quyền quản trị, log, index', async () => {
  await User.updateOne({ email: 'fox6@example.test' }, { admin: true })
  const cookie = sessions[5]
  await request(http)
    .post('/api/admin')
    .set('X-Fox', '1')
    .set('Cookie', cookie)
    .send({ kind: 'recipe', id: 'chung', active: true, pass: 72, seconds: 35 })
    .expect(200)
  expect(await Audit.countDocuments()).toBe(1)
  expect((await state(cookie)).recipes.find((r) => r.id === 'chung')?.pass).toBe(72)
  expect(await Profile.countDocuments()).toBe(6)
  expect((await Tx.collection.indexes()).some((i) => i.unique && i.key.key === 1)).toBe(true)
  const plan = await Profile.collection
    .find({ userId: (await state(cookie)).player.userId })
    .explain('executionStats')
  expect(plan.executionStats.totalDocsExamined).toBe(1)
})
