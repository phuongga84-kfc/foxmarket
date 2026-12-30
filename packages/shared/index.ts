export const trades = [
  'Thực phẩm',
  'Hoa và cây cảnh',
  'Đồ trang trí Tết',
  'Bánh kẹo và mứt Tết',
  'Thời trang',
  'Trà và đồ uống',
  'Giỏ quà Tết',
  'Thủ công mỹ nghệ',
]
export type Counts = Record<string, number>
export interface Item {
  art?: string
  groups?: number[]
  base?: number
  life?: number
  id: string
  name: string
  trade: number
  price: number
  sprite: number
  kind: 'raw' | 'product'
  quality: number
  active: boolean
}
export interface Recipe {
  clue?: string
  stages?: number
  secret?: boolean
  artisan?: boolean
  festival?: number
  groups?: number[]
  variantOf?: string
  id: string
  name: string
  trade: number
  needs: Counts
  tech: string
  seconds: number
  pass: number
  rare: string
  requires?: string
  level: number
  active: boolean
}
export interface Balance {
  levels: { name: string; capacity: number; slots: number; price: number }[]
  quality: { weights: number[]; thresholds: number[]; base: number; cap: number }
  offlineMaxDuration: number
  offlineSalesEfficiency: number
  offlineProductionEfficiency: number
  offlineExperienceEfficiency: number
  reward: number
  hint: number
  xp: number
  orderTime: number
  mastery: number
  startingCoins: number
}
export interface NPC {
  name: string
  avatar: number
  factor: number
  min: number
  trade?: number
}
export interface Content {
  items: Item[]
  recipes: Recipe[]
  npcs: NPC[]
  balance: Balance
  quests: string[]
}
export type Batch = {
  producer?: string
  brand?: string
  lot?: string
  born?: number
  expires?: number
  source?: string
  expired?: boolean
  itemId: string
  qty: number
  quality: number
  cost: number
}
export type Job = Batch & {
  id: string
  start: number
  end: number
  slot: number
  machine?: string
  inputs?: Counts
  pausedAt?: number
}
export interface Order {
  group?: string
  extra?: { id: string; qty: number }
  ready?: number
  bargained?: boolean
  id: string
  recipeId: string
  name: string
  avatar: number
  qty: number
  budget: number
  expires: number
  min: number
  status: 'open' | 'accepted'
}
export interface Settings {
  reserve?: number
  budget?: number
  targets?: Counts
  autoProductionEnabled: boolean
  autoSellEnabled: boolean
  produce: string[]
  sell: { id: string; price: number; keep: number }[]
}
export interface Report {
  wages?: number
  operating?: number
  employees?: Counts
  pending?: string[]
  careerXp?: Counts
  worked?: string[]
  id: string
  actual: number
  credited: number
  revenue: number
  cost: number
  inputs: number
  xp: number
  sold: Counts
  made: Counts
  left: Counts
  reason: string
}
export interface Step {
  type:
    | 'choose'
    | 'time'
    | 'water'
    | 'feed'
    | 'trim'
    | 'align'
    | 'color'
    | 'stir'
    | 'sew'
    | 'pour'
    | 'place'
    | 'mold'
    | 'cut'
    | 'wrap'
    | 'blend'
  target: number
  options: string[]
  title: string
  token: string
  since: number
  period: number
}
export interface Challenge {
  seed?: number
  difficulty?: number
  events?: { type: string; at: number; value: number; earned: number }[]
  id: string
  recipeId: string
  practice: boolean
  expires: number
  index: number
  step: Step
  count: number
  pass: number
  points: number
}
export interface Progress {
  stage?: number
  mentor?: boolean
  hint?: boolean
  found?: boolean
  score?: number
  made: number
}
export interface Player {
  album?: import('./season').Album
  town?: import('./community').Town
  ops: Operations
  userId: string
  shopId: string
  name: string
  avatar: number
  trade: number
  level: number
  coins: number
  xp: number
  inventory: Batch[]
  recipes: Record<string, Progress>
  jobs: Job[]
  orders: Order[]
  quest: number
  settings: Settings
  stats: {
    revenue: number
    cost: number
    expenses: number
    purchases: number
    customers: number
    sold: number
  }
  lastSeenAt: number
  offlineStartedAt: number
  lastProcessedAt: number
  offlineSessionId: string
  report?: Report
  game?: Challenge
  result?: {
    events?: Challenge['events']
    seed?: number
    score: number
    win: boolean
    practice: boolean
    recipeId: string
  }
  rev: number
  lastAid: number
}
export interface State extends Omit<Content, 'recipes'> {
  recipes: (Omit<Recipe, 'needs' | 'tech'> & { needs?: Counts; tech?: string })[]
  additives: string[][]
  world: World
  quotes: Record<string, Quote>
  candidates: Candidate[]
  machines: Machine[]
  skills: Skill[]
  maxStaff: number
  trainingFee: number
  techniques: string[]
  player: Player
  now: number
  admin: boolean
  message?: string
}
export function quantity(p: Player, id?: string, min = 0) {
  return p.inventory.reduce(
    (s, b) => s + (!b.expired && (!id || b.itemId === id) && b.quality >= min ? b.qty : 0),
    0,
  )
}
export function reserved(p: Player) {
  return (
    (p.town?.hold || 0) +
    p.inventory.reduce((n, b) => n + b.qty, 0) +
    p.jobs.reduce((n, j) => n + j.qty, 0)
  )
}
export const grades = ['Kém', 'Bình thường', 'Tốt', 'Cao cấp', 'Hoàn mỹ']
export const unlocked = (p: Player, id: string) => p.recipes[id]?.score !== undefined
export const rank = (p: Player) => 1 + Math.floor(p.xp / 100)
export const starter = [
  'gingerjam',
  'mum',
  'envelope',
  'peanutbar',
  'scarf',
  'green',
  'basket',
  'claycup',
]
export const num = (x: number) => x.toLocaleString('vi-VN')

export interface Career {
  xp: number
  points: number
  skills: Counts
  mission: boolean
}
export interface Skill {
  id: string
  trade: number
  label: string
  hint: string
  level: number
  max: number
  cost: number
  parent?: string
  x: number
  y: number
}
export interface Candidate {
  id: string
  name: string
  avatar: number
  role: number
  rare: string
  skill: number
  speed: number
  accuracy: number
  capacity: number
  stamina: number
  wage: number
  fee: number
  talent: string
}
export interface Assignment {
  recipe: string
  machine: string
  priority: number
  limit: number
  target: number
  minQuality: number
  remaining: number
  offline: boolean
  paused: boolean
  done: number
  work: number
}
export interface Employee extends Candidate {
  xp: number
  level: number
  paid: number
  worked: number
  units: number
  balanceMs: number
  status: string
  training?: number
  task?: Assignment
}
export interface Machine {
  id: string
  name: string
  trade: number
  level: number
  shop: number
  career: number
  capacity: number
  durability: number
  speed: number
  quality: number
  price: number
  repair: number
  cost: number
}
export interface Variant {
  id: string
  base: string
  addon: string
  name: string
  pack: number
}
export interface World {
  day: number
  date: string
  phase: string
  weather: string
  weatherId: number
  event: string
  eventId: number
  from: number
  until: number
  visitors: number
  growth: number
}
export interface Quote {
  price: number
  floor: number
  ceiling: number
  demand: number
  supply: number
  history: number[]
  trend: string
}
export interface Day {
  day: number
  revenue: number
  cost: number
  wages: number
  operating: number
  purchases: number
  equipment: number
  repair: number
  other: number
  online: number
  offline: number
  sold: Counts
  margin: Counts
  made: number
}
export interface Operations {
  lastClaimAt?: number
  baseLines?: Record<string, { recipe: string; work: number }>
  version: number
  careers: Career[]
  research: number
  reputation: number
  loyalty: Counts
  preservation: number
  staff: Employee[]
  declined: string[]
  machines: Counts
  variants: Variant[]
  days: Day[]
  messages: string[]
  offlineCutoffAt: number
  activeSince: number
  onlineUntil: number
  usedBudget: number
  baseWork: number
  rotation: number
  service: number
  saleTurn: number
  age: number
}
export const careerLevel = (xp: number) => Math.min(50, 1 + Math.floor((Math.sqrt(1 + xp / 10) - 1) / 2))
export const roles = ['Bán hàng', 'Sản xuất', 'Thủ kho', 'Chăm cây', 'Đóng gói', 'Quản lý']
export const packs = ['Giấy hoa', 'Hộp son', 'Gấm vàng']
export const labels = ['Bếp', 'Hoa', 'Trang trí', 'Bánh mứt', 'May', 'Trà', 'Giỏ quà', 'Mỹ nghệ']
