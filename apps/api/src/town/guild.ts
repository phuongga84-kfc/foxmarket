import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { type Player } from '../../../../packages/shared'
import type { Guild } from '../../../../packages/shared/community'
import { check } from '../economy'
import { type Context } from './context'
import { blocked, day, eligible, id, qty, safe, title, town } from './store'
import { give, remove } from './trade'
export const guildActions = [
  'found',
  'join',
  'leave',
  'invite',
  'role',
  'deposit',
  'withdraw',
  'upgrade',
  'project',
]
export async function guild(x: Context, p: Player, a: string, body: unknown) {
  const { uid, session, now } = x,
    t = town(p),
    db = x.s.guilds
  check(
    !t.frozen && !x.rules.paused && eligible(p),
    'Thương hội tạm khóa hoặc chưa hoàn thành hướng dẫn.',
  )
  let g: Guild,
    desc = '',
    points = 0
  if (a === 'found') {
    const data = z
      .strictObject({
        title: safe(26),
        logo: z.int().min(0).max(3),
        description: safe(100),
        rules: safe(120),
        private: z.boolean(),
      })
      .parse(body)
    check(
      !t.guild && p.level >= 3 && p.coins >= 50000 && data.title.length >= 2,
      'Cần tên hội, cửa hàng cấp 3 và 50.000 xu.',
    )
    p.coins -= 50000
    g = {
      ...data,
      id: randomUUID(),
      level: 1,
      members: { [uid]: 0 },
      fund: 0,
      stock: [],
      xp: 0,
      rep: 0,
      completed: 0,
      contributed: 0,
      limits: {},
      log: [],
    }
    t.guild = g.id
    desc = 'lập hội'
  } else {
    const key = a === 'join' ? z.strictObject({ id }).parse(body).id : t.guild
    check(key, 'Chưa vào hội.')
    const found = await db.findOne({ id: key }, { session })
    check(found, 'Không tìm thấy hội.')
    g = found
    const role = g.members[uid]
    if (a === 'join') {
      check(
        !t.guild &&
          (!g.private || t.invites.includes(key)) &&
          Object.keys(g.members).length < g.level * 10,
        'Cần lời mời hoặc hội đã đầy.',
      )
      g.members[uid] = 5
      t.guild = key
      t.invites = t.invites.filter((i) => i !== key)
      desc = 'gia nhập'
    } else {
      check(role !== undefined, 'Bạn không thuộc hội.', 403)
      switch (a) {
        case 'leave':
          z.strictObject({}).parse(body)
          check(role !== 0, 'Hãy chuyển chức hội trưởng trước.')
          check(
            !(await x.s.deals.findOne(
              { group: key, state: 'open', $or: [{ owner: uid }, { partner: uid }] },
              { session },
            )),
            'Còn hợp đồng đang mở.',
          )
          delete g.members[uid]
          delete t.guild
          desc = 'rời hội'
          break
        case 'invite': {
          const q = await x.get(z.strictObject({ id }).parse(body).id),
            u = town(q)
          check(
            role < 2 &&
              !u.guild &&
              u.privacy.invites &&
              !blocked(p, q) &&
              !u.invites.includes(key) &&
              u.invites.length < 20,
            'Không thể mời.',
          )
          u.invites.push(key)
          await x.send(q, 'Thương hội', 'Lời mời từ ' + g.title)
          desc = 'mời ' + title(q)
          break
        }
        case 'role': {
          const l = z.strictObject({ id, role: z.int().min(0).max(5) }).parse(body)
          check(
            !role && l.id !== uid && g.members[l.id] !== undefined,
            'Chỉ hội trưởng phân quyền.',
            403,
          )
          if (!l.role) g.members[uid] = 1
          g.members[l.id] = l.role
          const q = await x.get(l.id)
          await x.send(q, 'Thương hội', 'Bạn được đổi chức vụ tại ' + g.title)
          desc = 'đổi chức vụ ' + title(q)
          break
        }
        case 'deposit':
        case 'withdraw':
        case 'project': {
          const l = z.strictObject({ lot: id.optional(), qty }).parse(body)
          const out = a === 'withdraw',
            project = a === 'project'
          if (out) {
            check(role < 2 || role === (l.lot ? 3 : 2), 'Không có quyền rút.', 403)
            const today = Math.floor(now / day)
            if (g.limits.day !== today) g.limits = { day: today }
            const k = uid + (l.lot ? 'i' : 'c')
            check(
              (g.limits[k] = (g.limits[k] || 0) + l.qty) <= (l.lot ? 20 : 5000),
              'Đã chạm hạn mức rút ngày.',
            )
          }
          if (project)
            check(l.lot && (role < 2 || role === 4), 'Quản lý sản xuất mới được giao nhiệm vụ.', 403)
          if (l.lot) {
            if (out || project) {
              const i = g.stock.find((v) => v.lot.lot === l.lot)
              check(
                i &&
                  i.lot.qty >= l.qty &&
                  (!project || (i.item.kind === 'product' && (!i.lot.expires || i.lot.expires > now))),
                'Kiểm tra lô thành phẩm.',
              )
              if (project) {
                g.xp += l.qty * 5
                g.rep += l.qty
                points = l.qty * 5
              } else give(x, p, i, l.qty)
              i.lot.qty -= l.qty
              g.stock = g.stock.filter((v) => v.lot.qty)
              desc = i.item.name
            } else {
              check(g.stock.length < 100 * g.level, 'Kho hội đã đầy.')
              const v = remove(x, p, l.lot, l.qty)
              v.lot.lot = randomUUID()
              g.stock.push(v)
              desc = v.item.name
            }
          } else {
            check((out ? g.fund : p.coins) >= l.qty, 'Không đủ xu.')
            const n = (out ? -1 : 1) * l.qty
            p.coins -= n
            g.fund += n
            desc = 'xu'
          }
          desc = (out ? 'rút ' : project ? 'làm nhiệm vụ ' : 'góp ') + l.qty + ' ' + desc
          break
        }
        case 'upgrade': {
          z.strictObject({}).parse(body)
          const n = g.level
          check(
            role < 2 &&
              n < 5 &&
              g.xp >= n * 50 &&
              g.rep >= n * 5 &&
              g.completed >= n &&
              g.fund >= n * 10000,
            'Cần đủ điểm, uy tín, hợp đồng, quỹ và quyền quản lý.',
          )
          g.level++
          g.fund -= n * 10000
          desc = 'nâng cấp hội'
          break
        }
        default:
          check(false, 'Thao tác chưa hỗ trợ.')
      }
    }
  }
  if (points || a === 'upgrade') {
    g.contributed += points
    await x.s.history.insertOne(
      {
        user: uid,
        at: now,
        trade: p.trade,
        guild: g.id,
        score: [0, 0, 0, 0, 0, 0, 0, 0, 0, a === 'upgrade' ? 1 : 0, points],
      },
      { session },
    )
  }
  g.log.unshift(new Date(now).toISOString() + ' · ' + title(p) + ' ' + desc)
  g.log = g.log.slice(0, 100)
  if (a === 'found') await db.insertOne(g, { session })
  else await db.replaceOne({ id: g.id }, g, { session })
  x.rooms.add('guild:' + g.id)
  x.rooms.add('guilds')
  return 'Đã cập nhật thương hội.'
}
