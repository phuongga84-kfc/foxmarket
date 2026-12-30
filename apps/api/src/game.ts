import { album, countSale } from './springData'
import { safe } from './town/store'
import { randomInt, randomUUID } from 'node:crypto'
import { z } from 'zod'
import {
  careerLevel,
  reserved,
  unlocked,
  starter,
  type Player,
  type Recipe,
  type Content,
  type State,
  type Step,
} from '../../../packages/shared'
import { world, sale, speed, market, quotes, award, daily, additives } from './world'
import { command } from './commands'
import { skills, machines, personnel, candidates } from '../../../packages/game-config/expansion'
import { check, put, take, consume, craft, recordSale, materialsFor } from './economy'
const id = z.string().regex(/^[a-z][a-z0-9]{0,24}$/),
  uuid = z.uuid(),
  qty = z.int().min(1).max(500),
  price = z.int().min(1).max(100000)
const schema = {
  profile: z.strictObject({ name: z.string().trim().min(2).max(22), avatar: z.int().min(0).max(7) }),
  trade: z.strictObject({ trade: z.int().min(0).max(7) }),
  buy: z.strictObject({ id, qty }),
  recycle: z.strictObject({ id, qty, lot: uuid.optional() }),
  hint: z.strictObject({ id, points: z.boolean().optional() }),
  research: z.strictObject({ needs: z.record(id, qty), tech: z.string().max(35) }),
  play: z.strictObject({ id, practice: z.boolean() }),
  move: z.strictObject({ id: uuid, token: uuid, value: z.int().min(0).max(100) }),
  produce: z.strictObject({ id, qty: qty.max(50), machine: id.optional() }),
  collect: z.strictObject({ id: uuid }),
  order: z.strictObject({ id: uuid, decision: z.enum(['accept', 'reject']) }),
  deliver: z.strictObject({ id: uuid, price }),
  settings: z.strictObject({
    autoSellEnabled: z.boolean(),
    autoProductionEnabled: z.boolean(),
    reserve: z.int().min(0).max(1000000000).optional(),
    budget: z.int().min(0).max(1000000000).optional(),
    targets: z.record(id, z.int().min(1).max(10000)).optional(),
    produce: z.array(id).max(150),
    sell: z.array(z.strictObject({ id, price, keep: z.int().min(0).max(10000) })).max(150),
  }),
  claim: z.strictObject({ id: uuid }),
}
const series: Step['type'][][] = [
  ['choose', 'choose', 'time', 'time'],
  ['water', 'feed', 'trim', 'water'],
  ['choose', 'choose', 'align', 'color'],
  ['choose', 'stir', 'mold', 'time'],
  ['cut', 'sew', 'color', 'sew'],
  ['pour', 'blend', 'time', 'pour'],
  ['place', 'place', 'wrap', 'color'],
  ['mold', 'cut', 'align', 'time'],
]
function nextStep(c: Content, r: Recipe, index: number, now: number, seed = 1): Step {
  let state = seed + index * 10007
  function roll(max: number) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return Math.floor((state / 4294967296) * max)
  }
  const type = series[r.trade][index]
  const step: Step = {
    type,
    target: 20 + roll(61),
    options: [],
    title: '',
    token: randomUUID(),
    since: now,
    period: (r.requires ? 3400 : 5200) - r.seconds * 3,
  }
  if (type === 'choose') {
    const target = Object.keys(r.needs)[index % Object.keys(r.needs).length]
    const others = c.items.filter((x) => x.kind === 'raw' && x.id !== target)
    const first = others.splice(roll(others.length), 1)[0]
    step.target = roll(3)
    step.options = [first.id, others[roll(others.length)].id]
    step.options.splice(step.target, 0, target)
    step.title = (r.trade ? 'Ghép ' : 'Cho vào nồi · ') + c.items.find((i) => i.id === target)!.name
  } else if (type === 'trim' || type === 'color') {
    step.options = type === 'trim' ? ['Trái', 'Giữa', 'Phải'] : ['Đỏ', 'Vàng', 'Xanh']
    step.target = roll(3)
    step.title = (type === 'trim' ? 'Tỉa cành · ' : 'Phối màu · ') + step.options[step.target]
  } else
    step.title =
      type === 'time'
        ? index === 2
          ? 'Căn lửa vừa'
          : 'Nhấc nồi đúng lúc'
        : type === 'water'
          ? 'Tưới nước'
          : type === 'feed'
            ? 'Bón phân'
            : 'Căn khớp hai mảnh'
  const titles: Partial<Record<Step['type'], string>> = {
    stir: 'Khuấy mứt theo vòng',
    sew: 'Đặt mũi chỉ lên đường may',
    cut: 'Định vị đường cắt',
    pour: 'Rót đến vạch',
    blend: 'Cân tỷ lệ trà',
    mold: 'Ép khuôn đúng lực',
    wrap: 'Căn nơ trên hộp',
  }
  if (type === 'place') {
    step.options = ['Trái', 'Giữa', 'Phải']
    step.target = roll(3)
    step.title = 'Xếp quà vào ô ' + step.options[step.target]
  } else step.title = titles[type] || step.title
  return step
}
export function begin(p: Player, r: Recipe, c: Content, now: number, practice = false) {
  delete p.result
  const seed = randomInt(1, 2147483647)
  p.game = {
    seed,
    difficulty: r.requires ? 3 : r.seconds > 20 ? 2 : 1,
    events: [],
    id: randomUUID(),
    recipeId: r.id,
    practice,
    expires: now + 180000,
    index: 0,
    step: nextStep(c, r, 0, now, seed),
    count: series[r.trade].length,
    pass: Math.max(1, r.pass - Math.min(8, careerLevel(p.ops.careers[r.trade].xp) - 1)),
    points: 0,
  }
}
export function view(p: Player, c: Content, now: number, admin: boolean, message?: string): State {
  const recipes = c.recipes.map(({ needs, tech, ...r }) => {
    const prog = p.recipes[r.id]
    if (r.secret && !prog?.found)
      return { ...r, clue: prog?.hint ? Object.keys(needs).length + ' loại · ' + tech : undefined }
    return prog?.found || prog?.hint || starter[p.trade] === r.id ? { ...r, needs, tech } : r
  })
  const prices = quotes(c, now)
  return {
    ...c,
    quotes: prices,
    additives,
    items: c.items.map((i) => ({ ...i, base: i.price, price: prices[i.id].price })),
    world: world(now),
    machines,
    skills,
    candidates: candidates(now).filter((a) => !p.ops.declined.includes(a.id)),
    maxStaff: personnel.caps[p.level - 1] || 0,
    trainingFee: personnel.trainingFee,
    recipes,
    techniques: [...new Set(c.recipes.map((r) => r.tech))],
    player: p,
    now,
    admin,
    message,
  }
}
export function act(p: Player, c: Content, action: string, input: unknown, now: number): string {
  const b = c.balance
  function findItem(id: string) {
    const i = c.items.find((x) => x.id === id)
    check(i, 'Vật phẩm không tồn tại.')
    return { ...i, price: market(i, now, c).price }
  }
  function findRecipe(id: string) {
    const r = c.recipes.find((x) => x.id === id && x.active)
    check(r && findItem(id).active, 'Công thức đang đóng.')
    return r
  }
  function pay(amount: number) {
    check(p.coins >= amount, 'Bạn không đủ xu.')
    p.coins -= amount
  }
  function receive(id: string, n: number, cost = 0) {
    const item = findItem(id)
    put(
      p,
      { itemId: id, qty: n, cost, quality: item.quality },
      now,
      item.life,
      cost ? 'Chợ' : 'Quà đầu nghề',
    )
  }
  if (action === 'profile') {
    const data = schema.profile.parse(input)
    safe(22).parse(data.name)
    Object.assign(p, data)
    p.quest = Math.max(1, p.quest)
    return 'Đã lưu nhân vật.'
  }
  if (action === 'trade') {
    check(p.quest === 1 && p.trade === -1, 'Bạn đã chọn nghề.')
    p.trade = schema.trade.parse(input).trade
    p.quest = 2
    return 'Đã chọn nghề.'
  }
  if (action === 'start') {
    check(p.quest === 2 && !p.level, 'Đã nhận sạp hàng.')
    p.level = 1
    p.coins = b.startingCoins
    for (const [id, n] of Object.entries(findRecipe(starter[p.trade]).needs)) receive(id, n * 3)
    p.quest = 3
    return 'Đã nhận sạp, xu và nguyên liệu!'
  }
  check(p.level, 'Hãy nhận sạp hàng trước.')
  const level = b.levels[p.level - 1]
  switch (action) {
    case 'buy': {
      const { id, qty } = schema.buy.parse(input),
        item = findItem(id)
      check(item.active && item.kind === 'raw', 'Không thể mua mặt hàng này.')
      check(reserved(p) + qty <= level.capacity, 'Kho đầy. Hãy giải phóng chỗ trong kho.')
      pay(qty * item.price)
      p.stats.purchases += qty * item.price
      daily(p, now).purchases += qty * item.price
      receive(id, qty, item.price)
      if (p.quest === 3) p.quest = 4
      return 'Đã mua ' + qty + ' ' + item.name + '.'
    }
    case 'recycle': {
      const { id, qty, lot: key } = schema.recycle.parse(input)
      const lot = take(p, id, qty, 0, key)
      const refund = Math.floor(lot.cost * 0.5)
      p.stats.expenses += lot.cost - refund
      daily(p, now).other += lot.cost - refund
      p.coins += refund
      return 'Đã thanh lý · +' + refund + ' xu'
    }
    case 'aid': {
      check(
        p.coins < 500 && now - p.lastAid >= 86400000,
        'Chỉ hỗ trợ khi còn dưới 500 xu, mỗi ngày một lần.',
      )
      p.lastAid = now
      p.coins += 1000
      return 'Hội chợ hỗ trợ 1.000 xu.'
    }
    case 'hint': {
      const { id, points } = schema.hint.parse(input)
      const r = findRecipe(id)
      check(!r.artisan, 'Hoàn thành nhiệm vụ và gặp nghệ nhân.')
      const pr = (p.recipes[id] ??= { made: 0 })
      check(!pr.hint && !pr.found && starter[p.trade] !== id, 'Bạn đã có gợi ý này.')
      if (points) {
        check(p.ops.research >= 3, 'Cần 3 điểm nghiên cứu.')
        p.ops.research -= 3
      } else {
        pay(b.hint)
        p.stats.expenses += b.hint
        daily(p, now).other += b.hint
      }
      pr.hint = true
      if (r.secret) return 'Bí mật · ' + Object.keys(r.needs).length + ' loại, kỹ thuật ' + r.tech
      return 'Đã ghi gợi ý vào sổ tay.'
    }
    case 'research': {
      check(p.quest >= 4, 'Hãy mua nguyên liệu đầu tiên.')
      const { needs, tech } = schema.research.parse(input)
      const keys = Object.keys(needs)
      check(keys.length > 0 && keys.every((k) => findItem(k).active), 'Hãy chọn nguyên liệu.')
      const r = c.recipes.find(
        (r) =>
          !r.variantOf &&
          Object.keys(r.needs).length === keys.length &&
          keys.every((k) => needs[k] === r.needs[k]) &&
          tech === r.tech,
      )
      if (r) {
        findRecipe(r.id)
        check(!r.artisan || p.recipes[r.id]?.mentor, 'Cần thỉnh giáo nghệ nhân.')
        check(r.festival == null || r.festival === world(now).eventId, 'Chưa đến mùa lễ hội.')
        check(!p.recipes[r.id]?.found, 'Đã tìm ra công thức này. Mở sổ tay để chơi lại.')
        check(
          careerLevel(p.trade === -1 ? p.xp : p.ops.careers[r.trade].xp) >= r.level &&
            (!r.requires ||
              unlocked(p, r.requires) ||
              (r.needs[r.requires] > 0 &&
                c.items.some((i) => i.id === r.requires && i.trade !== r.trade) &&
                p.inventory.some(
                  (b) =>
                    !b.expired &&
                    b.itemId === r.requires &&
                    b.producer &&
                    b.producer !== p.userId &&
                    b.qty >= r.needs[b.itemId],
                ))),
          'Hãy đạt cấp nghề và mở công thức tiền nhiệm trong sổ tay.',
        )
      }
      const lot = consume(p, needs)
      p.stats.expenses += lot.cost
      daily(p, now).other += lot.cost
      p.ops.research += 1 + 2 * (p.ops.careers[r?.trade ?? p.trade].skills.study || 0)
      if (!r) {
        const near = c.recipes.find((x) => keys.every((k) => x.needs[k]))
        return near
          ? 'Chưa khớp. Thử kỹ thuật ' + near.tech + ' và kiểm tra số lượng.'
          : 'Các nguyên liệu chưa hợp nhau. Thử kết hợp ít loại hơn.'
      }
      const pr = (p.recipes[r.id] ??= { made: 0 })
      pr.stage = (pr.stage || 0) + 1
      award(p, r.trade, 20)
      if (pr.stage < (r.stages || 1))
        return 'Xong bước ' + pr.stage + ' · Lặp lại thí nghiệm để xác nhận.'
      pr.found = true
      if (p.quest === 4) p.quest = 5
      begin(p, r, c, now)
      return 'Tìm ra ' + r.name + '!'
    }
    case 'play': {
      const { id, practice } = schema.play.parse(input)
      const r = findRecipe(id)
      check(p.recipes[id]?.found || (practice && starter[p.trade] === id), 'Chưa khám phá công thức.')
      check(practice || !unlocked(p, id), 'Đã mở khóa. Hãy chọn luyện tập.')
      begin(p, r, c, now, practice)
      return practice ? 'Luyện tập miễn phí' : 'Bắt đầu thử thách'
    }
    case 'move': {
      const { id, token, value } = schema.move.parse(input),
        g = p.game
      check(
        g && g.id === id && g.step.token === token && g.expires > now,
        'Phiên đã hết hạn hoặc lượt đã dùng.',
      )
      const r = findRecipe(g.recipeId),
        step = g.step
      const elapsed = now - step.since
      check(elapsed >= 120, 'Thao tác quá nhanh.')
      const distance = Math.abs(
        step.target -
          (step.type === 'time'
            ? 100 * Math.abs(((elapsed % step.period) * 2) / step.period - 1)
            : value),
      )
      const earned = step.options.length
        ? distance === 0
          ? 25
          : 0
        : Math.max(0, 25 - Math.round(Math.max(0, distance - 7) * 1.4))
      check(!step.options.length || value < step.options.length, 'Lựa chọn không hợp lệ.')
      g.events?.push({ type: step.type, at: now, value, earned })
      g.points += earned
      g.index++
      if (g.index < g.count) {
        g.step = nextStep(c, r, g.index, now, g.seed)
        return '+' + earned + ' điểm'
      }
      const win = g.points >= g.pass
      p.result = {
        events: g.events,
        seed: g.seed,
        recipeId: r.id,
        score: g.points,
        practice: g.practice,
        win,
      }
      delete p.game
      if (win) {
        album(p).skill = now
        if (r.id === 'chung') album(p).baking = now
      }
      if (win && !g.practice) {
        check(p.recipes[r.id]?.found && !unlocked(p, r.id), 'Thử thách không hợp lệ.')
        p.recipes[r.id].score = g.points
        award(p, r.trade, 35)
        if (p.quest === 5) p.quest = 7
        return 'Đã mở khóa ' + r.name + '!'
      }
      return win ? 'Luyện tập thành công!' : 'Thử lại miễn phí nhé!'
    }
    case 'produce': {
      const { id, qty, machine } = schema.produce.parse(input),
        r = findRecipe(id)
      check(p.jobs.length < 12, 'Hàng đợi đã đầy.')
      const free = Array.from({ length: level.slots }, (_, slot) =>
        Math.max(
          now,
          ...p.jobs.filter((j) => j.slot === slot).map((j) => (j.pausedAt ? Infinity : j.end)),
        ),
      )
      const start = Math.min(...free)
      check(Number.isFinite(start), 'Các dây chuyền đang tạm dừng.')
      const m = machines.find((x) => x.id === machine)
      if (machine) {
        check(
          m && m.trade === r.trade && p.ops.machines[machine] >= qty,
          'Thiết bị không phù hợp hoặc thiếu độ bền.',
        )
        check(
          p.jobs.filter((j) => j.machine === machine && (j.pausedAt || j.end > start)).length <
            m.capacity,
          'Máy bận.',
        )
        pay(m.cost * qty)
        daily(p, now).operating += m.cost * qty
        p.stats.expenses += m.cost * qty
        p.ops.machines[machine] -= qty
      }
      check(unlocked(p, r.id), 'Công thức chưa mở khóa.')
      const inputs = materialsFor(p, r, qty),
        batch = craft(p, r, c, qty, m)
      p.jobs.push({
        ...batch,
        inputs,
        machine,
        start,
        end: start + Math.ceil((r.seconds * 1000 * qty) / speed(p, r.trade, now) / (m?.speed || 1)),
        slot: free.indexOf(start),
        id: randomUUID(),
      })
      check(reserved(p) <= level.capacity, 'Không đủ chỗ trong kho.')
      return 'Đã xếp lịch sản xuất.'
    }
    case 'collect': {
      const { id } = schema.collect.parse(input),
        job = p.jobs.find((j) => j.id === id)
      check(job && !job.pausedAt && job.end <= now, 'Mẻ chưa xong hoặc đã nhận.')
      p.jobs = p.jobs.filter((j) => j.id !== id)
      const item = findItem(job.itemId)
      put(p, job, now, item.life, 'Xưởng')
      award(p, item.trade, 15 * job.qty)
      daily(p, now).made += job.qty
      p.recipes[job.itemId].made += job.qty
      if (p.quest === 7) p.quest = 8
      return 'Đã nhập kho ' + job.qty + ' ' + findItem(job.itemId).name + '!'
    }
    case 'order': {
      const { id, decision } = schema.order.parse(input),
        order = p.orders.find((o) => o.id === id)
      check(order && order.expires > now, 'Đơn đã hết hạn.')
      if (decision === 'reject') {
        p.orders = p.orders.filter((o) => o.id !== id)
        return 'Đã từ chối đơn.'
      }
      check(order.status === 'open', 'Đã nhận đơn.')
      order.status = 'accepted'
      return 'Đã nhận đơn.'
    }
    case 'deliver': {
      const { id, price } = schema.deliver.parse(input),
        order = p.orders.find((o) => o.id === id)
      check(order && order.expires > now && order.status === 'accepted', 'Đơn không hợp lệ.')
      check(price * order.qty <= order.budget, 'Giá vượt ngân sách của khách.')
      const { cost, q } = take(p, order.recipeId, order.qty, order.min)
      check(!order.ready || now >= order.ready, 'Chưa đến giờ giao.')
      const item = findItem(order.recipeId)
      check(item.active, 'Mặt hàng đang đóng.')
      sale(p, now, item.id, order.qty, price * order.qty, cost)
      recordSale(p, price * order.qty, cost, order.qty, 0)
      award(p, item.trade, b.xp)
      if (order.extra) {
        const extra = findItem(order.extra.id),
          n = order.extra.qty,
          v = take(p, extra.id, n, order.min)
        check(extra.active, 'Mặt hàng đang đóng.')
        sale(p, now, extra.id, n, extra.price * n, v.cost)
        recordSale(p, extra.price * n, v.cost, n, 0)
      }
      const stars = Math.max(
        1,
        Math.min(5, Math.round(q / order.qty / 20 + 1 + ((item.price - price) / item.price) * 3)),
      )
      const favorite = p.town?.brand.title && stars >= 4 && p.ops.reputation >= 70
      p.ops.loyalty[order.name] = (p.ops.loyalty[order.name] || 0) + (favorite ? 2 : 1)
      p.ops.messages.unshift(order.name + ' · ' + stars + '/5 sao · ' + item.name)
      p.ops.messages = p.ops.messages.slice(0, 5)
      p.ops.reputation = Math.max(0, Math.min(100, p.ops.reputation + stars - 3))
      countSale(p, now)
      p.stats.customers -= order.qty - 1 + (order.extra?.qty || 0)
      p.orders = p.orders.filter((o) => o.id !== id)
      if (p.quest === 8) p.quest = 9
      return (
        'Giao thành công · +' +
        (price * order.qty + (order.extra ? findItem(order.extra.id).price * order.extra.qty : 0)) +
        ' xu · ' +
        stars +
        ' sao'
      )
    }
    case 'reward':
      check(p.quest === 9, 'Bạn chưa có thưởng để nhận.')
      p.coins += b.reward
      p.quest = 10
      return 'Nhận thưởng +' + b.reward + ' xu!'
    case 'upgrade': {
      const next = b.levels[p.level]
      check(next, 'Cửa hàng đã ở cấp cao nhất.')
      pay(next.price)
      p.stats.expenses += next.price
      daily(p, now).equipment += next.price
      p.level++
      return 'Đã nâng cấp thành ' + next.name + '!'
    }
    case 'settings': {
      const prefs = schema.settings.parse(input)
      const ids = prefs.sell.map((x) => x.id)
      check(
        new Set(ids).size === ids.length && new Set(prefs.produce).size === prefs.produce.length,
        'Mặt hàng trùng lặp.',
      )
      for (const id of [...ids, ...prefs.produce]) check(unlocked(p, id), 'Chưa mở khóa.')
      for (const id of Object.keys(prefs.targets || {}))
        check(prefs.produce.includes(id), 'Mục tiêu không hợp lệ.')
      p.settings = prefs
      return 'Đã lưu lịch ngoại tuyến.'
    }
    case 'claim': {
      const { id } = schema.claim.parse(input),
        r = p.report
      check(r && r.id === id, 'Báo cáo đã nhận hoặc đã thay đổi.')
      recordSale(
        p,
        r.revenue,
        r.cost,
        Object.values(r.sold).reduce((s, x) => s + x, 0),
        r.careerXp ? 0 : r.xp,
      )
      for (const [t, n] of Object.entries(r.careerXp || {})) award(p, +t, n)
      p.ops.lastClaimAt = now
      delete p.report
      return 'Đã nhận thành quả ngoại tuyến.'
    }
    default:
      return command(p, c, action, input, now)
  }
}
