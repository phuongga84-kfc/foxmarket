import { expanded as c, candidates } from '../packages/game-config/expansion'
import { starter, trades, quantity } from '../packages/shared'
import { market, cycle } from '../apps/api/src/world'
import { initial, arrive, put } from '../apps/api/src/economy'
import { act } from '../apps/api/src/game'
import { activate } from '../apps/api/src/simulation'
import { writeFileSync } from 'node:fs'
function scenario(t: number, offline: boolean) {
  const p = initial('sim', 0),
    id = starter[t],
    r = c.recipes.find((x) => x.id === id)!,
    i = c.items.find((x) => x.id === id)!
  p.coins = 100000
  p.quest = 10
  p.trade = t
  p.level = 5
  p.recipes[id] = { score: 100, made: 0, found: true }
  for (const [itemId, n] of Object.entries(r.needs))
    put(p, { itemId, cost: c.items.find((x) => x.id === itemId)!.price, quality: 80, qty: n * 500 })
  p.settings = {
    sell: [{ id, price: Math.round(i.price * 0.95), keep: 0 }],
    produce: [id],
    autoProductionEnabled: true,
    autoSellEnabled: true,
  }
  for (const e of candidates(0).slice(0, 2)) {
    act(p, c, 'hire', { id: e.id }, 0)
    act(
      p,
      c,
      'assign',
      {
        id: e.id,
        recipe: id,
        limit: 500,
        target: 10,
        minQuality: 0,
        minutes: 60,
        priority: 2,
        machine: '',
        offline: true,
      },
      0,
    )
  }
  if (offline) {
    arrive(p, c, 3600000)
    act(p, c, 'claim', { id: p.report!.id }, 3600000)
  } else
    for (let n = 0; n < 240; n++) {
      if (!(n % 10)) activate(p, n * 15000)
      arrive(p, c, (n + 1) * 15000)
    }
  const wages = p.ops.staff.reduce((n, e) => n + e.paid, 0)
  return {
    made: p.recipes[id].made,
    sold: p.stats.sold,
    revenue: p.stats.revenue,
    cost: p.stats.cost,
    wages,
    profit: p.stats.revenue - p.stats.cost - wages,
    xp: p.xp,
    left: quantity(p, id),
  }
}
const data = starter.map((_, t) => [scenario(t, false), scenario(t, true)])
const profits = c.recipes
  .map((r) => {
    const gross =
      c.items.find((x) => x.id === r.id)!.price -
      Object.entries(r.needs).reduce((n, [id, q]) => n + c.items.find((i) => i.id === id)!.price * q, 0)
    return { name: r.name, gross, rate: gross / r.seconds }
  })
  .sort((a, b) => a.rate - b.rate)
const ratios = c.items.flatMap((i) =>
  Array.from({ length: 288 }, (_, t) => market(i, cycle * t, c).price / i.price),
)
const gap = Math.max(...data.map((x) => x[0].profit)) / Math.min(...data.map((x) => x[0].profit))
if (data.some(([a, b]) => a.profit <= b.profit || a.sold <= b.sold || a.xp <= b.xp))
  throw Error('Phải kiểm tra lại hiệu suất')
let report =
  '# Mô phỏng kinh tế\n\nMột giờ thực, cùng mốc bắt đầu 0, tiệm 5, 500 bộ nguyên liệu đầu nghề mua giá gốc, một người bán và một người làm cấp 1, giá chào 95% giá cơ sở. Duy trì 10 món. Trực tuyến có hoạt động mỗi 150 giây. Lãi hoạt động đã trừ giá vốn đã bán và lương, chưa trừ phí tuyển ban đầu.\n\n| Nghề | Ca | Làm | Bán | Thu | Vốn | Lương | Lãi | XP | Tồn |\n|---|---|---:|---:|---:|---:|---:|---:|---:|---:|\n'
for (const [t, pair] of data.entries())
  for (const [k, row] of pair.entries())
    report += '| ' + [trades[t], k ? 'Vắng' : 'Mở', ...Object.values(row)].join(' | ') + ' |\n'
report +=
  '\nTỷ lệ lãi lớn nhất/nhỏ nhất khi mở là ' +
  gap.toFixed(2) +
  '. Kiểm tra ' +
  ratios.length +
  ' báo giá trong 288 chu kỳ cho tỷ lệ giá so với gốc từ ' +
  Math.min(...ratios).toFixed(3) +
  ' đến ' +
  Math.max(...ratios).toFixed(3) +
  '.\n\nBiên gộp lý thuyết tính theo giá đầu vào cơ sở, chưa xét giới hạn khách, thời gian chờ, chi phí nghiên cứu hoặc công đoạn trước. Mức thấp nhất ' +
  profits[0].name +
  ' ' +
  profits[0].rate.toFixed(1) +
  ' xu/giây, cao nhất ' +
  profits.at(-1)!.name +
  ' ' +
  profits.at(-1)!.rate.toFixed(1) +
  ' xu/giây. Số công thức có biên âm ' +
  profits.filter((x) => x.gross < 0).length +
  '. Đây là mô phỏng có điều kiện, chưa thể suy rộng cho mọi chiến lược hoặc kết luận về lạm phát dài hạn.\n'
writeFileSync('docs/SIMULATION.md', report)
console.log(report)
