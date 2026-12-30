import { current, windowsFor } from '../springData'
import { randomUUID } from 'node:crypto'
import type { ClientSession } from 'mongoose'
import { Profile, Tx, Volume, Revision, catalog } from '../db'
import { arrive, check, makeOrders } from '../economy'
import { activate, changes } from '../simulation'
import { includeVariant, cycle, volumes } from '../world'
import { reserved, type Player } from '../../../../packages/shared'
import { town, stores, note } from './store'
import type { Rules } from '../../../../packages/shared/community'

function score(p: Player) {
  const r = Object.values(p.recipes)
  return [
    p.coins,
    p.stats.revenue - p.stats.cost - p.stats.expenses,
    r.reduce((v, k) => v + k.made, 0),
    p.xp,
    r.filter((k) => k.score !== undefined).length,
    p.ops.variants.length,
    p.town?.likes || 0,
    p.ops.reputation,
    p.stats.sold,
    0,
    0,
  ]
}
export async function prepare(
  p: Player,
  session: ClientSession,
  time: number,
  local: boolean,
  spring?: import('../../../../packages/shared/season').Season[],
) {
  const staff = p.ops.staff.map((e) => e.status),
    userId = p.userId,
    was = score(p),
    online = p.ops.onlineUntil
  if (!p.town)
    await stores().backup.updateOne(
      { user: userId },
      { $setOnInsert: { user: userId, rev: p.rev, snapshot: p } },
      { session, upsert: true },
    )
  const t = town(p)
  const now = Math.max(time, p.lastProcessedAt),
    c = await catalog(session)
  for (const v of p.ops.variants) includeVariant(c, v)
  for (const i of t.imports) if (!c.items.some((x) => x.id === i.id)) c.items.push(i)
  const max = Math.floor(now / cycle),
    min = Math.floor(Math.max(p.lastProcessedAt, now - 14400000) / cycle)
  const windows = await Volume.find({
    $or: [
      { window: { $gte: max - 12, $lt: max } },
      {
        window: {
          $gte: Math.floor(p.lastProcessedAt / cycle) - 3,
          $lte: Math.floor(p.lastProcessedAt / cycle) + 48,
        },
      },
    ],
  })
    .lean()
    .session(session)
  const flow = new Map<number, Record<string, number>>()
  for (const row of windows) {
    const values = flow.get(row.window!) || {}
    for (const [id, n] of Object.entries(row.totals as Record<string, number>))
      values[id] = (values[id] || 0) + n
    flow.set(row.window!, values)
  }
  volumes.set(c, flow)
  if (p.level && (min !== max || now > p.lastProcessedAt)) {
    const revisions = await Revision.find({
      at: { $gt: p.lastProcessedAt, $lte: Math.min(now, p.lastProcessedAt + 14400000) },
    })
      .session(session)
      .sort({ at: 1 })
      .lean()
    changes.set(
      c,
      revisions.map((x) => {
        for (const v of p.ops.variants) includeVariant(x.content, v)
        volumes.set(x.content, flow)
        return { at: x.at!, before: x.content }
      }),
    )
  }
  const oldSold = new Map(p.ops.days.map((x) => [x.day, { ...x.sold }]))
  const opening = p.coins,
    previous = p.report?.id
  const result = arrive(p, c, now),
    before = p.coins
  if (p.game && now >= p.game.expires) delete p.game
  if (p.level && local && !p.offlineSessionId && Object.keys(p.recipes).length) {
    const season = current(
      spring ?? (await stores().seasons.findOne({ key: 'spring' }, { session }))?.calendar,
      now,
    )
    makeOrders(
      p,
      c,
      now,
      windowsFor(season, now).some((e) => e.id === 'market' && e.live),
    )
  } else makeOrders(p, c, now)
  if (result && (p.coins !== opening || result.xp || result.worked?.length || p.report?.id !== previous))
    await new Tx({
      userId,
      key: randomUUID(),
      action: p.offlineSessionId ? 'offline' : 'online',
      at: new Date(now),
      balance: p.coins,
      delta: p.coins - opening,
      details: { ...result, left: undefined, receipt: p.report?.id },
    }).save({ session })

  if (!local) p.ops.onlineUntil = online
  if (local && !p.offlineSessionId) t.anchor = now
  if (p.report && previous !== p.report.id)
    await note(session, p, now, 'Ngoại tuyến', 'Có báo cáo ngoại tuyến mới.')
  for (const [i, e] of p.ops.staff.entries())
    if (e.status !== staff[i] && /lương|nguyên liệu|Hết ca|ngân sách|Hoàn thành/.test(e.status))
      await note(session, p, now, 'Nhân viên', e.name + ' · ' + e.status)
  if (Object.values(result?.made || {}).some(Boolean) && result?.worked?.length)
    await note(
      session,
      p,
      now,
      'Nhân viên',
      'Đã làm xong ' + Object.values(result.made).reduce((s, v) => s + v, 0) + ' món.',
    )
  return {
    p,
    c,
    now,
    before,
    async save(buy?: { id: string; qty: number }, transfer = false) {
      check(Number.isSafeInteger(t.hold) && t.hold >= 0, 'Sai số hàng giữ chỗ.')
      const delta = score(p).map((v, i) => (i === 0 && transfer ? before - was[0] : v - was[i]))
      if (delta.some(Boolean))
        await stores().history.insertOne(
          { user: userId, score: delta, at: now, trade: p.trade, guild: t.guild },
          { session },
        )
      for (const b of p.inventory)
        if (b.producer === p.userId) t.best[b.itemId] = Math.max(b.quality, t.best[b.itemId] || 0)
      check(
        Number.isSafeInteger(p.coins) &&
          p.coins >= 0 &&
          p.inventory.every((x) => Number.isInteger(x.qty) && x.qty > 0) &&
          (!p.level || reserved(p) <= c.balance.levels[p.level - 1].capacity),
        'Giao dịch vượt giới hạn.',
      )
      const inc: Record<string, number> = {}
      if (buy && p.coins < before) inc['totals.' + buy.id] = buy.qty
      for (const d of p.ops.days)
        for (const [id, n] of Object.entries(d.sold)) {
          const delta = n - (oldSold.get(d.day)?.[id] || 0)
          if (delta) inc['totals.' + id] = (inc['totals.' + id] || 0) + delta
        }
      if (Object.keys(inc).length)
        await Volume.updateOne({ window: max, userId }, { $inc: inc }, { upsert: true, session })
      p.rev++
      await Profile.replaceOne({ userId }, p, { session, runValidators: true })
    },
  }
}
export type Actor = Awaited<ReturnType<typeof prepare>>
export class Context {
  actors = new Map<string, Actor>()
  rooms = new Set<string>()
  s = stores()
  seasons?: import('../../../../packages/shared/season').Season[]
  rules!: Rules
  constructor(
    public session: ClientSession,
    public now: number,
    public uid: string,
    public admin = false,
  ) {}
  async init() {
    this.rules = (await this.s.rules.findOne({ key: 'main' }, { session: this.session }))!.value
    return this
  }
  async get(userId: string) {
    const cached = this.actors.get(userId)
    if (cached) return cached.p
    const p = await Profile.findOne({ userId }).session(this.session).lean<Player>()
    check(p?.level, 'Hãy mở cửa hàng trước.')
    const self = userId === this.uid
    if (self && Object.keys(p.recipes).length)
      this.seasons = (await this.s.seasons.findOne({ key: 'spring' }, { session: this.session }))
        ?.calendar
    const a = await prepare(p, this.session, this.now, self, this.seasons)
    if (self) {
      check(!p.report, 'Nhận báo cáo ngoại tuyến trước khi tiếp tục.')
      activate(p, a.now)
      town(p).anchor = a.now
    }
    this.actors.set(userId, a)
    return p
  }
  content(p: Player) {
    return this.actors.get(p.userId)!.c
  }
  send(p: Player, category: string, msg: string) {
    return note(this.session, p, this.now, category, msg)
  }
  async save(action: string, key: string, message: string) {
    for (const [userId, a] of this.actors) {
      await a.save(undefined, true)
      const local = userId === this.uid
      if (local || a.before !== a.p.coins || action !== 'chat')
        await new Tx({
          userId,
          key: local ? key : randomUUID(),
          action: 'town/' + action,
          at: new Date(a.now),
          balance: a.p.coins,
          delta: a.p.coins - a.before,
          message: local ? message : 'Đối ứng',
          details: { ref: key },
        }).save({ session: this.session })
    }
    return [...this.actors.keys(), ...this.rooms]
  }
}
