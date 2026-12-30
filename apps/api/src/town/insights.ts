import mongoose from 'mongoose'
import type { CommunityPage } from '../../../../packages/shared/community'
import { Discovery, Profile } from '../db'
import { day, hour, stores } from './store'
const profiles = () => mongoose.connection.db!.collection('playerProfiles')
export async function knowledge(out: CommunityPage) {
  const first = await Discovery.find().lean()
  const pioneers = await Profile.find({
    userId: { $in: first.map((r) => r.userId!) },
    'town.privacy.private': { $ne: true },
  })
    .select('name userId town.brand.title')
    .lean()
  const map = new Map(pioneers.map((p) => [p.userId, p.town?.brand.title || p.name]))
  const rows = await profiles()
    .aggregate([
      { $project: { recipes: { $objectToArray: '$recipes' }, best: '$town.best' } },
      { $unwind: '$recipes' },
      { $match: { 'recipes.v.score': { $exists: true } } },
      {
        $group: {
          _id: '$recipes.k',
          made: { $sum: '$recipes.v.made' },
          count: { $sum: 1 },
          quality: {
            $max: {
              $max: {
                $map: {
                  input: {
                    $filter: {
                      input: { $objectToArray: '$best' },
                      cond: { $eq: ['$this.k', '$recipes.k'] },
                    },
                  },
                  in: '$this.v',
                },
              },
            },
          },
        },
      },
    ])
    .toArray()
  out.pedia = rows.map((r) => {
    const f = first.find((v) => v.recipe === r._id)
    return {
      id: r._id,
      count: r.count,
      quality: r.quality || 0,
      made: r.made,
      first: map.get(f?.userId || '') || 'Ẩn danh',
      at: f?.at?.getTime() || 0,
    }
  })
}
export async function ranking(out: CommunityPage, n: number, period: number, trade: number) {
  const s = stores(),
    d = new Date(out.now + 7 * hour),
    start =
      Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), period === 3 ? 1 : d.getUTCDate()) -
      7 * hour -
      (period === 2 ? ((d.getUTCDay() + 6) % 7) * day : 0)
  const filter = {
    level: { $gt: 0 },
    'town.excluded': { $ne: true },
    'town.privacy.private': { $ne: true },
    ...(trade < 0 ? {} : { trade }),
  }
  const active = await profiles()
    .find(filter, { projection: { userId: 1, name: 1, 'town.brand.title': 1, 'town.guild': 1 } })
    .toArray()
  const names = new Map(active.map((p) => [p.userId, p.town?.brand?.title || p.name]))
  const guilds = await s.guilds
    .find({}, { projection: { id: 1, title: 1, level: 1, contributed: 1 } })
    .toArray()
  if (n >= 9 && !period && trade < 0)
    out.leaders = guilds.map((g) => ({
      id: g.id,
      name: g.title,
      value: n === 9 ? g.level : g.contributed,
    }))
  else if (period || n >= 9) {
    const sum = n
    const records = await s.history
      .aggregate([
        {
          $match: {
            user: { $in: [...names.keys()] },
            at: { $gte: period ? start : 0 },
            ...(n >= 9 ? { guild: { $type: 'string' } } : {}),
          },
        },
        {
          $group: {
            _id: n >= 9 ? '$guild' : '$user',
            value: { $sum: { $arrayElemAt: ['$score', sum] } },
          },
        },
        { $sort: { value: -1 } },
        { $limit: 50 },
      ])
      .toArray()
    out.leaders = records.map((v) => ({
      id: v._id,
      value: v.value,
      name: n >= 9 ? guilds.find((g) => g.id === v._id)?.title : names.get(v._id),
    }))
  } else {
    const keys = [
      '$coins',
      { $subtract: ['$stats.revenue', { $add: ['$stats.expenses', '$stats.cost'] }] },
      { $sum: { $map: { input: { $objectToArray: '$recipes' }, in: '$$this.v.made' } } },
      '$xp',
      {
        $size: {
          $filter: { input: { $objectToArray: '$recipes' }, cond: { $isNumber: '$$this.v.score' } },
        },
      },
      { $size: '$ops.variants' },
      '$town.likes',
      '$ops.reputation',
      '$stats.sold',
    ]
    const rows = await profiles()
      .aggregate([{ $match: filter }, { $project: { userId: 1, v: keys[n] } }])
      .toArray()
    const sold = await s.moves
      .aggregate([
        { $match: { flag: '' } },
        { $group: { _id: '$seller', profit: { $sum: '$profit' }, qty: { $sum: '$qty' } } },
      ])
      .toArray()
    const m = new Map(sold.map((v) => [v._id, n === 1 ? v.profit : n === 8 ? v.qty : 0]))
    out.leaders = rows.map((v) => ({
      id: v.userId,
      name: names.get(v.userId),
      value: (v.v || 0) + (m.get(v.userId) || 0),
    }))
  }
  out.leaders.sort((a, b) => b.value - a.value || a.id.localeCompare(b.id))
  out.leaders = out.leaders.slice(0, 50)
}
export async function metrics(out: CommunityPage, query: string) {
  const s = stores()
  const needle = query.toLocaleLowerCase('vi')
  const match = (name: string) => name.toLocaleLowerCase('vi').includes(needle)
  const search = { $regex: query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' }
  const players = await profiles()
    .find(
      { $or: [{ name: search }, { userId: search }] },
      { projection: { userId: 1, name: 1, 'town.frozen': 1, 'town.excluded': 1 } },
    )
    .limit(25)
    .toArray()
  out.manage = players.map((p) => ({
    id: p.userId,
    name: p.name + (p.town?.frozen ? ' · Đã khóa' : '') + (p.town?.excluded ? ' · Ẩn hạng' : ''),
    type: 'Người chơi',
  }))
  for (const g of await s.guilds.find({ title: search }).limit(25).toArray())
    out.manage.push({ id: g.id, name: g.title, type: 'Thương hội' })
  for (const d of await s.deals
    .find({ state: 'open', $or: [{ name: search }, { 'item.name': search }, { id: search }] })
    .sort({ at: -1 })
    .limit(40)
    .toArray()) {
    const v = d.name + ' · ' + (d.item?.name || 'Lì xì') + ' × ' + d.left
    if (match(v) || match(d.id))
      out.manage.push({
        id: d.id,
        name: v,
        type: { listing: 'Ký gửi', auction: 'Đấu giá', gift: 'Quà', contract: 'Hợp đồng' }[d.kind],
      })
  }
  const w = await profiles()
    .aggregate([
      {
        $group: {
          _id: null,
          wallet: { $sum: '$coins' },
          max: { $max: '$coins' },
          npc: { $sum: '$stats.revenue' },
          expenses: { $sum: '$stats.expenses' },
          stock: { $sum: { $sum: '$inventory.qty' } },
        },
      },
    ])
    .next()
  const g = await s.guilds
    .aggregate([
      { $unwind: { path: '$stock', preserveNullAndEmptyArrays: true } },
      { $group: { _id: '$id', fund: { $first: '$fund' }, stock: { $sum: '$stock.lot.qty' } } },
      { $group: { _id: null, fund: { $sum: '$fund' }, stock: { $sum: '$stock' } } },
    ])
    .next()
  const held = await s.deals
    .aggregate([
      { $match: { state: 'open' } },
      {
        $group: {
          _id: null,
          total: { $sum: '$held' },
          items: { $sum: { $cond: ['$lot', '$left', 0] } },
        },
      },
    ])
    .next()
  const volume = await s.moves
    .aggregate([{ $group: { _id: null, fees: { $sum: '$fee' }, total: { $sum: '$price' } } }])
    .next()
  const series = await s.moves
    .aggregate([
      { $match: { flag: '', at: { $gte: out.now - 7 * day } } },
      {
        $group: {
          _id: { $floor: { $divide: ['$at', day] } },
          amount: { $sum: '$price' },
          qty: { $sum: '$qty' },
        },
      },
      { $sort: { _id: 1 } },
    ])
    .toArray()
  out.trend = series.map((r) => ({ at: r._id * day, price: Math.round(r.amount / r.qty) }))
  const avg = out.trend.at(-1)?.price || 0
  out.metrics = {
    'Tổng xu': (w?.wallet || 0) + (g?.fund || 0) + (held?.total || 0),
    'Quỹ hội': g?.fund || 0,
    'Ký quỹ': held?.total || 0,
    'Tồn kho và ký gửi': (w?.stock || 0) + (g?.stock || 0) + (held?.items || 0),
    'Doanh số NPC': w?.npc || 0,
    'Chi phí': w?.expenses || 0,
    'Giá trị trao đổi': volume?.total || 0,
    'Phí đã thu': volume?.fees || 0,
    'Giá bình quân': avg,
    'Thay đổi giá (%)': avg ? Math.round((avg / out.trend[0].price - 1) * 100) : 0,
    'Ví lớn nhất (%)': w?.wallet ? Math.round((100 * w.max) / w.wallet) : 0,
  }
  for (const r of await s.deals
    .aggregate([
      { $match: { state: 'open', kind: 'listing' } },
      { $group: { _id: '$item.trade', n: { $sum: '$left' } } },
    ])
    .toArray())
    out.metrics['Cung ngành ' + (r._id + 1)] = r.n
  out.flags = await s.moves
    .find({ flag: { $ne: '' } })
    .sort({ at: -1 })
    .limit(50)
    .toArray()
  out.reports = await s.reports.find({ resolved: false }).sort({ at: -1 }).limit(50).toArray()
  out.audits = await s.audits
    .find({}, { projection: { before: 0, after: 0 } })
    .sort({ at: -1 })
    .limit(30)
    .toArray()
  out.messages = await s.chat
    .find({ id: { $in: out.reports.map((r) => r.message || '') } })
    .limit(50)
    .toArray()
  out.history = await s.moves.find().sort({ at: -1 }).limit(40).toArray()
}
