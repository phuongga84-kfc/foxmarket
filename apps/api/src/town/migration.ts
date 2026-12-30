import mongoose from 'mongoose'
import type { Player } from '../../../../packages/shared'
import { Profile } from '../db'
import { stores, town } from './store'

// Offline maintenance, same profile ID and revision. Never rewind a traded wallet alone.
export async function communityMigration(userId: string, direction: 'up' | 'down') {
  await mongoose.connection.transaction(async (session) => {
    const db = stores()
    const p = await Profile.findOne({ userId }).session(session).lean<Player>().orFail()
    if (direction === 'up') {
      if (p.town) return
      await db.backup.updateOne(
        { user: userId },
        { $setOnInsert: { user: userId, rev: p.rev, snapshot: p } },
        { session, upsert: true },
      )
      await Profile.updateOne({ userId, rev: p.rev }, { $set: { town: town(p) } }, { session })
    } else {
      const prior = await db.backup.findOne({ user: userId }, { session })
      if (
        !prior ||
        prior.rev !== p.rev ||
        p.town?.version !== 3 ||
        p.town.hold ||
        p.town.guild ||
        (await db.deals.findOne(
          { $or: [{ owner: userId }, { leader: userId }, { partner: userId }, { buyer: userId }] },
          { session },
        ))
      )
        throw Error('Hồ sơ có thay đổi hoặc cam kết. Không thể khôi phục riêng lẻ.')
      await Profile.replaceOne({ userId, rev: prior.rev }, prior.snapshot, { session })
    }
  })
}
