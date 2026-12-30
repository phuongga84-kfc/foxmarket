import { randomUUID } from 'node:crypto'
import {
  quantity,
  reserved,
  unlocked,
  type Player,
  type Content,
  type Report,
  type Employee,
  type Counts,
  type Recipe,
} from '../../../packages/shared'
import { machines } from '../../../packages/game-config/expansion'
import { put, take, available, craft, materialsFor } from './economy'
import { daily, market, world, award, sale, speed, cycle } from './world'
export const cap = 14400000
export const changes = new WeakMap<Content, { at: number; before: Content }[]>()
export function employeeXp(e: Employee, xp: number) {
  e.xp += xp
  e.level = Math.min(30, 1 + Math.floor(e.xp / 100))
}
export function expire(p: Player, now: number) {
  for (const b of p.inventory) if (b.expires && b.expires <= now) b.expired = true
}
const add = (map: Counts, key: string, n = 1) => (map[key] = (map[key] || 0) + n)
const eff = (e: Employee) =>
  Math.min(1.6, (e.speed / 100) * (1 + 0.014 * (e.level - 1)) * (0.85 + e.stamina / 500))
const working = (e: Employee) =>
  e.task && !e.task.paused && e.task.remaining > 0 && e.task.done < e.task.limit && !e.training
function run(p: Player, latest: Content, now: number, offline: boolean, limit: number): Report {
  const start = p.lastSeenAt,
    actual = Math.max(0, now - start)
  const credited = Math.max(0, Math.min(actual, limit - start, cap)),
    end = start + credited
  const reasons = new Set<string>(),
    o = p.ops,
    prefs = p.settings
  const out: Required<Report> = {
    id: randomUUID(),
    actual,
    credited,
    revenue: 0,
    cost: 0,
    inputs: 0,
    xp: 0,
    made: {},
    sold: {},
    left: {},
    wages: 0,
    operating: 0,
    employees: {},
    careerXp: {},
    worked: [],
    pending: [],
    reason: '',
  }
  const demand = (id: string, at: number) =>
    Object.values(p.town?.orders || {}).reduce(
      (s, q) => s + (q.item === id && q.until > at ? q.qty : 0),
      0,
    )
  const priority = (e: Employee) =>
    (e.task?.priority || 0) +
    (e.task && demand(e.task.recipe, start) > quantity(p, e.task.recipe) ? 100 : 0)
  const employees = [...o.staff].sort((a, b) => priority(b) - priority(a))
  const allowed = (e: Employee) => working(e) && (!offline || e.task?.offline)
  const slots = latest.balance.levels[p.level - 1],
    lines = (o.baseLines ??= {})
  const baseSell = offline && prefs.autoSellEnabled && !employees.some((e) => e.role === 0 && e.task)
  const baseMake =
    offline &&
    prefs.autoProductionEnabled &&
    !employees.some((e) => [1, 3, 4].includes(e.role) && e.task)
  const history = changes.get(latest) ?? []
  let c = latest,
    recipes = new Map(c.recipes.map((r) => [r.id, r])),
    items = new Map(c.items.map((i) => [i.id, i]))
  const stop = (e: Employee, s: string) => {
    e.status = s
    reasons.add(s)
    return false
  }
  const spend = (at: number, n: number, wage: boolean) => {
    if (n === 0) return true
    if (p.coins - n < (prefs.reserve ?? 0) || o.usedBudget + n > (prefs.budget ?? Infinity)) return false
    p.coins -= n
    p.stats.expenses += n
    o.usedBudget += n
    const key = wage ? 'wages' : 'operating'
    daily(p, at)[key] += n
    out[key] += n
    return true
  }
  function work(at: number, e: Employee, ms: number) {
    const task = e.task!,
      total = e.balanceMs + e.wage * ms
    // Prepay the next fraction of a coin. Carry unused fractions across sessions.
    const charge = Math.ceil(total / 3600000)
    if (!spend(at, charge, true)) return stop(e, 'Thiếu lương hoặc đã chạm ngân sách')
    e.balanceMs = total - charge * 3600000
    e.paid += charge
    e.worked += ms
    task.remaining -= ms
    e.status = 'Đang làm'
    if (!out.worked.includes(e.name)) out.worked.push(e.name)
    return true
  }
  function unit(e: Employee) {
    const t = e.task!
    t.done++
    e.units++
    const xp = offline ? Math.floor(10 * c.balance.offlineExperienceEfficiency) : 10
    employeeXp(e, xp)
    add(out.employees, e.id, xp)
    if (t.done >= t.limit || t.remaining <= 0) e.status = 'Hết ca'
  }
  function gain(t: number, n: number) {
    const xp = offline ? Math.floor(n * c.balance.offlineExperienceEfficiency) : n
    if (!offline) award(p, t, xp)
    add(out.careerXp, String(t), xp)
    out.xp += xp
  }
  function make(at: number, r: Recipe, e?: Employee) {
    const m = machines.find((m) => m.id === e?.task?.machine)
    const b = craft(p, r, c, 1, m, e ? Math.round((e.skill + e.accuracy - 150) / 8) : 0)
    if (m) o.machines[m.id]--
    put(p, b, at, items.get(r.id)?.life, e?.name ?? 'Lịch tự động', true)
    out.inputs += b.cost
    add(out.made, r.id)
    p.recipes[r.id].made++
    daily(p, at).made++
    gain(r.trade, 10)
    if (e) unit(e)
  }
  function buyer(at: number, e?: Employee) {
    const offers = prefs.sell
    for (let k = 0; k < offers.length; k++) {
      const offer = offers[(o.saleTurn + k) % offers.length],
        id = offer.id,
        i = items.get(id)
      if (
        !i?.active ||
        !recipes.get(id)?.active ||
        !unlocked(p, id) ||
        quantity(p, id) <= Math.max(offer.keep, demand(id, at)) ||
        (e && e.task!.recipe !== id)
      )
        continue
      const min = Math.max(e?.task?.minQuality || 0, [0, 55, 70, 0][o.saleTurn % 4])
      if (!quantity(p, id, min)) continue
      const budget = Math.round(
        market(i, at, c).price * (1.13 + min * 0.002 + Math.min(0.06, o.reputation * 0.0006)),
      )
      if (offer.price <= budget) return { offer, min, trade: i.trade }
    }
  }
  function sell(at: number, deal: NonNullable<ReturnType<typeof buyer>>, e?: Employee) {
    const {
      offer: { id, price },
      min,
      trade,
    } = deal
    const { cost } = take(p, id, 1, min)
    add(out.sold, id)
    out.cost += cost
    out.revenue += price
    o.saleTurn++
    sale(p, at, id, 1, price, cost, offline)
    gain(trade, c.balance.xp)
    if (!offline) {
      p.coins += price
      p.stats.revenue += price
      p.stats.cost += cost
      p.stats.customers++
      p.stats.sold++
    }
    if (e) unit(e)
  }
  const valid = (r?: Recipe): r is Recipe =>
    !!r?.active && !!items.get(r.id)?.active && unlocked(p, r.id)
  const can = (r: Recipe) => available(p, materialsFor(p, r, 1))
  let nextExpiry = Math.min(
    Infinity,
    ...p.inventory.filter((b) => !b.expired).map((b) => b.expires ?? Infinity),
  )
  for (let t = start; t < end;) {
    const dt = Math.min(
        1000,
        end - t,
        cycle - (t % cycle),
        (history.find((h) => h.at > t)?.at ?? Infinity) - t,
      ),
      at = t + dt
    const version = history.find((x) => x.at > t)?.before ?? latest
    if (c !== version) {
      c = version
      recipes = new Map(c.recipes.map((r) => [r.id, r]))
      items = new Map(c.items.map((i) => [i.id, i]))
    }
    const b = c.balance
    if (at >= nextExpiry) {
      expire(p, at)
      nextExpiry = Math.min(
        Infinity,
        ...p.inventory.filter((b) => !b.expired).map((b) => b.expires ?? Infinity),
      )
    }
    const busy = p.jobs.filter((j) => j.pausedAt || (j.start <= t && j.end > t))
    let free = slots.slots - new Set(busy.map((j) => j.slot)).size
    const usage: Counts = {}
    for (const j of busy) if (j.machine) add(usage, j.machine)
    let managed = false,
      supplied = false,
      served = false
    for (const e of employees) {
      if (e.training) {
        e.training -= dt
        if (e.training <= 0) {
          delete e.training
          employeeXp(e, 100)
          e.status = 'Đã học xong'
        }
        continue
      }
      if (!allowed(e)) continue
      const a = e.task!,
        r = recipes.get(a.recipe),
        selling = e.role === 0
      if (e.role === 2 || e.role === 5) continue
      if (
        offline &&
        !(selling
          ? prefs.autoSellEnabled
          : prefs.autoProductionEnabled && prefs.produce.includes(a.recipe))
      ) {
        stop(e, 'Đã tắt lịch ngoại tuyến')
        continue
      }
      if (!valid(r)) {
        stop(e, 'Công thức đang đóng')
        continue
      }
      const m = machines.find((x) => x.id === a.machine)
      const deal = selling ? buyer(t, e) : undefined
      if (selling && !deal) {
        stop(e, 'Hết hàng, giá cao hoặc chạm mức giữ')
        continue
      }
      if (!selling) {
        if (free <= 0 || (m && usage[m.id] >= m.capacity)) {
          stop(e, 'Chờ ô trống')
          continue
        }
        if (m && !(o.machines[m.id] > 0)) {
          stop(e, 'Cần sửa thiết bị')
          continue
        }
        if (quantity(p, r.id) >= Math.min(a.target, prefs.targets?.[r.id] ?? Infinity)) {
          stop(e, 'Đủ tồn mục tiêu')
          continue
        }
        if (reserved(p) >= slots.capacity) {
          stop(e, 'Kho đầy')
          continue
        }
        if (!can(r)) {
          stop(e, 'Hết nguyên liệu phù hợp')
          continue
        }
        if (a.minQuality) {
          const copy = { ...p, inventory: p.inventory.map((b) => ({ ...b })) }
          if (
            craft(copy, r, c, 1, m, Math.round((e.skill + e.accuracy - 150) / 8)).quality < a.minQuality
          ) {
            stop(e, 'Chưa đạt chất lượng')
            continue
          }
        }
      }
      const pay =
        Math.ceil((e.balanceMs + e.wage * Math.min(dt, a.remaining)) / 3600000) + (m?.cost ?? 0)
      if (p.coins - pay < (prefs.reserve ?? 0) || o.usedBudget + pay > (prefs.budget ?? Infinity)) {
        stop(e, 'Thiếu lương hoặc đã chạm ngân sách')
        continue
      }
      const manager = employees.find((x) => x.role === 5 && allowed(x)),
        stock = employees.find((x) => x.role === 2 && allowed(x))
      if (
        !managed &&
        manager &&
        p.coins - pay - 1 >= (prefs.reserve ?? 0) &&
        o.usedBudget + pay + 1 <= (prefs.budget ?? Infinity)
      )
        managed = work(at, manager, Math.min(dt, manager.task!.remaining))
      if (
        !selling &&
        !supplied &&
        stock &&
        p.coins - pay - 1 >= (prefs.reserve ?? 0) &&
        o.usedBudget + pay + 1 <= (prefs.budget ?? Infinity)
      )
        supplied = work(at, stock, Math.min(dt, stock.task!.remaining))
      const rate =
        eff(e) *
        (managed ? 1.08 : 1) *
        (selling
          ? world(t).visitors * e.capacity * (offline ? b.offlineSalesEfficiency : 1)
          : speed(p, r.trade, t) *
            (m?.speed || 1) *
            (supplied ? 1.06 : 1) *
            (offline ? b.offlineProductionEfficiency : 1))
      const goal = selling ? 30000 : r.seconds * 1000
      const ms = Math.min(dt, a.remaining, Math.ceil((goal - a.work) / rate))
      if (!work(at, e, ms)) continue
      if (!selling) {
        free--
        if (m) add(usage, m.id)
      }
      a.work += ms * rate
      served = true
      if (a.work >= goal) {
        a.work = 0
        if (deal) sell(at, deal, e)
        else {
          if (m) spend(at, m.cost, false)
          make(at, r, e)
        }
        if (managed && manager && working(manager)) unit(manager)
        if (!selling && supplied && stock && working(stock)) unit(stock)
      }
      if (!a.remaining) e.status = 'Hết ca'
    }
    for (const e of employees)
      if ((e.role === 2 || e.role === 5) && allowed(e) && !served) e.status = 'Chờ việc'
    if (baseMake && prefs.produce.length) {
      for (let j = 0; j < free; j++) {
        let line = lines[j],
          r = recipes.get(line?.recipe)
        const ready = (r?: Recipe): r is Recipe =>
          valid(r) &&
          prefs.produce.includes(r.id) &&
          quantity(p, r.id) < (prefs.targets?.[r.id] ?? Infinity) &&
          can(r)
        if (!ready(r)) {
          const plans = prefs.produce
            .map((id) => recipes.get(id))
            .filter(ready)
            .sort((a, b) => demand(b.id, t) - demand(a.id, t))
          if (!plans.length) break
          r =
            plans.find((v) => demand(v.id, t) > quantity(p, v.id)) ?? plans[o.rotation++ % plans.length]
          line = lines[j] = { recipe: r.id, work: 0 }
        }
        if (reserved(p) >= slots.capacity) break
        line.work += dt
        const goal = Math.ceil(
          (r.seconds * 1000) / (b.offlineProductionEfficiency * speed(p, r.trade, t)),
        )
        if (line.work >= goal) {
          make(at, r)
          line.work -= goal
          line.recipe = prefs.produce[o.rotation++ % prefs.produce.length]
        }
      }
    }
    if (baseSell && prefs.sell.length) {
      o.service += dt
      const interval = Math.ceil(30000 / b.offlineSalesEfficiency)
      if (o.service >= interval) {
        const deal = buyer(at)
        if (deal) sell(at, deal)
        else o.saleTurn++
        o.service -= interval
      }
    }
    t = at
    if (
      !served &&
      !employees.some((e) => e.training) &&
      !baseMake &&
      !baseSell &&
      !employees.some((e) => e.role === 0 && allowed(e)) &&
      !p.jobs.some((j) => j.end > t && !j.pausedAt) &&
      !history.some((x) => x.at > t)
    )
      break
  }
  expire(p, end)
  if (offline && now >= limit) reasons.add('Đã đạt giới hạn 4 giờ')
  if (!prefs.autoProductionEnabled || !prefs.produce.length)
    reasons.add('Không có lịch sản xuất tự động')
  else if (
    !prefs.produce.some((id) => {
      const r = recipes.get(id)
      return valid(r) && can(r)
    })
  )
    reasons.add('Hết nguyên liệu phù hợp')
  if (!prefs.autoSellEnabled || !prefs.sell.length) reasons.add('Không có mặt hàng tự bán')
  else if (!prefs.sell.some((x) => quantity(p, x.id) > x.keep))
    reasons.add('Đã chạm mức giữ lại hoặc hết hàng')
  else if (!out.revenue) reasons.add('Chưa có khách phù hợp')
  if (reserved(p) >= slots.capacity) reasons.add('Kho đầy')
  out.pending = [
    ...employees.filter((e) => e.task?.work || e.training).map((e) => e.name + ' · ' + e.status),
    ...p.jobs.map((j) => items.get(j.itemId)?.name || j.itemId),
    ...Object.values(lines)
      .filter((l) => l.work)
      .map((l) => items.get(l.recipe)?.name || l.recipe),
  ]
  out.reason = [...reasons].join(' · ') || 'Bạn đã trở lại'
  for (const b of p.inventory) if (!b.expired) add(out.left, b.itemId, b.qty)
  return out
}
export function away(p: Player, c: Content, now: number) {
  return run(p, c, now, true, p.lastSeenAt + Math.min(cap, c.balance.offlineMaxDuration))
}
export function activate(p: Player, now: number) {
  if (p.offlineSessionId) p.ops.usedBudget = 0
  p.ops.offlineCutoffAt = now + cap
  p.ops.onlineUntil = now + 45000
  p.ops.activeSince = now
  p.offlineSessionId = ''
  p.offlineStartedAt = 0
}
export function arrive(p: Player, c: Content, now: number) {
  if (now <= p.lastSeenAt) return
  const o = p.ops
  if (p.level) {
    const offline = !!p.offlineSessionId || now - p.lastSeenAt >= 45000 || now > o.onlineUntil
    if (offline && !p.offlineSessionId) {
      p.offlineStartedAt = p.town?.anchor ?? p.lastSeenAt
      o.offlineCutoffAt = p.offlineStartedAt + Math.min(cap, c.balance.offlineMaxDuration)
      p.offlineSessionId = randomUUID()
      o.usedBudget = 0
    }
    const limit = offline ? o.offlineCutoffAt : now
    const a = run(p, c, now, offline, limit)
    const skip = now - p.lastSeenAt - a.credited
    if (skip > 0) {
      for (const j of p.jobs)
        if (!j.pausedAt && j.end > limit) {
          j.start += skip
          j.end += skip
        }
      for (const b of p.inventory) if (!b.expired && b.expires) b.expires += skip
    }
    o.age += a.credited
    if (
      offline &&
      a.credited > 0 &&
      (p.report ||
        a.wages ||
        a.revenue ||
        a.xp ||
        (a.actual >= 45000 &&
          (p.settings.autoProductionEnabled || p.settings.autoSellEnabled || a.actual >= 300000)))
    ) {
      const prev = p.report
      if (prev) {
        for (const key of [
          'revenue',
          'cost',
          'inputs',
          'xp',
          'actual',
          'credited',
          'operating',
          'wages',
        ] as const)
          a[key] = (a[key] || 0) + (prev[key] || 0)
        for (const key of ['made', 'sold', 'careerXp', 'employees'] as const)
          for (const [id, n] of Object.entries(prev[key] || {})) add(a[key]!, id, n)
        a.worked = [...new Set([...(prev.worked || []), ...a.worked!])]
        a.id = prev.id
      }
      p.report = a
    }
    if (offline && p.report) p.report.actual = now - Math.max(p.offlineStartedAt, o.lastClaimAt || 0)
    if (!offline) o.onlineUntil = Math.min(now + 45000, o.activeSince + 300000)
    p.lastSeenAt = now
    p.lastProcessedAt = now
    return a
  }
  p.lastSeenAt = now
  p.lastProcessedAt = now
}
