import { useState, useEffect } from 'react'
import { ChevronRight, Search, LockKeyhole, Check, FlaskConical } from 'lucide-react'
import {
  grades,
  num,
  quantity,
  reserved,
  starter,
  trades,
  labels,
  unlocked,
  type Counts,
  type State,
  type Item,
} from '../../../packages/shared'
import { Counter, Coin, Icon, go, ui, run, type Screen } from './ui'
export function Groups({ group, set }: { group: number; set: (n: number) => void }) {
  return (
    <div className="groups">
      {labels.map((t, i) => (
        <button key={i} aria-pressed={i === group} onClick={() => set(i)}>
          {t}
        </button>
      ))}
    </div>
  )
}
function Capacity({ s }: Screen) {
  const p = s.player,
    n = reserved(p),
    max = s.balance.levels[p.level - 1].capacity
  return (
    <div className="row">
      <b>
        Kho {n}/{max}
      </b>
      <progress value={n} max={max} />
      <Coin n={p.coins} />
    </div>
  )
}
function Purchase({ i, s }: { i: Item } & Screen) {
  const [n, set] = useState(1)
  return (
    <div className="purchase">
      <Icon i={i} size={62} />
      <div>
        <b>{i.name}</b>
        <small>
          Có {quantity(s.player, i.id)} · {num(i.price)} xu/cái · {s.quotes[i.id].trend}
        </small>
      </div>
      <Counter value={n} set={set} />
      <button
        className="primary"
        aria-label={'Mua ' + i.name}
        onClick={() => run('buy', { id: i.id, qty: n })}
      >
        Mua <Coin n={n * i.price} />
      </button>
    </div>
  )
}
export function Market({ s }: Screen) {
  const p = s.player,
    [group, set] = useState(p.trade)
  const npc = s.npcs.find((n) => n.trade === group)!
  const first = Object.keys(s.recipes.find((r) => r.id === starter[group])?.needs || {})
  return (
    <>
      <Capacity s={s} />
      <Groups group={group} set={set} />
      <div className="notice">
        <Icon i={npc.avatar} size={48} />
        <div>
          <b>{npc.name}</b>
          <small>
            {p.quest === 3
              ? 'Mua một món bất kỳ để bắt đầu học nghề.'
              : 'Nguyên liệu mới về, mời bạn chọn!'}
          </small>
        </div>
        {p.quest === 4 && (
          <button className="soft" onClick={() => go('lab')}>
            Nghiên cứu <ChevronRight />
          </button>
        )}
      </div>
      <button className="link" onClick={() => go('forecast')}>
        Xem biểu đồ giá và nhu cầu
      </button>
      {s.items
        .filter((i) => i.active && (i.groups || [i.trade]).includes(group) && i.kind === 'raw')
        .sort((a, b) => Number(first.includes(b.id)) - Number(first.includes(a.id)))
        .map((i) => (
          <Purchase key={i.id} i={i} s={s} />
        ))}
    </>
  )
}
export function Stock({ s }: Screen) {
  const [search, type] = useState(''),
    [kind, set] = useState('')
  const rows = s.player.inventory
    .map((b) => ({ ...b, i: s.items.find((i) => i.id === b.itemId)! }))
    .filter((b) => (!kind || b.i.kind === kind) && b.i.name.toLowerCase().includes(search.toLowerCase()))
  return (
    <>
      <Capacity s={s} />
      <small>Đã tính cả chỗ giữ cho các mẻ đang làm.</small>
      <div className="row">
        <label className="field">
          <Search />
          <input placeholder="Tìm vật phẩm" value={search} onChange={(e) => type(e.target.value)} />
        </label>
        <select aria-label="Loại" value={kind} onChange={(e) => set(e.target.value)}>
          <option value="">Tất cả</option>
          <option value="raw">Nguyên liệu</option>
          <option value="product">Thành phẩm</option>
        </select>
      </div>
      <small>Hạn dùng chỉ trôi trong thời gian được tính. Kho ưu tiên xuất lô gần hết hạn.</small>
      {s.player.jobs.map((j) => (
        <small key={j.id}>
          Đã dành cho ô {j.slot + 1} ·{' '}
          {Object.entries(j.inputs || {})
            .map(([id, n]) => s.items.find((i) => i.id === id)?.name + ' × ' + n)
            .join(', ')}
        </small>
      ))}
      {rows.map(({ i, quality, qty, cost, lot, born, expires, expired, source }, j) => (
        <div key={j} className="line">
          <Icon i={i} />
          <div className="grow">
            <b>
              {i.name} × {qty}
            </b>
            <small>
              {grades[s.balance.quality.thresholds.filter((q) => quality >= q).length - 1]} · {quality}
              /100 · Vốn {num(Math.round(cost))} xu
            </small>
            <small>
              {source} · Lô {lot?.slice(0, 5)} · {new Date(born || 0).toLocaleString('vi-VN')}
            </small>
            <small>
              {expired
                ? 'Hết hạn'
                : expires
                  ? (expires - s.now < 1800000 ? 'Sắp hết hạn · ' : 'Còn ') +
                    Math.ceil((expires - s.now) / 60000) +
                    ' phút'
                  : 'Bền lâu'}{' '}
              {quantity(s.player, i.id) < 3 ? ' · Tồn thấp' : ''}
            </small>
          </div>
          {expired ? (
            <button className="soft" onClick={() => run('discard', { id: lot })}>
              Dọn lô
            </button>
          ) : (
            <button className="soft" onClick={() => run('recycle', { id: i.id, qty: 1, lot })}>
              Thanh lý 1
            </button>
          )}
        </div>
      ))}
      {rows.length === 0 && <p>Chưa có vật phẩm phù hợp.</p>}
      <small>Thanh lý hoàn lại 50% giá vốn. Nguyên liệu được tặng có giá vốn 0 xu.</small>
      {s.player.ops.preservation < 3 && (
        <button className="soft" onClick={() => run('preserve')}>
          Bảo quản +25% <Coin n={1000 * (s.player.ops.preservation + 1)} />
        </button>
      )}
      <button className="primary mt-3" onClick={() => go('market')}>
        Đi chợ
      </button>
    </>
  )
}
function Ingredients({ s, needs, n = 1 }: Screen & { needs: Counts; n?: number }) {
  return (
    <div className="ingredients">
      {Object.entries(needs).map(([id, qty]) => (
        <span key={id} className={quantity(s.player, id) < qty * n ? 'short' : ''}>
          <Icon i={s.items.find((i) => i.id === id)!} size={32} />
          {s.items.find((i) => i.id === id)?.name} × {qty * n}
        </span>
      ))}
    </div>
  )
}
export function Lab({ s }: Screen) {
  const p = s.player
  const target = ui((x) => x.target) || (p.quest <= 4 ? starter[p.trade] : '')
  const recipe = s.recipes.find((r) => r.id === target)
  const [needs, set] = useState<Counts>(recipe?.needs || {}),
    [tech, choose] = useState(recipe?.tech || s.techniques[0])
  const rows = s.items.filter((i) => quantity(p, i.id) || needs[i.id])
  return (
    <>
      {recipe && (
        <div className="notice">
          <Icon i={s.items.find((i) => i.id === recipe.id)!} />
          <div>
            <b>{recipe.name}</b>
            <small>Đã điền theo chỉ dẫn. Bạn có thể chỉnh lại trước khi thử.</small>
          </div>
        </div>
      )}
      {p.game && (
        <button className="soft" onClick={() => go('game')}>
          Tiếp tục thử thách
        </button>
      )}
      <div className="row">
        <b>Kỹ thuật</b>
        <select value={tech} aria-label="Kỹ thuật" onChange={(e) => choose(e.target.value)}>
          {s.techniques.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>
      {rows.map((i) => (
        <div className="line" key={i.id}>
          <Icon i={i} />
          <div className="grow">
            <b>{i.name}</b>
            <small>Trong kho · {quantity(p, i.id)}</small>
          </div>
          <Counter
            min={0}
            max={quantity(p, i.id)}
            value={needs[i.id] || 0}
            set={(n) => {
              const copy = { ...needs }
              if (n) copy[i.id] = n
              else delete copy[i.id]
              set(copy)
            }}
          />
        </div>
      ))}
      <div className="sticky-action">
        <small>Thử nghiệm sẽ dùng hết các nguyên liệu đã chọn.</small>
        <div className="row">
          <button className="soft" onClick={() => go('market')}>
            Đi chợ
          </button>
          <button className="soft" onClick={() => go('book')}>
            Gợi ý
          </button>
          <button
            className="primary"
            disabled={!Object.keys(needs).length}
            onClick={() => run('research', { needs, tech })}
          >
            <FlaskConical size={18} /> Thử nghiệm
          </button>
        </div>
      </div>
    </>
  )
}
export function Book({ s }: Screen) {
  const p = s.player,
    [group, set] = useState(p.trade),
    [open, toggle] = useState(starter[p.trade])
  return (
    <>
      <Groups group={group} set={set} />
      <small>
        {trades[group]} ·{' '}
        {s.recipes.filter((r) => (r.groups || [r.trade]).includes(group) && unlocked(p, r.id)).length}/
        {s.recipes.filter((r) => (r.groups || [r.trade]).includes(group)).length} công thức ·{' '}
        {p.ops.research} điểm nghiên cứu
      </small>
      {s.recipes
        .filter((r) => (r.groups || [r.trade]).includes(group) && r.active)
        .map((r) => {
          const prog = p.recipes[r.id],
            known = unlocked(p, r.id)
          const status = known
            ? prog.made >= s.balance.mastery
              ? 'Thành thạo'
              : 'Đã mở khóa'
            : prog?.found
              ? 'Chờ vượt thử thách'
              : r.needs
                ? 'Đang nghiên cứu'
                : 'Chưa khám phá'
          return (
            <div className="entry" key={r.id}>
              <button
                className="line w-full text-left"
                aria-expanded={open === r.id}
                onClick={() => toggle(open === r.id ? '' : r.id)}
              >
                <Icon i={s.items.find((i) => i.id === r.id)!} size={56} />
                <div className="grow">
                  <b>{r.name}</b>
                  <small>
                    {status} · {r.rare} {r.secret ? '· Bí mật' : ''} {r.artisan ? '· Nghệ nhân' : ''}
                  </small>
                </div>
                {known ? <Check /> : !r.needs ? <LockKeyhole size={19} /> : <ChevronRight />}
              </button>
              {open === r.id && (
                <div className="expand">
                  <small>
                    {labels[r.trade]} cấp {r.level} · {prog?.stage || 0}/{r.stages || 1} bước{' '}
                    {r.festival !== undefined
                      ? ' · ' +
                        (
                          { 0: 'Hội chợ hoa', 2: 'Đơn doanh nghiệp', 6: 'Hội thi tay nghề' } as Record<
                            number,
                            string
                          >
                        )[r.festival]
                      : ''}{' '}
                    {r.requires && ' · Cần ' + s.items.find((i) => i.id === r.requires)?.name} ·{' '}
                    {r.seconds} giây · Cần {r.pass} điểm
                  </small>
                  {r.needs ? (
                    <>
                      <b>{r.tech}</b>
                      <Ingredients s={s} needs={r.needs} />
                    </>
                  ) : (
                    <p>
                      {r.artisan
                        ? 'Hoàn thành thử thách nghề trong Cây kỹ năng.'
                        : r.secret
                          ? r.clue || 'Mua gợi ý để biết số loại và kỹ thuật.'
                          : 'Mua gợi ý để biết nguyên liệu và kỹ thuật.'}
                    </p>
                  )}
                  <div className="flex gap-2 flex-wrap">
                    {!known && !r.needs && !prog?.hint && !r.artisan && (
                      <button className="soft" onClick={() => run('hint', { id: r.id, points: true })}>
                        Đổi 3 điểm
                      </button>
                    )}
                    {r.artisan && !prog?.mentor ? (
                      <button className="soft" onClick={() => run('mentor', { id: r.id })}>
                        Gặp nghệ nhân
                      </button>
                    ) : r.secret && prog?.hint && !prog.found ? (
                      <button className="soft" onClick={() => go('lab')}>
                        Thử phối
                      </button>
                    ) : known ? (
                      <button className="primary" onClick={() => go('make', r.id)}>
                        Sản xuất
                      </button>
                    ) : prog?.found ? (
                      <button
                        className="primary"
                        onClick={() => run('play', { id: r.id, practice: false }, 'game')}
                      >
                        Thử thách
                      </button>
                    ) : r.needs ? (
                      <button className="primary" onClick={() => go('lab', r.id)}>
                        Nghiên cứu
                      </button>
                    ) : (
                      <button className="primary" onClick={() => run('hint', { id: r.id })}>
                        Gợi ý <Coin n={s.balance.hint} />
                      </button>
                    )}
                    {(prog?.found || starter[p.trade] === r.id) && (
                      <button
                        className="soft"
                        onClick={() => run('play', { id: r.id, practice: true }, 'game')}
                      >
                        Luyện tập
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )
        })}
    </>
  )
}
export function useNow(s: State) {
  const [dt, set] = useState(0)
  useEffect(() => {
    const start = performance.now()
    set(0)
    const t = setInterval(() => set(performance.now() - start), 300)
    return () => clearInterval(t)
  }, [s.now])
  return s.now + dt
}
export function Make({ s }: Screen) {
  const p = s.player,
    recipes = s.recipes.filter((r) => r.active && unlocked(p, r.id)),
    target = ui((x) => x.target)
  const [machine, setMachine] = useState('')
  const [id, choose] = useState(target || recipes[0]?.id),
    [n, set] = useState(1)
  const r = recipes.find((r) => r.id === id),
    now = useNow(s)
  return (
    <>
      <Capacity s={s} />
      {r?.needs ? (
        <>
          <select
            className="w-full"
            aria-label="Công thức"
            onChange={(e) => {
              choose(e.target.value)
              setMachine('')
            }}
            value={id}
          >
            {recipes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
          <Ingredients s={s} needs={r.needs} n={n} />
          <select
            className="w-full"
            aria-label="Thiết bị"
            value={machine}
            onChange={(e) => setMachine(e.target.value)}
          >
            <option value="">Làm thủ công</option>
            {s.machines
              .filter((m) => m.trade === r.trade && p.ops.machines[m.id] > 0)
              .map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} · {m.cost} xu/món
                </option>
              ))}
          </select>
          <div className="row">
            <Counter value={n} set={set} />
            <button
              className="primary"
              onClick={() => run('produce', { id, qty: n, machine: machine || undefined })}
            >
              Sản xuất · ~
              {Math.ceil((r.seconds * n) / (s.machines.find((m) => m.id === machine)?.speed || 1))}s
            </button>
          </div>
          <small>
            Chữ đỏ báo nguyên liệu còn thiếu.{' '}
            <button className="link" onClick={() => go('market')}>
              Đi chợ
            </button>
          </small>
        </>
      ) : (
        <button className="primary" onClick={() => go('book')}>
          Mở sổ công thức
        </button>
      )}
      <div className="row">
        <button className="soft" onClick={() => go('tools')}>
          Thiết bị
        </button>
        <button className="soft" onClick={() => go('staff')}>
          Phân ca
        </button>
        <button className="soft" onClick={() => go('create')}>
          Tạo mẫu
        </button>
      </div>
      {p.ops.staff
        .filter((e) => e.task)
        .map((e) => (
          <div key={e.id} className="line">
            <Icon i={16 + e.role} />
            <div>
              {e.name} · {e.status}
              <small>
                {s.items.find((i) => i.id === e.task?.recipe)?.name} · {e.task!.done}/{e.task!.limit}
              </small>
            </div>
          </div>
        ))}
      <h3>Hàng đợi · {s.balance.levels[p.level - 1].slots} ô làm việc</h3>
      {!p.jobs.length && <p>Chưa có mẻ nào trong xưởng.</p>}
      {p.jobs.map((j) => (
        <div className="line" key={j.id}>
          <Icon i={s.items.find((i) => i.id === j.itemId)!} />
          <div className="grow">
            <b>
              {s.items.find((i) => i.id === j.itemId)?.name} × {j.qty}
            </b>
            <progress max={j.end - j.start} value={Math.max(0, (j.pausedAt || now) - j.start)} />
            <small>
              Ô {j.slot + 1} ·{' '}
              {j.pausedAt
                ? 'Đã dừng'
                : now < j.start
                  ? 'Chờ đến lượt'
                  : now >= j.end
                    ? 'Đã xong'
                    : Math.ceil((j.end - now) / 1000) + ' giây'}
            </small>
          </div>
          {(j.pausedAt || j.end > now) && (
            <button className="link" onClick={() => run('hold', { id: j.id })}>
              {j.pausedAt ? 'Tiếp tục' : 'Dừng'}
            </button>
          )}
          <button
            className="primary"
            disabled={!!j.pausedAt || now < j.end}
            onClick={() => run('collect', { id: j.id })}
          >
            Nhận hàng
          </button>
        </div>
      ))}
      <button className="soft mt-4" onClick={() => go('orders')}>
        Xem đơn hàng <ChevronRight />
      </button>
    </>
  )
}
export function Orders({ s }: Screen) {
  const p = s.player,
    now = useNow(s),
    [prices, set] = useState<Counts>({})
  return (
    <>
      {p.ops.messages[0] && (
        <div className="notice">
          <Icon i={39} />
          <b>{p.ops.messages[0]}</b>
        </div>
      )}
      <small>
        Uy tín {p.ops.reputation}/100 · Đơn sỉ tính thêm tiền hàng phụ theo giá chợ khi giao.
      </small>
      {!p.orders.length && <p>Mở khóa một công thức để đón khách.</p>}
      {p.orders.map((o) => {
        const i = s.items.find((x) => x.id === o.recipeId)!,
          price = prices[o.id] ?? i.price
        return (
          <div key={o.id} className="order">
            <div className="line">
              <Icon i={o.avatar} size={55} />
              <div className="grow">
                <b>
                  {o.name} · {o.group}
                </b>
                <small>{p.ops.loyalty[o.name] || 0} lượt ghé</small>
                <small>
                  Chờ {Math.max(0, Math.ceil((o.expires - now) / 1000))} giây · Tối đa {num(o.budget)} xu
                </small>
              </div>
              <Icon i={i} />
            </div>
            <b>
              {o.qty} × {i.name} {o.extra && ' + ' + s.items.find((i) => i.id === o.extra?.id)?.name}{' '}
              {o.ready && o.ready > now
                ? '· Giao sau ' + Math.ceil((o.ready - now) / 1000) + ' giây'
                : ''}
            </b>{' '}
            · Chất lượng từ {o.min} · Có {quantity(p, i.id, o.min)}
            {o.group === 'Mặc cả' && !o.bargained && (
              <button className="soft" onClick={() => run('haggle', { id: o.id })}>
                Thương lượng
              </button>
            )}
            <div className="row">
              <button className="link" onClick={() => run('order', { id: o.id, decision: 'reject' })}>
                Từ chối
              </button>
              {o.status === 'open' ? (
                <button
                  className="primary"
                  onClick={() => run('order', { id: o.id, decision: 'accept' })}
                >
                  Nhận đơn
                </button>
              ) : (
                <>
                  <input
                    type="number"
                    aria-label="Giá bán"
                    min="1"
                    value={price || ''}
                    onChange={(e) => set({ ...prices, [o.id]: +e.target.value })}
                  />
                  <button className="primary" onClick={() => run('deliver', { id: o.id, price })}>
                    Giao hàng
                  </button>
                </>
              )}
            </div>
          </div>
        )
      })}
      <button className="soft" onClick={() => go('make')}>
        Đến xưởng
      </button>
    </>
  )
}
