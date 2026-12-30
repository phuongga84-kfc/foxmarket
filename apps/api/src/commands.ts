import { safe } from './town/store'
import { z } from 'zod'
import {
  careerLevel,
  unlocked,
  type Content,
  type Player,
  type Employee,
} from '../../../packages/shared'
import { skills, candidates, machines, personnel } from '../../../packages/game-config/expansion'
import { check, consume } from './economy'
import { additives, award, includeVariant, daily } from './world'
const id = z.string().regex(/^[a-z][a-z0-9]{0,24}$/),
  trade = z.int().min(0).max(7),
  identifier = z.strictObject({ id })
const shift = identifier.extend({
  recipe: id,
  machine: z.union([id, z.literal('')]),
  priority: z.int().min(1).max(5),
  limit: z.int().min(1).max(10000),
  target: z.int().min(1).max(10000),
  minQuality: z.int().min(0).max(100),
  minutes: z.int().min(1).max(1440),
  offline: z.boolean(),
})
export function command(p: Player, c: Content, action: string, input: unknown, now: number): string {
  const o = p.ops
  function expense(n: number, key: 'equipment' | 'other' | 'repair' = 'other') {
    check(p.coins >= n, 'Không đủ xu.')
    p.coins -= n
    p.stats.expenses += n
    daily(p, now)[key] += n
  }
  function worker(id: string): Employee {
    const e = o.staff.find((x) => x.id === id)
    check(e, 'Không có nhân viên này.')
    return e
  }
  switch (action) {
    case 'skill': {
      const a = identifier.extend({ trade }).parse(input),
        cr = o.careers[a.trade],
        s = skills.find((s) => s.id === a.id && s.trade === a.trade)
      check(
        s &&
          cr.points >= s.cost &&
          careerLevel(cr.xp) >= s.level &&
          (!s.parent || cr.skills[s.parent]) &&
          (cr.skills[a.id] || 0) < s.max,
        'Chưa đủ điểm, cấp nghề hoặc kỹ năng trước.',
      )
      cr.skills[s.id] = (cr.skills[s.id] || 0) + 1
      cr.points -= s.cost
      return 'Đã học ' + s.label
    }
    case 'mission': {
      const t = z.strictObject({ trade }).parse(input).trade,
        cr = o.careers[t]
      check(
        !cr.mission && c.recipes.some((r) => r.trade === t && p.recipes[r.id]?.made >= 3),
        'Cần làm 3 món cùng loại và chưa nhận thưởng.',
      )
      cr.mission = true
      award(p, t, 60)
      o.research += 5
      return 'Thử thách tay nghề · +60 XP và 5 điểm nghiên cứu'
    }
    case 'mentor': {
      const { id } = identifier.parse(input),
        r = c.recipes.find((x) => x.id === id)
      check(
        r?.artisan && r.active && !p.recipes[id]?.mentor && o.careers[r.trade].mission,
        'Hoàn thành nhiệm vụ nghề trước khi gặp nghệ nhân.',
      )
      const pr = (p.recipes[id] ??= { made: 0 })
      pr.mentor = true
      pr.hint = true
      return 'Nghệ nhân đã truyền cách làm.'
    }
    case 'variant': {
      const { base, addon, name, pack } = z
        .strictObject({
          base: id,
          addon: id,
          name: z
            .string()
            .trim()
            .min(2)
            .max(26)
            .regex(/^[\p{L}\p{M}\d .-]+$/u),
          pack: z.int().min(0).max(2),
        })
        .parse(input)
      const r = c.recipes.find((x) => x.id === base)
      check(
        r?.active &&
          !r.variantOf &&
          unlocked(p, base) &&
          additives[r.trade].includes(addon) &&
          [base, addon].every((k) => c.items.some((i) => i.id === k && i.active)),
        'Mẫu hoặc nguyên liệu không hợp lệ.',
      )
      safe(26).parse(name)
      const v = { base, addon, name, pack, id: 'v' + base + 'x' + addon }
      const count = o.variants.filter(
        (v) => c.recipes.find((r) => r.id === v.base)?.trade === r.trade,
      ).length
      check(
        count < (o.careers[r.trade].skills.creative || 0) * 3 && !p.recipes[v.id] && v.id.length <= 25,
        'Cần Sáng tạo, còn chỗ và mẫu chưa nghiên cứu.',
      )
      const { cost } = consume(p, { [base]: 1, [addon]: 1 })
      p.stats.expenses += cost
      daily(p, now).other += cost
      o.variants.push(v)
      includeVariant(c, v)
      p.recipes[v.id] = { made: 0, found: true, score: p.recipes[base].score }
      award(p, r.trade, 40)
      return 'Đã tạo mẫu ' + name
    }
    case 'hire':
    case 'reject': {
      const { id } = identifier.parse(input),
        board = candidates(now),
        a = board.find((x) => x.id === id)
      check(a && !o.declined.includes(id) && !o.staff.some((e) => e.id === id), 'Ứng viên đã rời bảng.')
      o.declined = o.declined.filter((k) => board.some((x) => x.id === k))
      o.declined.push(id)
      if (action === 'reject') return 'Đã từ chối ứng viên.'
      check(o.staff.length < personnel.caps[p.level - 1], 'Đã đủ nhân viên.')
      expense(a.fee)
      o.staff.push({
        ...a,
        xp: 0,
        level: 1,
        units: 0,
        worked: 0,
        balanceMs: 0,
        paid: 0,
        status: 'Chờ phân công',
      })
      return 'Đã tuyển ' + a.name + '!'
    }
    case 'fire':
    case 'pause':
    case 'train': {
      const e = worker(identifier.parse(input).id)
      if (action === 'fire') {
        o.staff = o.staff.filter((x) => x !== e)
        return 'Đã cho nhân viên nghỉ việc.'
      }
      check(!e.training, 'Đang đào tạo.')
      if (action === 'pause') {
        check(e.task, 'Hãy phân công trước.')
        e.task.paused = !e.task.paused
        e.status = e.task.paused ? 'Tạm nghỉ' : 'Sẵn sàng'
        return e.status
      }
      const t = c.recipes.find((r) => r.id === e.task?.recipe)?.trade ?? p.trade
      const cr = o.careers[t]
      check(e.level < Math.min(30, careerLevel(cr.xp) + 4), 'Cần nâng cấp nghề để đào tạo thêm.')
      expense(Math.ceil(personnel.trainingFee * (1 - (cr.skills.lead || 0) * 0.1)))
      e.training = 60000
      e.status = 'Đang học'
      return 'Bắt đầu buổi học 60 giây.'
    }
    case 'assign': {
      const { id, minutes, ...a } = shift.parse(input),
        e = worker(id),
        r = c.recipes.find((x) => x.id === a.recipe)
      check(
        !e.training && (!e.task || e.task.paused || !e.task.remaining || e.task.done >= e.task.limit),
        'Hãy tạm dừng ca trước khi đổi việc.',
      )
      check(
        r?.active && unlocked(p, r.id) && c.items.some((i) => i.id === r.id && i.active),
        'Công thức chưa mở.',
      )
      check(e.role !== 3 || r.trade === 1, 'Chỉ nhận việc chăm cây.')
      check(e.role !== 4 || r.trade === 6, 'Chỉ nhận việc đóng giỏ.')
      check(
        e.role !== 0 || p.settings.sell.some((x) => x.id === a.recipe),
        'Đặt giá bán trong lịch trước.',
      )
      if (a.machine)
        check(
          [1, 3, 4].includes(e.role) &&
            o.machines[a.machine] > 0 &&
            machines.some((m) => m.id === a.machine && m.trade === r.trade),
          'Thiết bị không phù hợp.',
        )
      e.task = { ...a, remaining: minutes * 60000, done: 0, paused: false, work: 0 }
      e.status = 'Sẵn sàng'
      return 'Đã phân công ' + e.name
    }
    case 'equip':
    case 'repair': {
      const { id } = identifier.parse(input),
        m = machines.find((x) => x.id === id)
      check(
        m && p.level >= m.shop && careerLevel(o.careers[m.trade].xp) >= m.career,
        'Chưa đủ cấp nghề hoặc cửa hàng.',
      )
      if (action === 'equip') {
        check(o.machines[id] === undefined, 'Đã mua máy.')
        expense(m.price, 'equipment')
      } else {
        check(o.machines[id] < m.durability, 'Máy chưa cần sửa.')
        expense(m.repair, 'repair')
      }
      o.machines[id] = m.durability
      return 'Thiết bị đã sẵn sàng.'
    }
    case 'preserve': {
      check(o.preservation < 3, 'Bảo quản đã đạt tối đa.')
      expense(1000 * (o.preservation + 1), 'equipment')
      o.preservation++
      return 'Hạn dùng lô mới tăng thêm 25%.'
    }
    case 'discard': {
      const { id } = z.strictObject({ id: z.uuid() }).parse(input),
        b = p.inventory.find((x) => x.lot === id)
      check(b?.expired, 'Chỉ bỏ lô đã hết hạn.')
      p.inventory = p.inventory.filter((x) => x !== b)
      p.stats.expenses += b.cost * b.qty
      daily(p, now).other += b.cost * b.qty
      return 'Đã dọn hàng hết hạn.'
    }
    case 'haggle': {
      const { id } = z.strictObject({ id: z.uuid() }).parse(input),
        order = p.orders.find((x) => x.id === id)
      check(
        order && order.expires > now && order.group === 'Mặc cả' && !order.bargained,
        'Khách không mặc cả thêm.',
      )
      order.bargained = true
      order.budget = Math.round(order.budget * (1 + o.reputation / 1000))
      order.expires -= Math.floor((order.expires - now) / 3)
      return 'Chốt giá mới. Hãy giao sớm!'
    }
    case 'hold': {
      const { id } = z.strictObject({ id: z.uuid() }).parse(input),
        j = p.jobs.find((x) => x.id === id)
      check(j && (j.pausedAt || j.end > now), 'Mẻ đã hoàn tất.')
      const line = p.jobs.filter(
        (x) => (x.slot === j.slot && x.end > now) || (x.slot === j.slot && x.pausedAt),
      )
      check(line[0] === j, 'Chọn mẻ đầu dây chuyền.')
      for (const x of line) {
        if (x.pausedAt) {
          const delay = now - x.pausedAt
          x.end += delay
          x.start += delay
          delete x.pausedAt
        } else x.pausedAt = now
      }
      return j.pausedAt ? 'Tạm dừng cả dây chuyền.' : 'Tiếp tục dây chuyền.'
    }
    default:
      throw new Error('UNKNOWN_ACTION')
  }
}
