import { trades, roles, num, unlocked } from '../../../../packages/shared'
import { boards, eventNames, badges } from '../../../../packages/shared/community'
import { Icon } from '../ui'
import { Art, Amount, get, Lot, time, Timer, Trade, Trend, type Props } from './common'
import { useState } from 'react'
export function Almanac({ tab, data, s, send, update, f, open }: Props) {
  const [q, set] = useState('')
  const p = s.player
  if (tab === 'rank')
    return (
      <>
        <div className="inline filters">
          <select
            aria-label="Bảng"
            value={f.board || '0'}
            onChange={(e) => update({ board: e.target.value })}
          >
            {boards.map((v, i) => (
              <option key={v} value={i}>
                {v}
              </option>
            ))}
          </select>
          <select
            aria-label="Kỳ"
            value={f.period || '0'}
            onChange={(e) => update({ period: e.target.value })}
          >
            {['Tất cả', 'Hôm nay', 'Tuần này', 'Tháng này'].map((v, i) => (
              <option key={v} value={i}>
                {v}
              </option>
            ))}
          </select>
          <Trade f={f} update={update} />
        </div>
        <p>
          {f.period && f.period !== '0' ? 'Thay đổi trong kỳ · Giờ Việt Nam' : 'Thành tích tích lũy'} ·
          Không tính lợi nhuận từ quà và hoàn tiền.
        </p>
        {!data.leaders.length && <div className="quiet">Chưa có thành tích kỳ này.</div>}
        {data.leaders.slice(+(f.cursor || 0), +(f.cursor || 0) + 16).map((v, i) => (
          <div className="ticket inline rankrow" key={v.id}>
            <b>#{1 + i + +(f.cursor || 0)}</b>
            {i < 3 && !Number(f.cursor) && <Art i={[6, 13, 12][i]} size={44} />}
            <b className="grow">{v.name}</b>
            <strong>{num(v.value)}</strong>
          </div>
        ))}
      </>
    )
  if (tab === 'events')
    return (
      <>
        {data.events.map((e) => {
          const act = (action: string, extra: object = {}) =>
            send('event', { action, index: e.index, event: e.id, ...extra })
          return (
            <article className="ticket" key={e.id}>
              <div className="inline">
                <Art i={[7, 15, 6, 0, 2, 14][e.index]} />
                <div className="grow">
                  <h3>{eventNames[e.index]}</h3>
                  <small>
                    {time(e.start)} – {time(e.end)}
                  </small>
                </div>
                {e.active ? <Timer end={e.end} /> : 'Đóng'}
              </div>
              <p>
                {
                  [
                    'Góp bánh chưng tự làm',
                    'Trưng bày một cây cảnh và nhận bình chọn',
                    'Chơi thử thách nghề rồi ghi điểm cao nhất',
                    'Góp thành phẩm cho đơn chung',
                    'Thành viên hội góp thành phẩm để tăng điểm hội',
                    'Khoe sản phẩm sáng tạo của bạn',
                  ][e.index]
                }{' '}
                · Thưởng huy chương
              </p>
              <progress value={e.total} max={e.goal} />
              <small>
                Chung {e.total}/{e.goal} · Bạn {e.mine?.points || 0}/{e.personal}
              </small>
              {e.active && (
                <>
                  {e.index === 2 ? (
                    <button className="soft" onClick={() => act('join')}>
                      Ghi điểm
                    </button>
                  ) : (
                    <form
                      className="inline"
                      onSubmit={(ev) => {
                        ev.preventDefault()
                        const d = new FormData(ev.currentTarget)
                        void act('join', { lot: get(d, 'lot'), qty: +get(d, 'qty') })
                      }}
                    >
                      <Lot
                        s={s}
                        items={p.inventory.filter(
                          (i) =>
                            i.producer === p.userId &&
                            (!e.index
                              ? i.itemId === 'chung'
                              : e.index === 1
                                ? s.items.some((v) => v.id === i.itemId && v.trade === 1)
                                : e.index === 5
                                  ? p.ops.variants.some((v) => v.id === i.itemId)
                                  : true),
                        )}
                      />
                      <Amount max={e.index === 1 ? 1 : 10000} />
                      <button className="soft">Góp hàng</button>
                    </form>
                  )}
                  <button
                    className="primary"
                    disabled={
                      !!e.mine?.claimed || e.total < e.goal || (e.mine?.points || 0) < e.personal
                    }
                    onClick={() => act('claim')}
                  >
                    {e.mine?.claimed ? 'Đã nhận' : 'Nhận huy chương'}
                  </button>
                </>
              )}
              {e.rows.map((r, i) => (
                <div className="inline" key={r.user}>
                  <small>
                    #{i + 1} · {r.name} · {r.work} · {r.points} điểm
                  </small>
                  {e.index === 1 && !e.voted && r.user !== p.userId && (
                    <button className="chip" onClick={() => act('vote', { target: r.user })}>
                      Bình chọn
                    </button>
                  )}
                </div>
              ))}
            </article>
          )
        })}
      </>
    )
  if (tab === 'notes')
    return (
      <>
        <div className="inline">
          <select
            aria-label="Loại tin"
            value={f.category || ''}
            onChange={(e) => update({ category: e.target.value })}
          >
            {[
              '',
              'Chợ',
              'Hợp đồng',
              'Đấu giá',
              'Thương hội',
              'Bạn bè',
              'Quà',
              'Nhân viên',
              'Sự kiện',
              'Ngoại tuyến',
              'Hệ thống',
            ].map((k) => (
              <option value={k} key={k}>
                {k || 'Tất cả tin'}
              </option>
            ))}
          </select>
          {f.category && (
            <button className="chip" onClick={() => send('mute', { key: f.category })}>
              {data.me.muted.includes(f.category) ? 'Bật' : 'Tắt'} loại tin
            </button>
          )}
          <button className="soft" onClick={() => send('read')}>
            Đọc tất cả
          </button>
        </div>
        {!data.notes.length && <p>Chưa có tin trong mục này.</p>}
        {data.notes.map((v) => (
          <button className="ticket note" key={v.id} onClick={() => send('read', { id: v.id })}>
            <small>
              {!v.read ? '🔴 ' : ''}
              {time(v.at)} · {v.category}
            </small>
            {v.text}
          </button>
        ))}
      </>
    )
  if (tab === 'history')
    return (
      <>
        {!data.history.length && <p>Chưa có giao dịch.</p>}
        {data.history.map((v) => (
          <article className="ticket" key={v.id}>
            <b>
              {v.seller === p.userId ? 'Bán' : 'Mua'} ·{' '}
              {s.items.find((i) => i.id === v.item)?.name || v.item} × {v.qty}
            </b>
            <p>
              {time(v.at)} · {num(v.price)} xu · Phí bán {v.fee} xu
            </p>
            {v.flag && <small>Đang chờ kiểm tra</small>}
          </article>
        ))}
      </>
    )
  return (
    <>
      <details className="ticket">
        <summary>Cẩm nang nghề và thành tựu</summary>
        <p>{trades.join(' · ')}</p>
        <h3>Nhân viên</h3>
        <p>{roles.join(' · ')}</p>
        <h3>Thiết bị</h3>
        <p>{s.machines.map((m) => m.name).join(' · ')}</p>
        <h3>Sự kiện</h3>
        <p>{eventNames.join(' · ')}</p>
        <h3>Huy hiệu</h3>
        <p>{badges.join(' · ')}</p>
      </details>
      <div className="inline">
        <input
          type="search"
          aria-label="Tra cứu"
          placeholder="Tra cứu vật phẩm…"
          value={q}
          onChange={(e) => {
            set(e.target.value)
            update({ cursor: '0' })
          }}
        />
        <Trade f={f} update={update} />
      </div>
      {!q && <small>{s.items.length} mục · Chỉ chia sẻ tên sản phẩm đã khám phá</small>}
      {s.items
        .filter(
          (i) =>
            (!f.trade || f.trade === '-1' || i.trade === +f.trade) &&
            i.name.toLowerCase().includes(q.toLowerCase()),
        )
        .slice(q ? 0 : +(f.cursor || 0), q ? undefined : +(f.cursor || 0) + 16)
        .map((i) => {
          const r = s.recipes.find((r) => r.id === i.id),
            v = data.pedia.find((v) => v.id === i.id),
            price = s.quotes[i.id]
          return (
            <details className="ticket" key={i.id}>
              <summary>
                <Icon i={i} />
                <div>
                  {i.name}
                  <small>
                    {trades[i.trade] || 'Dùng chung'} · {r?.rare || 'Nguyên liệu'}
                  </small>
                </div>
              </summary>
              <p>
                {price.floor} – {price.ceiling} xu · {v?.count || 0} khám phá · {v?.made || 0} đã làm ·
                Kỷ lục {v?.quality || '—'}
              </p>
              {v?.at && (
                <p>
                  Tiên phong · {v.first} · {time(v.at)}
                </p>
              )}
              {r && (
                <p>
                  {r.needs
                    ? Object.entries(r.needs)
                        .map(([k, n]) => s.items.find((x) => x.id === k)?.name + ' × ' + n)
                        .join(' · ')
                    : 'Công thức bí ẩn'}
                </p>
              )}
              {unlocked(p, i.id) && (
                <button className="chip" onClick={() => send('share', { key: i.id })}>
                  {data.me.shared.includes(i.id) ? 'Ẩn tên' : 'Khoe khám phá'}
                </button>
              )}
              <button className="chip" onClick={() => open('listing', { item: i.id })}>
                Tìm ở chợ
              </button>
            </details>
          )
        })}
    </>
  )
}
export function Control({ data, send, update }: Props) {
  const r = data.rules
  const [reason, set] = useState(''),
    [key, target] = useState('')
  const mod = (action: string, id = key, value = true) =>
    window.confirm('Xác nhận thay đổi ' + action + ' cho ' + id + '?') &&
    send('moderate', { action, id, reason, value })
  return (
    <>
      <h3>Dòng tiền và hàng hóa</h3>
      <div className="fields">
        {Object.entries(data.metrics).map(([k, v]) => (
          <p key={k}>
            {k} · <b>{num(v)}</b>
          </p>
        ))}
      </div>
      <Trend data={data} />
      <label>
        Lý do quản trị
        <input value={reason} onChange={(e) => set(e.target.value)} required />
      </label>
      <form
        className="ticket fields"
        onSubmit={(e) => {
          e.preventDefault()
          const d = new FormData(e.currentTarget),
            n = (k: string) => Number(get(d, k))
          if (!window.confirm('Thay đổi quy tắc trên toàn chợ?')) return
          void send('moderate', {
            action: 'rules',
            reason,
            rules: {
              ...r,
              fee: n('fee'),
              auction: n('auction'),
              paused: d.has('paused'),
              enabled: d.has('enabled'),
              duration: n('duration') * 3600000,
              eventStart: d.has('start') ? data.now : r.eventStart,
              goals: r.goals.map((_, i) => n('g' + i)),
              personal: r.personal.map((_, i) => n('p' + i)),
            },
          })
        }}
      >
        <Amount label="Phí bán %" name="fee" min={0} max={20} value={r.fee} />
        <Amount label="Phí đấu %" name="auction" min={0} max={20} value={r.auction} />
        <label>
          <input name="paused" type="checkbox" defaultChecked={r.paused} /> Dừng giao dịch
        </label>
        <label>
          <input name="enabled" type="checkbox" defaultChecked={r.enabled} /> Mở sự kiện
        </label>
        <Amount name="duration" value={r.duration / 3600000} label="Chu kỳ (giờ)" max={720} />
        <label>
          <input type="checkbox" name="start" /> Bắt đầu kỳ mới
        </label>
        {eventNames.map((v, i) => (
          <div key={v}>
            <b>{v}</b>
            <Amount name={'g' + i} label="Chung" value={r.goals[i]} />
            <Amount name={'p' + i} label="Cá nhân" value={r.personal[i]} />
          </div>
        ))}
        <button className="primary">Lưu quy tắc</button>
      </form>
      <details className="ticket">
        <summary>Chọn cửa hàng, hội hoặc phiếu đang mở</summary>
        <form
          className="inline"
          onSubmit={(e) => {
            e.preventDefault()
            update({ q: get(new FormData(e.currentTarget), 'q') })
          }}
        >
          <input name="q" placeholder="Tên hoặc ID" />
          <button className="soft">Tra cứu</button>
        </form>
        {data.manage.map((v) => (
          <button key={v.id} className="chip" onClick={() => target(v.id)}>
            {v.type} · {v.name}
          </button>
        ))}
      </details>
      <label>
        ID đối tượng
        <input value={key} onChange={(e) => target(e.target.value)} />
      </label>
      <div className="inline">
        {['silence', 'freeze', 'exclude', 'guild', 'close'].map((v, i) => (
          <span key={v}>
            <button className="chip" onClick={() => mod(v)}>
              {['Cấm chat 24g', 'Khóa giao dịch', 'Ẩn hạng', 'Hội riêng tư', 'Hủy phiếu'][i]}
            </button>
            {i < 4 && (
              <button className="chip" onClick={() => mod(v, key, false)}>
                Gỡ
              </button>
            )}
          </span>
        ))}
      </div>
      <h3>Báo cáo vi phạm</h3>
      {data.reports.map((v) => (
        <article className="ticket" key={v.id}>
          {v.reason}
          <p>{data.messages.find((m) => m.id === v.message)?.text}</p>
          <button className="chip" onClick={() => target(v.user)}>
            Chọn người
          </button>
          {v.message && (
            <button className="chip" onClick={() => mod('remove', v.message)}>
              Gỡ tin
            </button>
          )}
          <button className="chip" onClick={() => mod('resolve', v.id)}>
            Đóng
          </button>
        </article>
      ))}
      <h3>Giao dịch cần xem</h3>
      {data.flags.map((v) => (
        <p key={v.id}>
          {v.flag} · {v.item} · {v.price} xu{' '}
          <button className="chip" onClick={() => target(v.seller)}>
            Người bán
          </button>
          <button className="chip" onClick={() => target(v.buyer)}>
            Người mua
          </button>
        </p>
      ))}
      <details>
        <summary>Nhật ký quản trị</summary>
        {data.audits.map((v, i) => (
          <p key={i}>
            {time(v.at)} · {v.user} · {v.action} · {v.target} · {v.reason}
          </p>
        ))}
      </details>
    </>
  )
}
