import type { Season } from '../shared/season'
export const prices = { decor: 240, coat: 480, gift: 88, daily: 40, weekly: 140 }
export const firstSpring: Season = {
  key: '2027',
  theme: 'Tết Đinh Mùi 2027',
  start: Date.parse('2027-01-30T00:00:00+07:00'),
  midnight: Date.parse('2027-02-06T00:00:00+07:00'),
  end: Date.parse('2027-02-21T00:00:00+07:00'),
  disabled: [],
  paused: false,
  goal: 8,
}
export const celebration = [
  ['tao', 'Tiễn ông Táo', -7, -5, 'Bày một món trang trí rồi dâng một sản phẩm tự làm.'],
  [
    'market',
    'Chợ cuối năm',
    -6,
    0,
    'Thắng thử thách tay nghề trong phiên chợ. Đổi 1 giấy đỏ và 1 mực thành tranh Tết.',
  ],
  ['wrap', 'Hội gói bánh', -5, 0, 'Gói bánh thành công để góp một phần vào mâm bánh chung.'],
  [
    'eve',
    'Đêm giao thừa',
    -1 / 12,
    1 / 4,
    'Ghé quảng trường từ 22 giờ. Nhận quà từ nửa đêm đến trước 6 giờ sáng.',
  ],
  ['first', 'Khai xuân', 0, 1, 'Nhận lì xì đầu năm và ghé thăm một người bạn.'],
  ['fair', 'Hội chợ xuân', 1, 13, 'Trưng bày sạp hoặc sản phẩm và bình chọn cho các nghệ nhân.'],
  ['light', 'Hội đèn lồng', 12, 15, 'Treo một điều ước mùa này. Dùng 1 giấy màu và 1 tre làm đèn.'],
] as const
export const specials = {
  bonus: 1.08,
  visitors: 1,
  materials: {
    market: { red: 1, ink: 1 },
    light: { paper: 1, bamboo: 1 },
    coat: { silk: 1, thread: 1 },
  },
}
