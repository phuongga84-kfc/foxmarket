export const zodiac = [
  'Tý',
  'Sửu',
  'Dần',
  'Mão',
  'Thìn',
  'Tỵ',
  'Ngọ',
  'Mùi',
  'Thân',
  'Dậu',
  'Tuất',
  'Hợi',
]
export const pieces = [
  'Đèn lồng',
  'Đào phai',
  'Mai vàng',
  'Quất cảnh',
  'Câu đối',
  'Biển hiệu',
  'Bàn trà',
  'Kệ hàng',
  'Thảm gấm',
  'Tranh gà',
  'Tượng dê',
  'Mâm bánh',
]
export const coats = [
  'Áo son · khăn đóng',
  'Áo ngọc',
  'Đầu bếp',
  'Áo đào · túi thêu',
  'Lễ hội · giỏ mây',
]
export const classes = ['Sạp đẹp', 'Cây cảnh', 'Bao bì', 'Món ngon']
export type Place = { item: number; slot: number; flip: boolean }
export type Style = { coat: number; fur: number; charm: number; mood: number; layout: Place[] }
export type Album = {
  style: Style
  items: number[]
  coats: number[]
  stamps: number[]
  sales?: {
    day: number
    count: number
    week: number
    total: number
    claimedDay?: number
    claimedWeek?: number
  }
  baking?: number
  skill?: number
  trades?: number
}
export type Season = {
  key: string
  theme: string
  start: number
  midnight: number
  end: number
  disabled: string[]
  paused: boolean
  goal: number
}
export type Entry = {
  key: string
  user: string
  name: string
  points: number
  badges: string[]
  at: number
  attend?: number
}
export type Wish = {
  id: string
  key: string
  user: string
  name: string
  text: string
  ink: number
  secret: boolean
  at: number
  hearts: number
  hidden?: boolean
  reports?: number
}
export type Show = {
  key: string
  user: string
  name: string
  group: number
  label: string
  style: Style
  votes: number
  id: string
}
export type Spring = {
  now: number
  season: Season
  events: {
    id: string
    name: string
    from: number
    to: number
    live: boolean
    description: string
    done: boolean
    progress?: number
  }[]
  album: Album
  missions: { id: string; title: string; desc: string; done: boolean; ready: boolean }[]
  entry: Entry
  hall: Entry[]
  archive: Entry[]
  wishes: Wish[]
  shows: Show[]
  attending: number
  calendar: Season[]
  prices: { decor: number; coat: number; gift: number; daily: number; weekly: number }
  review?: {
    wishes: Wish[]
    due: number
    offline: { at: string; delta: number; userId: string }[]
    queue: string
  }
}
