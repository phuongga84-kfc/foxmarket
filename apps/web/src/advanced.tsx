import { useState, useRef } from 'react'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import {
  careerLevel,
  trades,
  roles,
  packs,
  unlocked,
  quantity,
  type Employee,
  type Candidate,
} from '../../../packages/shared'
import { Icon, Coin, go, run, type Screen } from './ui'
import { Groups } from './commerce'
export function Skills({ s }: Screen) {
  const p = s.player,
    [t, set] = useState(p.trade),
    cr = p.ops.careers[t],
    lv = careerLevel(cr.xp)
  const [zoom, scale] = useState(0.85),
    [pos, move] = useState([0, 0]),
    [key, pick] = useState('study')
  const drag = useRef<number[]>([]),
    tree = s.skills.filter((x) => x.trade === t),
    node = tree.find((x) => x.id === key)!
  const count = cr.skills[key] || 0
  return (
    <>
      <Groups group={t} set={set} />
      <div className="row">
        <b>
          {trades[t]} · Cấp {lv}
        </b>
        <Coin n={p.coins} />
      </div>
      <small>
        {cr.xp} / {lv === 50 ? 'Tối đa' : 40 * lv * (lv + 1)} XP · {cr.points} điểm kỹ năng
      </small>
      <div
        className="tree"
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('button')) return
          drag.current = [e.clientX - pos[0], e.clientY - pos[1]]
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId))
            move([
              gsap.utils.clamp(-180, 180, e.clientX - drag.current[0]),
              gsap.utils.clamp(-200, 200, e.clientY - drag.current[1]),
            ])
        }}
      >
        <div
          className="branches"
          style={{ transform: 'translate(' + pos[0] + 'px,' + pos[1] + 'px) scale(' + zoom + ')' }}
        >
          {tree.map((n) => (
            <button
              key={n.id}
              style={{ left: 10 + n.x * 170, top: 6 + n.y * 94 }}
              className={(n.id === key ? 'picked ' : '') + (cr.skills[n.id] ? 'learned' : '')}
              onClick={() => pick(n.id)}
            >
              <small>{n.label.split(' · ')[0]}</small>
              {cr.skills[n.id] || 0}/{n.max} · Cấp {n.level}
            </button>
          ))}
        </div>
      </div>
      <div className="row">
        <button className="soft" aria-label="Thu nhỏ" onClick={() => scale(Math.max(0.65, zoom - 0.15))}>
          −
        </button>
        <button
          className="link"
          onClick={() => {
            scale(0.85)
            move([0, 0])
          }}
        >
          Đặt lại · Kéo để xem
        </button>
        <button className="soft" aria-label="Phóng to" onClick={() => scale(Math.min(1.5, zoom + 0.15))}>
          +
        </button>
      </div>
      <div className="order">
        <b>{node.label}</b>
        <p>{node.hint}</p>
        <small>
          Cấp {node.level} {node.parent ? ' · Cần ' + tree.find((n) => n.id === node.parent)?.label : ''}
        </small>
        <button
          className="primary"
          disabled={
            count >= node.max ||
            cr.points < node.cost ||
            lv < node.level ||
            (!!node.parent && !cr.skills[node.parent])
          }
          onClick={() => run('skill', { trade: t, id: key })}
        >
          Học · {node.cost} điểm
        </button>
      </div>
      <b>Thử thách tay nghề</b>
      <small>Làm 3 sản phẩm cùng loại để nhận 60 XP, 5 điểm nghiên cứu và được gặp nghệ nhân.</small>
      <div className="row">
        <button className="soft" disabled={cr.mission} onClick={() => run('mission', { trade: t })}>
          {cr.mission ? 'Đã nhận' : 'Nhận thưởng nghề'}
        </button>
        <button className="soft" onClick={() => go('create')}>
          Tạo mẫu
        </button>
      </div>
    </>
  )
}
export function Create({ s }: Screen) {
  const p = s.player,
    bases = s.recipes.filter((r) => !r.variantOf && unlocked(p, r.id)),
    [id, set] = useState(bases[0]?.id),
    [index, change] = useState(0),
    [pack, wrap] = useState(0),
    [name, edit] = useState('')
  const r = bases.find((x) => x.id === id)
  if (!r)
    return (
      <button className="primary" onClick={() => go('book')}>
        Mở công thức gốc
      </button>
    )
  const addons = s.additives[r.trade],
    addon = addons[index],
    item = s.items.find((i) => i.id === id)!
  return (
    <div className="stack">
      <Icon i={item} size={104} />
      <h3>
        {r.tech} · {trades[r.trade]}
      </h3>
      <small>
        Cần kỹ năng Sáng tạo. Dùng 1 thành phẩm và 1 nguyên liệu để thử mẫu. Các mẻ sau dùng công thức
        gốc cộng nguyên liệu mới.
      </small>
      <select aria-label="Mẫu gốc" value={id} onChange={(e) => set(e.target.value)}>
        {bases.map((b) => (
          <option key={b.id} value={b.id}>
            {b.name} · Có {quantity(p, b.id)}
          </option>
        ))}
      </select>
      <div className="row">
        {addons.map((id, n) => (
          <button key={id} className={index === n ? 'primary' : 'soft'} onClick={() => change(n)}>
            <Icon i={s.items.find((i) => i.id === id)!} size={32} />
            {s.items.find((i) => i.id === id)?.name} × {quantity(p, id)}
          </button>
        ))}
      </div>
      <input
        placeholder="Tên sản phẩm"
        maxLength={26}
        value={name}
        onChange={(e) => edit(e.target.value)}
      />
      <div className="row">
        {packs.map((x, i) => (
          <button key={x} onClick={() => wrap(i)} className={'wrap' + (i === pack ? ' selected' : '')}>
            <Icon i={{ ...item, art: 'wares' + [5, 6, 9][i] }} size={60} />
            {x}
          </button>
        ))}
      </div>
      <button
        className="primary"
        onClick={() => run('variant', { base: id, addon, name, pack }, 'make')}
      >
        Thử mẫu mới
      </button>
      {p.ops.variants.map((v) => (
        <button className="soft" key={v.id} onClick={() => go('make', v.id)}>
          {v.name} · {packs[v.pack]}
        </button>
      ))}
    </div>
  )
}
export function Tools({ s }: Screen) {
  const p = s.player,
    [t, set] = useState(p.trade)
  return (
    <>
      <Groups group={t} set={set} />
      <div className="row">
        <b>Máy móc · {trades[t]}</b>
        <Coin n={p.coins} />
      </div>
      {s.machines
        .filter((m) => m.trade === t)
        .map((m) => {
          const life = p.ops.machines[m.id],
            own = life !== undefined
          return (
            <div className="order" key={m.id}>
              <div className="line">
                <Icon i={24 + t} size={82} />
                <div>
                  <b>
                    {m.name} · Cấp {m.level}
                  </b>
                  <small>
                    {m.capacity} việc · Tốc độ ×{m.speed.toFixed(2)} · Chất lượng +{m.quality}
                  </small>
                  <small>
                    {m.cost} xu/món · Cửa hàng {m.shop} · Nghề {m.career}
                  </small>
                </div>
              </div>
              <div className="row">
                <div>
                  Độ bền {life ?? m.durability}/{m.durability}
                  <progress value={life ?? m.durability} max={m.durability} />
                </div>
                <button
                  className={own ? 'soft' : 'primary'}
                  disabled={own && life === m.durability}
                  onClick={() => run(own ? 'repair' : 'equip', { id: m.id })}
                >
                  {own ? 'Sửa' : 'Mua máy'}
                  <Coin n={own ? m.repair : m.price} />
                </button>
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
function Details({ a }: { a: Candidate }) {
  return (
    <>
      <div className="line">
        <Icon i={16 + a.avatar} size={78} />
        <div>
          <b>
            {a.name} · {roles[a.role]}
          </b>
          <small>
            {a.rare} · {a.talent}
          </small>
          <small>Lương {a.wage} xu/giờ làm</small>
        </div>
      </div>
      <div className="metrics">
        {['Tay nghề', 'Tốc độ', 'Chính xác', 'Sức bền', 'Năng lực'].map((x, i) => (
          <span key={x}>
            <small>{x}</small>
            {[a.skill, a.speed + '%', a.accuracy + '%', a.stamina, '×' + a.capacity][i]}
          </span>
        ))}
      </div>
    </>
  )
}
function Shift({ s, e }: Screen & { e: Employee }) {
  const options = s.recipes.filter(
    (r) =>
      unlocked(s.player, r.id) && (e.role !== 3 || r.trade === 1) && (e.role !== 4 || r.trade === 6),
  )
  const [a, set] = useState({
    recipe: e.task?.recipe || options[0]?.id || '',
    machine: e.task?.machine || '',
    limit: 20,
    target: 30,
    minQuality: 0,
    priority: 3,
    minutes: 60,
    offline: true,
  })
  const making = [1, 3, 4].includes(e.role),
    r = options.find((i) => i.id === a.recipe)
  if (!r)
    return (
      <button className="link" onClick={() => go('book')}>
        Mở công thức phù hợp trước
      </button>
    )
  return (
    <div className="shift">
      <small>
        {
          [
            'Đặt giá và chọn món bán trong lịch tự động.',
            'Tự làm khi đủ nguyên liệu.',
            'Tiếp liệu giúp tăng 6% tốc độ xưởng.',
            'Chăm cây theo công thức và thời tiết.',
            'Làm giỏ quà theo công thức.',
            'Điều phối giúp tăng 8% tốc độ ca.',
          ][e.role]
        }
      </small>
      <select
        aria-label="Công thức phân ca"
        value={a.recipe}
        onChange={(ev) => set({ ...a, recipe: ev.target.value, machine: '' })}
      >
        {options.map((i) => (
          <option key={i.id} value={i.id}>
            {i.name}
          </option>
        ))}
      </select>
      {making && (
        <select
          aria-label="Chọn máy"
          value={a.machine}
          onChange={(ev) => set({ ...a, machine: ev.target.value })}
        >
          <option value="">Không dùng máy</option>
          {s.machines
            .filter((m) => m.trade === r.trade && s.player.ops.machines[m.id] > 0)
            .map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
        </select>
      )}
      <div className="numbers">
        {(['limit', 'target', 'minQuality', 'priority', 'minutes'] as const).map((k, j) =>
          (!making && j === 1) || ([2, 5].includes(e.role) && j === 2) ? null : (
            <label key={k}>
              {['Số việc', 'Tồn đích', 'Chất lượng', 'Ưu tiên 1–5', 'Số phút'][j]}
              <input
                type="number"
                min={j === 2 ? 0 : 1}
                value={a[k]}
                onChange={(ev) => set({ ...a, [k]: +ev.target.value })}
              />
            </label>
          ),
        )}
      </div>
      <label className="line">
        <input type="checkbox" checked={a.offline} onChange={() => set({ ...a, offline: !a.offline })} />
        Cho phép làm ngoại tuyến
      </label>
      <small>Để chạy khi vắng mặt, bật lịch và đánh dấu mặt hàng. Đổi ca sẽ bỏ tiến độ lẻ.</small>
      <button className="primary" onClick={() => run('assign', { ...a, id: e.id })}>
        Phân công
      </button>
    </div>
  )
}
export function Staff({ s }: Screen) {
  const p = s.player,
    o = p.ops,
    [board, set] = useState(!o.staff.length)
  return (
    <>
      <div className="tabs">
        <button aria-pressed={board} onClick={() => set(true)}>
          Tuyển dụng
        </button>
        <button aria-pressed={!board} onClick={() => set(false)}>
          Đội ngũ
        </button>
      </div>
      {p.offlineSessionId && <small>Nhận đơn, mua hàng hoặc bật lại ca để trở lại làm việc.</small>}
      <div className="row">
        <b>
          {o.staff.length}/{s.maxStaff} nhân viên
        </b>
        <Coin n={p.coins} />
      </div>
      {board ? (
        <>
          <small>
            Đợt mới sau {Math.ceil((900000 - (s.now % 900000)) / 60000)} phút · Độ hiếm không quyết định
            tay nghề.
          </small>
          {s.candidates.map((a) => (
            <div key={a.id} className="order">
              <Details a={a} />
              <div className="row">
                <button className="link" onClick={() => run('reject', { id: a.id })}>
                  Từ chối
                </button>
                <button
                  className="primary"
                  disabled={o.staff.length >= s.maxStaff}
                  onClick={async () => {
                    if (await run('hire', { id: a.id })) set(false)
                  }}
                >
                  Tuyển <Coin n={a.fee} />
                </button>
              </div>
            </div>
          ))}
        </>
      ) : (
        <>
          <div className="row">
            <button className="soft" onClick={() => go('offline')}>
              Lịch và giá bán
            </button>
            <button className="soft" onClick={() => go('tools')}>
              Thiết bị
            </button>
          </div>
          {!o.staff.length && <p>Chưa có nhân viên. Mở bảng tuyển dụng để chọn người.</p>}
          {o.staff.some((e) => e.role === 2) && (
            <small>
              Thủ kho · Nguyên liệu sắp hết ·{' '}
              {s.items
                .filter(
                  (i) =>
                    i.kind === 'raw' &&
                    quantity(p, i.id) < 3 &&
                    s.recipes.some((r) => unlocked(p, r.id) && r.needs?.[i.id]),
                )
                .map((i) => i.name)
                .join(', ') || 'không có'}
            </small>
          )}
          {o.staff.map((e) => (
            <div className="order" key={e.id}>
              <Details a={e} />
              <b>
                Cấp {e.level} · {e.xp} XP ·{' '}
                {p.offlineSessionId && s.now >= p.ops.offlineCutoffAt
                  ? 'Đã dừng sau 4 giờ'
                  : e.task?.paused
                    ? 'Đang nghỉ'
                    : e.status === 'Đang làm'
                      ? e.role === 0
                        ? 'Đang phục vụ'
                        : [1, 3, 4].includes(e.role)
                          ? 'Đang sản xuất'
                          : e.status
                      : e.status}
              </b>
              <small>
                {e.units} việc · {Math.ceil(e.worked / 1000)} giây làm · Đã trả {e.paid} xu
              </small>
              {e.task && (
                <>
                  <p>
                    {s.items.find((i) => i.id === e.task?.recipe)?.name} · {e.task.done}/{e.task.limit} ·
                    Còn {Math.ceil(e.task.remaining / 60000)} phút
                  </p>
                  <small>
                    {e.task.offline ? 'Có làm ngoại tuyến' : 'Chỉ trực tuyến'} · Ưu tiên{' '}
                    {e.task.priority}
                  </small>
                </>
              )}
              {e.training ? (
                <p>Học thêm {Math.ceil(e.training / 1000)} giây</p>
              ) : (
                <>
                  <div className="row">
                    {e.task && (
                      <button className="soft" onClick={() => run('pause', { id: e.id })}>
                        {e.task.paused ? 'Tiếp tục' : 'Tạm dừng'}
                      </button>
                    )}
                    <button className="soft" onClick={() => run('train', { id: e.id })}>
                      Đào tạo · 1 phút{' '}
                      <Coin
                        n={Math.ceil(
                          s.trainingFee *
                            (1 -
                              0.1 *
                                (o.careers[
                                  s.recipes.find((r) => r.id === e.task?.recipe)?.trade ?? p.trade
                                ].skills.lead || 0)),
                        )}
                      />
                    </button>
                  </div>
                  {(!e.task || e.task.paused || !e.task.remaining || e.task.done >= e.task.limit) && (
                    <Shift e={e} s={s} />
                  )}
                </>
              )}
              <button
                className="link mt-3"
                onClick={() => {
                  if (confirm('Cho ' + e.name + ' nghỉ việc và kết thúc ca?')) run('fire', { id: e.id })
                }}
              >
                Cho nghỉ việc
              </button>
            </div>
          ))}
        </>
      )}
    </>
  )
}
export function Forecast({ s }: Screen) {
  const w = s.world,
    [group, set] = useState(s.player.trade),
    rows = s.items.filter((i) => i.active && (i.groups || [i.trade]).includes(group)),
    [id, choose] = useState('')
  if (!rows.length)
    return (
      <>
        <Groups group={group} set={set} />
        <p>Nhóm này tạm nghỉ.</p>
      </>
    )
  const i = rows.find((i) => i.id === id) || rows[0],
    q = s.quotes[i.id],
    lo = Math.min(...q.history) - 1,
    hi = Math.max(...q.history) + 1
  const pts = q.history.map((n, j) => [16 + j * 46, 102 - (84 * (n - lo)) / (hi - lo)])
  return (
    <>
      <div className="notice">
        <Icon i={32 + w.weatherId} size={70} />
        <div>
          <b>
            {w.phase} · {w.date} · {w.weather}
          </b>
          <small>
            {w.event} · Còn {Math.ceil((w.until - s.now) / 60000)} phút
          </small>
          <small>
            Lượng khách {Math.round(w.visitors * 100)}% · Cây {Math.round(w.growth * 100)}%
          </small>
        </div>
      </div>
      <Groups group={group} set={set} />
      <select
        className="w-full"
        aria-label="Mặt hàng"
        value={i.id}
        onChange={(e) => choose(e.target.value)}
      >
        {rows.map((x) => (
          <option key={x.id} value={x.id}>
            {x.name} · {x.price} xu
          </option>
        ))}
      </select>
      <div className="order">
        <div className="line">
          <Icon i={i} size={70} />
          <div>
            <h3>
              {i.name} · {q.trend}
            </h3>
            <small>
              Tham khảo {i.base} · Sàn {q.floor} · Trần {q.ceiling}
            </small>
          </div>
          <Coin n={i.price} />
        </div>
        <svg viewBox="0 0 400 120" role="img" aria-label={'Lịch sử giá ' + q.history.join(', ')}>
          <path d="M16 18H384M16 60H384M16 102H384" stroke="#eac79b" strokeDasharray="6 5" />
          <polyline
            fill="none"
            stroke="#297858"
            strokeWidth={4}
            points={pts.map((a) => a.join(',')).join(' ')}
          />
          {pts.map(([x, y], j) => (
            <g key={j}>
              <circle cx={x} cy={y} fill="#b63721" r={4} />
              <text x={x} y={y - 8} fontSize="12" textAnchor="middle" fill="#753521">
                {q.history[j]}
              </text>
            </g>
          ))}
        </svg>
        <small>40 phút qua · mỗi điểm cách nhau 5 phút</small>
        <div className="row">
          <b>Cung {q.supply}%</b>
          <b>Cầu {q.demand}%</b>
        </div>
        <p>{q.demand > q.supply ? 'Cầu vượt cung. Cân nhắc giữ hàng.' : 'Nguồn hàng khá dồi dào.'}</p>
        <small>Dự báo chỉ để tham khảo.</small>
      </div>
      <button className="primary" onClick={() => go('market')}>
        Đi chợ
      </button>
    </>
  )
}
export function Workshop({ s }: Screen) {
  const el = useRef<HTMLDivElement>(null),
    p = s.player
  useGSAP(
    () => {
      if (
        localStorage.motion === 'off' ||
        localStorage.quality === 'low' ||
        matchMedia('(prefers-reduced-motion: reduce)').matches
      )
        return
      const targets = el.current?.querySelectorAll('.working')
      if (targets?.length)
        gsap
          .timeline({ repeat: -1, yoyo: true })
          .to(targets, { y: -6, rotation: 4, duration: 0.6, stagger: 0.08, ease: 'sine.inOut' })
    },
    {
      scope: el,
      dependencies: [p.ops.staff.map((e) => e.status).join(), p.jobs.length],
      revertOnUpdate: true,
    },
  )
  return (
    <div className="workshop" ref={el}>
      <Icon i={p.level <= 3 ? p.level + 7 : p.level + 18} size={180} />
      <div>
        {p.ops.staff.slice(0, 6).map((e) => (
          <span
            key={e.id}
            className={e.status === 'Đang làm' ? 'working' : ''}
            title={e.name + ' · ' + e.status}
          >
            <Icon i={16 + e.role} size={50} />
          </span>
        ))}
        {s.machines
          .filter((m) => p.ops.machines[m.id] !== undefined)
          .slice(0, 2)
          .map((m) => (
            <span
              title={m.name + ' · ' + p.ops.machines[m.id]}
              className={
                p.ops.staff.some((e) => e.status === 'Đang làm' && e.task?.machine === m.id) ||
                p.jobs.some((j) => j.machine === m.id && !j.pausedAt && j.end > s.now)
                  ? 'working'
                  : ''
              }
              key={m.id}
            >
              <Icon i={24 + m.trade} />
            </span>
          ))}
        {p.jobs.slice(0, 2).map((j) => (
          <span key={j.id} className={!j.pausedAt && j.end > s.now ? 'working' : ''}>
            <Icon i={s.items.find((i) => i.id === j.itemId)!} />
          </span>
        ))}
        {p.orders[0] && <Icon i={p.orders[0].avatar} />}
      </div>
    </div>
  )
}
