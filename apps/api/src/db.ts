import { prepareTown } from './town/store'
import mongoose, { Schema } from 'mongoose'
import { randomUUID } from 'node:crypto'
import { operations, dayMs } from './world'
import { expand } from '../../../packages/game-config/expansion'
import { seed } from '../../../packages/game-config'
import type { Player, Content } from '../../../packages/shared'
const base = { versionKey: false, minimize: false } as const
const M = Schema.Types.Mixed
export const User = mongoose.model(
  'User',
  new Schema(
    {
      userId: { type: String, unique: true, required: true },
      email: { type: String, unique: true, required: true },
      hash: { type: String, required: true },
      admin: { type: Boolean, default: false },
      createdAt: Date,
    },
    base,
  ),
  'users',
)
export const Session = mongoose.model(
  'Session',
  new Schema(
    {
      key: { type: String, unique: true },
      userId: { type: String, index: true, required: true },
      expires: { type: Date, expires: 0 },
    },
    base,
  ),
  'sessions',
)
const profile = new Schema<Player>(
  {
    userId: { type: String, unique: true, required: true },
    shopId: { type: String, unique: true },
    name: String,
    avatar: Number,
    trade: Number,
    level: Number,
    coins: { type: Number, min: 0 },
    xp: Number,
    ops: {
      type: M,
      validate: (v: Player['ops']) =>
        v.version === 2 &&
        v.careers.length === 8 &&
        v.staff.length <= 20 &&
        v.careers.every((x) => x.points >= 0 && x.xp >= 0) &&
        v.staff.every((e) => e.paid >= 0 && e.worked >= 0) &&
        Object.values(v.machines).every((n) => n >= 0),
    },
    album: M,
    town: M,
    inventory: [M],
    recipes: M,
    jobs: [M],
    orders: [M],
    quest: Number,
    settings: M,
    stats: M,
    lastSeenAt: Number,
    offlineStartedAt: Number,
    lastProcessedAt: Number,
    offlineSessionId: String,
    report: M,
    game: M,
    result: M,
    rev: Number,
    lastAid: Number,
  },
  base,
)
profile.index({ 'inventory.itemId': 1 })
profile.index({ 'orders.status': 1, 'orders.expires': 1 })
profile.index({ 'jobs.end': 1 })
export const Profile = mongoose.model<Player>('Profile', profile, 'playerProfiles')
const tx = new Schema(
  {
    userId: String,
    key: String,
    action: String,
    at: Date,
    delta: Number,
    balance: Number,
    message: String,
    details: M,
    recipeId: String,
  },
  base,
)
tx.index({ userId: 1, key: 1 }, { unique: true })
tx.index({ at: -1 })
tx.index({ userId: 1, at: -1 })
tx.index({ recipeId: 1, action: 1 })
export const Tx = mongoose.model('Transaction', tx, 'transactions')
export const Audit = mongoose.model(
  'Audit',
  new Schema({ userId: String, at: Date, before: M, after: M }, base),
  'adminChanges',
)
// Single versioned catalog for the initial small, bounded set. Atomic publication.
export const Config = mongoose.model(
  'Config',
  new Schema({ key: { type: String, unique: true }, content: M, version: Number }, base),
  'definitions',
)
export const Backup = mongoose.model(
  'PhaseBackup',
  new Schema({ userId: { type: String, unique: true }, at: Date, snapshot: M }, base),
  'phase1Backups',
)
export const Discovery = mongoose.model(
  'Discovery',
  new Schema({ recipe: { type: String, unique: true }, userId: String, at: Date }, base),
  'discoveries',
)
const flow = new Schema({ window: Number, userId: String, totals: M }, base)
flow.index({ window: 1, userId: 1 }, { unique: true })
export const Volume = mongoose.model('Volume', flow, 'marketVolumes')
export const Revision = mongoose.model(
  'Revision',
  new Schema({ at: { type: Number, index: true }, content: M }, base),
  'catalogHistory',
)
export async function migrate(userId: string, c: Content) {
  await mongoose.connection.transaction(async (session) => {
    const p = await Profile.findOne({ userId, ops: { $exists: false } })
      .session(session)
      .lean<Player>()
    if (!p) return
    await Backup.updateOne(
      { userId },
      { $setOnInsert: { snapshot: p, at: new Date() } },
      { session, upsert: true },
    )
    const ops = operations(p.lastSeenAt, p.xp, p.trade)
    // A pending legacy receipt has already spent part of the original window.
    const receipt = p.report
    if (receipt) {
      ops.offlineCutoffAt -= Math.min(14400000, receipt.credited)
      receipt.careerXp ??= { [p.trade]: receipt.xp }
    }
    const inventory = p.inventory.map((b) => {
      const life = c.items.find((x) => x.id === b.itemId)?.life
      return {
        ...b,
        lot: randomUUID(),
        born: p.lastSeenAt,
        source: 'Kho cũ',
        expires: life ? p.lastSeenAt + life * dayMs : undefined,
      }
    })
    await Profile.updateOne(
      { userId, rev: p.rev, ops: { $exists: false } },
      {
        $set: { inventory, ops, ...(receipt ? { report: receipt, offlineSessionId: receipt.id } : {}) },
      },
      { session, runValidators: true },
    )
  })
}
export async function restore(userId: string) {
  await mongoose.connection.transaction(async (session) => {
    const b = await Backup.findOne({ userId }).lean().session(session).orFail()
    const result = await Profile.replaceOne(
      { userId, rev: b.snapshot.rev, 'ops.version': 2 },
      b.snapshot,
      { session },
    )
    if (!result.matchedCount) throw Error('Dữ liệu đã thay đổi, không ghi đè.')
  })
}
// Only cache immutable definitions. Resolve the version inside the caller's snapshot.
let snapshot: { id: string; version: number; content: Content } | undefined
export const catalog = async (session?: mongoose.ClientSession): Promise<Content> => {
  if (session && snapshot) {
    const head = await Config.findOne({ key: 'phase2' })
      .select('_id version')
      .session(session)
      .lean()
      .orFail()
    if (String(head._id) === snapshot.id && head.version === snapshot.version)
      return structuredClone(snapshot.content)
  }
  const config = await Config.findOne({ key: 'phase2' })
    .session(session ?? null)
    .lean()
    .orFail()
  const c = config.content as Content
  for (const r of c.recipes) if (r.festival == null) delete r.festival
  if (!session && config.version != null)
    snapshot = { id: String(config._id), version: config.version, content: structuredClone(c) }
  return c
}
export async function connect(
  uri: string,
  options: { dbName?: string; user?: string; pass?: string } = {},
) {
  await mongoose.connect(uri, options)
  const hello = await mongoose.connection.db!.admin().command({ hello: 1 })
  if (!hello.setName && hello.msg !== 'isdbgrid')
    throw Error('FoxMarket cần replica set hoặc mongos để giao dịch.')
  await Promise.all([
    prepareTown(),
    Backup.init(),
    Discovery.init(),
    Volume.init(),
    Revision.init(),
    User.init(),
    Session.init(),
    Profile.init(),
    Tx.init(),
    Audit.init(),
    Config.init(),
  ])
  const previous = await Config.findOne({ key: 'phase1' }).lean()
  await Config.updateOne(
    { key: 'phase2' },
    { $setOnInsert: { content: expand(previous?.content || seed), version: 2 } },
    { upsert: true },
  )
  const current = await catalog()
  for await (const player of Profile.find({ ops: { $exists: false } })
    .select('userId')
    .lean()
    .cursor())
    await migrate(player.userId, current)
  const { communityMigration } = await import('./town/migration')
  for await (const p of Profile.find({ town: { $exists: false } })
    .select('userId')
    .lean()
    .cursor())
    await communityMigration(p.userId, 'up')
  // Preserve the earliest recorded successful challenge from the legacy journal.
  if (previous)
    for (const row of await Tx.aggregate([
      { $match: { action: 'move', message: /^Đã mở khóa /, recipeId: { $type: 'string' } } },
      { $sort: { at: 1 } },
      { $group: { _id: '$recipeId', userId: { $first: '$userId' }, at: { $first: '$at' } } },
    ]))
      await Discovery.updateOne(
        { recipe: row._id },
        { $setOnInsert: { userId: row.userId, at: row.at } },
        { upsert: true },
      )
}
