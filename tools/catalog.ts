import { writeFileSync } from 'node:fs'
import {
  expanded as seed,
  personnel,
  candidates,
  machines,
  skills,
} from '../packages/game-config/expansion'
import { trades, roles } from '../packages/shared'
const name = (id: string) => seed.items.find((i) => i.id === id)?.name
let content =
  '# Danh mục đợt 2\n\nTài liệu nội bộ có đáp án. Máy chủ không phát tệp này cho người chơi. Cập nhật từ seed bằng npx tsx tools/catalog.ts.\n'
for (const [k, trade] of trades.entries()) {
  content += '\n## ' + trade + '\n\n| ID | Nguyên liệu | Xu | Chất lượng |\n|---|---|---:|---:|\n'
  for (const i of seed.items.filter((i) => i.trade === k && i.kind === 'raw'))
    content += '| ' + [i.id, i.name, i.price, i.quality].join(' | ') + ' |\n'
  content +=
    '\n| ID | Sản phẩm | Kỹ thuật | Nguyên liệu | Giây | Điểm | Xu | Cần trước |\n|---|---|---|---|---:|---:|---:|---|\n'
  for (const r of seed.recipes.filter((r) => r.trade === k))
    content +=
      '| ' +
      [
        r.id,
        r.name,
        r.tech,
        Object.entries(r.needs)
          .map(([id, n]) => name(id) + ' × ' + n)
          .join(', '),
        r.seconds,
        r.pass,
        seed.items.find((i) => i.id === r.id)?.price,
        r.requires ? name(r.requires) + ' và cấp 2' : '–',
      ].join(' | ') +
      ' |\n'
}
content +=
  '\n## Thiết bị\n\n| Tên | Nghề | Cấp tiệm | Cấp nghề | Công suất | Tốc độ | Độ bền | Chất lượng | Giá | Sửa | Phí/món |\n|---|---|---|---|---|---|---|---|---|---|---|\n'
for (const m of machines)
  content +=
    '| ' +
    [
      m.name,
      trades[m.trade],
      m.shop,
      m.career,
      m.capacity,
      m.speed.toFixed(2),
      m.durability,
      m.quality,
      m.price,
      m.repair,
      m.cost,
    ].join(' | ') +
    ' |\n'
content +=
  '\n## Bảng nhân viên mẫu, kỳ 0\n\n| Tên | Vai trò | Phẩm | Tài | Tay nghề | Tốc độ | Chính xác | Năng lực | Sức bền | Phí | Lương/giờ |\n|---|---|---|---|---|---|---|---|---|---|---|\n'
for (const a of candidates(0))
  content +=
    '| ' +
    [
      a.name,
      roles[a.role],
      a.rare,
      a.talent,
      a.skill,
      a.speed,
      a.accuracy,
      a.capacity,
      a.stamina,
      a.fee,
      a.wage,
    ].join(' | ') +
    ' |\n'
content +=
  '\nMỗi ' +
  personnel.rotation / 60000 +
  ' phút thay một bảng. Mỗi vai trò có một ứng viên.\n\n## Nhánh kỹ năng áp dụng riêng cho từng nghề\n\n'
for (const s of skills.slice(0, 6))
  content +=
    '- ' +
    s.id +
    ' · cấp ' +
    s.level +
    ' · cần ' +
    (s.parent || 'không có tiền nhiệm') +
    ' · ' +
    s.hint +
    '.\n'
writeFileSync('docs/CATALOG.md', content)
