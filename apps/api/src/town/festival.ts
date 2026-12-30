import { z } from 'zod'
import type { ClientSession } from 'mongoose'
import type { Player } from '../../../../packages/shared'
import { eventNames, type Festival, type Rules } from '../../../../packages/shared/community'
import { check } from '../economy'
import { Tx } from '../db'
import { type Context } from './context'
import { badge, eligible, id, qty, stores, title, town } from './store'
import { remove } from './trade'
export async function festival(
  r: Rules,
  now: number,
  user: string,
  index: number,
  session?: ClientSession,
): Promise<Festival> {
  const start = r.eventStart + Math.max(0, Math.floor((now - r.eventStart) / r.duration)) * r.duration,
    end = start + r.duration,
    event = index + '-' + start
  const s = stores()
  const rows = await s.entries
    .find({ event }, { session, projection: { _id: 0 } })
    .sort({ points: -1, user: 1 })
    .limit(10)
    .toArray()
  const mine = await s.entries.findOne({ event, user }, { session, projection: { _id: 0 } })
  const total =
    (
      await s.entries
        .aggregate([{ $match: { event } }, { $group: { _id: null, n: { $sum: '$points' } } }], {
          session,
        })
        .next()
    )?.n || 0
  return {
    id: event,
    index,
    start,
    end,
    goal: r.goals[index],
    personal: r.personal[index],
    total,
    mine: mine || undefined,
    rows,
    voted: index === 1 && !!(await s.votes.findOne({ event, user }, { session })),
    active: r.enabled && now >= start && now < end,
  }
}
export async function participate(x: Context, p: Player, body: unknown) {
  const l = z
    .strictObject({
      index: z.int().min(0).max(5),
      event: z.string().max(25),
      action: z.enum(['join', 'vote', 'claim']),
      lot: id.optional(),
      qty: qty.default(1),
      target: id.optional(),
    })
    .parse(body)
  const { now, uid: user, session, s } = x,
    t = town(p)
  const e = await festival(x.rules, now, user, l.index, session),
    event = e.id
  check(!t.frozen && eligible(p) && e.active && l.event === event, 'Hội chưa mở hoặc đã chuyển lượt.')
  x.rooms.add('events')
  if (l.action === 'claim') {
    check(
      e.total >= e.goal && e.mine && e.mine.points >= e.personal && !e.mine.claimed,
      'Chưa đạt mục tiêu hoặc đã nhận.',
    )
    await s.entries.updateOne({ user, event }, { $set: { claimed: true } }, { session })
    badge(p, 'Huy chương · ' + eventNames[e.index])
    await x.send(p, 'Sự kiện', 'Đã nhận huy chương ' + eventNames[e.index])
    return 'Đã nhận huy chương!'
  }
  if (l.action === 'vote') {
    check(
      e.index === 1 && !e.voted && l.target && l.target !== user,
      'Chỉ bình chọn một lần cho người khác.',
    )
    const v = await s.entries.updateOne({ event, user: l.target }, { $inc: { points: 1 } }, { session })
    check(v.matchedCount, 'Không tìm thấy tác phẩm.')
    await s.votes.insertOne({ user, event, target: l.target, score: 1, at: now }, { session })
    return 'Đã bình chọn.'
  }
  let points = l.qty,
    work = ''
  if (e.index === 2) {
    const result = await Tx.findOne({
      userId: user,
      action: 'move',
      at: { $gte: new Date(e.start), $lte: new Date(now) },
      'details.score': { $gt: 0 },
    })
      .sort({ 'details.score': -1 })
      .session(session)
      .lean()
    check(
      result?.details.score > (e.mine?.points || 0),
      'Hoàn thành thử thách nghề trong kỳ với điểm cao hơn.',
    )
    points = result!.details.score - (e.mine?.points || 0)
    work = 'Kỷ lục thử thách'
  } else {
    check(l.lot, 'Chọn lô đóng góp.')
    const a = remove(x, p, l.lot, l.qty)
    check(a.item.kind === 'product' && a.lot.producer === user, 'Chỉ dùng thành phẩm tự làm.')
    if (e.index === 0) check(a.item.id === 'chung', 'Cần bánh chưng.')
    if (e.index === 1)
      check(!e.mine && a.item.trade === 1 && l.qty === 1, 'Trưng bày một cây cảnh mỗi lượt.')
    if (e.index === 4) {
      check(t.guild, 'Cần có thương hội.')
      await s.guilds.updateOne(
        { id: t.guild },
        { $inc: { xp: points, contributed: points } },
        { session },
      )
    }
    if (e.index === 5)
      check(
        p.ops.variants.some((v) => v.id === a.item.id),
        'Cần sản phẩm sáng tạo.',
      )
    work = a.item.name + ' · ' + ['Giấy hoa', 'Hộp son', 'Gấm vàng'][t.brand.pack]
  }
  await s.entries.updateOne(
    { user, event },
    {
      $set: { name: title(p), work, guild: t.guild },
      $inc: { points },
      $setOnInsert: { claimed: false },
    },
    { session, upsert: true },
  )
  return 'Đã ghi nhận ' + points + ' điểm.'
}
