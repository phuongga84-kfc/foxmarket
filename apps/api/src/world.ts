import {
  careerLevel,
  labels,
  type Content,
  type Item,
  type Player,
  type Operations,
  type Day,
  type Variant,
  type World,
  type Counts,
} from '../../../packages/shared'
export const dayMs = 1800000,
  cycle = 300000
const weather = ['Nắng', 'Nắng nhẹ', 'Nhiều mây', 'Mưa', 'Mưa lớn', 'Rét', 'Sương mù']
const events = [
  'Hội chợ hoa',
  'Khách đoàn',
  'Đơn hàng doanh nghiệp',
  'Thiếu hụt nguyên liệu',
  'Nhà cung cấp giảm giá',
  'Nhu cầu tăng đột biến',
  'Hội thi tay nghề',
]
export function world(now: number): World {
  const day = Math.floor(now / dayMs),
    part = Math.floor(now / (dayMs / 4)),
    from = day * dayMs,
    d = day % 15
  const weatherId = (part + Math.floor(day / 7)) % 7,
    eventId = day % 7
  return {
    day,
    date: d <= 7 ? 23 + d + ' tháng Chạp' : 'Mùng ' + (d - 7) + ' Tết',
    phase: ['Sáng', 'Trưa', 'Chiều', 'Tối'][part % 4],
    weatherId,
    weather: weather[weatherId],
    eventId,
    event: events[eventId],
    from,
    until: from + dayMs,
    visitors: [1, 1.05, 1, 0.9, 0.82, 0.96, 0.93][weatherId] * (eventId === 1 ? 1.12 : 1),
    growth: [1.05, 1.12, 1, 1.15, 0.95, 0.92, 0.98][weatherId],
  }
}
// Only completed market windows may affect a quote. Context stays on the server.
export const volumes = new WeakMap<Content, Map<number, Counts>>()
export function market(i: Item, now: number, c: Content) {
  const t = Math.floor(now / cycle),
    map = volumes.get(c),
    w = world(now)
  const k = i.id.length + i.id.charCodeAt(0) + i.trade
  const scarcity = (w.eventId === 3 ? 8 : w.eventId === 4 ? -8 : 0) + (w.weatherId - 3) * 1.5
  const demand = Math.round(
    100 +
      12 * Math.sin(t * 0.25 + k) +
      (w.weatherId === 5 && i.trade === 5 ? 16 : 0) +
      (w.eventId === 5 ? 9 : 0) +
      ([1, 2].includes(i.trade)
        ? w.day % 15 >= 8
          ? -6
          : w.day % 15 >= 5 || w.eventId === 0
            ? 15
            : 0
        : 0),
  )
  const supply = Math.round(100 + 10 * Math.cos(t * 0.28 + k) - scarcity)
  let flow = 0
  for (let l = 1; l <= 3; l++) flow += Math.min(300, map?.get(t - l)?.[i.id] ?? 0)
  const floor = Math.ceil(i.price * 0.8),
    ceiling = Math.floor(i.price * 1.2)
  const price = Math.min(
    ceiling,
    Math.max(
      floor,
      Math.round(
        i.price * (1 + (demand - supply) * 0.003 + (flow / 18000) * (i.kind === 'raw' ? 1 : -1)),
      ),
    ),
  )
  return { price, floor, ceiling, demand, supply }
}
export function quotes(c: Content, now: number) {
  return Object.fromEntries(
    c.items.map((i) => {
      const q = market(i, now, c),
        history = Array.from({ length: 9 }, (_, n) => market(i, now - (8 - n) * cycle, c).price)
      return [
        i.id,
        {
          ...q,
          history,
          trend: q.price > history[7] ? 'Tăng' : q.price < history[7] ? 'Giảm' : 'Ổn định',
        },
      ]
    }),
  )
}
export function operations(now: number, xp = 0, trade = -1): Operations {
  return {
    version: 2,
    careers: labels.map((_, i) => ({
      xp: trade === i ? xp : 0,
      points: careerLevel(trade === i ? xp : 0),
      skills: {},
      mission: false,
    })),
    research: 0,
    reputation: 50,
    loyalty: {},
    preservation: 0,
    staff: [],
    declined: [],
    machines: {},
    variants: [],
    days: [],
    messages: [],
    offlineCutoffAt: now + 14400000,
    activeSince: now,
    onlineUntil: 0,
    usedBudget: 0,
    baseWork: 0,
    rotation: 0,
    service: 0,
    saleTurn: 0,
    age: 0,
  }
}
export function award(p: Player, trade: number, xp: number) {
  const cr = p.ops.careers[trade]
  if (!cr) return
  cr.points += careerLevel(cr.xp + xp) - careerLevel(cr.xp)
  cr.xp += xp
  p.xp += xp
}
export function daily(p: Player, now: number) {
  const day = Math.floor(now / dayMs)
  let d = p.ops.days.find((k) => k.day === day)
  if (!d) {
    d = {
      day,
      revenue: 0,
      cost: 0,
      wages: 0,
      operating: 0,
      purchases: 0,
      equipment: 0,
      repair: 0,
      other: 0,
      online: 0,
      offline: 0,
      sold: {},
      margin: {},
      made: 0,
    } satisfies Day
    p.ops.days.unshift(d)
    p.ops.days.length = Math.min(30, p.ops.days.length)
  }
  return d
}
export function sale(
  p: Player,
  now: number,
  id: string,
  n: number,
  revenue: number,
  cost: number,
  offline = false,
) {
  const d = daily(p, now)
  d.revenue += revenue
  d.cost += cost
  d[offline ? 'offline' : 'online'] += revenue
  d.sold[id] = (d.sold[id] || 0) + n
  d.margin[id] = (d.margin[id] || 0) + revenue - cost
}
export const additives = [
  ['gac', 'egg'],
  ['wire', 'fert'],
  ['red', 'paint'],
  ['honey', 'nut'],
  ['cord', 'silk'],
  ['honey', 'orange'],
  ['red', 'silk'],
  ['paint', 'cord'],
]
export function includeVariant(c: Content, v: Variant) {
  const base = c.recipes.find((i) => i.id === v.base)!,
    item = c.items.find((i) => i.id === v.base)!,
    add = c.items.find((i) => i.id === v.addon)!
  const needs = { ...base.needs, [v.addon]: (base.needs[v.addon] || 0) + 1 }
  c.recipes.push({
    ...base,
    needs,
    id: v.id,
    name: v.name,
    seconds: base.seconds + 6,
    variantOf: base.id,
    secret: false,
    artisan: false,
    festival: undefined,
    active: base.active && add.active,
  })
  c.items.push({
    ...item,
    id: v.id,
    name: v.name,
    price: item.price + add.price + 120,
    active: item.active && add.active,
  })
}
export function speed(p: Player, t: number, now: number) {
  const career = p.ops.careers[t]
  return (
    (1 + 0.06 * (career.skills.speed || 0) + 0.005 * (careerLevel(career.xp) - 1)) *
    (t === 1 ? world(now).growth : 1)
  )
}
