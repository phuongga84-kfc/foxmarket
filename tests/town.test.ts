import { communityMigration } from '../apps/api/src/town/migration'
import { act } from '../apps/api/src/game'
import { put } from '../apps/api/src/economy'
import { beforeAll, afterAll, it, expect } from 'vitest'
import { randomUUID } from 'node:crypto'
import { io } from 'socket.io-client'
import mongoose from 'mongoose'
import request from 'supertest'
import { mongo } from '../tools/mongo'
import { fixture } from '../tools/community-fixture'
import { server } from '../apps/api/src/server'
import { Profile, connect, Tx } from '../apps/api/src/db'
import { stores, hour, day, town } from '../apps/api/src/town/store'
import { sweep } from '../apps/api/src/town/routes'
import { quantity, reserved, type Player } from '../packages/shared'
import { expanded } from '../packages/game-config/expansion'
let db: Awaited<ReturnType<typeof mongo>>,
  people: Awaited<ReturnType<typeof fixture>>,
  time = Date.now()
let http = server(() => time)
const id = (i: number) => people[i].userId
const post = (i: number, a: string, b: object = {}, key: string = randomUUID()) =>
  request(http)
    .post('/api/town/' + a)
    .set('Cookie', people[i].cookie)
    .set('X-Fox', '1')
    .set('Idempotency-Key', key)
    .send(b)
const read = (i: number, tab: string) =>
  request(http)
    .get('/api/town?tab=' + tab)
    .set('Cookie', people[i].cookie)
const player = (i: number) =>
  Profile.findOne({ userId: id(i) })
    .lean<Player>()
    .orFail()
const lot = (i: number, k = 0) => people[i].p.inventory[k].lot
const one = async (i: number, kind: string) =>
  (await stores().deals.findOne({ owner: id(i), state: 'open', kind: kind as 'listing' }))!.id
const listing = async (i: number, n = 2) => {
  await post(i, 'listing', { lot: lot(i), qty: n, price: 100, minutes: 4320 }).expect(200)
  return one(i, 'listing')
}
const advance = async (i: number) => {
  await communityMigration(id(i), 'up')
  await Profile.updateOne(
    { userId: id(i) },
    {
      $set: {
        lastSeenAt: time,
        lastProcessedAt: time,
        offlineSessionId: '',
        'ops.onlineUntil': time + 45000,
        'town.anchor': time,
      },
      $unset: { report: 1 },
    },
  )
}
beforeAll(async () => {
  db = await mongo()
  await connect(db.getUri('fox_test_town'))
  people = await fixture(time)
})
afterAll(async () => {
  http.close()
  await mongoose.disconnect()
  await db?.stop()
})
it('40 tài khoản, 8 ngành, 5 hội, 15 người tự do và hai đời hồ sơ', async () => {
  expect(await Profile.countDocuments()).toBe(40)
  expect(await Profile.countDocuments({ 'town.guild': { $exists: false } })).toBe(15)
  expect(await stores().guilds.countDocuments()).toBe(5)
  for (let i = 0; i < 8; i++) expect(await Profile.countDocuments({ trade: i })).toBe(5)
  expect((await player(36)).ops.version).toBe(2)
  await post(39, 'listing', { lot: lot(39), qty: 1, price: 100, minutes: 60 }).expect(409)
})
it('Chuyển đổi có thể khôi phục trước khi chơi và giữ ID cũ', async () => {
  const before = await player(36)
  await communityMigration(id(36), 'up')
  expect((await player(36)).town?.version).toBe(3)
  await communityMigration(id(36), 'down')
  expect(await player(36)).toEqual(before)
  await communityMigration(id(36), 'up')
  await post(36, 'brand', { ...town(before).brand, title: 'Gian trà xưa' }).expect(200)
  await expect(communityMigration(id(36), 'down')).rejects.toThrow()
})
it('Đầu vào khác nghề không mở bí mật hay công thức của người bán', async () => {
  const k = await post(23, 'listing', { lot: lot(23, 2), qty: 1, price: 1100, minutes: 60 }).expect(200)
  expect(k.body.message).toBeTruthy()
  await post(24, 'buy', { id: await one(23, 'listing'), qty: 1 }).expect(200)
  const p = await player(24),
    r = expanded.recipes.find((v) => v.id === 'foodgift')!
  p.ops.careers[r.trade].xp = 20000
  put(p, { itemId: 'wicker', quality: 90, cost: 100, qty: 1 })
  act(p, expanded, 'research', { needs: r.needs, tech: r.tech }, time)
  expect(p.recipes.chung).toBeUndefined()
  expect(p.recipes.foodgift).toBeDefined()
})
it('Đồ thị nguyên liệu không chu trình', () => {
  function visit(key: string, path: string[]) {
    expect(path).not.toContain(key)
    for (const k of Object.keys(expanded.recipes.find((i) => i.id === key)?.needs || {}))
      visit(k, [...path, key])
  }
  for (const r of expanded.recipes) visit(r.id, [])
})
it('Socket từ chối giả phiên, phòng riêng, cho phép chợ và hội', async () => {
  await new Promise<void>((r) => http.listen(0, '127.0.0.1', r))
  const a = http.address()
  if (!a || typeof a === 'string') throw Error()
  const url = 'http://127.0.0.1:' + a.port
  const bad = io(url, { reconnection: false, forceNew: true })
  await new Promise((r) => bad.once('connect_error', r))
  bad.close()
  const client = io(url, { extraHeaders: { Cookie: people[1].cookie }, forceNew: true })
  await new Promise<void>((r) => client.once('connect', r))
  expect(await client.timeout(5000).emitWithAck('watch', id(0))).toBe(false)
  expect(await client.timeout(5000).emitWithAck('watch', 'guild:' + people[6].p.town!.guild)).toBe(false)
  expect(await client.timeout(5000).emitWithAck('watch', 'guild')).toBe(true)
  expect(await client.timeout(5000).emitWithAck('watch', 'listing')).toBe(true)
  client.close()
})
it('Mua một phần, trùng mã, hủy, sai chủ, thiếu tiền, đầy kho và giả chất lượng', async () => {
  const key = await listing(0, 8),
    token = randomUUID(),
    b = { id: key, qty: 3 }
  await post(0, 'buy', b).expect(409)
  await post(39, 'buy', b).expect(409)
  expect((await player(39)).coins).toBe(people[39].p.coins)
  await post(1, 'buy', { ...b, coins: 1, quality: 99 }).expect(400)
  await post(37, 'buy', b).expect(409)
  await post(38, 'buy', b).expect(409)
  await post(1, 'listing', { lot: lot(0), qty: 1, price: 100, minutes: 60 }).expect(409)
  await post(0, 'listing', { lot: lot(0), qty: 6, price: 100, minutes: 60 }).expect(409)
  await Promise.all([post(1, 'buy', b, token).expect(200), post(1, 'buy', b, token).expect(200)])
  expect(quantity(await player(1), 'rice')).toBe(15)
  expect((await player(0)).coins).toBe(125294)
  await post(0, 'cancel', { id: key }).expect(200)
  expect(quantity(await player(0), 'rice')).toBe(9)
  expect(reserved(await player(0))).toBe(20)
})
it('Hai người mua một lô chỉ có một người thắng', async () => {
  const key = await listing(2, 1)
  const rs = await Promise.all([3, 4].map((i) => post(i, 'buy', { qty: 1, id: key })))
  expect(rs.map((r) => r.status).sort()).toEqual([200, 409])
  expect(await stores().moves.countDocuments({ deal: key })).toBe(1)
})
it('Hội, lời mời, vai trò, quỹ, kho, nâng cấp, kiểm tra rút trái phép', async () => {
  await post(25, 'found', {
    title: 'Sương mai',
    description: 'Giỏ quà',
    logo: 1,
    private: true,
    rules: 'Tử tế',
  }).expect(200)
  const key = (await player(25)).town!.guild
  await post(26, 'join', { id: key }).expect(409)
  await post(25, 'invite', { id: id(26) }).expect(200)
  await post(26, 'join', { id: key }).expect(200)
  await post(25, 'deposit', { qty: 10000 }).expect(200)
  await post(26, 'withdraw', { qty: 1 }).expect(403)
  await post(25, 'role', { id: id(26), role: 2 }).expect(200)
  await post(26, 'withdraw', { qty: 1 }).expect(200)
  await post(25, 'deposit', { lot: lot(25), qty: 2 }).expect(200)
  const g = await stores().guilds.findOne({ id: key })
  await post(26, 'withdraw', { lot: g!.stock[0].lot.lot, qty: 1 }).expect(403)
  await post(25, 'withdraw', { lot: g!.stock[0].lot.lot, qty: 1 }).expect(200)
  await stores().guilds.updateOne({ id: key }, { $set: { fund: 10000, xp: 50, rep: 5, completed: 1 } })
  await post(25, 'upgrade').expect(200)
  await post(26, 'leave').expect(200)
})
it('Bạn bè, quyền xem, tin nhắn, spam, quà một lần, báo cáo, chặn', async () => {
  await post(5, 'request', { id: id(6) }).expect(200)
  await post(6, 'approve', { id: id(5) }).expect(200)
  const room = 'friend:' + id(6),
    text = 'Chúc Tết 🌸'
  await post(5, 'chat', { room, text }).expect(200)
  await post(5, 'chat', { room, text }).expect(409)
  const msg = (await read(6, 'chat&room=friend:' + id(5)).expect(200)).body.messages[0]
  await post(6, 'report', { id: id(5), reason: 'Thử báo cáo', message: msg.id }).expect(200)
  await post(5, 'gift', { to: id(6), coins: 200, qty: 1, lot: lot(5), note: text }).expect(200)
  const k = await one(5, 'gift')
  await post(6, 'receive', { id: k }).expect(200)
  await post(6, 'receive', { id: k }).expect(409)
  await post(5, 'privacy', { ...town(people[5].p).privacy, private: true }).expect(200)
  await read(7, 'shop&target=' + id(5)).expect(403)
  expect(JSON.stringify((await read(6, 'shop&target=' + id(5)).expect(200)).body)).not.toContain(
    '@example',
  )
  await post(6, 'like', { id: id(5) }).expect(200)
  await post(6, 'like', { id: id(5) }).expect(409)
  await post(6, 'block', { id: id(5) }).expect(200)
  await read(6, 'chat&room=friend:' + id(5)).expect(403)
})
it('Quản trị có lý do, cấm giả quyền, tra cứu và bảng hạng', async () => {
  await read(2, 'admin').expect(403)
  const data = { action: 'silence', reason: 'Kiểm tra', id: id(6), value: true }
  await post(2, 'moderate', data).expect(403)
  await post(0, 'moderate', data).expect(200)
  for (const tab of [
    'admin',
    'rank',
    'rank&period=1',
    'pedia',
    'events',
    'people',
    'guilds',
    'history',
    'notes',
    'listing',
    'contract',
    'auction',
  ])
    await read(0, tab).expect(200)
})
it('Mục tiêu cộng đồng và huy chương một lần', async () => {
  for (let i = 7; i < 11; i++) {
    const e = (await read(i, 'events')).body.events[0]
    await post(i, 'event', { event: e.id, index: 0, action: 'join', lot: lot(i, 2), qty: 5 }).expect(200)
  }
  const e = (await read(7, 'events')).body.events[0]
  expect(e.total).toBe(20)
  const claim = { action: 'claim', event: e.id, index: 0 }
  await post(7, 'event', claim).expect(200)
  await post(7, 'event', claim).expect(409)
})
it('Xác thực người tặng, phát hiện trao đổi ngược, thông báo và khóa giao dịch', async () => {
  const key = await listing(27, 1)
  const token = randomUUID()
  await post(28, 'buy', { id: key, qty: 1 }, token).expect(200)
  await post(28, 'cancel', { id: key }, token).expect(409)
  const next = await listing(28, 1)
  await post(27, 'buy', { id: next, qty: 1 }).expect(200)
  expect((await stores().moves.findOne({ deal: next }))!.flag).toContain('vòng')
  await post(27, 'read').expect(200)
  expect((await read(27, 'notes')).body.pending).toBe(0)
  const rules = (await read(0, 'admin')).body.rules
  await post(0, 'moderate', {
    action: 'rules',
    reason: 'Kiểm tra dừng',
    rules: { ...rules, paused: true },
  }).expect(200)
  await post(27, 'listing', { lot: lot(27), qty: 1, price: 10, minutes: 60 }).expect(409)
  await post(0, 'moderate', { action: 'rules', reason: 'Mở lại', rules }).expect(200)
})
it('Thời hạn thầu không kéo dài vô hạn, hết hạn không có giá trả', async () => {
  await post(29, 'auction', { lot: lot(29, 1), qty: 1, price: 450, step: 20, minutes: 15 }).expect(200)
  const key = await one(29, 'auction')
  await post(29, 'bid', { id: key, price: 500 }).expect(409)
  const end = time + 900000
  await sweep(end - 1)
  expect((await stores().deals.findOne({ id: key }))?.state).toBe('open')
  await sweep(end)
  expect((await stores().deals.findOne({ id: key }))?.state).toBe('expired')
  expect(reserved(await player(29))).toBe(23)
})
it('Sàn hoa chỉ nhận một phiếu bầu và cấm tự bình chọn', async () => {
  const event = (await read(9, 'events')).body.events[1].id
  await post(9, 'event', { event, index: 1, action: 'join', lot: lot(9, 1) }).expect(200)
  const b = { event, index: 1, action: 'vote', target: id(9) }
  await post(9, 'event', b).expect(409)
  await post(7, 'event', b).expect(200)
  await post(7, 'event', b).expect(409)
  expect((await read(9, 'events')).body.events[1].mine.points).toBe(2)
})
it('Hội thi lấy điểm từ nhật ký, đơn chung và hội tính điểm sau khi trừ hàng', async () => {
  const events = (await read(8, 'events')).body.events
  const game = { event: events[2].id, index: 2, action: 'join' }
  await post(8, 'event', game).expect(409)
  await Tx.create({
    userId: id(8),
    action: 'move',
    at: new Date(time),
    key: randomUUID(),
    details: { score: 87 },
  })
  await post(8, 'event', game).expect(200)
  await post(8, 'event', game).expect(409)
  for (const index of [3, 4])
    await post(8, 'event', {
      index,
      event: events[index].id,
      action: 'join',
      lot: lot(8, 1),
      qty: 2,
    }).expect(200)
  expect(quantity(await player(8), 'gingerjam')).toBe(1)
})
it('Trưng bày biến thể, bán mẫu và giữ bí quyết riêng', async () => {
  const p = await player(32),
    base = 'gingerjam',
    addon = 'gac',
    key = 'vgingerjamxgac'
  p.ops.careers[0].skills.creative = 1
  put(p, { itemId: addon, quality: 80, cost: 20, qty: 1 })
  act(p, structuredClone(expanded), 'variant', { name: 'Mứt gừng lộc xuân', pack: 1, base, addon }, time)
  put(p, { itemId: key, quality: 85, cost: 300, qty: 2 }, time, undefined, 'Xưởng')
  await Profile.replaceOne({ userId: id(32) }, p)
  const lot = p.inventory.at(-1)!.lot
  const event = (await read(32, 'events')).body.events[5].id
  await post(32, 'event', { index: 5, event, action: 'join', lot }).expect(200)
  await post(32, 'listing', { lot, price: 560, qty: 1, minutes: 60 }).expect(200)
  const listingId = await one(32, 'listing')
  await post(31, 'favorite', { id: listingId }).expect(200)
  expect((await read(31, 'listing&mode=fav')).body.deals).toHaveLength(1)
  await post(31, 'buy', { id: listingId, qty: 1 }).expect(200)
  const state = (await request(http).get('/api/state').set('Cookie', people[31].cookie).expect(200)).body
  expect(state.items.some((i: { id: string }) => i.id === key)).toBe(true)
  expect(state.player.recipes[key]).toBeUndefined()
  expect(state.recipes.find((r: { id: string }) => r.id === key)).toBeUndefined()
})
it('Đơn hội riêng, giao đủ, chặn người ngoài và quyền kho', async () => {
  await post(20, 'contract', {
    item: 'rice',
    qty: 2,
    price: 85,
    min: 75,
    hours: 24,
    partial: false,
    guild: true,
  }).expect(200)
  const key = await one(20, 'contract')
  await post(30, 'accept', { id: key }).expect(409)
  await post(21, 'accept', { id: key }).expect(200)
  await post(21, 'leave').expect(409)
  await post(21, 'deliver', { id: key, lot: lot(21), qty: 1 }).expect(409)
  await post(21, 'deliver', { id: key, lot: lot(21), qty: 2 }).expect(200)
  expect((await stores().guilds.findOne({ id: people[20].p.town!.guild }))?.completed).toBe(1)
  await post(20, 'deposit', { qty: 6000 }).expect(200)
  await post(20, 'withdraw', { qty: 5001 }).expect(409)
  await post(20, 'withdraw', { qty: 5000 }).expect(200)
  await post(20, 'withdraw', { qty: 1 }).expect(409)
})
it('Mua hai lô khi chỉ đủ xu cho một lô và kiểm soát báo cáo chat', async () => {
  const keys = await Promise.all([listing(30, 1), listing(33, 1)])
  await Profile.updateOne({ userId: id(34) }, { $set: { coins: 100 } })
  const result = await Promise.all(keys.map((key) => post(34, 'buy', { id: key, qty: 1 })))
  expect(result.map((v) => v.status).sort()).toEqual([200, 409])
  expect((await player(34)).coins).toBe(0)
  await post(34, 'chat', { room: 'global', text: '<script>abc</script>' }).expect(400)
  const report = await stores().reports.findOne({ user: id(5) })
  await post(0, 'moderate', { action: 'remove', reason: 'Thử gỡ tin', id: report!.message }).expect(200)
  await post(0, 'moderate', { action: 'resolve', reason: 'Đã kiểm tra', id: report!.id }).expect(200)
  expect((await stores().chat.findOne({ id: report!.message }))!.removed).toBe(true)
})
it('Ký quỹ đơn, sai mặt hàng, thiếu điểm, giao một phần, hết hạn', async () => {
  await post(11, 'contract', {
    item: 'rice',
    qty: 7,
    price: 80,
    min: 80,
    partial: true,
    hours: 1,
  }).expect(200)
  const key = await one(11, 'contract')
  expect((await read(12, 'contract')).body.deals).toHaveLength(1)
  await post(12, 'accept', { id: key }).expect(200)
  await post(12, 'deliver', { id: key, lot: lot(12, 1), qty: 1 }).expect(409)
  await Profile.updateOne({ userId: id(12) }, { $set: { 'inventory.0.quality': 79 } })
  await post(12, 'deliver', { id: key, lot: lot(12), qty: 1 }).expect(409)
  await Profile.updateOne({ userId: id(12) }, { $set: { 'inventory.0.quality': 82 } })
  await post(12, 'deliver', { id: key, lot: lot(12), qty: 2 }).expect(200)
  time += hour
  await sweep(time)
  await sweep(time)
  expect((await player(11)).coins).toBe(people[11].p.coins - 160)
  expect((await player(11)).town!.hold).toBe(0)
})
it('Đồng giá, hoàn thầu, khởi động lại và quyết toán đúng một lần', async () => {
  for (const i of [13, 14, 15]) await advance(i)
  await post(13, 'auction', { lot: lot(13, 1), qty: 2, price: 500, step: 10, minutes: 15 }).expect(200)
  const key = await one(13, 'auction')
  const rs = await Promise.all([14, 15].map((i) => post(i, 'bid', { id: key, price: 500 })))
  expect(rs.map((r) => r.status).sort()).toEqual([200, 409])
  const loser = rs[0].status === 200 ? 14 : 15,
    winner = loser === 14 ? 15 : 14
  await post(winner, 'bid', { id: key, price: 540 }).expect(200)
  await post(13, 'cancel', { id: key }).expect(409)
  expect((await player(loser)).coins).toBe(people[loser].p.coins)
  http.close()
  http = server(() => time)
  time += 900000
  await Promise.all([read(13, 'auction').expect(200), sweep(time)])
  await sweep(time)
  expect((await player(13)).coins).toBe(people[13].p.coins + 523)
  expect(await stores().moves.countDocuments({ deal: key })).toBe(1)
  expect((await player(winner)).town!.hold).toBe(0)
})
for (const [j, minutes] of [60, 180, 240, 241, 480, 1440].entries())
  it('Giới hạn bán ký gửi ' + minutes + ' phút', async () => {
    const a = 16 + j
    await advance(a)
    await post(a, 'privacy', { ...town(people[a].p).privacy, offline: true }).expect(200)
    const before = (await player(a)).coins,
      key = await listing(a, 2)
    time += minutes * 60000
    await advance(22)
    await post(22, 'buy', { id: key, qty: 1 }).expect(minutes < 240 ? 200 : 409)
    await post(22, 'buy', { id: key, qty: 1 }).expect(409)
    expect((await player(a)).coins).toBe(before + (minutes < 240 ? 98 : 0))
  })
it('Chặn spam lệnh đã phát lại mà không trừ tiền thêm', async () => {
  await advance(35)
  const k = randomUUID()
  for (let i = 0; i < 75; i++) await post(35, 'read', {}, k).expect(200)
  await post(35, 'read', {}, k).expect(429)
  expect(await Tx.countDocuments({ userId: id(35), key: k })).toBe(1)
})
it('Quá 4 giờ hoàn thầu và quà, không tự trả hợp đồng hay ghi lợi nhuận', async () => {
  for (const i of [0, 1, 2, 3]) await advance(i)
  await post(0, 'gift', { to: id(1), coins: 500, qty: 1, note: 'Lộc xuân' }).expect(200)
  await post(0, 'auction', { lot: lot(0, 1), qty: 1, minutes: 15, price: 500, step: 10 }).expect(200)
  const key = await one(0, 'auction')
  const before = (await player(2)).coins
  await post(2, 'bid', { id: key, price: 500 }).expect(200)
  await post(0, 'contract', {
    item: 'rice',
    qty: 2,
    min: 0,
    price: 100,
    hours: 72,
    partial: false,
  }).expect(200)
  const d = await one(0, 'contract')
  await post(3, 'accept', { id: d }).expect(200)
  time += day + 1
  await advance(3)
  await post(3, 'deliver', { id: d, lot: lot(3), qty: 2 }).expect(409)
  await sweep(time)
  expect((await player(2)).coins).toBe(before)
  expect(await stores().moves.countDocuments({ deal: key })).toBe(0)
  expect((await player(0)).coins).toBe(125094)
  expect(await Tx.countDocuments({ action: 'town/settle' })).toBeGreaterThan(0)
})

it('Con trỏ theo khóa cuối không lặp bản ghi khi thư mới đến', async () => {
  const messages = Array.from({ length: 35 }, (_, i) => ({
    id: randomUUID(),
    at: time,
    user: id(36),
    category: 'Hộp thử',
    text: 'Tin ' + i,
    read: false,
  }))
  await stores().notes.insertMany(messages)
  const uri = 'notes&category=' + encodeURIComponent('Hộp thử')
  const first = (await read(36, uri).expect(200)).body
  await stores().notes.insertOne({
    id: randomUUID(),
    at: time + 100,
    user: id(36),
    category: 'Hộp thử',
    text: 'Thư mới',
    read: false,
  })
  const second = (await read(36, uri + '&after=' + first.next).expect(200)).body
  const third = (await read(36, uri + '&after=' + second.next).expect(200)).body
  expect(new Set([...first.notes, ...second.notes, ...third.notes].map((v) => v.id)).size).toBe(35)
  expect(third.next).toBeUndefined()
  await read(36, uri + '&after=invalid').expect(400)
  const a = (await read(1, 'people')).body
  const b = (await read(1, 'people&after=' + a.next).expect(200)).body
  expect(new Set([...a.cards, ...b.cards].map((v) => v.id)).size).toBe(32)
})
