// Ephemeral loopback only. Never reads MONGO_URI or a public endpoint.
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { randomUUID, scryptSync } from 'node:crypto'
import mongoose from 'mongoose'
import { mongo } from './mongo'
import { server } from '../apps/api/src/server'
import { connect, Profile, User, Tx } from '../apps/api/src/db'
import { initial, put } from '../apps/api/src/economy'
import { act } from '../apps/api/src/game'
import { starter } from '../packages/shared'
import { expanded as c, candidates } from '../packages/game-config/expansion'
const db = await mongo()
const http = server()
try {
  await connect(db.getUri('fox_load_test'))
  const now = Date.now() - 86400000
  for (let j = 0; j < 16; j++) {
    const userId = randomUUID(),
      id = starter[j % 8],
      salt = randomUUID(),
      hash = scryptSync('Load-Fox-Only', salt, 64).toString('hex')
    await User.create({ email: 'load' + (j + 1) + '@example.test', userId, hash: salt + ':' + hash })
    const p = initial(userId, now)
    p.quest = 10
    p.level = 5
    p.trade = j % 8
    p.name = 'Thử tải ' + j
    p.coins = 100000
    p.recipes[id] = { found: true, made: 1, score: 90 }
    for (const [itemId, n] of Object.entries(c.recipes.find((r) => r.id === id)!.needs))
      put(p, { itemId, qty: n * 70, cost: 55, quality: 78 }, now)
    p.settings = {
      sell: [{ id, price: 300, keep: 0 }],
      autoProductionEnabled: true,
      autoSellEnabled: true,
      produce: [id],
    }
    for (const [role, at] of [
      [1, now],
      [1, now + 900000],
      [0, now],
    ]) {
      const a = candidates(at)[role]
      act(p, c, 'hire', { id: a.id }, at)
      act(
        p,
        c,
        'assign',
        {
          id: a.id,
          recipe: id,
          machine: '',
          priority: 2,
          limit: 50,
          target: 20,
          minQuality: 0,
          minutes: 120,
          offline: true,
        },
        at,
      )
    }
    await Profile.create(p)
  }
  http.listen(4291, '127.0.0.1')
  await once(http, 'listening')
  const k6 = spawn(process.argv[2] || 'k6', ['run', '--no-usage-report', '--quiet', 'tools/load.js'], {
    stdio: 'inherit',
    windowsHide: true,
  })
  const [code] = await once(k6, 'exit')
  if (code !== 0) throw Error('Bài kiểm tra tải chưa đạt')
  const profiles = await Profile.find({}).lean()
  await Promise.all(profiles.map((p) => Tx.find({ userId: p.userId }).sort({ at: -1 }).limit(20).lean()))
  console.log('Profiles', profiles.length, 'Claims', await Tx.countDocuments({ action: 'claim' }))
  const plan = await Tx.collection
    .find({ userId: profiles[0].userId })
    .sort({ at: -1 })
    .limit(20)
    .explain('executionStats')
  console.log(
    'Docs examined',
    plan.executionStats.totalDocsExamined,
    'returned',
    plan.executionStats.nReturned,
  )
} finally {
  http.close()
  await mongoose.disconnect()
  await db.stop()
}
