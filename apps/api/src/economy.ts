import { specials } from '../../../packages/game-config/spring'
import { randomUUID } from 'node:crypto'
import {
  quantity,
  careerLevel,
  unlocked,
  type Player,
  type Recipe,
  type Batch,
  type Content,
  type Counts,
  type Machine,
} from '../../../packages/shared'
import { operations, market, world, dayMs } from './world'
export { away, arrive } from './simulation'
export class Fault extends Error {
  constructor(
    message: string,
    public status = 409,
  ) {
    super(message)
  }
}
export function check(value: unknown, msg: string, status = 409): asserts value {
  if (!value) throw new Fault(msg, status)
}
export function initial(userId: string, now: number): Player {
  return {
    userId,
    ops: operations(now),
    shopId: randomUUID(),
    name: '',
    avatar: 0,
    trade: -1,
    level: 0,
    coins: 0,
    xp: 0,
    inventory: [],
    recipes: {},
    jobs: [],
    orders: [],
    quest: 0,
    settings: { autoSellEnabled: false, autoProductionEnabled: false, produce: [], sell: [] },
    stats: { revenue: 0, cost: 0, expenses: 0, purchases: 0, customers: 0, sold: 0 },
    lastSeenAt: now,
    offlineStartedAt: 0,
    lastProcessedAt: now,
    offlineSessionId: '',
    rev: 0,
    lastAid: 0,
  }
}
export function put(
  p: Player,
  b: Batch,
  at = p.lastProcessedAt,
  life?: number,
  source = 'Kho',
  merge = false,
) {
  const { itemId, qty, quality, cost } = b
  const expires = life ? at + dayMs * life * (1 + 0.25 * p.ops.preservation) : undefined
  const same = p.inventory.find(
    (x) =>
      x.itemId === itemId &&
      x.cost === cost &&
      x.quality === quality &&
      !x.expired &&
      (x.born === at || (merge && Math.floor((x.born || 0) / 300000) === Math.floor(at / 300000))) &&
      x.source === source,
  )
  if (same) same.qty += qty
  else
    p.inventory.push({
      producer: b.producer ?? (source === 'Xưởng' || merge ? p.userId : undefined),
      brand: b.brand ?? p.town?.brand.title,
      lot: randomUUID(),
      born: at,
      source,
      expires,
      itemId,
      qty,
      quality,
      cost,
    })
}
export function take(p: Player, id: string, n: number, min = 0, key?: string) {
  if (key)
    check(
      p.inventory.some(
        (b) => b.lot === key && !b.expired && b.qty >= n && b.quality >= min && b.itemId === id,
      ),
      'Lô không khả dụng.',
    )
  check(quantity(p, id, min) >= n, 'Không đủ hàng đạt yêu cầu.')
  let cost = 0,
    q = 0
  for (const b of [...p.inventory].sort((a, b) => (a.expires ?? Infinity) - (b.expires ?? Infinity))) {
    if ((key && b.lot !== key) || b.expired || b.itemId !== id || b.quality < min) continue
    const k = Math.min(n, b.qty)
    n -= k
    b.qty -= k
    cost += k * b.cost
    q += k * b.quality
    if (!n) break
  }
  p.inventory = p.inventory.filter((b) => b.qty)
  return { cost, q }
}
export function available(p: Player, needs: Counts, n = 1) {
  return Object.entries(needs).every(
    ([id, q]) =>
      quantity(p, id) >=
      n * q +
        Object.values(p.town?.orders || {}).reduce(
          (s, o) => s + (o.item === id && o.until > p.lastProcessedAt ? o.qty : 0),
          0,
        ),
  )
}
export function consume(p: Player, needs: Counts, n = 1) {
  check(available(p, needs, n), 'Chưa đủ nguyên liệu.')
  let cost = 0,
    units = 0,
    q = 0
  for (const [id, count] of Object.entries(needs)) {
    const lot = take(p, id, count * n)
    cost += lot.cost
    q += lot.q
    units += count * n
  }
  return { cost, quality: q / units }
}
export function materialsFor(p: Player, r: Recipe, n: number) {
  const cr = p.ops.careers[r.trade],
    saving = cr.skills.saving || 0
  const every = Math.max(3, Math.ceil(10 / (saving + 0.02 * (careerLevel(cr.xp) - 1))))
  const made =
    p.recipes[r.id].made + p.jobs.filter((j) => j.itemId === r.id).reduce((a, j) => a + j.qty, 0)
  const inputs = Object.fromEntries(Object.entries(r.needs).map(([id, q]) => [id, n * q]))
  const id = Object.keys(inputs)[0]
  if (inputs[id] > n || Object.keys(inputs).length > 1)
    inputs[id] -= Math.floor((made + n) / every) - Math.floor(made / every)
  if (!inputs[id]) delete inputs[id]
  return inputs
}
export function craft(p: Player, r: Recipe, c: Content, n: number, machine?: Machine, bonus = 0): Batch {
  check(unlocked(p, r.id) && r.active, 'Công thức chưa mở khóa.')
  const materials = consume(p, materialsFor(p, r, n)),
    cr = p.ops.careers[r.trade]
  const { weights, base, cap } = c.balance.quality
  const ability = Math.min(100, 40 + careerLevel(cr.xp) * 3 + Math.min(20, p.recipes[r.id].made))
  const score = [materials.quality, ability, base, Math.min(100, 25 + p.level * 25)].reduce(
    (s, v, i) => s + weights[i] * v,
    0,
  )
  return {
    itemId: r.id,
    qty: n,
    quality: Math.min(
      cap + (machine ? 11 : 0),
      Math.round(score + bonus + 3 * (cr.skills.quality || 0) + (machine?.quality || 0)),
    ),
    cost: materials.cost / n,
  }
}
export function makeOrders(p: Player, c: Content, now: number, festival = false) {
  const options = c.recipes.filter(
    (r) => r.active && unlocked(p, r.id) && c.items.some((i) => i.id === r.id && i.active),
  )
  p.orders = p.orders.filter((o) => o.expires > now && options.some((r) => r.id === o.recipeId))
  if (!options.length) return
  const needed = options.filter(
    (r) => quantity(p, r.id) && !p.orders.some((o) => o.recipeId === r.id && o.min === 0),
  )
  if (p.coins < 1000 && p.quest === 10 && !p.orders.some((x) => x.group === 'Hỗ trợ vốn')) {
    const r = options.find((r) => quantity(p, r.id)) || options[0]
    p.orders.unshift({
      id: randomUUID(),
      recipeId: r.id,
      qty: 1,
      budget: Math.round(
        market(
          c.items.find((i) => i.id === r.id)!,
          now,
          c,
        ).price * 1.25,
      ),
      expires: now + c.balance.orderTime,
      min: 0,
      name: 'Hội chợ',
      avatar: 16,
      group: 'Hỗ trợ vốn',
      status: 'open',
    })
  }
  const customers = c.npcs.filter((x) => x.trade === undefined)
  const w = world(now),
    limit =
      (festival ? specials.visitors : 0) +
      Math.max(3, Math.round(3 * w.visitors) + (p.ops.reputation > 70 ? 1 : 0))
  const groups = [
    'Phổ thông',
    'Tiết kiệm',
    'Mặc cả',
    'Cao cấp',
    'Mua sỉ',
    'Du lịch',
    'Khách quen',
    'Bí ẩn',
  ]
  while (p.orders.length < limit || (needed.length && p.orders.length < 8)) {
    const index = p.orders.length,
      stock = needed.shift()
    const r = stock || options[(index + p.stats.customers) % options.length]
    let g = stock || index === 0 ? 0 : (Math.floor(now / 60000) + index + p.stats.customers) % 8
    if (index === 1 && w.eventId === 2) g = 4
    if (g === 3 && p.ops.reputation < 40) g = 1
    if (index === 2 && p.ops.reputation > 75) g = 3
    const npc = customers[g % customers.length],
      qty = g === 4 ? 3 : 1
    const min = [0, 0, 40, 75, 50, 55, 0, 70][g]
    const extra =
      g === 4 && options.length > 1 ? { id: options.find((x) => x.id !== r.id)!.id, qty: 1 } : undefined
    const price = market(
      c.items.find((x) => x.id === r.id)!,
      now,
      c,
    ).price
    const budget = Math.round(
      price *
        qty *
        ([1.12, 0.91, 1, 1.45, 1.05, 1.25, 1.1, 1.35][g] +
          (g === 6 ? Math.min(0.1, (p.ops.loyalty[npc.name] || 0) * 0.01) : 0)),
    )
    p.orders.push({
      id: randomUUID(),
      recipeId: r.id,
      name: npc.name,
      avatar: npc.avatar,
      group: festival ? 'Chợ cuối năm · ' + groups[g] : groups[g],
      extra,
      ready: g === 4 ? now + 30000 : undefined,
      budget: festival ? Math.round(budget * specials.bonus) : budget,
      expires: now + Math.round(c.balance.orderTime * [1, 0.75, 1, 1.3, 2, 0.65, 1.5, 0.8][g]),
      min,
      qty,
      status: 'open',
    })
  }
}
export function recordSale(p: Player, revenue: number, cost: number, n: number, xp: number) {
  p.stats.customers += n
  p.stats.sold += n
  p.stats.revenue += revenue
  p.stats.cost += cost
  p.coins += revenue
  p.xp += xp
}
