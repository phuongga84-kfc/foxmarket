import { it, expect, describe } from 'vitest'
import { initial, away, arrive, put } from '../apps/api/src/economy'
import { act } from '../apps/api/src/game'
import { seed } from '../packages/game-config'
import { quantity } from '../packages/shared'
function setup(n = 500) {
  const p = initial('p', 0)
  p.trade = 0
  p.level = 3
  p.quest = 10
  p.recipes.gingerjam = { found: true, made: 0, score: 90 }
  p.settings = {
    autoSellEnabled: true,
    autoProductionEnabled: false,
    produce: ['gingerjam'],
    sell: [{ id: 'gingerjam', price: 400, keep: 0 }],
  }
  if (n) put(p, { itemId: 'gingerjam', cost: 110, quality: 85, qty: n })
  return p
}
describe('Ngoại tuyến', () => {
  for (const mins of [30, 60, 180, 240, 241, 480, 1440])
    it(mins + ' phút', () => {
      const p = setup(),
        now = mins * 60000
      arrive(p, seed, now)
      const r = p.report!,
        sales = Math.floor((Math.min(mins, 240) * 60) / 75)
      expect(r.actual).toBe(now)
      expect(r.credited).toBe(Math.min(now, 14400000))
      expect(r.sold.gingerjam).toBe(sales)
      expect(r.xp).toBe(7 * sales)
      expect(r.cost).toBe(110 * sales)
      expect(quantity(p)).toBe(500 - sales)
      expect(p.coins).toBe(0)
      act(p, seed, 'claim', { id: r.id }, now)
      expect(p.coins).toBe(400 * sales)
      expect(() => act(p, seed, 'claim', { id: r.id }, now)).toThrow()
      for (let i = 0; i < 10; i++) arrive(p, seed, now + i)
      expect(p.report).toBeUndefined()
      expect(p.coins).toBe(sales * 400)
    })
  it('hết hàng và giữ lại', () => {
    const p = setup(4)
    p.settings.sell[0].keep = 2
    expect(away(p, seed, 14400000).sold.gingerjam).toBe(2)
    expect(quantity(p)).toBe(2)
    p.settings.sell[0].keep = 0
    expect(away(p, seed, 3600000).sold.gingerjam).toBe(2)
    expect(away(p, seed, 3600000).revenue).toBe(0)
  })
  it('kho đầy, tắt tự động bán và làm', () => {
    const p = setup()
    p.settings.autoSellEnabled = false
    expect(away(p, seed, 99999999).reason).toContain('Kho đầy')
    expect(quantity(p)).toBe(500)
  })
  it('giới hạn theo thời điểm sản xuất, tôn trọng nguyên liệu và số ô', () => {
    const p = setup(0)
    p.level = 1
    for (const id of ['ginger', 'sugar']) put(p, { itemId: id, qty: 6, quality: 80, cost: 50 })
    expect(away(p, seed, 3600000).made).toEqual({})
    p.settings.autoProductionEnabled = true
    const a = away(p, seed, 50000)
    expect(a.made.gingerjam).toBe(2)
    expect(a.inputs).toBe(200)
    const r = away(p, seed, 3600000)
    expect(r.made.gingerjam).toBe(4)
    expect(r.reason).toContain('Hết nguyên liệu')
    expect(quantity(p, 'sugar')).toBe(0)
    expect(quantity(p, 'ginger')).toBe(0)
  })
  it('không bán giá quá cao, không tính thời gian đã dùng hoặc đồng hồ lùi', () => {
    const p = setup(10)
    p.settings.sell[0].price = 10000
    arrive(p, seed, 99999999)
    expect(p.report?.revenue).toBe(0)
    const old = structuredClone(p)
    arrive(p, seed, 0)
    expect(p).toEqual(old)
  })
  it('không dùng ô đang bận, không tạo thêm sản phẩm sau 4 giờ', () => {
    const p = setup(0)
    p.level = 1
    p.settings.autoProductionEnabled = true
    for (const id of ['ginger', 'sugar']) put(p, { itemId: id, qty: 3, quality: 75, cost: 50 })
    p.jobs.push({
      itemId: 'gingerjam',
      quality: 70,
      qty: 1,
      cost: 100,
      id: 'a',
      slot: 0,
      start: 0,
      end: 14400000 - 10000,
    })
    expect(away(p, seed, 86400000).made).toEqual({})
    expect(quantity(p)).toBe(6)
  })
})
