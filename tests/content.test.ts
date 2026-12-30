import { expect, it } from 'vitest'
import { seed } from '../packages/game-config'
import { quantity, unlocked } from '../packages/shared'
import { arrive, initial, put } from '../apps/api/src/economy'
import { act, view } from '../apps/api/src/game'
it('26 nguyên liệu, ID duy nhất, ba nhóm đủ 8 công thức', () => {
  expect(seed.items.filter((i) => i.kind === 'raw')).toHaveLength(26)
  expect(new Set(seed.items.map((i) => i.id)).size).toBe(50)
  for (const trade of [0, 1, 2]) expect(seed.recipes.filter((r) => r.trade === trade)).toHaveLength(8)
})
for (const r of seed.recipes)
  it('khám phá, chơi và làm ' + r.name, () => {
    let now = 1000
    const p = initial('tester', now)
    p.quest = 10
    p.level = 1
    p.xp = 100
    p.coins = 5000
    p.trade = -1
    if (r.requires) p.recipes[r.requires] = { made: 0, score: 90, found: true }
    expect(view(p, seed, now, false).recipes.find((x) => x.id === r.id)?.needs).toBeUndefined()
    act(p, seed, 'hint', { id: r.id }, now)
    expect(view(p, seed, now, false).recipes.find((x) => x.id === r.id)?.needs).toEqual(r.needs)
    for (const [id, n] of Object.entries(r.needs)) act(p, seed, 'buy', { id, qty: n * 2 }, now)
    act(p, seed, 'research', { tech: r.tech, needs: r.needs }, now)
    expect(p.game?.recipeId).toBe(r.id)
    for (let i = 0; i < 4; i++) {
      const { step, id } = p.game!
      now += step.type === 'time' ? Math.round((step.period * (1 + step.target / 100)) / 2) : 500
      act(p, seed, 'move', { id, token: step.token, value: step.target }, now)
    }
    expect(unlocked(p, r.id)).toBe(true)
    act(p, seed, 'produce', { id: r.id, qty: 1 }, now)
    expect(p.jobs[0].quality).toBeLessThanOrEqual(seed.balance.quality.cap)
    act(p, seed, 'collect', { id: p.jobs[0].id }, now + r.seconds * 1000)
    expect(quantity(p, r.id)).toBe(1)
    expect(quantity(p)).toBe(1)
  })
it('luyện tập không mở khóa hoặc trừ nguyên liệu', () => {
  const p = initial('p', 0)
  p.level = 1
  p.trade = 1
  act(p, seed, 'play', { id: 'mum', practice: true }, 0)
  for (let i = 0; i < 4; i++) {
    const { step, id } = p.game!
    act(p, seed, 'move', { id, token: step.token, value: step.target }, 1000 + i * 1000)
  }
  expect(p.result?.win).toBe(true)
  expect(unlocked(p, 'mum')).toBe(false)
  expect(p.inventory).toHaveLength(0)
})
it('3 ô làm đồng thời, chờ đúng lượt và dừng ở mốc 4 giờ', () => {
  const p = initial('p', 0)
  p.level = 1
  p.coins = 65000
  act(p, seed, 'upgrade', {}, 0)
  act(p, seed, 'upgrade', {}, 0)
  expect(p.level).toBe(3)
  expect(p.coins).toBe(0)
  p.recipes.gingerjam = { found: true, made: 0, score: 80 }
  for (const id of ['ginger', 'sugar']) put(p, { itemId: id, qty: 8, cost: 30, quality: 80 })
  for (let i = 0; i < 4; i++) act(p, seed, 'produce', { id: 'gingerjam', qty: 1 }, 0)
  expect(p.jobs.map((j) => j.start)).toEqual([0, 0, 0, 10000])
  p.jobs[3].end = 14410000
  arrive(p, seed, 86400000)
  expect(p.jobs[3].end).toBe(86410000)
  expect(() => act(p, seed, 'collect', { id: p.jobs[3].id }, 86400000)).toThrow()
})
