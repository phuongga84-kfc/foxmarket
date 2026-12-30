import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { type Player, packs } from '../../../../packages/shared'
import type { Entry, Season, Spring } from '../../../../packages/shared/season'
import { prices, specials, celebration } from '../../../../packages/game-config/spring'
import { Profile, Tx } from '../db'
import { check, consume } from '../economy'
import { begin } from '../game'
import { album, missions, stamp, windowsFor, current } from '../springData'
import { badge, day, hour, id, safe, stores, town, blocked } from './store'
import type { Context } from './context'
import { remove } from './trade'

const empty = (p: Player, key: string, at: number): Entry => ({
  user: p.userId,
  name: p.name,
  key,
  at,
  points: 0,
  badges: [],
})
const active = (s: Season, n: number) => !s.paused && s.start <= n && s.end > n
const wishKey = (s: Season, n: number) => (active(s, n) ? s.key : 'chung')
export async function springQuery(user: string, admin: boolean, now: number): Promise<Spring> {
  const s = stores(),
    p = await Profile.findOne({ userId: user })
      .select('userId name level album town recipes stats ops.staff ops.variants')
      .lean<Player>()
  check(p?.level, 'Hãy mở sạp trước.')
  const calendar = (await s.seasons.findOne({ key: 'spring' }))!.calendar,
    season = current(calendar, now),
    { key } = season
  const filter = { key, user: { $nin: town(p).blocks } },
    projects = { projection: { _id: 0 } }
  const [mine, hall, archive, wishes, shows, attending, wrappers, lights] = await Promise.all([
    s.scores.findOne({ user, key }, projects),
    s.scores
      .find({ ...filter, points: { $gt: 0 } }, projects)
      .sort({ points: -1, at: 1 })
      .limit(20)
      .toArray(),
    s.scores
      .find({ user, key: { $in: calendar.filter((v) => v.end <= now).map((v) => v.key) } }, projects)
      .sort({ at: -1 })
      .limit(30)
      .toArray(),
    s.wishes
      .find(
        {
          hidden: { $ne: true },
          $or: [{ ...filter, key: wishKey(season, now), secret: false }, { user }],
        },
        { projection: { _id: 0, reports: 0 } },
      )
      .sort({ at: -1 })
      .limit(40)
      .toArray(),
    s.shows.find(filter, projects).sort({ votes: -1 }).limit(80).toArray(),
    s.scores.countDocuments({ key, attend: { $gt: now - 90000 } }),
    s.scores.countDocuments({ key, badges: 'wrap' }),
    s.scores.countDocuments({ key, badges: 'light' }),
  ])
  const entry = mine || empty(p, key, now)
  let review: Spring['review']
  if (admin) {
    const offline = await Tx.find({ action: 'offline' })
      .sort({ at: -1 })
      .limit(12)
      .select('userId at delta')
      .lean()
    review = {
      offline: offline.map((v) => ({ at: v.at!.toISOString(), delta: v.delta || 0, userId: v.userId! })),
      queue: process.env.REDIS_URL ? 'BullMQ và đối soát MongoDB' : 'Đối soát MongoDB',
      due: await s.deals.countDocuments({ state: 'open', end: { $lte: now } }),
      wishes: await s.wishes
        .find({ secret: false, hidden: { $ne: true } }, projects)
        .sort({ reports: -1, at: -1 })
        .limit(40)
        .toArray(),
    }
  }
  return {
    now,
    season,
    calendar,
    entry,
    hall,
    archive,
    wishes,
    shows,
    attending,
    prices,
    review,
    album: album(p),
    missions: missions(p, now),
    events: windowsFor(season, now).map((v) => ({
      ...v,
      done: entry.badges.includes(v.id),
      progress: v.id === 'wrap' ? wrappers : v.id === 'light' ? lights : undefined,
    })),
  }
}
const index = (n: number) => z.int().min(0).max(n)
const name = z.string().regex(/^[a-z0-9]{1,12}$/)
const reason = safe(140).refine((v) => v.length >= 5)
const command = z.discriminatedUnion('op', [
  z.strictObject({
    op: z.literal('style'),
    style: z.strictObject({
      fur: index(3),
      coat: index(4),
      charm: index(3),
      mood: index(3),
      layout: z.array(z.strictObject({ item: index(11), slot: index(11), flip: z.boolean() })).max(12),
    }),
  }),
  z.strictObject({ op: z.literal('buy'), item: index(11), kind: z.enum(['item', 'coat', 'sew']) }),
  z.strictObject({ op: z.literal('stamp'), id: name }),
  z.strictObject({
    op: z.literal('wish'),
    text: safe(120).refine((v) => v.length >= 3),
    ink: index(3),
    secret: z.boolean(),
  }),
  z.strictObject({ op: z.literal('react'), id, type: z.enum(['heart', 'bless', 'report', 'vote']) }),
  z.strictObject({
    op: z.literal('event'),
    id: name,
    lot: id.optional(),
    friend: id.optional(),
    group: index(3).optional(),
  }),
  z.strictObject({
    op: z.literal('control'),
    action: z.enum(['hide', 'brand', 'rest', 'toggle']),
    target: z.string().max(40),
    key: z.string().regex(/^\d{4}$/),
    reason,
    confirm: z.literal(true),
  }),
  z.strictObject({
    op: z.literal('create'),
    theme: safe(50).refine((v) => v.length > 3),
    midnight: z.iso.date(),
    start: z.iso.date(),
    end: z.iso.date(),
    goal: z.int().min(1).max(1000000),
    reason,
    confirm: z.literal(true),
  }),
])
const grant = (a: number[], i: number) => {
  if (!a.includes(i)) a.push(i)
}
export async function springAct(x: Context, p: Player, body: unknown): Promise<string> {
  const c = command.parse(body),
    { session, s, now, uid: user } = x,
    o = { session },
    a = album(p),
    t = town(p)
  if (c.op === 'style') {
    const { layout, coat } = c.style
    check(
      a.coats.includes(coat) &&
        layout.every((v) => v.slot < p.level * 2 + 2 && a.items.includes(v.item)) &&
        new Set(layout.map((v) => v.slot)).size === layout.length &&
        new Set(layout.map((v) => v.item)).size === layout.length,
      'Ô trùng hoặc chưa mở khóa.',
    )
    a.style = c.style
    x.rooms.add('shop:' + user)
    return 'Đã lưu diện mạo và bố cục.'
  }
  if (c.op === 'buy') {
    const item = c.kind === 'item',
      arr = item ? a.items : a.coats
    check(
      !arr.includes(c.item) &&
        (item
          ? c.item < 10
          : c.kind === 'coat'
            ? [1, 2].includes(c.item)
            : c.item === 3 && p.trade === 4),
      'Món này đã có hoặc cần mở khóa.',
    )
    if (c.kind === 'sew') p.stats.expenses += consume(p, specials.materials.coat).cost
    else {
      const cost = item ? prices.decor : prices.coat
      check(p.coins >= cost, 'Chưa đủ xu.')
      p.coins -= cost
      p.stats.expenses += cost
    }
    grant(arr, c.item)
    return 'Đã thêm vào bộ sưu tập.'
  }
  if (c.op === 'stamp') {
    const m = missions(p, now).find((v) => v.id === c.id)
    check(m?.ready && !m.done, 'Chưa đạt hoặc đã nhận.')
    stamp(p, now, c.id)
    if (!['today', 'week'].includes(c.id)) badge(p, m.title)
    if (c.id === '3') grant(a.coats, 2)
    if (c.id === '11') grant(a.coats, 3)
    return 'Đã nhận · ' + m.title
  }
  const calendar = x.seasons ?? (await s.seasons.findOne({ key: 'spring' }, o))!.calendar,
    season = current(calendar, now),
    { key } = season
  x.rooms.add('events')
  if (c.op === 'create' || c.op === 'control') {
    check(x.admin, 'Chỉ quản trị viên.', 403)
    let before: unknown, after: unknown
    if (c.op === 'create') {
      const date = (v: string) => Date.parse(v + 'T00:00:00+07:00')
      const next: Season = {
        key: c.midnight.slice(0, 4),
        theme: c.theme,
        start: date(c.start),
        end: date(c.end),
        midnight: date(c.midnight),
        paused: false,
        disabled: [],
        goal: c.goal,
      }
      check(
        next.start > now &&
          next.midnight - next.start >= 7 * day &&
          next.end - next.midnight >= 15 * day &&
          next.end - next.start <= 60 * day &&
          calendar.every((v) => v.key !== next.key && (v.end <= next.start || v.start >= next.end)),
        'Kiểm tra lịch âm, thời lượng và mùa chồng lấn.',
      )
      calendar.push(next)
      calendar.sort((a, b) => a.start - b.start)
      after = next
      await s.seasons.updateOne({ key: 'spring' }, { $set: { calendar } }, o)
    } else if (c.action === 'toggle') {
      const v = calendar.find((t) => t.key === c.key)
      check(v && v.end > now, 'Mùa đã khép lại.')
      before = structuredClone(v)
      if (c.target === 'season') v.paused = !v.paused
      else {
        check(
          celebration.some((r) => r[0] === c.target),
          'Sự kiện không hợp lệ.',
        )
        v.disabled = v.disabled.includes(c.target)
          ? v.disabled.filter((k) => k !== c.target)
          : v.disabled.concat(c.target)
      }
      after = v
      await s.seasons.updateOne({ key: 'spring' }, { $set: { calendar } }, o)
    } else if (c.action === 'hide') {
      const w = await s.wishes.findOne({ id: id.parse(c.target), secret: false }, o)
      check(w, 'Không tìm thấy thẻ công khai.')
      before = w.hidden ?? false
      after = true
      await s.wishes.updateOne({ id: w.id }, { $set: { hidden: true } }, o)
    } else {
      const q = await x.get(id.parse(c.target))
      if (c.action === 'brand') {
        before = structuredClone(town(q).brand)
        town(q).brand.title = ''
        town(q).brand.slogan = ''
        after = town(q).brand
      } else {
        before = q.ops.staff.map((v) => v.task?.paused)
        for (const e of q.ops.staff) if (e.task) e.task.paused = true
        after = q.ops.staff.map((v) => v.task?.paused)
      }
      await x.send(q, 'Quản trị', c.reason)
    }
    await s.audits.insertOne(
      {
        user,
        action: c.op === 'create' ? 'create' : c.action,
        target: c.op === 'create' ? c.midnight : c.key + '/' + c.target,
        at: now,
        reason: c.reason,
        before,
        after,
      },
      o,
    )
    return 'Đã ghi nhật ký quản trị.'
  }
  check(!t.frozen, 'Tài khoản bị hạn chế.')
  if (c.op === 'wish') {
    check((t.muteUntil || 0) <= now, 'Đang tạm khóa trò chuyện.')
    const last = await s.wishes
      .find({ user, at: { $gt: now - day } }, o)
      .sort({ at: -1 })
      .limit(3)
      .toArray()
    check(
      last.length < 3 && (!last[0] || last[0].at <= now - 60000),
      'Tối đa 3 thẻ mỗi 24 giờ, cách nhau 1 phút.',
    )
    await s.wishes.insertOne(
      {
        key: wishKey(season, now),
        id: randomUUID(),
        user,
        name: p.name,
        text: c.text,
        ink: c.ink,
        secret: c.secret,
        at: now,
        hearts: 0,
      },
      o,
    )
    return 'Đã treo điều ước.'
  }
  if (c.op === 'react') {
    const vote = c.type === 'vote',
      target = vote
        ? await s.shows.findOne({ id: c.id, key }, o)
        : await s.wishes.findOne({ id: c.id, secret: false, hidden: { $ne: true } }, o)
    check(target && target.user !== user, 'Thẻ không khả dụng.')
    if (vote)
      check(
        windowsFor(season, now).some((e) => e.id === 'fair' && e.live),
        'Ngoài giờ bình chọn.',
      )
    const q = await Profile.findOne({ userId: target.user })
      .select('userId town')
      .session(session)
      .lean<Player>()
    check(
      q && !blocked(p, q) && ((t.muteUntil || 0) <= now || c.type === 'report'),
      'Không thể tương tác.',
    )
    const f = { user, target: c.id, type: c.type, key: target.key }
    check(!(await s.reactions.findOne(f, o)), 'Đã ghi nhận.')
    await s.reactions.insertOne(f, o)
    if (vote) await s.shows.updateOne({ id: c.id }, { $inc: { votes: 1 } }, o)
    else if (c.type === 'bless') await x.send(q, 'Lời chúc', p.name + ' chúc bạn vạn sự như ý!')
    else
      await s.wishes.updateOne(
        { id: c.id },
        { $inc: c.type === 'heart' ? { hearts: 1 } : { reports: 1 } },
        o,
      )
    if (c.type === 'bless') x.rooms.add(q.userId)
    return 'Đã ghi nhận.'
  }

  const { id: action } = c
  const group = c.group ?? 0
  const tag = action === 'fair' ? 'fair' + group : action
  const event = windowsFor(season, now).find(
    (v) =>
      v.id ===
        (
          {
            practice: 'wrap',
            attend: 'eve',
            visit: 'first',
            basket: 'wrap',
            lantern: 'light',
            seller: 'market',
          } as Record<string, string>
        )[action] || v.id === action,
  )
  check(event?.live && !t.excluded, 'Sự kiện chưa mở hoặc đã kết thúc.')
  const match = { key, user },
    entry = (await s.scores.findOne(match, o)) || empty(p, key, now)
  if (action === 'practice') {
    const r = x.content(p).recipes.find((v) => v.id === 'chung' && v.active)
    check(r && !p.game, 'Hoàn tất thử thách hiện tại trước.')
    begin(p, r, x.content(p), now, true)
    return 'Hội gói bánh'
  }
  if (action === 'attend') {
    await s.scores.updateOne(
      match,
      {
        $setOnInsert: { ...match, points: 0, badges: [], at: now, name: p.name },
        $set: { attend: now },
      },
      { session, upsert: true },
    )
    return 'Đã điểm danh tại quảng trường.'
  }
  check(!entry.badges.includes(tag), 'Đã ghi nhận trong mùa này.')
  let title: string = event.name
  if (action === 'tao') {
    check(a.style.layout.length && c.lot, 'Hãy trang trí và chọn một món tự làm.')
    const gift = remove(x, p, c.lot, 1)
    check(gift.lot.producer === user && gift.item.kind === 'product', 'Hãy tự sản xuất đồ lễ.')
    p.stats.expenses += gift.lot.cost
    grant(a.items, 4)
  } else if (action === 'seller') {
    check(
      a.sales?.day === Math.floor((now + 7 * hour) / day) && a.sales.count >= 3,
      'Giao 3 đơn tại sạp trong ngày.',
    )
    title = 'Tay buôn cuối năm'
    grant(a.coats, 1)
  } else if (action === 'market') {
    check((a.skill || 0) >= event.from, 'Cần thắng thử thách trong phiên chợ.')
    p.stats.expenses += consume(p, specials.materials.market).cost
    grant(a.items, 9)
  } else if (action === 'wrap') {
    check((a.baking || 0) >= event.from, 'Gói bánh thành công trước nhé.')
    title = 'Nghệ nhân bánh chưng'
    grant(a.items, 11)
  } else if (action === 'basket' || action === 'lantern') {
    check(
      entry.badges.includes(event.id) &&
        (await s.scores.countDocuments({ key, badges: event.id }, { session, limit: season.goal })) >=
          season.goal,
      'Chưa đủ đóng góp.',
    )
    title = action === 'basket' ? 'Mâm bánh đoàn viên' : 'Thắp sáng phiên chợ'
    grant(a.items, action === 'basket' ? 10 : 8)
  } else if (action === 'eve') {
    check(now >= season.midnight, 'Chưa đến giao thừa.')
    grant(a.coats, 4)
  } else if (action === 'first') {
    p.coins += prices.gift
    title = 'Lộc đầu năm'
  } else if (action === 'visit') {
    check(c.friend && t.friends.includes(c.friend), 'Hãy chọn một người bạn.')
    const q = await x.get(c.friend)
    check(
      !blocked(p, q) && town(q).privacy.visits && town(q).friends.includes(user),
      'Cửa tiệm đang đóng.',
    )
    await x.send(q, 'Lời chúc', p.name + ' ghé thăm và chúc Tết!')
    title = 'Khách khai xuân'
  } else if (action === 'light') {
    check(
      await s.wishes.findOne({ user, key, hidden: { $ne: true } }, o),
      'Treo điều ước mùa này trước.',
    )
    p.stats.expenses += consume(p, specials.materials.light).cost
    grant(a.items, 0)
    title = 'Người giữ lửa'
  } else if (action === 'fair') {
    const b = p.inventory.find((v) => v.lot === c.lot && !v.expired && v.producer === user)
    const i = x.content(p).items.find((v) => v.id === b?.itemId && v.kind === 'product' && v.active)
    check(
      group === 0
        ? a.style.layout.length
        : i &&
            (group === 1
              ? i.trade === 1
              : group === 2
                ? [0, 1, 2].includes(t.brand.pack)
                : [0, 3].includes(i.trade)),
      'Cần trang trí hoặc chọn sản phẩm tự làm đúng nhóm.',
    )
    const label =
      group === 0
        ? 'Góc xuân của ' + p.name
        : i!.name + ' · ' + (group === 2 ? packs[t.brand.pack] : b!.quality + '/100')
    await s.shows.insertOne(
      { key, user, name: p.name, group, label, style: a.style, votes: 0, id: randomUUID() },
      o,
    )
  } else check(false, 'Hoạt động không hợp lệ.')
  entry.at = now
  entry.points += 10
  entry.badges.push(tag)
  badge(p, title + ' · ' + key)
  await s.scores.replaceOne(match, entry, { session, upsert: true })
  return 'Đã ghi dấu · ' + title
}
