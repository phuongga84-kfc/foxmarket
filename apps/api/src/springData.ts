import type { Player } from '../../../packages/shared'
import type { Album, Season } from '../../../packages/shared/season'
import { celebration, firstSpring, prices } from '../../../packages/game-config/spring'

const DAY = 86400000
export function current(calendar: Season[] = [firstSpring], now: number) {
  return calendar.find((s) => s.end > now) ?? calendar.at(-1) ?? firstSpring
}
export function windowsFor(s: Season, now: number) {
  return celebration.map(([id, name, a, b, description]) => {
    const from = Math.max(s.start, s.midnight + a * DAY),
      to = Math.min(s.end, s.midnight + b * DAY)
    return {
      id,
      name,
      description,
      from,
      to,
      live: !s.paused && !s.disabled.includes(id) && from <= now && now < to,
    }
  })
}
export function album(p: Player): Album {
  return (p.album ??= {
    style: { coat: 0, fur: 0, charm: 0, mood: 0, layout: [] },
    items: [0, 1, 2, 5],
    coats: [0],
    stamps: [],
  })
}
function periods(now: number) {
  const day = Math.floor((now + 7 * 3600000) / DAY)
  return { day, week: Math.floor((day + 3) / 7) }
}
export function countSale(p: Player, now: number) {
  const a = album(p),
    s = a.sales,
    { day, week } = periods(now)
  a.sales = {
    ...s,
    day,
    week,
    count: (s?.day === day ? s.count : 0) + 1,
    total: (s?.week === week ? s.total : 0) + 1,
  }
}
export function missions(p: Player, now: number) {
  const a = album(p),
    s = a.sales,
    { day, week } = periods(now),
    t = p.town,
    r = Object.values(p.recipes)
  const rows: [string, string, boolean][] = [
    ['Thương nhân tập sự', 'Nhận sạp đầu tiên', p.level >= 1],
    ['Khéo tay', 'Tự mở một công thức', r.some((i) => i.score !== undefined)],
    ['Đơn đầu tiên', 'Bán một sản phẩm', p.stats.sold > 0],
    ['Nghệ nhân', 'Làm 10 sản phẩm cùng loại', r.some((i) => i.made >= 10)],
    ['Nhà tuyển dụng', 'Thuê nhân viên', !!p.ops.staff.length],
    ['Có tên có tuổi', 'Đặt tên thương hiệu', !!t?.brand.title],
    ['Bạn hàng', 'Giao dịch thành công qua chợ', !!a.trades],
    ['Chung sức', 'Gia nhập thương hội', !!t?.guild],
    ['Sưu tầm', 'Sở hữu 6 món trang trí', a.items.length >= 6],
    ['Tri kỷ', 'Kết bạn với một thương nhân', !!t?.friends.length],
    ['Nhà sáng tạo', 'Tạo một biến thể ở xưởng', !!p.ops.variants.length],
    ['Vững nghiệp', 'Mở cửa hàng cấp 5', p.level === 5],
  ]
  return [
    {
      id: 'today',
      title: 'Mỗi ngày · ' + prices.daily + ' xu',
      desc: 'Giao 1 đơn khách tại sạp',
      done: s?.claimedDay === day,
      ready: s?.day === day && s.count >= 1,
    },
    {
      id: 'week',
      title: 'Mỗi tuần · ' + prices.weekly + ' xu',
      desc: 'Giao ' + (s?.week === week ? s.total : 0) + '/7 đơn tại sạp',
      done: s?.claimedWeek === week,
      ready: s?.week === week && s.total >= 7,
    },
    ...rows.map(([title, desc, ready], i) => ({
      id: String(i),
      title,
      desc,
      ready,
      done: a.stamps.includes(i),
    })),
  ]
}
export function stamp(p: Player, now: number, id: string) {
  const a = album(p),
    s = a.sales,
    { day, week } = periods(now)
  if (id === 'today' && s) {
    s.claimedDay = day
    p.coins += prices.daily
  } else if (id === 'week' && s) {
    s.claimedWeek = week
    p.coins += prices.weekly
  } else a.stamps.push(Number(id))
}
