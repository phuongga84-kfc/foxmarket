import { springAct, springQuery } from './spring'
import mongoose from 'mongoose'
import { type Express } from 'express'
import type { Server } from 'socket.io'
import type { Server as Http } from 'node:http'
import { rateLimit } from 'express-rate-limit'
import { z } from 'zod'
import { randomUUID } from 'node:crypto'
import pino from 'pino'
import { Tx, Profile } from '../db'
import { type Player } from '../../../../packages/shared'
import { check } from '../economy'
import { stores } from './store'
import { Context } from './context'
import { authorize, moderate, social } from './social'
import { economic, trade, finish } from './trade'
import { guild, guildActions } from './guild'
import { participate } from './festival'
import { query } from './query'
const log = pino({ level: 'warn' })
export async function sweep(now: number) {
  const s = stores(),
    rooms = new Set<string>()
  const due = await s.deals
    .find({ state: 'open', end: { $lte: now } })
    .sort({ end: 1 })
    .limit(50)
    .toArray()
  for (const row of due) {
    try {
      const notify = await mongoose.connection.transaction(async (session) => {
        const d = await s.deals.findOne({ id: row.id, state: 'open', end: { $lte: now } }, { session })
        if (!d) return []
        const x = await new Context(session, now, '').init()
        await finish(x, d)
        return x.save('settle', randomUUID(), 'Đóng phiên')
      })
      for (const v of notify) rooms.add(v)
    } catch {
      log.warn({ deal: row.id }, 'Chờ thử lại khi đóng phiên')
    }
  }
  const near = await s.deals
    .find({
      kind: 'contract',
      state: 'open',
      end: { $gt: now, $lte: now + 900000 },
      partner: { $type: 'string' },
      warned: { $ne: true },
    })
    .limit(30)
    .toArray()
  for (const d of near)
    await mongoose.connection.transaction(async (session) => {
      const r = await s.deals.updateOne(
        { id: d.id, state: 'open', warned: { $ne: true } },
        { $set: { warned: true } },
        { session },
      )
      if (r.modifiedCount) {
        const x = new Context(session, now, '')
        const q = await x.get(d.partner!)
        await x.send(q, 'Hợp đồng', 'Sắp hết hạn · ' + d.item?.name)
        await x.save('warning', randomUUID(), 'Nhắc hạn')
        rooms.add(q.userId)
      }
    })
  return [...rooms]
}
export function routes(
  app: Express,
  io: Server,
  http: Http,
  clock: () => number,
  account: (sid: string, now: number) => Promise<{ userId: string } | null>,
  worker: boolean,
) {
  const signal = (rooms: string[]) => {
    const publicRooms = rooms.filter((r) => !z.uuid().safeParse(r).success)
    const personal = rooms.filter((r) => !publicRooms.includes(r))
    if (publicRooms.length) io.to(publicRooms).emit('town')
    if (personal.length) io.to(personal).emit('inbox')
  }
  let running: Promise<void> | undefined
  const tick = () =>
    (running ??= sweep(clock())
      .then(signal)
      .finally(() => {
        running = undefined
      }))
  if (worker) {
    const timer = setInterval(
      () => void tick().catch(() => log.warn('Lỗi xử lý định kỳ')),
      process.env.REDIS_URL ? 30000 : 3000,
    )
    timer.unref()
    http.once('close', () => clearInterval(timer))
    if (process.env.REDIS_URL)
      void (async () => {
        const { Queue, Worker } = await import('bullmq')
        const url = new URL(process.env.REDIS_URL!)
        const connection = {
          host: url.hostname,
          port: Number(url.port) || 6379,
          username: decodeURIComponent(url.username),
          password: decodeURIComponent(url.password),
          db: Number(url.pathname.slice(1)) || 0,
          ...(url.protocol === 'rediss:' ? { tls: {} } : {}),
        }
        const queue = new Queue('foxmarket-v3', { connection }),
          job = new Worker('foxmarket-v3', async () => tick(), { connection, concurrency: 1 })
        const warn = () => log.warn('Hàng đợi tạm ngắt')
        queue.on('error', warn)
        job.on('error', warn)
        http.once('close', () => {
          void job.close()
          void queue.close()
        })
        await queue.upsertJobScheduler(
          'settle',
          { every: 3000 },
          {
            name: 'settle',
            opts: {
              attempts: 3,
              backoff: { type: 'exponential', delay: 1000 },
              removeOnComplete: true,
              removeOnFail: 20,
            },
          },
        )
      })().catch(() => log.warn('Chuyển sang đối soát MongoDB'))
  }
  io.use(async (socket, next) => {
    const sid = socket.handshake.headers.cookie?.match(/(?:^|; *)sid=([a-f0-9]{64})/)?.[1]
    const user = sid && (await account(sid, clock()).catch(() => null))
    if (!user) return next(new Error('Phiên không hợp lệ'))
    socket.data = { uid: user.userId, sid }
    next()
  })
  io.on('connection', (socket) => {
    const { uid, sid } = socket.data
    void socket.join(uid)
    let calls = 0,
      since = clock()
    const timer = setInterval(async () => {
      if (!(await account(sid, clock()).catch(() => null))) socket.disconnect(true)
    }, 60000)
    socket.once('disconnect', () => clearInterval(timer))
    socket.use((_packet, next) => {
      if (clock() - since >= 60000) {
        calls = 0
        since = clock()
      }
      if (++calls > 90) return void socket.disconnect(true)
      next()
    })
    socket.on('watch', async (key, ack) => {
      if (typeof ack !== 'function') return
      try {
        check((await account(sid, clock()))?.userId === uid, 'Phiên hết hạn.')
        const p = await Profile.findOne({ userId: uid }).lean<Player>()
        check(p?.level, 'Chưa mở cửa hàng.')
        const room = await authorize(p, z.string().max(75).parse(key))
        for (const old of socket.rooms) if (old !== socket.id && old !== uid) await socket.leave(old)
        await socket.join(room)
        ack(true)
      } catch {
        ack(false)
      }
    })
  })
  app.get('/api/season', async (_req, res) => {
    const { userId, admin } = res.locals.user
    res.json(await springQuery(userId, admin, clock()))
  })
  app.get('/api/town', async (req, res) => {
    const { userId, admin } = res.locals.user
    if (req.query.tab === 'badge')
      return void res.json({
        pending: await stores().notes.countDocuments({ user: userId, read: false }),
      })
    if (['auction', 'gift', 'listing', 'contract', 'home'].includes(String(req.query.tab))) await tick()
    res.json(await query(userId, admin, req.query, clock()))
  })
  app.post(
    '/api/town/:action',
    rateLimit({
      limit: 75,
      windowMs: 60000,
      message: { error: 'Thao tác quá nhanh, hãy chờ một phút.' },
      keyGenerator: (_req, res) => res.locals.user.userId,
    }),
    async (req, res) => {
      const { userId, admin } = res.locals.user
      const action = z
          .string()
          .regex(/^[a-z]{2,12}$/)
          .parse(req.params.action),
        key = z.uuid().parse(req.get('Idempotency-Key'))
      const result = await mongoose.connection.transaction(async (session) => {
        const old = await Tx.findOne({ userId, key }).session(session).lean()
        if (old) {
          check(old.action === 'town/' + action, 'Mã giao dịch đã dùng.')
          return { rooms: [], message: old.message }
        }
        const x = await new Context(session, clock(), userId, admin).init()
        const p = await x.get(userId)
        const eventNo =
          x.rules.eventStart +
          Math.floor((x.now - x.rules.eventStart) / x.rules.duration) * x.rules.duration
        if (p.town!.lastEvent !== eventNo && x.rules.enabled && x.now >= x.rules.eventStart) {
          p.town!.lastEvent = eventNo
          await x.send(p, 'Sự kiện', 'Hội xuân đang mở · xem mục tiêu chung.')
        }
        const message =
          action === 'spring'
            ? await springAct(x, p, req.body)
            : action === 'moderate'
              ? await moderate(x, req.body)
              : action === 'event'
                ? await participate(x, p, req.body)
                : economic.includes(action)
                  ? await trade(x, p, action, req.body)
                  : guildActions.includes(action)
                    ? await guild(x, p, action, req.body)
                    : await social(x, p, action, req.body)
        return { message, rooms: await x.save(action, key, message) }
      })
      signal(result.rooms)
      res.json({ message: result.message })
    },
  )
}
