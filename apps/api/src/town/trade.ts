import { album } from '../springData'
import { User } from '../db'
import { z } from 'zod'
import { randomUUID } from 'node:crypto'
import type { Player } from '../../../../packages/shared'
import type { Asset, Deal } from '../../../../packages/shared/community'
import { check, take } from '../economy'
import { type Context } from './context'
import {
  blocked,
  cutoff,
  day,
  eligible,
  hour,
  id,
  itemId,
  permitted,
  price,
  qty,
  safe,
  title,
  town,
  badge,
} from './store'
const lot = { lot: id, qty }
const one = z.strictObject({ id })
export function remove(x: Context, p: Player, key: string, n: number): Asset {
  const b = p.inventory.find((i) => i.lot === key)
  const item = x.content(p).items.find((i) => i.id === b?.itemId)
  check(
    b &&
      item?.active &&
      b.source !== 'Quà đầu nghề' &&
      !b.expired &&
      (!b.expires || b.expires > x.now) &&
      b.qty >= n,
    'Lô hàng không thể chuyển.',
  )
  const a = { lot: { ...b, qty: n }, item }
  take(p, b.itemId, n, 0, key)
  return a
}
export function give(x: Context, p: Player, a: Asset, n: number, cost = a.lot.cost) {
  const t = town(p)
  if (!x.content(p).items.some((v) => v.id === a.item.id) && !t.imports.some((i) => i.id === a.item.id))
    t.imports.push(a.item)
  p.inventory.push({
    ...a.lot,
    lot: randomUUID(),
    qty: n,
    cost,
    expired: !!a.lot.expires && a.lot.expires <= x.now,
  })
}
function asset(d: Deal): Asset {
  return { item: d.item!, lot: d.lot! }
}
function debit(p: Player, v: number) {
  check(p.coins >= v, 'Không đủ xu.')
  p.coins -= v
}
function pair(p: Player, q: Player) {
  check(
    p.userId !== q.userId && !blocked(p, q) && !town(q).frozen && !town(p).frozen,
    'Hai bên không thể giao dịch.',
    403,
  )
}
async function exchange(x: Context, d: Deal, s: Player, b: Player, a: Asset, n: number, total: number) {
  pair(s, b)
  check(x.now < cutoff(s) && x.now < cutoff(b), 'Một bên đã quá 4 giờ ngoại tuyến.')
  const fee = Math.ceil((total * d.fee) / 100),
    unit = Math.floor(total / n),
    cost = n * a.lot.cost
  s.coins += total - fee
  give(x, b, a, n, unit)
  const rem = total % n
  if (rem) {
    const l = b.inventory.at(-1)!
    l.qty -= rem
    give(x, b, a, rem, unit + 1)
  }
  d.left -= n
  if (!d.left) d.state = 'done'
  const { session, now } = x
  const recent = await x.s.moves.countDocuments(
    {
      at: { $gte: now - hour },
      $or: [
        { seller: s.userId, buyer: b.userId },
        { seller: b.userId, buyer: s.userId },
      ],
    },
    { session, limit: 10 },
  )
  const reverse =
    recent &&
    (await x.s.moves.findOne(
      { at: { $gte: now - hour }, buyer: s.userId, seller: b.userId, item: a.item.id },
      { session },
    ))
  const flag = reverse
    ? 'Mua bán vòng tròn'
    : unit > a.item.price * 5 || unit < a.item.price / 5
      ? 'Giá bất thường'
      : recent >= 8
        ? 'Cặp giao dịch lặp lại'
        : ''
  const profit = total - fee - cost
  await x.s.moves.insertOne(
    {
      id: randomUUID(),
      deal: d.id,
      kind: d.kind,
      buyer: b.userId,
      seller: s.userId,
      item: a.item.id,
      qty: n,
      price: total,
      fee,
      cost,
      profit,
      trade: a.item.trade,
      at: now,
      flag,
    },
    { session },
  )
  if (!flag) {
    for (const q of [s, b]) album(q).trades = (album(q).trades || 0) + 1
    s.ops.reputation = Math.min(100, s.ops.reputation + 1)
    if (d.kind === 'contract') b.ops.reputation = Math.min(100, b.ops.reputation + 1)
    badge(s, 'Thương nhân')
    await x.s.history.insertOne(
      { user: b.userId, at: now, trade: b.trade, score: [-total, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
      { session },
    )
    await x.s.history.insertOne(
      {
        user: s.userId,
        at: now,
        trade: s.trade,
        score: [total - fee, profit, 0, 0, 0, 0, 0, 0, n, 0, 0],
      },
      { session },
    )
  }
  const cat = d.kind === 'auction' ? 'Đấu giá' : d.kind === 'contract' ? 'Hợp đồng' : 'Chợ'
  await x.send(s, cat, 'Đã bán ' + n + ' ' + a.item.name + ' · nhận ' + (total - fee) + ' xu sau phí.')
  await x.send(b, cat, 'Nhận ' + n + ' ' + a.item.name + ' · ' + total + ' xu.')
}
async function refundBid(x: Context, d: Deal) {
  if (!d.leader) return
  const q = await x.get(d.leader)
  q.coins += d.held
  town(q).hold -= d.qty
  await x.send(q, 'Đấu giá', 'Hoàn ' + d.held + ' xu do bị vượt giá hoặc hủy phiên.')
  d.held = 0
}
export async function finish(x: Context, d: Deal, cancel = false) {
  const p = await x.get(d.owner),
    t = town(p),
    { now, session } = x
  x.rooms.add(d.kind)
  if (d.kind === 'listing') x.rooms.add('shop:' + d.owner)
  if (d.lot) t.hold -= d.left
  if (d.kind === 'auction' && d.leader) {
    const b = await x.get(d.leader)
    if (
      !cancel &&
      !x.rules.paused &&
      !blocked(p, b) &&
      !t.frozen &&
      !town(b).frozen &&
      now < cutoff(p) &&
      now < cutoff(b) &&
      (!d.lot!.expires || d.lot!.expires > now)
    ) {
      town(b).hold -= d.qty
      await exchange(x, d, p, b, asset(d), d.qty, d.held)
      d.held = 0
    } else await refundBid(x, d)
  }
  if (d.state !== 'done') {
    if (d.lot) give(x, p, asset(d), d.left)
    if (d.kind === 'contract') {
      t.hold -= d.left
      if (d.partner) {
        const q = await x.get(d.partner)
        delete town(q).orders[d.id]
        await x.send(q, 'Hợp đồng', 'Đã đóng đơn ' + d.item?.name)
      }
    }
    p.coins += d.held
    d.held = 0
    d.state = cancel ? 'cancel' : 'expired'
    await x.send(p, 'Chợ', 'Đã hoàn phần ký gửi còn lại · ' + (d.item?.name || 'Lì xì'))
  }
  await x.s.deals.replaceOne({ id: d.id, state: 'open' }, d, { session })
}
export const economic = [
  'listing',
  'contract',
  'auction',
  'gift',
  'bid',
  'cancel',
  'favorite',
  'buy',
  'accept',
  'deliver',
  'receive',
]
export async function trade(x: Context, p: Player, action: string, body: unknown) {
  const { uid, now, session, rules } = x,
    t = town(p)
  check(
    action === 'cancel' || action === 'favorite' || (!rules.paused && !t.frozen),
    'Giao dịch đang tạm dừng.',
  )
  // Enforce the tutorial gate on both sides, even for a direct request with a known deal ID.
  if (action !== 'cancel' && action !== 'favorite')
    check(eligible(p), 'Hoàn thành hướng dẫn và bán cho khách trước.')
  const base = {
    id: randomUUID(),
    owner: uid,
    name: title(p),
    state: 'open' as const,
    at: now,
    fee: 0,
    held: 0,
    rep: p.ops.reputation,
  }
  let d: Deal
  if (['listing', 'auction', 'contract', 'gift'].includes(action)) {
    check(
      (await x.s.deals.countDocuments({ owner: uid, state: 'open' }, { session })) < 30,
      'Chỉ được mở 30 phiếu cùng lúc.',
    )
    if (action === 'listing' || action === 'auction') {
      const l =
        action === 'auction'
          ? z
              .strictObject({ ...lot, price, step: price, minutes: z.literal([15, 30, 60, 120]) })
              .parse(body)
          : z.strictObject({ ...lot, price, minutes: z.literal([60, 240, 1440, 4320]) }).parse(body)
      const a = remove(x, p, l.lot, l.qty)
      if (action === 'auction')
        check(
          a.lot.quality >= x.content(p).balance.quality.thresholds[3],
          'Đấu giá dành cho lô cao cấp hoặc hoàn mỹ.',
        )
      d = {
        ...base,
        ...a,
        kind: action,
        price: l.price,
        step: 'step' in l ? l.step : undefined,
        qty: l.qty,
        left: l.qty,
        end: now + l.minutes * 60000,
        fee: action === 'auction' ? rules.auction : rules.fee,
      }
      t.hold += l.qty
    } else if (action === 'contract') {
      const l = z
        .strictObject({
          item: itemId,
          qty,
          price,
          min: z.int().min(0).max(100),
          hours: z.literal([1, 4, 24, 72]),
          partial: z.boolean(),
          friend: id.optional(),
          guild: z.boolean().optional(),
        })
        .parse(body)
      const item = x.content(p).items.find((i) => i.id === l.item && i.active)
      check(
        item && (!l.friend || t.friends.includes(l.friend)) && (!l.guild || (t.guild && !l.friend)),
        'Kiểm tra người nhận và sản phẩm.',
      )
      const held = l.price * l.qty
      debit(p, held)
      t.hold += l.qty
      d = {
        ...base,
        item,
        kind: action,
        qty: l.qty,
        left: l.qty,
        price: l.price,
        held,
        end: now + l.hours * hour,
        min: l.min,
        partial: l.partial,
        buyer: l.friend,
        group: l.guild ? t.guild : undefined,
      }
      if (l.friend) {
        const q = await x.get(l.friend)
        pair(p, q)
        await x.send(q, 'Hợp đồng', 'Có đơn riêng từ ' + title(p))
      }
    } else {
      const l = z
        .strictObject({
          to: id,
          coins: z.int().min(0).max(5000),
          lot: id.optional(),
          qty,
          note: safe(90),
        })
        .parse(body)
      const q = await x.get(l.to)
      pair(p, q)
      check(
        p.stats.sold >= 10 ||
          (await User.exists({ userId: uid, createdAt: { $lte: new Date(now - day) } }).session(
            session,
          )),
        'Tặng quà sau 24 giờ hoặc khi đã bán 10 món.',
      )
      check(
        eligible(q) && (t.friends.includes(l.to) || (t.guild && t.guild === town(q).guild)),
        'Chỉ tặng bạn hoặc thành viên đã hoàn thành hướng dẫn.',
      )
      if (t.sentDay !== Math.floor(now / day)) {
        t.sentDay = Math.floor(now / day)
        t.sent = t.sentValue = 0
      }
      const a = l.lot ? remove(x, p, l.lot, l.qty) : undefined
      const value = l.coins + (a ? Math.max(a.item.price, a.lot.cost) * l.qty : 0)
      check(
        (value || l.note) && ++t.sent <= 5 && (t.sentValue += value) <= 5000,
        'Mỗi ngày tối đa 5 quà, tổng 5.000 xu.',
      )
      debit(p, l.coins)
      if (a) t.hold += l.qty
      d = {
        ...base,
        ...a,
        kind: 'gift',
        price: 0,
        qty: l.qty,
        left: l.qty,
        held: l.coins,
        end: Math.min(now + day, (a?.lot.expires || Infinity) - 1),
        buyer: l.to,
        note: l.note,
      }
      await x.send(q, 'Quà', title(p) + ' gửi quà Tết. Xem hạn nhận trong hộp quà.')
    }
    check(d.end > now && (!d.lot?.expires || d.lot.expires > d.end), 'Hãy chọn lô có hạn dài hơn phiên.')
    await x.s.deals.insertOne(d, { session })
    if (action !== 'gift') x.rooms.add(action)
    if (action === 'listing') x.rooms.add('shop:' + uid)
    return 'Đã ký gửi an toàn.'
  }
  const key = z.object({ id }).parse(body).id
  const found = await x.s.deals.findOne({ id: key, state: 'open', end: { $gt: now } }, { session })
  check(found, 'Phiếu đã đóng hoặc hết hạn.')
  d = found
  if (action === 'favorite') {
    one.parse(body)
    check(['listing', 'auction'].includes(d.kind), 'Không thể theo dõi.')
    const a = d.kind === 'listing' ? t.favorites : t.following,
      i = a.indexOf(key)
    if (i >= 0) a.splice(i, 1)
    else {
      check(a.length < 100, 'Đã đầy danh sách.')
      a.push(key)
    }
    return i >= 0 ? 'Đã bỏ theo dõi.' : 'Đang theo dõi.'
  }
  if (action === 'cancel') {
    one.parse(body)
    check(uid === d.owner && !d.leader && !d.partner, 'Không thể rút phiếu này.')
    await finish(x, d, true)
    return 'Đã hoàn ký gửi.'
  }
  check(uid !== d.owner, 'Không thể tự giao dịch.')
  const owner = await x.get(d.owner),
    o = town(owner)
  pair(p, owner)
  if (action === 'buy' && d.kind === 'listing') {
    const l = z.strictObject({ id, qty }).parse(body)
    check(permitted(owner, now) && d.left >= l.qty, 'Hàng không đủ hoặc người bán tạm nghỉ.')
    debit(p, l.qty * d.price)
    o.hold -= l.qty
    o.lastSale = now
    await exchange(x, d, owner, p, asset(d), l.qty, l.qty * d.price)
  } else if (action === 'bid' && d.kind === 'auction') {
    const l = z.strictObject({ id, price }).parse(body)
    check(
      d.leader !== uid && now < cutoff(owner) && l.price >= (d.held ? d.held + d.step! : d.price),
      'Giá chưa đủ hoặc bạn đang dẫn đầu.',
    )
    debit(p, l.price)
    t.hold += d.qty
    await refundBid(x, d)
    d.held = l.price
    d.leader = uid
    d.leaderName = title(p)
    if (d.end - now < 15000 && d.end + 15000 < Math.min(cutoff(owner), d.lot?.expires || Infinity))
      d.end += 15000
    await x.s.bids.insertOne(
      { deal: key, user: uid, name: title(p), price: l.price, at: now },
      { session },
    )
    await x.send(owner, 'Đấu giá', 'Giá mới · ' + l.price + ' xu.')
  } else if (action === 'receive' && d.kind === 'gift' && d.buyer === uid) {
    one.parse(body)
    if (d.lot) {
      o.hold -= d.qty
      give(x, p, asset(d), d.qty)
    }
    p.coins += d.held
    d.held = d.left = 0
    d.state = 'done'
    await x.send(owner, 'Quà', title(p) + ' đã nhận quà.')
  } else if (
    d.kind === 'contract' &&
    now < cutoff(owner) &&
    (!d.buyer || d.buyer === uid) &&
    (!d.group || t.guild === d.group)
  ) {
    if (action === 'accept' && !d.partner) {
      one.parse(body)
      d.partner = uid
      t.orders[key] = { item: d.item!.id, qty: d.left, until: d.end }
      await x.send(owner, 'Hợp đồng', title(p) + ' đã nhận đơn ' + d.item!.name)
    } else if (action === 'deliver' && d.partner === uid) {
      const l = z.strictObject({ id, ...lot }).parse(body)
      check(l.qty === d.left || (d.partial && l.qty < d.left), 'Số lượng không đúng điều khoản.')
      const a = remove(x, p, l.lot, l.qty)
      check(a.item.id === d.item!.id && a.lot.quality >= d.min!, 'Sai mặt hàng hoặc chất lượng.')
      const value = l.qty * d.price
      d.held -= value
      o.hold -= l.qty
      await exchange(x, d, p, owner, a, l.qty, value)
      if (d.left) t.orders[key].qty = d.left
      else {
        delete t.orders[key]
        if (d.group)
          await x.s.guilds.updateOne(
            { id: d.group },
            { $inc: { completed: 1, rep: 1, xp: 25 } },
            { session },
          )
      }
    } else check(false, 'Đơn không khả dụng.')
  } else check(false, 'Thao tác không hợp lệ hoặc quá giới hạn ngoại tuyến.')
  await x.s.deals.replaceOne({ id: key, state: 'open' }, d, { session })
  if (d.kind !== 'gift') x.rooms.add(d.kind)
  if (d.kind === 'listing') x.rooms.add('shop:' + d.owner)
  return 'Giao dịch thành công.'
}
