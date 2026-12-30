import { z } from 'zod'
import { randomUUID } from 'node:crypto'
import type { ClientSession } from 'mongoose'
import { unlocked, type Player } from '../../../../packages/shared'
import { Profile } from '../db'
import { check } from '../economy'
import { type Context } from './context'
import { badge, blocked, day, eligible, hour, id, itemId, safe, title, town } from './store'
import { finish } from './trade'
const bool = z.boolean(),
  style = z.int().min(0).max(3)
const strip = (a: string[], v: string) => a.filter((i) => i !== v)
export async function roomFor(p: Player, key: string, session?: ClientSession) {
  const t = town(p)
  if (key === 'global') return key
  if (key === 'local') return 'local:' + p.trade
  if (key === 'guild' && t.guild) return 'group:' + t.guild
  const [mode, target, extra] = key.split(':')
  check(
    (mode === 'dm' || mode === 'friend') &&
      !extra &&
      id.safeParse(target).success &&
      target !== p.userId,
    'Phòng không hợp lệ.',
    403,
  )
  const q = await Profile.findOne({ userId: target })
    .session(session || null)
    .lean<Player>()
  check(
    q &&
      !blocked(p, q) &&
      town(q).privacy.dm &&
      t.privacy.dm &&
      (mode === 'dm' || t.friends.includes(target)),
    'Tin nhắn riêng đã tắt.',
    403,
  )
  return mode + ':' + [p.userId, target].sort().join(':')
}
export async function authorize(p: Player, key: string) {
  if (['listing', 'auction', 'contract', 'guilds', 'events', 'people'].includes(key)) return key
  if (key === 'guild' && town(p).guild) return 'guild:' + town(p).guild
  if (key.startsWith('chat:')) return 'chat:' + (await roomFor(p, key.slice(5)))
  if (key.startsWith('shop:')) {
    const q = await Profile.findOne({ userId: id.parse(key.slice(5)) }).lean<Player>()
    check(
      q &&
        !blocked(p, q) &&
        town(q).privacy.visits &&
        (!town(q).privacy.private || town(q).friends.includes(p.userId)),
      'Sạp đóng cửa.',
      403,
    )
    return key
  }
  check(false, 'Không thể tham gia.', 403)
}
export async function social(x: Context, p: Player, a: string, body: unknown) {
  const t = town(p),
    { uid, session, now, s } = x
  if (a === 'brand') {
    const b = z
      .strictObject({
        title: safe(25),
        slogan: safe(80),
        logo: style,
        color: style,
        sign: style,
        pack: style.max(2),
        decor: style,
        catalog: z.array(itemId).max(12),
      })
      .parse(body)
    check(
      b.title.length >= 2 && b.catalog.every((i) => unlocked(p, i)),
      'Tên quá ngắn hoặc chưa mở khóa sản phẩm.',
    )
    t.brand = b
    x.rooms.add('people')
    x.rooms.add('shop:' + uid)
    return 'Đã treo biển mới.'
  }
  if (a === 'privacy') {
    t.privacy = z
      .strictObject({
        private: bool,
        hidden: bool,
        invites: bool,
        visits: bool,
        dm: bool,
        offline: bool,
      })
      .parse(body)
    x.rooms.add('people')
    x.rooms.add('shop:' + uid)
    return 'Đã lưu quyền riêng tư.'
  }
  if (a === 'share' || a === 'mute') {
    const key = z.strictObject({ key: safe(35) }).parse(body).key
    if (a === 'share') check(itemId.safeParse(key).success && unlocked(p, key), 'Chưa khám phá.')
    const arr = a === 'share' ? t.shared : t.muted
    if (arr.includes(key)) arr.splice(arr.indexOf(key), 1)
    else {
      check(arr.length < 150, 'Danh sách đã đầy.')
      arr.push(key)
    }
    return 'Đã lưu lựa chọn.'
  }
  if (a === 'read') {
    const l = z.strictObject({ id: id.optional() }).parse(body)
    await s.notes.updateMany({ user: uid, read: false, ...l }, { $set: { read: true } }, { session })
    return 'Đã đánh dấu đã đọc.'
  }
  if (a === 'chat') {
    const l = z
      .strictObject({
        room: z.string().max(60),
        text: safe(240),
        link: z.union([itemId, z.literal('shop')]).optional(),
      })
      .parse(body)
    check(
      l.text &&
        now - (t.lastChat || 0) >= 2000 &&
        now >= (t.muteUntil || 0) &&
        (l.text !== t.lastText || now - (t.lastChat || 0) >= 30000),
      'Tin trùng, gửi quá nhanh hoặc đang bị hạn chế.',
    )
    check(
      !l.link || l.link === 'shop' || x.content(p).items.some((i) => i.id === l.link && i.active),
      'Liên kết không hợp lệ.',
    )
    const room = await roomFor(p, l.room, session)
    t.lastChat = now
    t.lastText = l.text
    await s.chat.insertOne(
      {
        id: randomUUID(),
        room,
        user: uid,
        name: title(p),
        text: l.text,
        link: l.link,
        at: now,
        until: new Date(now + 7 * day),
      },
      { session },
    )
    x.rooms.add('chat:' + room)
    return 'Đã gửi.'
  }
  if (a === 'report') {
    const l = z.strictObject({ id, reason: safe(180), message: id.optional() }).parse(body)
    check(
      l.id !== uid && l.reason && (await Profile.exists({ userId: l.id }).session(session)),
      'Cần người bị báo cáo và lý do.',
    )
    if (l.message)
      check(await s.chat.findOne({ id: l.message, user: l.id }, { session }), 'Tin nhắn không tồn tại.')
    check(
      !(await s.reports.findOne({ by: uid, user: l.id, at: { $gt: now - hour } }, { session })),
      'Đã báo cáo gần đây.',
    )
    await s.reports.insertOne(
      {
        id: randomUUID(),
        by: uid,
        user: l.id,
        reason: l.reason,
        message: l.message,
        at: now,
        resolved: false,
      },
      { session },
    )
    return 'Đã chuyển báo cáo đến quản trị.'
  }
  const l = z
    .strictObject({ id, score: z.int().min(1).max(5).optional(), text: safe(90).optional() })
    .parse(body)
  check(l.id !== uid, 'Hãy chọn người khác.')
  const q = await x.get(l.id),
    u = town(q)
  if (a === 'block' || a === 'unfriend') {
    t.friends = strip(t.friends, l.id)
    u.friends = strip(u.friends, uid)
    t.requests = strip(t.requests, l.id)
    u.requests = strip(u.requests, uid)
    if (a === 'block' && !t.blocks.includes(l.id)) t.blocks.push(l.id)
    return 'Đã cập nhật danh sách.'
  }
  if (a === 'unblock') {
    t.blocks = strip(t.blocks, l.id)
    return 'Đã bỏ chặn.'
  }
  check(!blocked(p, q), 'Không thể tương tác.', 403)
  if (a === 'request') {
    check(
      u.privacy.invites &&
        !u.friends.includes(uid) &&
        !u.requests.includes(uid) &&
        u.requests.length < 80,
      'Không thể gửi lời mời.',
    )
    u.requests.push(uid)
  } else if (a === 'approve' || a === 'decline') {
    check(t.requests.includes(l.id), 'Không có lời mời.')
    t.requests = strip(t.requests, l.id)
    if (a === 'decline') return 'Đã từ chối.'
    check(u.friends.length < 150 && t.friends.length < 150, 'Danh sách bạn đã đầy.')
    u.friends.push(uid)
    t.friends.push(l.id)
    badge(p, 'Bạn của chợ')
    badge(q, 'Bạn của chợ')
  } else {
    check(
      ['like', 'review', 'wish'].includes(a) &&
        eligible(p) &&
        u.privacy.visits &&
        (!u.privacy.private || u.friends.includes(uid)),
      'Không thể thăm sạp.',
    )
    if (a === 'review') {
      check(
        l.score && (await s.moves.findOne({ buyer: uid, seller: l.id, flag: '' }, { session })),
        'Chỉ khách đã mua hàng hợp lệ được đánh giá.',
      )
      u.reviews++
      u.stars += l.score
    }
    if (a === 'like') u.likes++
    if (a === 'wish') check(l.text && now >= (t.muteUntil || 0), 'Hãy nhập lời chúc.')
    await s.votes.insertOne(
      {
        event: a === 'wish' ? a + Math.floor(now / day) : a,
        user: uid,
        target: l.id,
        score: l.score || 1,
        at: now,
      },
      { session },
    )
    x.rooms.add('shop:' + l.id)
  }
  const value =
    a === 'request'
      ? 'muốn kết bạn'
      : a === 'approve'
        ? 'đã kết bạn'
        : a === 'like'
          ? 'thích cửa hàng'
          : a === 'review'
            ? 'đánh giá ' + l.score + ' sao'
            : l.text
  await x.send(q, 'Bạn bè', title(p) + ' · ' + value)
  return 'Đã gửi.'
}
export async function moderate(x: Context, body: unknown) {
  check(x.admin, 'Chỉ quản trị viên.', 403)
  const { session, s, now, uid } = x
  const goal = z.array(z.int().min(1).max(100000)).length(6)
  const l = z
    .strictObject({
      action: z.enum(['rules', 'silence', 'freeze', 'exclude', 'remove', 'resolve', 'close', 'guild']),
      reason: safe(180),
      id: id.optional(),
      value: bool.optional(),
      rules: z
        .strictObject({
          fee: z.int().min(0).max(20),
          auction: z.int().min(0).max(20),
          enabled: bool,
          paused: bool,
          eventStart: z.int().min(0),
          duration: z
            .int()
            .min(hour)
            .max(30 * day),
          goals: goal,
          personal: goal,
        })
        .optional(),
    })
    .parse(body)
  check(l.reason.length >= 3, 'Cần lý do.')
  let before: unknown, after: unknown
  if (l.action === 'rules') {
    check(l.rules && l.rules.fee <= 20 && l.rules.auction <= 20, 'Thiếu thiết lập.')
    before = x.rules
    after = l.rules
    await s.rules.updateOne({ key: 'main' }, { $set: { value: l.rules } }, { session })
    for (const k of ['listing', 'auction', 'events', 'contract']) x.rooms.add(k)
  } else {
    const key = id.parse(l.id)
    if (l.action === 'remove') {
      const msg = await s.chat.findOne({ id: key }, { session })
      check(msg, 'Không có tin nhắn.')
      before = msg.text
      after = 'Đã gỡ'
      await s.chat.updateOne(
        { id: key },
        { $set: { text: 'Đã gỡ', removed: true }, $unset: { link: 1 } },
        { session },
      )
      x.rooms.add('chat:' + msg.room)
    } else if (l.action === 'resolve') {
      const r = await s.reports.updateOne(
        { id: key, resolved: false },
        { $set: { resolved: true } },
        { session },
      )
      check(r.matchedCount, 'Báo cáo đã đóng.')
      before = false
      after = true
    } else if (l.action === 'close') {
      const d = await s.deals.findOne({ id: key, state: 'open' }, { session })
      check(d, 'Phiếu đã đóng.')
      before = structuredClone(d)
      await finish(x, d, true)
      after = d
    } else if (l.action === 'guild') {
      const g = await s.guilds.findOne({ id: key }, { session })
      check(g, 'Hội không tồn tại.')
      before = g.private
      after = bool.parse(l.value)
      await s.guilds.updateOne({ id: key }, { $set: { private: l.value } }, { session })
    } else {
      const q = await x.get(key),
        u = town(q)
      before = { mute: u.muteUntil, frozen: u.frozen, excluded: u.excluded }
      const v = bool.parse(l.value)
      if (l.action === 'silence') u.muteUntil = v ? now + day : 0
      if (l.action === 'exclude') u.excluded = v
      if (l.action === 'freeze') u.frozen = v
      after = { mute: u.muteUntil, frozen: u.frozen, excluded: u.excluded }
      await x.send(q, 'Hệ thống', 'Quản trị đã cập nhật quyền · ' + l.reason)
    }
  }
  await s.audits.insertOne(
    { user: uid, action: l.action, target: l.id || 'main', reason: l.reason, at: now, before, after },
    { session },
  )
  return 'Đã lưu và ghi nhật ký.'
}
