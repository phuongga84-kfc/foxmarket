import { once } from 'node:events'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { io } from 'socket.io-client'
import mongoose from 'mongoose'
import { Redis } from 'ioredis'
import { mongo } from './mongo'
import { server } from '../apps/api/src/server'
import { connect, Profile } from '../apps/api/src/db'
import { fixture } from './community-fixture'
import { stores, hour } from '../apps/api/src/town/store'
import { starter } from '../packages/shared'
import { expanded } from '../packages/game-config/expansion'
import { put } from '../apps/api/src/economy'
if (process.env.NODE_ENV === 'production') throw Error('Test cục bộ duy nhất')
delete process.env.REDIS_URL
const redis = process.argv.includes('--queue') ? new Redis('redis://127.0.0.1:16934/9') : undefined
if (redis) process.env.REDIS_URL = 'redis://127.0.0.1:16934/9'
const db = await mongo()
await connect(db.getUri('fox_test_bench'))
let time = process.argv.includes('--spring') ? Date.parse('2027-02-06T00:00:00+07:00') : Date.now()
const http = server(() => time, true)
const url = 'http://127.0.0.1:4293'
http.listen(4293, '127.0.0.1', 1024)
await once(http, 'listening')
try {
  const all = await fixture(time, 425)
  let offset = 0,
    list = all
  const post = async (i: number, a: string, b: object) => {
    const r = await fetch(url + '/api/town/' + a, {
      method: 'POST',
      body: JSON.stringify(b),
      headers: {
        Cookie: list[i].cookie,
        'Content-Type': 'application/json',
        'X-Fox': '1',
        'Idempotency-Key': randomUUID(),
      },
    })
    const obj = await r.json()
    if (!r.ok) throw Error(a + ' ' + r.status + ' ' + obj.error)
  }
  const status = async () => mongoose.connection.db!.admin().command({ serverStatus: 1 })
  for (const n of [25, 50, 100, 250]) {
    list = all.slice(offset, offset + n)
    offset += n
    const users = list,
      groups = n / 5
    time += 1000
    for (let j = 0; j < groups; j += 5)
      await Promise.all(
        users.slice(j, Math.min(j + 5, groups)).map(async (v, k) => {
          const i = j + k
          await post(i, 'listing', { lot: v.p.inventory[0].lot, qty: 1, price: 80, minutes: 60 })
          await post(i, 'auction', {
            lot: v.p.inventory[1].lot,
            qty: 1,
            price: 200,
            step: 10,
            minutes: 15,
          })
        }),
      )
    const s = stores()
    const listings = await s.deals.find({ at: time, kind: 'listing' }).toArray(),
      auctions = await s.deals.find({ at: time, kind: 'auction' }).toArray()
    for (const { p } of users.slice(4 * groups)) {
      const key = starter[p.trade],
        now = time - 5 * hour
      p.lastSeenAt = p.lastProcessedAt = now
      p.ops.onlineUntil = now
      if (p.town) p.town.anchor = now
      p.settings = {
        autoSellEnabled: true,
        autoProductionEnabled: true,
        produce: [key],
        sell: [{ id: key, keep: 0, price: 240 }],
      }
      p.inventory = p.inventory.slice(0, 3)
      for (const [itemId, count] of Object.entries(expanded.recipes.find((r) => r.id === key)!.needs))
        put(p, { itemId, cost: 50, quality: 80, qty: count * 15 }, now)
      await Profile.replaceOne({ userId: p.userId }, p)
    }
    const cpu = process.cpuUsage(),
      m0 = await status(),
      start = performance.now()
    let signals = 0,
      peak = 0
    const interval = setInterval(() => (peak = Math.max(peak, process.memoryUsage().rss)), 100)
    const clients = users.map((v) =>
      io(url, {
        forceNew: true,
        autoConnect: false,
        transports: ['websocket'],
        extraHeaders: { Cookie: v.cookie },
        timeout: 60000,
        reconnection: false,
      }).on('town', () => signals++),
    )
    try {
      for (let batch = 0; batch < clients.length; batch += 25)
        await Promise.all(
          clients.slice(batch, batch + 25).map(
            (c) =>
              new Promise<void>((ok, fail) => {
                c.on('connect_error', fail)
                c.on('connect', () => {
                  c.timeout(60000)
                    .emitWithAck('watch', 'listing')
                    .then((v) => (v ? ok() : fail(Error('watch'))), fail)
                })
                c.connect()
              }),
          ),
        )
      const connected = Math.round(performance.now() - start)
      const result = await Promise.allSettled(
        users.map(async (v, i) => {
          const t = performance.now(),
            k = i % groups
          if (n === 250) await new Promise((r) => setTimeout(r, Math.floor(i / 25) * 100))
          if (process.argv.includes('--spring') && i < 4 * groups)
            await post(i, 'spring', { op: 'event', id: i % 2 ? 'eve' : 'first' })
          switch (Math.floor(i / groups)) {
            case 0:
              await post(i, 'chat', { room: 'global', text: 'Chào hội ' + n + ' 🌸' })
              break
            case 1:
              await post(i, 'buy', { id: listings[k].id, qty: 1 })
              break
            case 2:
              await post(i, 'bid', { id: auctions[k].id, price: 210 })
              break
            default: {
              const r = await fetch(url + (i < 4 * groups ? '/api/town?tab=listing' : '/api/state'), {
                headers: { Cookie: v.cookie },
              })
              const obj = await r.json()
              if (!r.ok || (i >= 4 * groups && obj.player?.report?.credited !== 4 * hour))
                throw Error('GET ' + r.status + ' ' + obj.error)
            }
          }
          return Math.round(performance.now() - t)
        }),
      )
      const ms = result.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : [])).sort((a, b) => a - b)
      const m = await status(),
        used = process.cpuUsage(cpu),
        elapsed = performance.now() - start
      const redisInfo = await redis?.info('memory')
      const failed = result.find((r) => r.status === 'rejected')
      console.log(
        JSON.stringify({
          n,
          connected,
          requests: ms.length,
          failed: result.length - ms.length,
          error: failed?.reason.cause?.code || failed?.reason.message,
          p50: ms[Math.floor(ms.length * 0.5)],
          p95: ms[Math.floor(ms.length * 0.95)],
          max: ms.at(-1),
          signals,
          ms: Math.round(elapsed),
          cpuMs: Math.round((used.user + used.system) / 1000),
          rssMiB: Math.round(peak / 1048576),
          mongoMiB: m.mem.resident,
          queries: m.opcounters.query - m0.opcounters.query,
          redis: redisInfo?.match(/used_memory_human:(.*)/)?.[1],
        }),
      )
    } finally {
      clearInterval(interval)
      clients.forEach((c) => c.disconnect())
    }
  }
  const plan = await stores()
    .deals.find({ state: 'open', end: { $lte: time + hour } })
    .sort({ end: 1 })
    .limit(50)
    .explain('executionStats')
  console.log(
    'Mongo examined/returned',
    plan.executionStats.totalDocsExamined,
    plan.executionStats.nReturned,
  )
  if (process.argv[2] && !process.argv[2].startsWith('--')) {
    const k = spawn(
      process.argv[2],
      ['run', '--quiet', '--no-usage-report', 'tools/community-read.js'],
      { windowsHide: true, stdio: 'inherit', env: { ...process.env, TEST_SESSION: list[0].sid } },
    )
    const [exit] = await once(k, 'exit')
    if (exit !== 0) throw Error('k6 failed')
  }
  if (redis) {
    time += 1200000
    for (
      let wait = 0;
      wait < 60 && (await stores().deals.countDocuments({ state: 'open', end: { $lte: time } }));
      wait++
    )
      await new Promise((r) => setTimeout(r, 1500))
    console.log(
      'Redis jobs',
      await redis.get('bull:foxmarket-v3:id'),
      'remaining',
      await stores().deals.countDocuments({ state: 'open', end: { $lte: time } }),
    )
  }
} finally {
  http.close()
  await once(http, 'close')
  await redis?.quit()
  await mongoose.disconnect()
  await db.stop()
}
