import type { Batch, Counts, Item } from './index'
export const guildRoles = [
  'Hội trưởng',
  'Phó hội trưởng',
  'Tài chính',
  'Thủ kho',
  'Sản xuất',
  'Thành viên',
]
export const guildNames = [
  'Thương đội nhỏ',
  'Tiểu thương hội',
  'Thương hội',
  'Đại thương hội',
  'Liên minh thương nhân',
]
export const eventNames = [
  'Lễ hội bánh chưng',
  'Hội chợ hoa xuân',
  'Hội thi nghệ nhân',
  'Đơn hàng toàn chợ',
  'Hội chợ thương hội',
  'Lễ hội sáng tạo',
]
export const boards = [
  'Tài sản',
  'Lợi nhuận',
  'Sản lượng',
  'Tay nghề',
  'Khám phá',
  'Sáng tạo',
  'Được yêu thích',
  'Uy tín',
  'Số món bán',
  'Hội phát triển',
  'Hội đóng góp',
]
export const badges = ['Người tiên phong', 'Bạn của chợ', 'Thương nhân', 'Nghệ nhân']
export type Brand = {
  title: string
  logo: number
  color: number
  sign: number
  slogan: string
  pack: number
  decor: number
  catalog: string[]
}
export type Privacy = {
  private: boolean
  hidden: boolean
  invites: boolean
  visits: boolean
  dm: boolean
  offline: boolean
}
export type Town = {
  version: number
  lastEvent?: number
  brand: Brand
  privacy: Privacy
  friends: string[]
  requests: string[]
  blocks: string[]
  favorites: string[]
  following: string[]
  invites: string[]
  guild?: string
  hold: number
  anchor: number
  lastSale: number
  sent: number
  sentValue: number
  sentDay: number
  badges: string[]
  shared: string[]
  muted: string[]
  imports: Item[]
  likes: number
  stars: number
  reviews: number
  lastChat?: number
  lastText?: string
  muteUntil?: number
  frozen?: boolean
  excluded?: boolean
  best: Counts
  orders: Record<string, { item: string; qty: number; until: number }>
}
export type Kind = 'listing' | 'auction' | 'contract' | 'gift'
export type Asset = { lot: Batch; item: Item }
export type Deal = {
  warned?: boolean
  id: string
  kind: Kind
  owner: string
  name: string
  state: 'open' | 'done' | 'cancel' | 'expired'
  at: number
  end: number
  qty: number
  left: number
  price: number
  fee: number
  held: number
  item?: Item
  lot?: Batch
  partner?: string
  buyer?: string
  group?: string
  step?: number
  min?: number
  partial?: boolean
  note?: string
  leader?: string
  leaderName?: string
  paused?: boolean
  rep?: number
}
export type Movement = {
  id: string
  deal: string
  kind: Kind
  buyer: string
  seller: string
  item: string
  qty: number
  price: number
  fee: number
  cost: number
  at: number
  flag: string
  profit: number
  trade: number
}
export type Guild = {
  id: string
  title: string
  description: string
  rules: string
  logo: number
  private: boolean
  level: number
  members: Record<string, number>
  fund: number
  stock: Asset[]
  xp: number
  rep: number
  completed: number
  contributed: number
  limits: Counts
  log: string[]
}
export type Card = {
  style?: import('./season').Style
  id: string
  name: string
  level: number
  trade: number
  avatar: number
  online: boolean
  rep: number
  brand: Brand
  badges: string[]
  likes: number
  stars: number
  reviews: number
  workers: number[]
  visits: boolean
  locked: boolean
  shared: string[]
}
export type Note = {
  id: string
  user: string
  at: number
  text: string
  category: string
  read: boolean
}
export type Chat = {
  id: string
  room: string
  user: string
  name: string
  at: number
  text: string
  until: Date
  link?: string
  removed?: boolean
}
export type Ticket = {
  id: string
  user: string
  by: string
  message?: string
  reason: string
  at: number
  resolved: boolean
}
export type Rules = {
  fee: number
  auction: number
  paused: boolean
  eventStart: number
  duration: number
  goals: number[]
  personal: number[]
  enabled: boolean
}
export type ProgressRow = {
  event: string
  user: string
  name: string
  points: number
  claimed: boolean
  work?: string
  guild?: string
}
export type Festival = {
  id: string
  index: number
  start: number
  end: number
  goal: number
  personal: number
  total: number
  mine?: ProgressRow
  rows: ProgressRow[]
  voted: boolean
  active: boolean
}
export type Ranking = { name: string; value: number; id: string }
export type Knowledge = {
  id: string
  first: string
  at: number
  count: number
  made: number
  quality: number
}
export type CommunityPage = {
  now: number
  me: Town
  rules: Rules
  cards: Card[]
  guilds: Guild[]
  deals: Deal[]
  messages: Chat[]
  notes: Note[]
  pending: number
  history: Movement[]
  bids: { at: number; name: string; price: number }[]
  leaders: Ranking[]
  pedia: Knowledge[]
  events: Festival[]
  reports: Ticket[]
  metrics: Counts
  manage: { id: string; name: string; type: string }[]
  next?: string
  flags: Movement[]
  audits: { at: number; target: string; action: string; reason: string; user: string }[]
  trend: { at: number; price: number }[]
}
