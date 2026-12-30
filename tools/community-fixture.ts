import mongoose from 'mongoose'
import { createHash, randomUUID, randomBytes, scryptSync } from 'node:crypto'
import { User, Profile, Session, migrate, catalog } from '../apps/api/src/db'
import { initial, put } from '../apps/api/src/economy'
import { town, stores, day } from '../apps/api/src/town/store'
import { candidates } from '../packages/game-config/expansion'
import { starter } from '../packages/shared'
import type { Guild } from '../packages/shared/community'
export async function fixture(now: number, count = 40, password = randomUUID() as string) {
  if (
    !mongoose.connection.name.startsWith('fox_test_') ||
    mongoose.connection.host !== '127.0.0.1' ||
    process.env.NODE_ENV === 'production'
  )
    throw Error('Chỉ chạy trên replica set test cục bộ.')
  const salt = randomBytes(16).toString('hex'),
    hash = salt + ':' + scryptSync(password, salt, 64).toString('hex')
  const guilds: Guild[] = Array.from({ length: 5 }, (_, i) => ({
    id: randomUUID(),
    title: ['Đồng Tâm', 'Gốm Xuân', 'Mai Vàng', 'Vạn Phúc', 'Như Ý'][i],
    description: 'Gian hàng mùa xuân',
    logo: i % 4,
    rules: 'Cùng giúp nhau',
    private: true,
    level: 1,
    members: {},
    fund: 0,
    stock: [],
    xp: 0,
    rep: 0,
    completed: 0,
    contributed: 0,
    limits: {},
    log: [],
  }))
  const list = Array.from({ length: count }, (_, i) => {
    const userId = randomUUID(),
      sid = randomBytes(32).toString('hex'),
      email = 'hoi' + String(i + 1).padStart(2, '0') + '@example.test'
    const p = initial(userId, now),
      trade = i % 8
    Object.assign(p, {
      name: ['Mai', 'Lan', 'Phong', 'Đào', 'Sơn', 'Trà', 'Hồng', 'Ngọc'][trade] + ' ' + (i + 1),
      trade,
      avatar: trade,
      quest: 10,
      level: count === 40 && i === 38 ? 1 : 3 + (i % 3),
      coins: count === 40 && i === 37 ? 0 : 125000 + i * 1000,
      xp: i * 25,
    })
    p.stats.sold = 3
    p.stats.revenue = 1000
    p.stats.cost = 300
    p.recipes[starter[trade]] = { found: true, score: 84, made: 20 }
    put(p, { itemId: 'rice', qty: 12, cost: 70, quality: 82 }, now, undefined, 'Chợ')
    put(p, { itemId: starter[trade], qty: 5, cost: 110, quality: 93 }, now, undefined, 'Xưởng')
    put(p, { itemId: 'chung', qty: 6, cost: 530, quality: 84 }, now, undefined, 'Xưởng')
    if (count === 40 && i === 38) put(p, { itemId: 'beans', qty: 27, cost: 65, quality: 65 })
    p.ops.staff = candidates(now)
      .slice(0, i % 4)
      .map((e) => ({
        ...e,
        xp: 0,
        level: 1,
        paid: 0,
        worked: 0,
        units: 0,
        balanceMs: 0,
        status: 'Sẵn sàng',
      }))
    if (i < 25) {
      const g = guilds[Math.floor(i / 5)]
      g.members[userId] = i % 5 === 4 ? 5 : i % 5
      town(p).guild = g.id
    }
    if (i === 39 && count === 40) {
      p.quest = 3
      p.stats.sold = 0
    }
    return { userId, email, sid, cookie: 'sid=' + sid, p }
  })
  await User.insertMany(
    list.map(({ userId, email }, i) => ({
      userId,
      email,
      createdAt: new Date(now - day * 10),
      hash,
      admin: i === 0,
    })),
  )
  await Session.insertMany(
    list.map(({ userId, sid }) => ({
      userId,
      key: createHash('sha256').update(sid).digest('hex'),
      expires: new Date(now + 7 * day),
    })),
  )
  await Profile.insertMany(list.map(({ p }) => p))
  await stores().guilds.insertMany(guilds)
  if (count === 40) {
    const userId = list[36].userId
    await Profile.updateOne({ userId }, { $unset: { ops: 1 } })
    await migrate(userId, await catalog())
  }
  return list
}
