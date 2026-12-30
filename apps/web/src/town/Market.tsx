import { grades, num, trades } from '../../../../packages/shared'
import { Coin, Icon } from '../ui'
import { Art, Amount, get, Lot, time, Timer, Trade, Trend, type Props } from './common'
const names: Record<string, string> = {
  listing: 'Đăng bán',
  auction: 'Mở đấu giá',
  contract: 'Đặt hàng',
  gift: 'Gói quà',
}
export function Market({ s, data, tab, f, open, update, send }: Props) {
  const p = s.player,
    me = data.me,
    gift = tab === 'gift',
    auction = tab === 'auction',
    contract = tab === 'contract',
    shop = tab === 'shop'
  return (
    <>
      {!shop && (
        <>
          {data.rules.paused && <p>Chợ đang tạm dừng giao dịch.</p>}
          <details className="ticket" open={(gift && !!f.target) || undefined}>
            <summary>
              <Art i={gift ? 8 : contract ? 3 : auction ? 1 : 0} size={44} />
              {names[tab]} <span>＋</span>
            </summary>
            <p>
              {gift
                ? 'Mở trong 24 giờ hoặc trước hạn của lô. Tối đa 5 quà và 5.000 xu mỗi ngày.'
                : contract
                  ? 'Giữ trước toàn bộ xu và chỗ trong kho. Quá hạn, phần chưa giao được hoàn lại.'
                  : auction
                    ? 'Chỉ hàng cao cấp trở lên. Phiên có người trả giá không thể rút. Cuối phiên có thể gia hạn 15 giây. Phí ' +
                      data.rules.auction +
                      '%.'
                    : 'Hàng tách khỏi kho dùng chung. Phí ' +
                      data.rules.fee +
                      '%. Bật bán khi vắng mặt trong Thương hiệu.'}
            </p>
            <form
              className="fields"
              onSubmit={async (e) => {
                e.preventDefault()
                const el = e.currentTarget,
                  b = new FormData(el),
                  v = (k: string) => get(b, k),
                  n = (k: string) => +v(k)
                const lot = v('lot') || undefined,
                  qty = n('qty'),
                  price = n('price'),
                  minutes = n('minutes')
                const payload = gift
                  ? { lot, qty, coins: n('coins'), to: v('to'), note: v('note') }
                  : contract
                    ? {
                        qty,
                        price,
                        min: n('min'),
                        item: v('item'),
                        hours: n('hours'),
                        partial: b.has('partial'),
                        guild: v('to') === 'guild',
                        friend: v('to') && v('to') !== 'guild' ? v('to') : undefined,
                      }
                    : auction
                      ? { lot, qty, price, minutes, step: n('step') }
                      : { lot, qty, price, minutes }
                if (await send(tab, payload)) {
                  el.reset()
                  el.closest('details')!.open = false
                }
              }}
            >
              {gift || contract ? (
                <label>
                  Người nhận
                  <select name="to" defaultValue={f.target || ''} required={gift}>
                    {contract && <option value="">Công khai</option>}
                    {me.guild && contract && <option value="guild">Thương hội</option>}
                    {[...new Set([...(f.target ? [f.target] : []), ...me.friends])].map((v) => (
                      <option value={v} key={v}>
                        {v === f.target ? 'Đã chọn · ' : ''}
                        {v.slice(0, 8)}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
              {contract ? (
                <label>
                  Mặt hàng
                  <select name="item">
                    {s.items
                      .filter((i) => i.active)
                      .map((i) => (
                        <option value={i.id} key={i.id}>
                          {i.name}
                        </option>
                      ))}
                  </select>
                </label>
              ) : (
                <Lot s={s} empty={gift ? 'Chỉ xu / thiệp' : undefined} />
              )}
              <Amount />
              {gift ? (
                <>
                  <Amount name="coins" min={0} max={5000} label="Xu lì xì" />
                  <label>
                    Lời chúc
                    <input name="note" maxLength={90} placeholder="Tấn tài tấn lộc!" />
                  </label>
                </>
              ) : (
                <>
                  <Amount
                    name="price"
                    label={auction ? 'Giá mở cả lô' : 'Xu mỗi món'}
                    max={100000}
                    value={100}
                  />
                  {auction && <Amount name="step" label="Bước giá" value={10} />}
                  {contract && (
                    <>
                      <Amount name="min" label="Điểm tối thiểu" max={100} min={0} />
                      <label>
                        <input type="checkbox" name="partial" /> Giao từng đợt
                      </label>
                    </>
                  )}
                  <label>
                    Thời hạn
                    <select name={contract ? 'hours' : 'minutes'}>
                      {(contract
                        ? [1, 4, 24, 72]
                        : auction
                          ? [15, 30, 60, 120]
                          : [60, 240, 1440, 4320]
                      ).map((v) => (
                        <option key={v} value={v}>
                          {contract ? v + ' giờ' : v + ' phút'}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              )}
              <button className="primary">{names[tab]}</button>
            </form>
          </details>
          {!gift && (
            <>
              <form
                className="inline"
                onSubmit={(e) => {
                  e.preventDefault()
                  const d = new FormData(e.currentTarget)
                  update({
                    q: get(d, 'q'),
                    min: get(d, 'min'),
                    max: get(d, 'max') || '100000',
                    item: '',
                    target: '',
                  })
                }}
              >
                <input
                  aria-label="Tìm sản phẩm"
                  name="q"
                  placeholder="Tìm sản phẩm…"
                  defaultValue={f.q}
                />
                <button className="soft">Tìm</button>
                <details>
                  <summary>Lọc giá</summary>
                  <div className="fields">
                    <Amount label="Từ" name="min" min={0} max={100000} />
                    <Amount label="Đến" name="max" value={100000} max={100000} />
                  </div>
                </details>
              </form>
              <div className="inline filters">
                <Trade f={f} update={update} />
                <select
                  value={f.grade || '0'}
                  aria-label="Chất lượng từ"
                  onChange={(e) => update({ grade: e.target.value })}
                >
                  {s.balance.quality.thresholds.map((v, i) => (
                    <option value={v} key={v}>
                      {i ? grades[i] + ' +' : 'Phẩm cấp'}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Sắp xếp"
                  value={f.sort || 'new'}
                  onChange={(e) => update({ sort: e.target.value })}
                >
                  <option value="new">Mới đăng</option>
                  <option value="low">Giá thấp</option>
                  <option value="high">Giá cao</option>
                  <option value="end">Sắp hết</option>
                </select>
              </div>
              <div className="inline">
                <button className="chip" onClick={() => open(tab)}>
                  Tất cả
                </button>
                <button className="chip" onClick={() => open(tab, { mode: 'mine' })}>
                  Của tôi
                </button>
                {!contract && (
                  <button className="chip" onClick={() => open(tab, { mode: 'fav' })}>
                    ♥ Theo dõi
                  </button>
                )}
                <button className="chip" onClick={() => open('history')}>
                  Sổ giao dịch
                </button>
              </div>
            </>
          )}
        </>
      )}
      {f.item && <Trend data={data} />}
      {!data.deals.length && !shop && (
        <div className="quiet">
          <Art i={gift ? 8 : auction ? 1 : contract ? 3 : 0} size={88} />
          {gift ? 'Chưa có quà chờ nhận.' : 'Chưa có phiếu phù hợp.'}
        </div>
      )}
      {data.deals.map((d) => {
        const mine = d.owner === p.userId,
          price = auction ? d.held || d.price : d.price,
          active = f.target === d.id
        return (
          <article className="ticket" key={d.id}>
            <div className="inline">
              {gift ? <Art i={8} /> : <Icon i={d.item!} size={64} />}
              <div className="grow">
                <h3>
                  {d.item?.name || (d.held ? 'Lì xì' : 'Thiệp xuân')} {d.item && '× ' + d.left}
                </h3>
                <small>
                  {mine ? 'Bạn' : d.name} · {d.rep} uy tín
                </small>
                {d.item && (
                  <small>
                    {trades[d.item.trade]} · {contract ? 'Từ ' + d.min : d.lot?.quality} điểm
                  </small>
                )}
              </div>
              <div>
                <Coin n={gift ? d.held : price} />
                <small>{d.paused ? 'Tạm nghỉ' : <Timer end={d.end} />}</small>
              </div>
            </div>
            {gift ? (
              <p>
                {d.note} · {mine ? 'Đã gửi' : 'Chờ mở'}
              </p>
            ) : (
              <>
                <div className="inline">
                  <small>
                    {auction
                      ? 'Bước ' + num(d.step!) + ' xu · ' + (d.leaderName || 'Chưa có giá')
                      : num(price) + ' xu/món · Tổng ' + num(price * d.left) + ' xu'}
                    {contract && (d.partial ? ' · Chia đợt' : ' · Một lần')}
                  </small>
                  {!shop && (
                    <button
                      className="chip"
                      onClick={() =>
                        update({ target: active ? '' : d.id, item: active ? '' : d.item!.id })
                      }
                    >
                      {active ? 'Thu gọn' : 'Chi tiết'}
                    </button>
                  )}
                </div>
                {active && (
                  <p>
                    Đăng {time(d.at)} · {d.lot?.brand || d.lot?.source || 'Đơn đặt hàng'} ·{' '}
                    {d.id.slice(0, 8)}
                    {auction &&
                      data.bids.map((b) => (
                        <small key={b.price}>
                          {time(b.at)} · {b.name} · {num(b.price)} xu
                        </small>
                      ))}
                  </p>
                )}
              </>
            )}
            <div className="inline">
              {!mine &&
                !d.paused &&
                (gift ? (
                  <button className="primary" onClick={() => send('receive', { id: d.id })}>
                    Mở quà
                  </button>
                ) : contract && !d.partner ? (
                  <button className="primary" onClick={() => send('accept', { id: d.id })}>
                    Nhận hợp đồng
                  </button>
                ) : contract && d.partner !== p.userId ? (
                  <b>Đã có người nhận</b>
                ) : auction && d.leader === p.userId ? (
                  <b>Đang dẫn đầu</b>
                ) : (
                  <form
                    className="inline"
                    onSubmit={(e) => {
                      e.preventDefault()
                      const b = new FormData(e.currentTarget)
                      void send(auction ? 'bid' : contract ? 'deliver' : 'buy', {
                        id: d.id,
                        ...(auction
                          ? { price: +get(b, 'price') }
                          : { qty: +get(b, 'qty'), lot: get(b, 'lot') || undefined }),
                      })
                    }}
                  >
                    {contract && <Lot s={s} filter={d.item?.id} />}
                    {auction ? (
                      <Amount
                        key={price}
                        label="Giá trả"
                        name="price"
                        max={100000}
                        min={d.held ? d.held + d.step! : price}
                      />
                    ) : (
                      <Amount min={contract && !d.partial ? d.left : 1} max={d.left} />
                    )}
                    <button className="primary">
                      {auction ? 'Trả giá' : contract ? 'Giao hàng' : 'Mua'}
                    </button>
                  </form>
                ))}
              {mine && !d.leader && !d.partner && (
                <button className="soft" onClick={() => send('cancel', { id: d.id })}>
                  Hủy phiếu
                </button>
              )}
              {!gift && !contract && (
                <button className="chip" onClick={() => send('favorite', { id: d.id })}>
                  {[...me.following, ...me.favorites].includes(d.id) ? '♥ Đã lưu' : '♡ Lưu'}
                </button>
              )}
            </div>
          </article>
        )
      })}
    </>
  )
}
