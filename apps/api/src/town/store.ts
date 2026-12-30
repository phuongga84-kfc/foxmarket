import type { Season, Entry, Wish, Show } from '../../../../packages/shared/season'
import { firstSpring } from '../../../../packages/game-config/spring'
import mongoose, { type ClientSession } from 'mongoose'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import type {
  Town,
  Deal,
  Movement,
  Chat,
  Note,
  Guild,
  Rules,
  Ticket,
  ProgressRow,
} from '../../../../packages/shared/community'
import type { Player } from '../../../../packages/shared'

export const hour = 3600000,
  day = 24 * hour
export const id = z.uuid(),
  qty = z.int().min(1).max(10000),
  price = z.int().min(1).max(100000),
  itemId = z.string().regex(/^[a-z][a-z0-9]{0,24}$/)
export const safe = (n: number) =>
  z
    .string()
    .trim()
    .max(n)
    .transform((s) => s.normalize('NFC'))
    .refine(
      (v) =>
        !/[<>\p{Cc}\p{Cf}]|https?:|www\.|@|(?:\d[ .-]?){9,}|(?<![\p{L}\d])(?:lừa đảo nhận xu|địt|đụ|cặc|lồn|đmm|fuck|casino|cờ bạc|bán xu)(?![\p{L}\d])/iu.test(
          v,
        ),
      'Nội dung không phù hợp.',
    )
export const defaults: Rules = {
  fee: 2,
  auction: 3,
  paused: false,
  eventStart: 0,
  duration: day,
  goals: [20, 5, 150, 30, 10, 4],
  personal: [2, 1, 60, 3, 2, 1],
  enabled: true,
}
export function stores() {
  const db = mongoose.connection.db!
  return {
    seasons: db.collection<{ key: string; calendar: Season[] }>('foxCalendar'),
    scores: db.collection<Entry>('seasonScores'),
    wishes: db.collection<Wish>('wishes'),
    shows: db.collection<Show>('exhibits'),
    reactions: db.collection<{ user: string; target: string; type: string; key: string }>(
      'seasonReactions',
    ),
    deals: db.collection<Deal>('communityDeals'),
    moves: db.collection<Movement>('marketTransactions'),
    guilds: db.collection<Guild>('guilds'),
    notes: db.collection<Note>('notifications'),
    chat: db.collection<Chat>('chatMessages'),
    reports: db.collection<Ticket>('moderationReports'),
    bids: db.collection<{ deal: string; user: string; name: string; price: number; at: number }>(
      'auctionBids',
    ),
    rules: db.collection<{ key: string; value: Rules }>('communityConfig'),
    entries: db.collection<ProgressRow>('eventProgress'),
    votes: db.collection<{ event: string; user: string; target: string; score: number; at: number }>(
      'communityVotes',
    ),
    history: db.collection<{ user: string; at: number; score: number[]; trade: number; guild?: string }>(
      'leaderboardActivity',
    ),
    backup: db.collection<{ user: string; rev: number; snapshot: Player }>('phase2Backups'),
    audits: db.collection<{
      user: string
      action: string
      at: number
      reason: string
      target: string
      before: unknown
      after: unknown
    }>('moderationLogs'),
  }
}
export async function prepareTown() {
  const s = stores(),
    u = { unique: true }
  await Promise.all([
    s.seasons.createIndex({ key: 1 }, u),
    s.scores.createIndex({ key: 1, user: 1 }, u),
    s.scores.createIndex({ user: 1, at: -1 }),
    s.scores.createIndex({ key: 1, points: -1, at: 1 }),
    s.scores.createIndex({ key: 1, attend: -1 }),
    s.scores.createIndex({ key: 1, badges: 1 }),
    s.wishes.createIndex({ id: 1 }, u),
    s.wishes.createIndex({ key: 1, at: -1 }),
    s.wishes.createIndex({ user: 1, at: -1 }),
    s.wishes.createIndex({ reports: -1, at: -1 }),
    s.shows.createIndex({ id: 1 }, u),
    s.shows.createIndex({ key: 1, user: 1, group: 1 }, u),
    s.shows.createIndex({ key: 1, votes: -1 }),
    s.reactions.createIndex({ user: 1, target: 1, type: 1, key: 1 }, u),
    s.deals.createIndex({ id: 1 }, u),
    s.deals.createIndex({ state: 1, end: 1 }),
    s.deals.createIndex({ kind: 1, at: -1, id: 1 }),
    s.deals.createIndex({ owner: 1, state: 1 }),
    s.deals.createIndex({ kind: 1, state: 1, at: -1, id: 1 }),
    s.deals.createIndex({ buyer: 1, state: 1 }),
    s.deals.createIndex({ partner: 1, state: 1 }),
    s.moves.createIndex({ id: 1 }, u),
    s.moves.createIndex({ item: 1, at: -1 }),
    s.moves.createIndex({ seller: 1, buyer: 1, at: -1 }),
    s.moves.createIndex({ flag: 1, at: -1 }),
    s.moves.createIndex({ seller: 1, at: -1, id: 1 }),
    s.moves.createIndex({ buyer: 1, at: -1, id: 1 }),
    s.guilds.createIndex({ level: -1, id: 1 }),
    mongoose.connection.db!.collection('playerProfiles').createIndex({ name: 1, userId: 1 }),
    s.guilds.createIndex({ id: 1 }, u),
    s.guilds.createIndex({ title: 1 }, u),
    s.chat.createIndex({ id: 1 }, u),
    s.chat.createIndex({ room: 1, at: -1, id: 1 }),
    s.chat.createIndex({ until: 1 }, { expireAfterSeconds: 0 }),
    s.notes.createIndex({ user: 1, at: -1, id: 1 }),
    s.notes.createIndex({ user: 1, read: 1 }),
    s.notes.createIndex({ id: 1 }, u),
    s.reports.createIndex({ id: 1 }, u),
    s.reports.createIndex({ resolved: 1, at: -1 }),
    s.rules.createIndex({ key: 1 }, u),
    s.entries.createIndex({ event: 1, user: 1 }, u),
    s.entries.createIndex({ event: 1, points: -1 }),
    s.votes.createIndex({ event: 1, user: 1, target: 1 }, u),
    s.bids.createIndex({ deal: 1, price: -1 }),
    s.history.createIndex({ at: -1, trade: 1 }),
    s.backup.createIndex({ user: 1 }, u),
    s.audits.createIndex({ at: -1 }),
    mongoose.connection.db!.collection('playerProfiles').createIndex({ 'town.guild': 1 }),
    mongoose.connection.db!.collection('playerProfiles').createIndex({ level: 1, name: 1 }),
  ])
  await s.seasons.updateOne(
    { key: 'spring' },
    { $setOnInsert: { calendar: [firstSpring] } },
    { upsert: true },
  )
  await s.rules.updateOne({ key: 'main' }, { $setOnInsert: { value: defaults } }, { upsert: true })
}
export function town(p: Player): Town {
  if (p.town?.version === 3) return p.town
  const old = p.town
  return (p.town = {
    version: 3,
    brand: { title: '', logo: 0, color: 0, sign: 0, slogan: '', pack: 0, decor: 0, catalog: [] },
    privacy: { private: false, hidden: false, invites: true, visits: true, dm: true, offline: false },
    blocks: [],
    friends: [],
    requests: [],
    invites: [],
    favorites: [],
    following: [],
    hold: 0,
    anchor: p.lastSeenAt,
    lastSale: 0,
    sent: 0,
    sentValue: 0,
    sentDay: 0,
    badges: [],
    shared: [],
    muted: [],
    imports: [],
    likes: 0,
    stars: 0,
    reviews: 0,
    best: {},
    orders: {},
    ...old,
  })
}
export function blocked(a: Player, b: Player) {
  return town(a).blocks.includes(b.userId) || town(b).blocks.includes(a.userId)
}
export function cutoff(p: Player) {
  return p.offlineSessionId ? p.ops.offlineCutoffAt : (p.town?.anchor ?? p.lastSeenAt) + 4 * hour
}
export const awayNow = (p: Player, now: number) =>
  !!p.offlineSessionId || now - (p.town?.anchor ?? p.lastSeenAt) >= 45000 || now > p.ops.onlineUntil
export function permitted(p: Player, now: number) {
  return (
    !p.town?.frozen &&
    now < cutoff(p) &&
    (!awayNow(p, now) || (!!p.town?.privacy.offline && now - p.town.lastSale >= 75000))
  )
}
export async function note(
  session: ClientSession,
  p: Player,
  at: number,
  category: string,
  text: string,
) {
  if (!p.town?.muted.includes(category))
    await stores().notes.insertOne(
      { id: randomUUID(), user: p.userId, at, category, text, read: false },
      { session },
    )
}
export const title = (p: Player) => p.town?.brand.title || p.name || 'Khách'
export function badge(p: Player, value: string) {
  const a = town(p).badges
  if (!a.includes(value)) a.push(value)
}
export const eligible = (p: Player) => p.quest >= 10 && p.stats.sold > 0
