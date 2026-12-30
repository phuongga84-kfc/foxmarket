import { put } from '../apps/api/src/economy'
import { beforeAll, afterAll, it, expect } from 'vitest'
import mongoose from 'mongoose'
import request from 'supertest'
import { randomUUID } from 'node:crypto'
import { mongo } from '../tools/mongo'
import { fixture } from '../tools/community-fixture'
import { server } from '../apps/api/src/server'
import { Profile, connect, Session } from '../apps/api/src/db'
import { firstSpring as f, prices } from '../packages/game-config/spring'
import { day, stores } from '../apps/api/src/town/store'
import { current, windowsFor, album, countSale, missions } from '../apps/api/src/springData'
let db: Awaited<ReturnType<typeof mongo>>,
  people: Awaited<ReturnType<typeof fixture>>,
  now = f.midnight - 1000
const http = server(() => now)
const post = (i: number, b: object, k: string = randomUUID()) =>
  request(http)
    .post('/api/town/spring')
    .set('Cookie', people[i].cookie)
    .set('X-Fox', '1')
    .set('Idempotency-Key', k)
    .send(b)
const read = (i: number) => request(http).get('/api/season').set('Cookie', people[i].cookie)
const event = (id: string) => ({ op: 'event', id })
beforeAll(async () => {
  db = await mongo()
  await connect(db.getUri('fox_test_spring'))
  people = await fixture(now)
  await Session.updateMany({}, { $set: { expires: new Date(f.end + day) } })
})
afterAll(async () => {
  http.close()
  await mongoose.disconnect()
  await db?.stop()
})
it('Mốc giờ Việt Nam, giao khoảng và kết mùa', () => {
  const live = (n: number) =>
    windowsFor(f, n)
      .filter((e) => e.live)
      .map((e) => e.id)
  expect(live(f.start - 1)).toEqual([])
  expect(live(f.start)).toEqual(['tao'])
  expect(live(f.midnight - 1)).toEqual(['market', 'wrap', 'eve'])
  expect(live(f.midnight)).toEqual(['eve', 'first'])
  expect(live(f.end)).toEqual([])
  const next = { ...f, key: 'test', start: f.end + day, end: f.end + 2 * day }
  expect(current([f, next], f.end)).toBe(next)
})
it('Bố cục giới hạn theo cấp và quyền sở hữu, không chồng hoặc nhân bản', async () => {
  const style = album(people[2].p).style
  const place = { item: 1, slot: 0, flip: true }
  for (const bad of [
    { item: 0, slot: 0 },
    { item: 1, slot: 1 },
    { item: 11, slot: 2 },
  ])
    await post(2, { op: 'style', style: { ...style, layout: [place, { flip: false, ...bad }] } }).expect(
      409,
    )
  await post(2, { op: 'style', style: { ...style, layout: [place] } }).expect(200)
  expect((await read(2)).body.album.style.layout).toEqual([place])
  await post(2, { op: 'event', id: 'eve', now: f.midnight }).expect(400)
})
it('Quà trước và đúng giao thừa, yêu cầu trùng, hai thiết bị', async () => {
  await post(1, event('eve')).expect(409)
  now = f.midnight
  const results = await Promise.all([post(1, event('eve')), post(1, event('eve'))])
  expect(results.map((r) => r.status).sort()).toEqual([200, 409])
  const key = randomUUID()
  await post(1, event('first'), key).expect(200)
  await post(1, event('first'), key).expect(200)
  await post(1, event('first')).expect(409)
  expect((await Profile.findOne({ userId: people[1].userId }))!.coins).toBe(
    people[1].p.coins + prices.gift,
  )
  expect((await read(1)).body.entry.points).toBe(20)
})
it('Thẻ riêng, lọc, giới hạn, báo xấu và ẩn có nhật ký', async () => {
  const wish = { op: 'wish', text: 'Mong bình an', ink: 1, secret: true }
  await post(4, { ...wish, text: '<img>' }).expect(400)
  await post(4, wish).expect(200)
  await post(4, wish).expect(409)
  const secret = (await read(4)).body.wishes[0].id
  expect((await read(0)).body.review.wishes).toHaveLength(0)
  await post(5, { op: 'react', type: 'heart', id: secret }).expect(409)
  await post(5, { ...wish, secret: false }).expect(200)
  const id = (await read(4)).body.wishes.find((w: { secret: boolean }) => !w.secret).id
  await post(4, { op: 'react', type: 'report', id }).expect(200)
  const control = {
    op: 'control',
    action: 'hide',
    target: id,
    key: f.key,
    reason: 'Kiểm tra thẻ',
    confirm: true,
  }
  await post(1, control).expect(403)
  await post(0, control).expect(200)
  expect((await read(6)).body.wishes).toHaveLength(0)
  expect(await stores().audits.countDocuments()).toBe(1)
})
it('Điều hành đóng mở sự kiện, chặn mùa trùng, nhiệm vụ đổi ngày', async () => {
  const toggle = {
    op: 'control',
    action: 'toggle',
    target: 'first',
    key: f.key,
    reason: 'Tạm ngưng',
    confirm: true,
  }
  await post(0, toggle).expect(200)
  await post(6, event('first')).expect(409)
  await post(0, toggle).expect(200)
  await post(0, {
    op: 'create',
    theme: 'Thử trùng',
    start: '2027-02-07',
    midnight: '2027-02-14',
    end: '2027-03-05',
    goal: 1,
    confirm: true,
    reason: 'Kiểm tra',
  }).expect(409)
  const p = people[7].p
  countSale(p, now)
  expect(missions(p, now)[0].ready).toBe(true)
  expect(missions(p, now + day)[0].ready).toBe(false)
  await post(7, { op: 'stamp', id: '0' }).expect(200)
  await post(7, { op: 'stamp', id: '0' }).expect(409)
})
it('Kết mùa lưu kỷ vật và điểm, không tự cộng quà', async () => {
  now = f.end
  const r = await read(1).expect(200)
  expect(r.body.archive[0].badges).toEqual(['eve', 'first'])
  expect(r.body.album.coats).toContain(4)
  expect(r.body.events.some((v: { live: boolean }) => v.live)).toBe(false)
})

async function arriveForTest(i: number) {
  const p = people[i].p
  p.lastProcessedAt = p.lastSeenAt = p.ops.activeSince = now
  p.ops.onlineUntil = now + 45000
  if (p.town) p.town.anchor = now
  await Profile.replaceOne({ userId: p.userId }, p)
}
it('Hội bánh chỉ chấp nhận kết quả trong giờ và đủ 8 người mới trao quà chung', async () => {
  now = f.midnight - 3600000
  await arriveForTest(8)
  await post(8, event('wrap')).expect(409)
  await post(8, event('practice')).expect(200)
  expect((await Profile.findOne({ userId: people[8].userId }))!.game?.recipeId).toBe('chung')
  for (let i = 9; i < 17; i++) {
    album(people[i].p).baking = now
    await arriveForTest(i)
    await post(i, event('wrap')).expect(200)
    if (i === 9) await post(i, event('basket')).expect(409)
  }
  await post(9, event('basket')).expect(200)
  await post(9, event('basket')).expect(409)
  expect((await read(9)).body.album.items).toContain(10)
})
it('Dâng lễ trừ đúng hàng, tự bầu và bỏ phiếu lặp bị chặn', async () => {
  now = f.start
  const p = people[17].p
  album(p).style.layout.push({ slot: 1, item: 1, flip: false })
  await arriveForTest(17)
  await post(17, { ...event('tao'), lot: p.inventory[1].lot }).expect(200)
  expect((await Profile.findOne({ userId: p.userId }))!.inventory[1].qty).toBe(p.inventory[1].qty - 1)
  now = f.midnight + 2 * day
  for (const i of [18, 19]) await arriveForTest(i)
  await post(18, { ...event('fair'), group: 3, lot: people[18].p.inventory[2].lot }).expect(200)
  const id = (await read(19)).body.shows[0].id
  const vote = { op: 'react', type: 'vote', id }
  await post(18, vote).expect(409)
  await post(19, vote).expect(200)
  await post(19, vote).expect(409)
  expect((await read(19)).body.shows[0].votes).toBe(1)
})
it('Đèn lồng cần cả điều ước và vật liệu, không nhận lại sau hết mùa', async () => {
  now = f.midnight + 13 * day
  const p = people[20].p
  for (const itemId of ['paper', 'bamboo']) put(p, { itemId, qty: 1, cost: 45, quality: 75 }, now)
  await arriveForTest(20)
  await post(20, event('light')).expect(409)
  await post(20, { op: 'wish', text: 'Cả nhà mạnh khỏe', ink: 2, secret: false }).expect(200)
  await post(20, event('light')).expect(200)
  const q = await Profile.findOne({ userId: p.userId })
  expect(q!.inventory.some((v) => v.itemId === 'paper')).toBe(false)
  now = f.end
  await arriveForTest(21)
  await post(21, event('light')).expect(409)
})
