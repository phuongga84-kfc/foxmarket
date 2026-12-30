import { expanded as c, candidates } from '../packages/game-config/expansion'
import { starter, reserved, quantity } from '../packages/shared'
import { initial, arrive, put } from '../apps/api/src/economy'
import { act } from '../apps/api/src/game'
import { activate } from '../apps/api/src/simulation'
import { writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { defaults } from '../apps/api/src/town/store'

// Synthetic endowments isolate the operation of a shop. No DB or network.
type Run = {
  name: string
  level: number
  roles: number[]
  minutes: number
  away?: boolean
  stock?: number
  target?: number
  multi?: boolean
  resale?: boolean
}
const cases: Run[] = [
  { name: 'Mới tập bán', level: 1, roles: [0], minutes: 10, stock: 5 },
  { name: 'Chơi ngắn', level: 2, roles: [0, 1], minutes: 15 },
  { name: 'Chuyên nghề', level: 3, roles: [0, 1], minutes: 60 },
  { name: 'Ba nghề', level: 5, roles: [0, 1, 3, 4], minutes: 60, multi: true },
  { name: 'Tập trung sản xuất', level: 4, roles: [1, 2], minutes: 60, target: 100 },
  { name: 'Nhập thành phẩm bán lại', level: 3, roles: [0], minutes: 60, stock: 120, resale: true },
  { name: 'Vắng mặt', level: 5, roles: [0, 1], minutes: 240, away: true },
  { name: 'Cửa hàng lớn', level: 5, roles: [0, 1], minutes: 60 },
  { name: 'Đủ sáu vai trò', level: 5, roles: [0, 1, 2, 3, 4, 5], minutes: 60, multi: true },
]
const lines = [
  '# Chín cách vận hành sạp',
  '',
  'Thử bằng máy mô phỏng của API, không kết nối dữ liệu người chơi. Mỗi sạp có sẵn cấp, vốn và công thức. Thời lượng và lượng hàng khác nhau, không xếp hạng các hàng theo lợi nhuận. Số dư đầu cho chi phí là 100.000 xu. Giá chào bằng 95% mức cơ sở. Cột lãi trừ giá vốn món bán, lương và phí tuyển. Vốn trong thành phẩm chưa bán vẫn ở kho. Không trừ chi phí lên cấp, nghiên cứu hoặc khấu hao.',
  '',
  '|Kiểu chơi|Phút|Cấp|Nhân sự|Làm|Bán|Tồn thành phẩm|Lương|Lãi|',
  '|---|---:|---:|---:|---:|---:|---:|---:|---:|',
]
for (const row of cases) {
  const p = initial('demo', 0),
    ids = (row.multi ? [0, 1, 6] : [0]).map((i) => starter[i]),
    cap = c.balance.levels[row.level - 1].capacity
  p.level = row.level
  p.trade = 0
  p.quest = 10
  p.coins = 100000
  const recipes = ids.map((id) => c.recipes.find((r) => r.id === id)!)
  const price = (id: string) => c.items.find((i) => i.id === id)!.price
  const units = Math.min(
    500,
    Math.floor(
      (cap - 10) /
        recipes.reduce((sum, r) => sum + Object.values(r.needs).reduce((a, b) => a + b, 0), 0),
    ),
  )
  for (const r of recipes) {
    p.recipes[r.id] = { found: true, made: 0, score: 100 }
    if (row.stock) {
      const cost = row.resale
        ? Math.ceil(price(r.id) * 0.8)
        : Object.entries(r.needs).reduce((v, [id, n]) => v + n * price(id), 0)
      put(p, { itemId: r.id, cost, qty: row.stock, quality: 80 })
    } else
      for (const [itemId, n] of Object.entries(r.needs))
        put(p, { itemId, qty: n * units, cost: price(itemId), quality: 80 })
  }
  p.settings = {
    autoSellEnabled: true,
    autoProductionEnabled: true,
    produce: ids,
    sell: ids.map((id) => ({ id, price: Math.round(price(id) * 0.95), keep: 0 })),
  }
  assert(reserved(p) <= cap)
  for (const role of row.roles) {
    const { id } = candidates(0)[role]
    act(p, c, 'hire', { id }, 0)
    act(
      p,
      c,
      'assign',
      {
        id,
        recipe: ids[role === 3 ? 1 : role === 4 ? 2 : 0],
        limit: 500,
        target: row.target || 10,
        minQuality: 0,
        minutes: 60,
        priority: 2,
        machine: '',
        offline: true,
      },
      0,
    )
  }
  const hiring = 100000 - p.coins,
    ms = row.minutes * 60000
  if (row.away) {
    arrive(p, c, ms)
    if (p.report) act(p, c, 'claim', { id: p.report.id }, ms)
  } else
    for (let n = 0; n < ms; n += 15000) {
      if (n % 150000 === 0) activate(p, n)
      arrive(p, c, n + 15000)
      assert(reserved(p) <= cap)
    }
  const wages = p.ops.staff.reduce((n, e) => n + e.paid, 0),
    profit = p.stats.revenue - p.stats.cost - wages - hiring
  assert(p.coins >= 0 && reserved(p) <= cap && p.inventory.every((b) => b.qty > 0))
  lines.push(
    '| ' +
      [
        row.name,
        row.minutes,
        row.level,
        row.roles.length,
        ids.reduce((n, id) => n + p.recipes[id].made, 0),
        p.stats.sold,
        ids.reduce((n, id) => n + quantity(p, id), 0),
        wages,
        Math.round(profit),
      ].join(' | ') +
      ' |',
  )
}
lines.push(
  '',
  'Vai trò có lịch tối đa một giờ, kể cả khi chủ sạp vắng bốn giờ. Nghề phụ chăm cây và đóng giỏ. Kịch bản nhập hàng giả định giá mua bằng 80% giá cơ sở và bán cho NPC. Với ký gửi giữa người chơi, bên bán còn chịu phí ' +
    defaults.fee +
    '% theo cấu hình mặc định. Dùng kiểm thử tích hợp riêng để kiểm tra chuyển tài sản thực sự giữa hai bên.',
)
writeFileSync('docs/PROFILES.md', lines.join('\n') + '\n')
