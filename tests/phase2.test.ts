import { it, expect, describe } from 'vitest'
import * as fc from 'fast-check'
import { expanded as c, candidates, skills, machines } from '../packages/game-config/expansion'
import { careerLevel, quantity, unlocked, type Player } from '../packages/shared'
import { initial, arrive, put, take } from '../apps/api/src/economy'
import { act, view } from '../apps/api/src/game'
import { activate, cap } from '../apps/api/src/simulation'
import { market, world, volumes, award, cycle, dayMs } from '../apps/api/src/world'
const id = 'gingerjam'
export function sample(n = 10) {
  const p = initial('test', 0)
  p.level = 5
  p.trade = 0
  p.coins = 100000
  p.quest = 10
  p.recipes[id] = { found: true, score: 90, made: 0 }
  for (const itemId of ['ginger', 'sugar']) if (n) put(p, { itemId, qty: n, cost: 55, quality: 80 })
  p.settings = {
    autoSellEnabled: true,
    autoProductionEnabled: true,
    produce: [id],
    sell: [{ id, price: 370, keep: 0 }],
  }
  return p
}
function employ(p: Player, role: number, extra = {}, at = 0) {
  const a = candidates(at)[role]
  act(p, c, 'hire', { id: a.id }, at)
  const task = {
    id: a.id,
    recipe: id,
    machine: '',
    limit: 10000,
    target: 10000,
    minQuality: 0,
    priority: 3,
    minutes: 1440,
    offline: true,
    ...extra,
  }
  act(p, c, 'assign', task, at)
  return task
}
it('Danh mục, thời gian và định nghĩa', () => {
  expect(new Set(c.recipes.map((i) => i.id)).size).toBeGreaterThanOrEqual(100)
  expect(new Set(c.items.map((i) => i.id)).size).toBe(c.items.length)
  expect(skills).toHaveLength(48)
  expect(machines).toHaveLength(24)
  for (let i = 0; i < 8; i++)
    expect(c.recipes.filter((x) => x.trade === i).length).toBeGreaterThanOrEqual(10)
  expect(c.balance.levels.map((x) => x.capacity)).toEqual([50, 150, 500, 2000, 10000])
  expect(new Set(Array.from({ length: 30 }, (_, i) => world((i * dayMs) / 4).weather)).size).toBe(7)
  expect(new Set(Array.from({ length: 7 }, (_, i) => world(i * dayMs).event)).size).toBe(7)
})
describe('Thử nghiệm và kiểm chứng 100 công thức', () => {
  for (const r of c.recipes)
    it(r.name, () => {
      let t = (r.festival ?? 0) * dayMs
      const p = sample(0)
      p.recipes = {}
      p.trade = r.trade
      award(p, r.trade, 240)
      if (r.requires) p.recipes[r.requires] = { found: true, made: 1, score: 90 }
      if (r.artisan) {
        p.ops.careers[r.trade].mission = true
        act(p, c, 'mentor', { id: r.id }, t)
      }
      if (r.secret) {
        act(p, c, 'hint', { id: r.id }, t)
        const row = view(p, c, t, false).recipes.find((x) => x.id === r.id)!
        expect(row.needs).toBeUndefined()
        expect(row.tech).toBeUndefined()
      }
      for (const [itemId, n] of Object.entries(r.needs))
        put(p, { itemId, qty: n * 3, cost: 20, quality: 80 })
      for (let j = 0; j < (r.stages || 1); j++)
        act(p, c, 'research', { needs: r.needs, tech: r.tech }, t)
      expect(p.game?.recipeId).toBe(r.id)
      for (let j = 0; j < 4; j++) {
        const { id, step } = p.game!
        t += step.type === 'time' ? Math.round((step.period * (1 + step.target / 100)) / 2) : 500
        act(p, c, 'move', { id, token: step.token, value: step.target }, t)
      }
      expect(unlocked(p, r.id)).toBe(true)
      expect(p.result?.events).toHaveLength(4)
      act(p, c, 'produce', { id: r.id, qty: 1 }, t)
      act(p, c, 'collect', { id: p.jobs[0].id }, p.jobs[0].end)
      expect(quantity(p, r.id)).toBe(1)
    })
})
it('Cấp, kỹ năng, giới hạn, biến thể', () => {
  const p = sample(),
    content = structuredClone(c)
  const learn = (id: string) => act(p, c, 'skill', { id, trade: 0 }, 0)
  expect(() => learn('creative')).toThrow()
  learn('study')
  expect(() => learn('speed')).toThrow()
  award(p, 0, 240)
  learn('quality')
  learn('creative')
  const v = { base: id, addon: 'egg', pack: 1, name: 'Mứt gừng hội xuân' }
  for (const itemId of [id, 'egg']) put(p, { itemId, qty: 2, cost: 50, quality: 70 })
  expect(() => act(p, content, 'variant', { ...v, price: 1 }, 0)).toThrow()
  expect(() => act(p, content, 'variant', { ...v, addon: 'clay' }, 0)).toThrow()
  act(p, content, 'variant', v, 0)
  expect(unlocked(p, p.ops.variants[0].id)).toBe(true)
  expect(() => act(p, content, 'variant', v, 0)).toThrow()
  award(p, 0, 500000)
  expect(careerLevel(p.ops.careers[0].xp)).toBe(50)
})
it('Yêu cầu tiền nhiệm, sự kiện và nghệ nhân', () => {
  const p = sample()
  award(p, 0, 500)
  for (const id of ['five', 'garden', 'orchid']) {
    const r = c.recipes.find((r) => r.id === id)!
    for (const [itemId, n] of Object.entries(r.needs)) put(p, { itemId, qty: n, cost: 70, quality: 70 })
    expect(() => act(p, c, 'research', { needs: r.needs, tech: r.tech }, dayMs)).toThrow()
  }
})
for (const mins of [1, 30, 60, 120, 180, 239, 240, 241, 480, 1440, 10080, 43200])
  it('Giới hạn toàn cửa hàng ' + mins + ' phút', () => {
    const p = sample(4000)
    employ(p, 1)
    employ(p, 1, {}, 900000)
    employ(p, 0)
    employ(p, 5)
    employ(p, 2)
    const now = mins * 60000
    arrive(p, c, now)
    const a = p.report!
    expect(a.credited).toBe(Math.min(now, cap))
    if (mins > 1) expect(a.revenue).toBeGreaterThan(0)
    else expect(a.revenue).toBeGreaterThanOrEqual(0)
    expect(a.wages).toBeGreaterThan(0)
    expect(
      p.ops.staff.every((e) => e.worked <= cap && e.paid === Math.ceil((e.worked * e.wage) / 3600000)),
    ).toBe(true)
    const units = p.ops.staff.map((e) => e.units),
      wealth = p.coins,
      stock = quantity(p)
    act(p, c, 'claim', { id: a.id }, now)
    expect(p.coins).toBe(wealth + a.revenue)
    if (now >= cap) {
      for (const t of [now + 1, now + 90000, now + 2 * cap]) arrive(p, c, t)
      expect(p.ops.staff.map((e) => e.units)).toEqual(units)
      expect(quantity(p)).toEqual(stock)
      expect(p.report).toBeUndefined()
    }
  })
it('Cùng điều kiện 4 giờ và 24 giờ cho kết quả bằng nhau', () => {
  const p = sample(3000)
  employ(p, 1)
  employ(p, 0)
  const q = structuredClone(p)
  arrive(p, c, cap)
  arrive(q, c, cap * 6)
  for (const k of [
    'xp',
    'revenue',
    'wages',
    'operating',
    'cost',
    'made',
    'sold',
    'left',
    'pending',
    'careerXp',
    'employees',
  ] as const)
    expect(p.report![k]).toEqual(q.report![k])
  expect(p.ops.staff).toEqual(q.ops.staff)
})
it('Ca trực tuyến tạo nhiều hàng và kinh nghiệm hơn', () => {
  const p = sample(2000)
  employ(p, 1)
  employ(p, 0)
  const q = structuredClone(p)
  for (let i = 0; i < 120; i++) {
    activate(p, i * 15000)
    arrive(p, c, (i + 1) * 15000)
  }
  arrive(q, c, 1800000)
  expect(p.stats.revenue).toBeGreaterThan(q.report!.revenue)
  expect(p.recipes[id].made).toBeGreaterThan(q.report!.made[id])
  expect(p.xp).toBeGreaterThan(q.report!.xp)
})
it('Tuyển, đổi ca, giới hạn, học, lương, nghỉ việc', () => {
  const p = sample()
  p.level = 1
  const task = employ(p, 1),
    e = p.ops.staff[0]
  expect(() => employ(p, 0)).toThrow()
  expect(() => act(p, c, 'assign', task, 0)).toThrow()
  act(p, c, 'train', { id: e.id }, 0)
  arrive(p, c, 60000)
  expect(e.level).toBe(2)
  act(p, c, 'pause', { id: e.id }, 60000)
  arrive(p, c, 90000)
  expect(e.paid).toBe(0)
  act(p, c, 'pause', { id: e.id }, 90000)
  arrive(p, c, 150000)
  expect(e.paid).toBeGreaterThan(0)
  act(p, c, 'fire', { id: e.id }, 150000)
  expect(p.ops.staff).toHaveLength(0)
})
it('Thiếu lương, tắt ca, thiếu kho, thiếu đầu vào, trần chi, số dư giữ lại', () => {
  for (const mode of ['cash', 'off', 'stock', 'inputs', 'budget', 'reserve', 'permission']) {
    const p = sample(mode === 'inputs' ? 0 : mode === 'stock' ? 5000 : 30)
    employ(p, 1, { offline: mode !== 'permission' })
    if (mode === 'cash') p.coins = 0
    if (mode === 'off') p.settings.autoProductionEnabled = false
    if (mode === 'reserve') p.settings.reserve = p.coins
    if (mode === 'budget') p.settings.budget = 0
    arrive(p, c, 600000)
    expect(p.ops.staff[0].paid).toBe(0)
    expect(p.report!.made).toEqual({})
  }
})
it('Thiết bị mòn, sửa máy, tồn kho mục tiêu và tạm dừng', () => {
  const p = sample(50)
  act(p, c, 'equip', { id: 'm01' }, 0)
  p.ops.machines.m01 = 1
  employ(p, 1, { machine: 'm01', target: 4 })
  p.settings.autoSellEnabled = false
  arrive(p, c, 60000)
  expect(p.report!.made[id]).toBe(1)
  expect(p.ops.machines.m01).toBe(0)
  act(p, c, 'repair', { id: 'm01' }, 60000)
  arrive(p, c, 180000)
  expect(quantity(p, id)).toBe(4)
  act(p, c, 'produce', { id, qty: 1 }, 180000)
  const job = { id: p.jobs[0].id }
  act(p, c, 'hold', job, 181000)
  expect(() => act(p, c, 'collect', job, 250000)).toThrow()
  act(p, c, 'hold', job, 250000)
  act(p, c, 'collect', job, 270000)
  expect(() => act(p, c, 'collect', job, 270000)).toThrow()
})
it('FEFO và không bán lô hết hạn', () => {
  const p = sample(0)
  p.settings.autoSellEnabled = false
  put(p, { itemId: id, qty: 1, cost: 500, quality: 80 }, 0, 2)
  put(p, { itemId: id, qty: 1, cost: 100, quality: 80 }, 0, 1)
  expect(take(p, id, 1).cost).toBe(100)
  arrive(p, c, cap)
  expect(quantity(p, id)).toBe(0)
  expect(() => take(p, id, 1)).toThrow()
})
it('Chỉ dùng khối lượng chợ đã đóng, có sàn và trần', () => {
  const copy = structuredClone(c),
    i = copy.items[2],
    q = market(i, 0, copy)
  volumes.set(copy, new Map([[0, { [i.id]: 1000 }]]))
  expect(market(i, 0, copy)).toEqual(q)
  expect(market(i, cycle, copy).price).toBeGreaterThan(market(i, cycle, c).price)
  fc.assert(
    fc.property(
      fc.integer({ min: 0, max: 1000000 }),
      fc.integer({ min: 0, max: c.items.length - 1 }),
      (n, j) => {
        const x = market(c.items[j], n * cycle, c)
        return x.price >= x.floor && x.price <= x.ceiling
      },
    ),
    { numRuns: 500 },
  )
})
it('Bất biến tiền, hàng và nhận thưởng một lần', () => {
  fc.assert(
    fc.property(fc.integer({ min: 1, max: 60 }), fc.integer({ min: 1, max: 3600 }), (n, secs) => {
      const p = sample(n)
      employ(p, 1)
      const start = p.coins
      arrive(p, c, 60000 + secs * 1000)
      const r = p.report!
      act(p, c, 'claim', { id: r.id }, p.lastSeenAt)
      expect(() => act(p, c, 'claim', { id: r.id }, p.lastSeenAt)).toThrow()
      expect(p.coins).toBe(start + r.revenue - (r.wages || 0))
      expect(quantity(p, 'ginger') + quantity(p, id) + (r.sold[id] || 0)).toBe(n)
      return p.coins >= 0 && p.inventory.every((b) => b.qty > 0)
    }),
    { numRuns: 45 },
  )
})
