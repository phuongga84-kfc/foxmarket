import { z } from 'zod'
import type { Player } from '../../../../packages/shared'
import { eventNames, type CommunityPage, type Deal } from '../../../../packages/shared/community'
import { Profile } from '../db'
import { check } from '../economy'
import { awayNow, blocked, cutoff, defaults, id, itemId, permitted, stores, town } from './store'
import { authorize, roomFor } from './social'
import { festival } from './festival'
import { knowledge, metrics, ranking } from './insights'
const number = (min: number, max: number) => z.coerce.number().int().min(min).max(max)
const schema = z.strictObject({
  tab: z.enum([
    'home',
    'listing',
    'auction',
    'contract',
    'gift',
    'people',
    'shop',
    'guilds',
    'events',
    'chat',
    'notes',
    'pedia',
    'rank',
    'admin',
    'history',
    'brand',
  ]),
  target: id.optional(),
  item: itemId.optional(),
  q: z.string().max(40).default(''),
  trade: number(-1, 7).default(-1),
  grade: number(0, 100).default(0),
  min: number(0, 100000).default(0),
  max: number(0, 100000).default(100000),
  sort: z.enum(['new', 'low', 'high', 'end']).default('new'),
  mode: z.enum(['all', 'mine', 'fav', 'friends', 'requests', 'members', 'invites']).default('all'),
  room: z.string().max(65).default('global'),
  board: number(0, 10).default(0),
  period: number(0, 3).default(0),
  after: z
    .string()
    .max(640)
    .regex(/^[\w-]+$/)
    .optional(),
  category: z.string().max(32).default(''),
})
const limit = 16
export async function query(uid: string, admin: boolean, params: unknown, now: number) {
  const f = schema.parse(params),
    { tab, target, mode } = f,
    s = stores(),
    p = await Profile.findOne({ userId: uid }).lean<Player>()
  check(p?.level, 'Mở cửa hàng trước.')
  const me = town(p),
    rules = (await s.rules.findOne({ key: 'main' }))?.value || defaults
  const pending = await s.notes.countDocuments({ user: uid, read: false })
  const out: CommunityPage = {
    now,
    me,
    rules,
    pending,
    cards: [],
    guilds: [],
    deals: [],
    messages: [],
    notes: [],
    history: [],
    bids: [],
    pedia: [],
    events: [],
    leaders: [],
    metrics: {},
    manage: [],
    reports: [],
    flags: [],
    audits: [],
    trend: [],
  }
  // Derive both sort keys from the allowed tab. Never use client input as a Mongo field.
  const sortedDeal = ['listing', 'shop', 'auction', 'contract', 'gift'].includes(tab)
  const field =
    tab === 'people'
      ? 'name'
      : tab === 'guilds'
        ? 'level'
        : sortedDeal && f.sort === 'end'
          ? 'end'
          : sortedDeal && ['low', 'high'].includes(f.sort)
            ? 'price'
            : 'at'
  const key = tab === 'people' ? 'userId' : 'id'
  const asc = field === 'name' || field === 'end' || (field === 'price' && f.sort === 'low')
  function after() {
    if (!f.after) return {}
    let raw: unknown
    try {
      raw = JSON.parse(Buffer.from(f.after, 'base64url').toString('utf8'))
    } catch {
      check(false, 'Trang không hợp lệ.', 400)
    }
    const [value, last] = z
      .tuple([field === 'name' ? z.string().max(100) : z.int(), z.string().min(1).max(100)])
      .parse(raw)
    return {
      $and: [
        {
          $or: [{ [field]: { [asc ? '$gt' : '$lt']: value } }, { [field]: value, [key]: { $gt: last } }],
        },
      ],
    }
  }
  function page<T extends object>(rows: T[]) {
    if (rows.length > limit) {
      const last = rows[limit - 1]
      out.next = Buffer.from(
        JSON.stringify([Reflect.get(last, field), Reflect.get(last, key)]),
      ).toString('base64url')
    }
    return rows.slice(0, limit)
  }
  const match = { $regex: f.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' }
  if (tab === 'admin') {
    check(admin, 'Chỉ quản trị viên.', 403)
    await metrics(out, f.q)
  }
  if (tab === 'shop') await authorize(p, 'shop:' + target)
  if (['people', 'shop', 'guilds'].includes(tab)) {
    const g = tab === 'guilds' && me.guild ? await s.guilds.findOne({ id: me.guild }) : null
    if (tab === 'guilds') {
      const guilds = g
        ? [g]
        : page(
            await s.guilds
              .find({
                ...after(),
                title: match,
                ...(mode === 'invites' ? { id: { $in: me.invites } } : {}),
              })
              .sort({ level: -1, id: 1 })

              .limit(limit + 1)
              .toArray(),
          )
      out.guilds = guilds.map((v) => (g ? v : { ...v, stock: [], fund: 0, limits: {}, log: [] }))
    }
    const ids = g
      ? Object.keys(g.members)
      : target
        ? [target]
        : mode === 'friends'
          ? me.friends
          : mode === 'requests'
            ? me.requests
            : undefined
    if (tab !== 'guilds' || g) {
      const rows = await Profile.find({
        ...(tab === 'people' ? after() : {}),
        level: { $gt: 0 },
        ...(ids ? { userId: { $in: ids } } : { userId: { $ne: uid } }),
        $or: [{ name: match }, { 'town.brand.title': match }],
      })
        .sort({ name: 1, userId: 1 })

        .select(
          'userId name level avatar trade town album.style ops.onlineUntil ops.reputation ops.staff.role ops.staff.task.paused offlineSessionId lastSeenAt',
        )
        .limit(g ? 50 : limit + 1)
        .lean<Player[]>()
      for (const q of g ? rows : page(rows)) {
        const t = town(q),
          locked =
            blocked(p, q) || (t.privacy.private && !me.friends.includes(q.userId) && uid !== q.userId)
        out.cards.push({
          id: q.userId,
          name: q.name,
          style: !locked && t.privacy.visits ? q.album?.style : undefined,
          level: locked ? 0 : q.level,
          trade: locked ? -1 : q.trade,
          avatar: q.avatar,
          online: !locked && !t.privacy.hidden && !awayNow(q, now),
          rep: locked ? 0 : q.ops.reputation,
          brand: locked ? town({ ...q, town: undefined }).brand : t.brand,
          badges: locked ? [] : t.badges,
          likes: locked ? 0 : t.likes,
          stars: locked ? 0 : t.stars,
          reviews: locked ? 0 : t.reviews,
          workers:
            locked || !t.privacy.visits
              ? []
              : q.ops.staff.filter((e) => e.task && !e.task.paused).map((e) => e.role),
          visits: !locked && t.privacy.visits,
          locked,
          shared: locked ? [] : t.shared,
        })
      }
    }
  }
  if (['listing', 'shop', 'auction', 'contract', 'gift'].includes(tab)) {
    const kind = (tab === 'shop' ? 'listing' : tab) as Deal['kind']
    const sort: Record<string, 1 | -1> =
      f.sort === 'end'
        ? { end: 1 }
        : f.sort === 'new'
          ? { at: -1 }
          : { price: f.sort === 'low' ? 1 : -1 }
    const deals = await s.deals
      .find({
        ...after(),
        kind,
        state: 'open',
        end: { $gt: now },
        ...(mode === 'mine' ? { owner: uid } : tab === 'shop' ? { owner: target } : {}),
        ...(mode === 'fav' ? { id: { $in: kind === 'auction' ? me.following : me.favorites } } : {}),
        ...(kind === 'gift'
          ? { $or: [{ buyer: uid }, { owner: uid }] }
          : {
              'item.name': match,
              price: { $gte: f.min, $lte: f.max },
              [kind === 'contract' ? 'min' : 'lot.quality']: { $gte: f.grade },
            }),
        ...(kind === 'contract'
          ? {
              $or: [
                { owner: uid },
                { partner: uid },
                { buyer: uid },
                {
                  buyer: { $not: { $type: 'string' as const } },
                  group: { $not: { $type: 'string' as const } },
                },
                ...(me.guild ? [{ group: me.guild }] : []),
              ],
            }
          : {}),
        ...(f.trade >= 0 ? { 'item.trade': f.trade } : {}),
        ...(f.item ? { 'item.id': f.item } : {}),
      })
      .sort({ ...sort, id: 1 })

      .limit(limit + 1)
      .toArray()
    const owners = await Profile.find({ userId: { $in: deals.map((d) => d.owner) } })
      .select(
        'userId town lastSeenAt offlineSessionId ops.onlineUntil ops.offlineCutoffAt ops.reputation',
      )
      .lean<Player[]>()
    for (const d of page(deals)) {
      const owner = owners.find((o) => o.userId === d.owner)
      if (!owner || (blocked(p, owner) && d.owner !== uid)) continue
      d.paused =
        rules.paused ||
        town(owner).frozen ||
        (kind === 'listing' ? !permitted(owner, now) : kind !== 'gift' && now >= cutoff(owner))
      d.rep = owner.ops.reputation
      if (d.lot && d.owner !== uid) {
        delete d.lot.lot
        d.lot.cost = 0
      }
      out.deals.push(d)
    }
    if (target && kind === 'auction')
      out.bids = await s.bids
        .find({ deal: target }, { projection: { price: 1, name: 1, at: 1, _id: 0 } })
        .sort({ price: -1 })
        .limit(50)
        .toArray()
    if (f.item)
      out.trend = (await s.moves.find({ item: f.item, flag: '' }).sort({ at: -1 }).limit(24).toArray())
        .reverse()
        .map((m) => ({ at: m.at, price: Math.round(m.price / m.qty) }))
  }
  if (tab === 'history')
    out.history = page(
      await s.moves
        .find({ ...after(), $or: [{ buyer: uid }, { seller: uid }] })
        .sort({ at: -1, id: 1 })

        .limit(limit + 1)
        .toArray(),
    ).map((m) => (m.buyer === uid ? { ...m, cost: 0, profit: 0 } : m))
  if (tab === 'notes')
    out.notes = page(
      await s.notes
        .find({ ...after(), user: uid, ...(f.category ? { category: f.category } : {}) })
        .sort({ at: -1, id: 1 })

        .limit(limit + 1)
        .toArray(),
    )
  if (tab === 'chat') {
    const room = await roomFor(p, f.room)
    const blockedBy = await Profile.distinct('userId', { 'town.blocks': uid })
    out.messages = page(
      await s.chat
        .find({
          ...after(),
          room,
          user: { $nin: [...me.blocks, ...blockedBy] },
          until: { $gt: new Date(now) },
        })
        .sort({ at: -1, id: 1 })

        .limit(limit + 1)
        .toArray(),
    ).reverse()
  }
  if (tab === 'events')
    out.events = await Promise.all(eventNames.map((_, i) => festival(rules, now, uid, i)))
  if (tab === 'pedia') await knowledge(out)
  if (tab === 'rank') await ranking(out, f.board, f.period, f.trade)
  return out
}
