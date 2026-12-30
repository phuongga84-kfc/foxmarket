import { type State, type Batch, trades, num } from '../../../../packages/shared'
import type { CommunityPage } from '../../../../packages/shared/community'
import { LineChart, Line, Tooltip, XAxis, ResponsiveContainer } from 'recharts'
import { serverTime } from '../ui'
import { useEffect, useState } from 'react'
export type Fields = Record<string, string>
export type Props = {
  s: State
  data: CommunityPage
  f: Fields
  tab: string
  open: (tab: string, params?: Fields) => void
  update: (fields: Fields) => void
  send: (action: string, body?: unknown) => Promise<boolean>
}
export const time = (t: number) =>
  new Date(t).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
export function Art({ i, size = 58 }: { i: number; size?: number }) {
  return (
    <img
      src={'/images/town' + i + '.webp'}
      alt=""
      height={size}
      width={size}
      style={{ width: size, height: size, objectFit: 'contain' }}
    />
  )
}
export function Timer({ end }: { end: number }) {
  const [now, set] = useState(serverTime())
  useEffect(() => {
    const t = setInterval(() => set(serverTime()), 1000)
    return () => clearInterval(t)
  }, [])
  const v = Math.ceil((end - now) / 1000)
  return (
    <b className={v < 120 ? 'urgent' : ''}>
      {v <= 0
        ? 'Hết hạn'
        : (v > 3600 ? Math.floor(v / 3600) + 'g ' : '') +
          Math.floor((v % 3600) / 60) +
          'p ' +
          (v % 60) +
          's'}
    </b>
  )
}
export const get = (d: FormData, k: string) => String(d.get(k) || '')
export function Lot({
  s,
  items = s.player.inventory,
  empty,
  filter,
}: {
  s: State
  items?: Batch[]
  empty?: string
  filter?: string
}) {
  return (
    <label>
      Lô hàng
      <select name="lot" required={!empty}>
        {empty && <option value="">{empty}</option>}
        {items
          .filter(
            (i) =>
              i.lot && !i.expired && i.source !== 'Quà đầu nghề' && (!filter || filter === i.itemId),
          )
          .map((i) => (
            <option key={i.lot} value={i.lot}>
              {s.items.find((a) => a.id === i.itemId)?.name || i.itemId} ×{i.qty} · {i.quality}đ ·{' '}
              {i.lot?.slice(0, 4)}
            </option>
          ))}
      </select>
    </label>
  )
}
export function Amount({
  label = 'Số lượng',
  name = 'qty',
  max = 10000,
  min = 1,
  value = min,
}: {
  label?: string
  name?: string
  max?: number
  min?: number
  value?: number
}) {
  return (
    <label>
      {label}
      <input type="number" name={name} min={min} max={max} defaultValue={value} required />
    </label>
  )
}
export function Trade({ f, update }: Pick<Props, 'f' | 'update'>) {
  return (
    <select
      aria-label="Ngành hàng"
      value={f.trade ?? '-1'}
      onChange={(e) => update({ trade: e.target.value })}
    >
      <option value="-1">Mọi ngành</option>
      {trades.map((n, i) => (
        <option key={n} value={i}>
          {n}
        </option>
      ))}
    </select>
  )
}
export function Trend({ data }: { data: CommunityPage }) {
  return !data.trend.length ? (
    <small>Chưa có giá tham chiếu.</small>
  ) : (
    <div className="trend">
      <small>Giá giao dịch gần đây · {num(data.trend.at(-1)!.price)} xu/món</small>
      <ResponsiveContainer width="100%" height={105}>
        <LineChart data={data.trend}>
          <XAxis dataKey="at" tickFormatter={time} fontSize={11} />
          <Tooltip labelFormatter={(v) => time(Number(v))} />
          <Line name="Xu" dataKey="price" stroke="#ac2919" strokeWidth={3} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
