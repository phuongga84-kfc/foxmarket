import { Display } from './Display'
import { Workshop } from './advanced'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Clock3, ChartColumn, Store } from 'lucide-react'
import {
  num,
  quantity,
  unlocked,
  type Settings,
  type Counts,
  type Content,
  type Player,
} from '../../../packages/shared'
import { Icon, Coin, run, go, api, toast, client, type Screen } from './ui'
export function Shop({ s }: Screen) {
  const p = s.player,
    next = s.balance.levels[p.level],
    level = s.balance.levels[p.level - 1]
  return (
    <div className="stack">
      <Workshop s={s} />
      {p.album?.style.layout.length ? <Display style={p.album.style} /> : null}
      <button className="chip" onClick={() => go('spring', 'style')}>
        Bày sạp và đổi áo
      </button>
      <h2>
        {level.name} của {p.name}
      </h2>
      <p>
        Cấp {p.level} · Kho {level.capacity} · {level.slots} ô sản xuất · {p.ops.staff.length}/
        {s.maxStaff} nhân viên
      </p>
      {next ? (
        <>
          <small>
            Tiếp theo · {next.name} · Kho {next.capacity} · {next.slots} ô
          </small>
          <button className="primary" onClick={() => run('upgrade')}>
            Nâng cấp <Coin n={next.price} />
          </button>
        </>
      ) : (
        <b>Đã đạt cấp cao nhất</b>
      )}
      <div className="row flex-wrap">
        <button className="soft" onClick={() => go('orders')}>
          <Store /> Đơn hàng
        </button>
        <button className="soft" onClick={() => go('stats')}>
          <ChartColumn /> Thống kê
        </button>
        <button className="soft" onClick={() => go('offline')}>
          <Clock3 /> Ngoại tuyến
        </button>
      </div>
      <div className="row flex-wrap">
        {(
          [
            ['staff', 'Nhân viên'],
            ['tools', 'Thiết bị'],
            ['skills', 'Cây kỹ năng'],
            ['forecast', 'Bản tin chợ'],
            ['create', 'Góc sáng tạo'],
          ] as const
        ).map(([k, t]) => (
          <button className="soft" key={k} onClick={() => go(k)}>
            {t}
          </button>
        ))}
      </div>
      {p.coins < 500 && (
        <button className="link" onClick={() => run('aid')}>
          Xin hỗ trợ vốn
        </button>
      )}
    </div>
  )
}
export function Stats({ s }: Screen) {
  const a = s.player.stats
  return (
    <>
      {Object.entries({
        'Doanh thu': a.revenue,
        'Giá vốn đã bán': a.cost,
        'Chi phí khác': a.expenses,
        'Lợi nhuận': a.revenue - a.cost - a.expenses,
        'Tiền đã nhập hàng': a.purchases,
        'Khách đã phục vụ': a.customers,
        'Sản phẩm đã bán': a.sold,
      }).map(([k, v]) => (
        <div key={k} className="line justify-between">
          <span>{k}</span>
          <b>{num(Math.round(v))}</b>
        </div>
      ))}
      <h3>Nhật ký 30 ngày trong game</h3>
      <small>
        Tồn hiện có {quantity(s.player)} · Đã bán{' '}
        {Math.round(
          (100 * a.sold) /
            Math.max(
              1,
              a.sold +
                s.items
                  .filter((i) => i.kind === 'product')
                  .reduce((n, i) => n + quantity(s.player, i.id), 0),
            ),
        )}
        % tổng hàng đã bán và đang có
      </small>
      {s.player.ops.days.map((d, j) => (
        <details key={d.day} open={!j} className="order">
          <summary>
            Ngày {d.day} · Lãi{' '}
            {num(
              Math.round(d.revenue - d.cost - d.wages - d.operating - d.equipment - d.other - d.repair),
            )}{' '}
            xu
          </summary>
          <p>
            Thu {num(d.revenue)} · Trực tuyến {num(d.online)} · Ngoại tuyến {num(d.offline)}
          </p>
          <small>
            Giá vốn {num(Math.round(d.cost))} · Lương {d.wages} · Vận hành {d.operating} · Mua máy và
            nâng cấp {num(d.equipment)} · Sửa {d.repair} · Khác {num(Math.round(d.other))}
          </small>
          <small>
            Nhập nguyên liệu {num(d.purchases)} · Đã làm {d.made}
          </small>
          {Object.entries(d.sold)
            .sort((a, b) => b[1] - a[1])
            .map(([id, n], i) => (
              <small key={id}>
                {i === 0 ? 'Bán chạy · ' : ''}
                {s.items.find((x) => x.id === id)?.name} × {n} · {d.margin[id] < 0 ? 'Lỗ' : 'Lãi gộp'}{' '}
                {num(Math.round(Math.abs(d.margin[id])))}
              </small>
            ))}
        </details>
      ))}
      <button className="link" onClick={() => go('staff')}>
        Xem hiệu suất nhân viên
      </button>
      <small>Giá vốn chỉ tính khi bán. Tiền nhập hàng được theo dõi riêng.</small>
    </>
  )
}
export function Offline({ s }: Screen) {
  const [a, set] = useState<Settings>(s.player.settings),
    b = s.balance
  return (
    <>
      <p>
        Tối đa {b.offlineMaxDuration / 3600000} giờ mỗi lần rời chợ. Nhịp bán{' '}
        {b.offlineSalesEfficiency * 100}%, tốc độ làm {b.offlineProductionEfficiency * 100}%, kinh nghiệm{' '}
        {b.offlineExperienceEfficiency * 100}%.
      </p>
      <label className="line">
        <input
          type="checkbox"
          checked={a.autoSellEnabled}
          onChange={() => set({ ...a, autoSellEnabled: !a.autoSellEnabled })}
        />
        Tự động bán
      </label>
      <label className="line">
        <input
          type="checkbox"
          checked={a.autoProductionEnabled}
          onChange={() => set({ ...a, autoProductionEnabled: !a.autoProductionEnabled })}
        />
        Tự sản xuất
      </label>
      <small>
        Lịch cơ bản hoạt động khi chưa phân công người cho việc tương ứng. Lương và vận hành trừ vào ví
        trước khi nhận tiền bán.
      </small>
      <div className="numbers">
        {(['reserve', 'budget'] as const).map((k) => (
          <label key={k}>
            {k === 'budget' ? 'Trần chi mỗi ca' : 'Xu giữ lại'}
            <input
              type="number"
              placeholder={k === 'budget' ? 'Không giới hạn' : '0'}
              min="0"
              value={a[k] ?? ''}
              onChange={(e) => set({ ...a, [k]: e.target.value === '' ? undefined : +e.target.value })}
            />
          </label>
        ))}
      </div>
      <button className="link" onClick={() => go('staff')}>
        Chọn nhân viên làm ngoại tuyến trong phần phân ca
      </button>
      {!Object.keys(s.player.recipes).some((id) => unlocked(s.player, id)) && (
        <p>Mở khóa công thức để chọn mặt hàng.</p>
      )}
      {s.items
        .filter((i) => unlocked(s.player, i.id))
        .map((i) => {
          const sale = a.sell.find((o) => o.id === i.id),
            produce = a.produce.includes(i.id)
          return (
            <div className="order" key={i.id}>
              <div className="line">
                <Icon i={i} />
                <b className="grow">{i.name}</b>
                <label>
                  <input
                    type="checkbox"
                    checked={produce}
                    onChange={() =>
                      set({
                        ...a,
                        produce: produce ? a.produce.filter((x) => x !== i.id) : [...a.produce, i.id],
                      })
                    }
                  />{' '}
                  Làm
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={!!sale}
                    onChange={() =>
                      set({
                        ...a,
                        sell: sale
                          ? a.sell.filter((x) => x !== sale)
                          : [...a.sell, { id: i.id, price: i.price, keep: 0 }],
                      })
                    }
                  />{' '}
                  Bán
                </label>
              </div>
              {produce && (
                <label>
                  Tồn mục tiêu{' '}
                  <input
                    type="number"
                    min="1"
                    max="10000"
                    placeholder="Tối đa"
                    value={a.targets?.[i.id] ?? ''}
                    onChange={(e) => {
                      const targets = { ...a.targets }
                      if (e.target.value) targets[i.id] = +e.target.value
                      else delete targets[i.id]
                      set({ ...a, targets })
                    }}
                  />
                </label>
              )}
              {sale && (
                <div className="row">
                  {(['price', 'keep'] as const).map((k) => (
                    <label key={k}>
                      {k === 'price' ? 'Giá bán' : 'Giữ lại'}
                      <input
                        type="number"
                        min={k === 'price' ? 1 : 0}
                        value={sale[k]}
                        onChange={(e) =>
                          set({
                            ...a,
                            sell: a.sell.map((x) => (x === sale ? { ...x, [k]: +e.target.value } : x)),
                          })
                        }
                      />
                    </label>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      <button
        className="primary mt-4"
        onClick={() =>
          run(
            'settings',
            {
              ...a,
              targets: Object.fromEntries(
                Object.entries(a.targets || {}).filter(([id]) => a.produce.includes(id)),
              ),
            },
            'map',
          )
        }
      >
        Lưu cài đặt
      </button>
    </>
  )
}
export function Receipt({ s }: Screen) {
  const r = s.player.report!
  const list = (counts: Counts) =>
    Object.entries(counts)
      .map(([id, n]) => s.items.find((i) => i.id === id)?.name + ' × ' + n)
      .join(', ') || 'Không có'
  const duration = (ms: number) =>
    Math.floor(ms / 3600000) +
    ' giờ ' +
    (Math.floor(ms / 60000) % 60) +
    ' phút ' +
    (Math.floor(ms / 1000) % 60) +
    ' giây'
  return (
    <div className="stack">
      <div className="foxy">
        <img src="/images/z12.webp" width="88" alt="" />
        <b>
          Mừng bạn về sạp!
          <br />
          Đã phục vụ {Object.values(r.sold).reduce((a, b) => a + b, 0)} đơn khách
        </b>
      </div>
      <p>
        Vắng mặt {duration(r.actual)}
        <br />
        Được tính {duration(r.credited)}
      </p>
      <div>
        <p>Đã làm · {list(r.made)}</p>
        <p>Đã bán · {list(r.sold)}</p>
        <p>Doanh thu · {num(r.revenue)} xu</p>
        <p>Nguyên liệu đã dùng · {num(Math.round(r.inputs))} xu</p>
        <p>Giá vốn đã bán · {num(Math.round(r.cost))} xu</p>
        <p>
          Lương {r.wages || 0} · Vận hành {r.operating || 0} xu (đã trừ)
        </p>
        <p>Đã làm việc · {r.worked?.join(', ') || 'Không có nhân viên'}</p>
        {Object.entries(r.employees || {}).map(([id, n]) => (
          <small key={id}>
            {s.player.ops.staff.find((e) => e.id === id)?.name || 'Nhân viên'} +{n} XP
          </small>
        ))}
        <small>Dở dang · {r.pending?.join(', ') || 'Không có'}</small>
        <b>
          Lợi nhuận {num(Math.round(r.revenue - r.cost - (r.wages || 0) - (r.operating || 0)))} xu · +
          {r.xp} KN
        </b>
        <small>Còn lại · {list(r.left)}</small>
      </div>
      <small>{r.reason}</small>
      <small>Sau khi nhận, hãy nhận đơn, mua hàng hoặc tiếp tục ca để mở phiên làm việc mới.</small>
      <button className="primary" onClick={() => run('claim', { id: r.id })}>
        Nhận thành quả
      </button>
    </div>
  )
}
type Panel = {
  users: { email: string; userId: string }[]
  players: Player[]
  log: { action: string; at: string; delta: number; message: string }[]
  changes: { at: string; userId: string; after: unknown }[]
  content: Content
}
export function Admin() {
  const [user, set] = useState('')
  const { data: d, refetch } = useQuery({
    queryKey: ['admin', user],
    queryFn: () => api<Panel>('admin' + (user ? '?userId=' + user : '')),
  })
  async function save(body: unknown) {
    try {
      if (!window.confirm('Áp dụng thay đổi cho toàn chợ và ghi nhật ký?')) return
      await api('admin', body)
      await refetch()
      await client.invalidateQueries({ queryKey: ['world'] })
      toast('Đã lưu thay đổi.')
    } catch (e) {
      toast((e as Error).message)
    }
  }
  if (!d) return <p>Đang tải…</p>
  return (
    <>
      <h3>Tài khoản</h3>
      <button className="link" onClick={() => set('')}>
        Tất cả người chơi
      </button>
      {d.users.map((u) => {
        const p = d.players.find((p) => p.userId === u.userId)
        return (
          <button key={u.userId} className="line" onClick={() => set(u.userId)}>
            {u.email} · {p?.name} · Cấp {p?.level} · {p?.coins} xu · {p?.xp} KN · {p?.quest}/10
          </button>
        )
      })}
      <details>
        <summary>Giao dịch gần nhất</summary>
        {d.log.map((t, i) => (
          <small key={i}>
            {t.at} · {t.action} · {t.delta} xu · {t.message}
          </small>
        ))}
      </details>
      <details>
        <summary>Nhật ký cấu hình</summary>
        {d.changes.map((t, i) => (
          <small key={i}>
            {t.at} · {t.userId} · {JSON.stringify(t.after)}
          </small>
        ))}
      </details>
      <h3>Phần thưởng</h3>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault()
          save({ kind: 'reward', reward: +e.currentTarget.amount.value })
        }}
      >
        <input
          aria-label="Xu thưởng"
          name="amount"
          type="number"
          defaultValue={d.content.balance.reward}
        />
        <button className="primary">Lưu</button>
      </form>
      {[d.content.items, d.content.recipes].map((rows, j) => (
        <details key={j}>
          <summary>{j ? 'Công thức · Giây / Điểm / Mở' : 'Vật phẩm · Giá / Mở'}</summary>
          {rows.map((i) => (
            <form
              key={i.id}
              className="line"
              onSubmit={(e) => {
                e.preventDefault()
                const f = new FormData(e.currentTarget)
                save({
                  id: i.id,
                  active: f.has('active'),
                  ...('price' in i
                    ? { kind: 'item', price: Number(f.get('price')) }
                    : {
                        kind: 'recipe',
                        seconds: Number(f.get('seconds')),
                        pass: Number(f.get('pass')),
                      }),
                })
              }}
            >
              <b className="grow">{i.name}</b>
              {'price' in i ? (
                <input aria-label="Giá" name="price" type="number" defaultValue={i.price} />
              ) : (
                <>
                  <input aria-label="Giây" name="seconds" type="number" defaultValue={i.seconds} />
                  <input aria-label="Điểm" name="pass" type="number" defaultValue={i.pass} />
                </>
              )}
              <input type="checkbox" aria-label="Đang mở" name="active" defaultChecked={i.active} />
              <button className="soft">Lưu</button>
            </form>
          ))}
        </details>
      ))}
    </>
  )
}
