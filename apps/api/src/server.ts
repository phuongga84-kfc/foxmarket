import { routes } from './town/routes'
import { prepare } from './town/context'
import { badge } from './town/store'
import express, { type ErrorRequestHandler } from 'express'
import cookieParser from 'cookie-parser'
import { rateLimit, ipKeyGenerator } from 'express-rate-limit'
import helmet from 'helmet'
import mongoose from 'mongoose'
import { randomUUID, randomBytes, createHash, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { createServer } from 'node:http'
import { Server } from 'socket.io'
import { z } from 'zod'
import { User, Session, Profile, Tx, Audit, Config, Discovery, Revision, catalog } from './db'
import { check, Fault, initial, makeOrders } from './economy'
import { activate } from './simulation'
import { act, view } from './game'
import { type Player } from '../../../packages/shared'
const derive = promisify(scrypt)
const hash = (s: string) => createHash('sha256').update(s).digest('hex')
const credentials = z.strictObject({
  email: z.email().max(150).toLowerCase(),
  password: z.string().min(8).max(128),
})
const change = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('item'),
    id: z.string(),
    price: z.int().min(1).max(100000),
    active: z.boolean(),
  }),
  z.strictObject({
    kind: z.literal('recipe'),
    id: z.string(),
    seconds: z.int().min(10).max(120),
    pass: z.int().min(1).max(100),
    active: z.boolean(),
  }),
  z.strictObject({ kind: z.literal('reward'), reward: z.int().min(0).max(100000) }),
])
const ttl = 7 * 86400000
async function account(sid: string, now: number) {
  if (!sid) return null
  const s = await Session.findOne({ key: hash(sid), expires: { $gt: new Date(now) } }).lean()
  return s ? User.findOne({ userId: s.userId }).select('-hash').lean() : null
}
export function server(clock = () => Date.now(), worker = false) {
  const app = express(),
    http = createServer(app),
    io = new Server(http, { serveClient: false, maxHttpBufferSize: 4096 })
  http.keepAliveTimeout = 30000
  if (process.env.TRUST_LOCAL_PROXY === '1') app.set('trust proxy', 'loopback')
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          // WebKit upgrades loopback HTTP subresources to HTTPS under Helmet's default directive.
          'upgrade-insecure-requests': process.env.NODE_ENV === 'production' ? [] : null,
          'img-src': ["'self'", 'data:', 'blob:'],
          'media-src': ["'self'", 'blob:'],
          'connect-src': ["'self'", 'ws:', 'wss:'],
        },
      },
    }),
    cookieParser(),
    express.json({ limit: '12kb' }),
  )
  app.use(
    '/api',
    rateLimit({ windowMs: 60000, limit: 3000, message: { error: 'Quá nhiều yêu cầu.' } }),
    rateLimit({
      windowMs: 60000,
      limit: 300,
      message: { error: 'Quá nhiều yêu cầu.' },
      keyGenerator: (req) =>
        req.cookies.sid ? hash(req.cookies.sid) : ipKeyGenerator(req.ip || '127.0.0.1'),
    }),
    (_req, res, next) => {
      res.set('Cache-Control', 'no-store')
      next()
    },
  )
  app.get('/api/health', (_, res) => {
    res.json({ ready: mongoose.connection.readyState === 1 })
  })
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'private, no-store')
    if (req.method !== 'GET' && (!req.is('application/json') || req.get('X-Fox') !== '1'))
      return void res.status(403).json({ error: 'Yêu cầu không hợp lệ.' })
    next()
  })
  app.post(
    '/api/auth/:mode',
    rateLimit({ windowMs: 60000, limit: 35, message: { error: 'Thử lại sau một phút.' } }),
    async (req, res) => {
      const now = clock(),
        mode = req.params.mode
      if (mode === 'logout') {
        if (req.cookies.sid) {
          await Session.deleteOne({ key: hash(req.cookies.sid) })
          for (const sock of io.sockets.sockets.values())
            if (sock.data.sid === req.cookies.sid) sock.disconnect(true)
        }
        res.clearCookie('sid', { path: '/' }).json({ ok: true })
        return
      }
      const { email, password } = credentials.parse(req.body)
      let userId = ''
      if (mode === 'register') {
        const salt = randomBytes(16).toString('hex')
        const encoded = ((await derive(password, salt, 64)) as Buffer).toString('hex')
        userId = randomUUID()
        await mongoose.connection.transaction(async (session) => {
          await new User({ userId, email, hash: salt + ':' + encoded, createdAt: new Date(now) }).save({
            session,
          })
          await new Profile(initial(userId, now)).save({ session })
        })
      } else {
        check(mode === 'login', 'Không có chức năng này.', 404)
        const user = await User.findOne({ email }).lean()
        const [salt, h] = user?.hash.split(':') || ['missing', '00'.repeat(64)]
        const encoded = (await derive(password, salt, 64)) as Buffer
        check(
          timingSafeEqual(encoded, Buffer.from(h, 'hex')) && user,
          'Email hoặc mật khẩu chưa đúng.',
          401,
        )
        userId = user.userId
      }
      const sid = randomBytes(32).toString('hex')
      await Session.create({ userId, key: hash(sid), expires: new Date(now + ttl) })
      res
        .cookie('sid', sid, {
          maxAge: ttl,
          httpOnly: true,
          sameSite: 'lax',
          secure: process.env.NODE_ENV === 'production',
          path: '/',
        })
        .json({ ok: true })
    },
  )
  app.use('/api', async (req, res, next) => {
    const user = await account(req.cookies.sid, clock())
    if (!user && !req.cookies.sid && req.method === 'GET' && req.path === '/state')
      return void res.json(null)
    check(user, 'Vui lòng đăng nhập.', 401)
    res.locals.user = user
    next()
  })
  routes(app, io, http, clock, account, worker)
  app.all(['/api/state', '/api/game/:action'], async (req, res) => {
    const { userId, admin } = res.locals.user
    const action = req.params.action as string | undefined
    check(req.method === (action ? 'POST' : 'GET'), 'Phương thức không hợp lệ.', 405)
    const key = action ? z.uuid().parse(req.get('Idempotency-Key')) : undefined
    const data = await mongoose.connection.transaction(async (session) => {
      const p = await Profile.findOne({ userId }).session(session).lean<Player>().orFail()
      const { now, c, before, save } = await prepare(p, session, clock(), true)
      let message = ''
      if (action) {
        const prior = await Tx.findOne({ userId, key }).session(session).lean()
        if (prior) {
          check(prior.action === action, 'Mã giao dịch đã được dùng.')
          message = prior.message || ''
        } else {
          const recipeId = p.game?.recipeId
          message = act(p, c, action, req.body, now)
          if (
            !p.report &&
            ((action === 'order' && req.body.decision === 'accept') ||
              [
                'start',
                'buy',
                'produce',
                'research',
                'collect',
                'deliver',
                'reward',
                'upgrade',
                'assign',
                'skill',
                'mission',
                'hire',
                'train',
                'equip',
                'variant',
                'repair',
                'mentor',
                'preserve',
                'hint',
                'recycle',
                'discard',
                'aid',
                'hold',
                'pause',
              ].includes(action))
          )
            activate(p, now)
          if (action === 'settings' && !p.offlineSessionId && !p.report) activate(p, now)
          const found =
            action === 'variant'
              ? p.ops.variants.at(-1)?.id
              : action === 'move' && p.result?.win && !p.result.practice && !p.game
                ? recipeId
                : undefined
          if (found) {
            const first = await Discovery.updateOne(
              { recipe: found },
              { $setOnInsert: { userId, at: new Date(now) } },
              { upsert: true, session },
            )
            if (first.upsertedCount) badge(p, 'Người tiên phong')
          }
          makeOrders(p, c, now)
          await new Tx({
            userId,
            key,
            at: new Date(now),
            action,
            message,
            delta: p.coins - before,
            balance: p.coins,
            details: action === 'move' ? { score: p.result?.score } : req.body,
            recipeId: action === 'research' ? p.game?.recipeId : recipeId || req.body.id,
          }).save({ session })
        }
      }
      if (!p.offlineSessionId && p.town) p.town.anchor = now
      await save(action === 'buy' ? req.body : undefined)
      return view(p, c, now, admin, message)
    })
    if (action) {
      io.to(userId).emit('changed', data.player.rev)
      if (['deliver', 'buy', 'collect'].includes(action)) io.to('shop:' + userId).emit('town')
    }
    res.json(data)
  })
  app.use('/api/admin', (_, res, next) => {
    check(res.locals.user.admin, 'Khu vực quản trị.', 403)
    next()
  })
  app.get('/api/admin', async (req, res) => {
    const filter = req.query.userId ? { userId: z.uuid().parse(req.query.userId) } : {}
    const users = await User.find(filter).select('-hash').sort({ createdAt: -1 }).limit(100).lean()
    const players = await Profile.find({ userId: { $in: users.map((x) => x.userId) } })
      .select('userId name coins xp trade level quest stats')
      .lean()
    const log = await Tx.find(filter).sort({ at: -1 }).limit(100).lean()
    const changes = await Audit.find().sort({ at: -1 }).limit(30).lean()
    res.json({ users, players, log, changes, content: await catalog() })
  })
  app.post('/api/admin', async (req, res) => {
    const data = change.parse(req.body)
    await mongoose.connection.transaction(async (session) => {
      const c = await catalog(session)
      await new Revision({ at: clock(), content: structuredClone(c) }).save({ session })
      const target =
        data.kind === 'item'
          ? c.items.find((i) => i.id === data.id)
          : data.kind === 'recipe'
            ? c.recipes.find((i) => i.id === data.id)
            : c.balance
      check(target, 'Không tìm thấy cấu hình.')
      const before = structuredClone(target)
      const { kind: _kind, ...patch } = data
      Object.assign(target, patch)
      await Config.updateOne(
        { key: 'phase2' },
        { $set: { content: c }, $inc: { version: 1 } },
        { session },
      )
      await new Audit({
        userId: res.locals.user.userId,
        at: new Date(clock()),
        before,
        after: target,
      }).save({ session })
    })
    res.json({ ok: true })
  })
  app.use('/api', (_, res) => {
    res.status(404).json({ error: 'Không tìm thấy API.' })
  })
  app.use(express.static('dist/web'))
  const errors: ErrorRequestHandler = (e, _req, res, _next) => {
    if (e instanceof Fault) return void res.status(e.status).json({ error: e.message })
    if (e instanceof z.ZodError || e.status === 400 || e.message === 'UNKNOWN_ACTION')
      return void res.status(400).json({ error: 'Kiểm tra lại thông tin đã nhập.' })
    if (e.code === 11000) return void res.status(409).json({ error: 'Email hoặc giao dịch đã tồn tại.' })
    console.error(e.name, e.code)
    res.status(500).json({ error: 'Chưa thể xử lý. Vui lòng thử lại.' })
  }
  app.use(errors)
  return http
}
