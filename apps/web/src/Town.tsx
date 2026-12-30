import { useRef, useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ArrowLeft, Wifi, WifiOff } from 'lucide-react'
import type { CommunityPage } from '../../../packages/shared/community'
import { api, client, Coin, ui, toast, sound, type Screen } from './ui'
import { live } from './live'
import { Art, type Fields, type Props } from './town/common'
import { Market } from './town/Market'
import { Guild, Neighbors, Chat, Branding } from './town/Neighbors'
import { Almanac, Control } from './town/Almanac'
const titles: Record<string, string> = {
  listing: 'Chợ phiên',
  auction: 'Đấu giá',
  contract: 'Hợp đồng',
  guilds: 'Thương hội',
  people: 'Bạn chợ',
  chat: 'Trò chuyện',
  gift: 'Quà Tết',
  events: 'Hội xuân',
  rank: 'Bảng vàng',
  pedia: 'Bách khoa',
  brand: 'Thương hiệu',
  notes: 'Thông báo',
  admin: 'Quản trị phố',
  shop: 'Thăm sạp',
  history: 'Sổ giao dịch',
}
const images = [0, 1, 3, 2, 4, 9, 8, 7, 6, 5, 11, 10, 12]
export default function Town({ s }: Screen) {
  const [tab0, trade] = ui.getState().target.split('/')
  const [f, set] = useState<Fields>({
      tab: tab0 || 'home',
      ...(trade ? (tab0 === 'shop' ? { target: trade } : { trade }) : {}),
    }),
    [online, connect] = useState(live.connected)
  const { tab } = f,
    home = tab === 'home',
    cursor = +(f.cursor || 0),
    ref = useRef<HTMLDivElement>(null),
    uid = s.player.userId
  const anchors = useRef<string[]>([])
  const params = new URLSearchParams(
    Object.entries(f).filter(([k, v]) => k !== 'cursor' && !!v),
  ).toString()
  const q = useQuery({
    queryKey: ['town', uid, params],
    queryFn: () => api<CommunityPage>('town?' + params),
    refetchInterval: tab === 'auction' ? 5000 : 30000,
    placeholderData: (old, prev) =>
      String(prev?.queryKey[2]).startsWith('tab=' + tab + '&') || prev?.queryKey[2] === 'tab=' + tab
        ? old
        : undefined,
  })
  const d = q.data
  const room =
    tab === 'chat'
      ? 'chat:' + (f.room || 'global')
      : tab === 'shop'
        ? 'shop:' + f.target
        : tab === 'guilds' && d?.me.guild
          ? 'guild'
          : ['listing', 'auction', 'contract', 'guilds', 'events', 'people'].includes(tab)
            ? tab
            : 'people'
  useEffect(() => {
    function watch() {
      connect(true)
      live.emit('watch', room, () => {})
    }
    const lost = () => connect(false)
    live.on('connect', watch).on('disconnect', lost)
    if (live.connected) watch()
    return () => {
      live.off('connect', watch).off('disconnect', lost)
    }
  }, [room])
  const open = (tab: string, fields: Fields = {}) => {
    set({ tab, ...fields })
    ref.current?.closest('.sheet-body')?.scrollTo(0, 0)
  }
  const update = (fields: Fields) => set({ ...f, cursor: '0', after: '', ...fields })
  const reduced = () =>
    localStorage.motion === 'off' ||
    localStorage.quality === 'low' ||
    matchMedia('(prefers-reduced-motion: reduce)').matches
  useGSAP(
    () => {
      if (!reduced()) gsap.from('.townpage', { opacity: 0, y: 8, duration: 0.25, clearProps: 'all' })
    },
    { scope: ref, dependencies: [tab, !!d], revertOnUpdate: true },
  )
  useGSAP(
    () => {
      if (tab === 'rank' && !reduced() && ref.current?.querySelector('.rankrow'))
        gsap.from('.rankrow', { x: -12, opacity: 0, duration: 0.25, stagger: 0.025, clearProps: 'all' })
    },
    { scope: ref, dependencies: [tab, d?.leaders.map((v) => v.id).join()], revertOnUpdate: true },
  )
  async function send(action: string, body: unknown = {}) {
    if (ui.getState().busy) return false
    ui.setState({ busy: true })
    try {
      const r = await api<{ message: string }>('town/' + action, body)
      sound(
        action === 'event'
          ? 'fair'
          : action === 'bid'
            ? 'bid'
            : action === 'receive'
              ? 'packet'
              : ['buy', 'deliver'].includes(action)
                ? 'trade'
                : 'notice',
      )
      if (action !== 'chat') toast(r.message)
      if (!reduced() && ref.current && ['event', 'bid', 'receive', 'buy', 'deliver'].includes(action))
        gsap.fromTo(
          ref.current,
          { scale: 0.97 },
          { scale: 1, duration: 0.35, ease: 'back.out(2)', clearProps: 'transform' },
        )
      await Promise.all([
        client.invalidateQueries({ queryKey: ['world'] }),
        client.invalidateQueries({ queryKey: ['town'] }),
      ])
      return true
    } catch (e) {
      toast((e as Error).message)
      void q.refetch()
      void client.invalidateQueries({ queryKey: ['world'] })
      return false
    } finally {
      ui.setState({ busy: false })
    }
  }
  const props: Props = { s, data: d!, tab, f, open, update, send }
  const Panel = ['listing', 'auction', 'contract', 'gift'].includes(tab)
    ? Market
    : tab === 'brand'
      ? Branding
      : tab === 'chat'
        ? Chat
        : tab === 'guilds'
          ? Guild
          : tab === 'shop' || tab === 'people'
            ? Neighbors
            : tab === 'admin'
              ? Control
              : Almanac
  const next =
    tab === 'rank'
      ? cursor + 16 < (d?.leaders.length || 0)
      : tab === 'pedia'
        ? cursor + 16 <
          s.items.filter((i) => !f.trade || f.trade === '-1' || i.trade === +f.trade).length
        : !!d?.next
  return (
    <div ref={ref} className="town">
      <div className="inline townbar">
        {!home && (
          <button className="chip" aria-label="Về phố hội" onClick={() => open('home')}>
            <ArrowLeft size={20} />
          </button>
        )}
        <h3 className="grow">{home ? 'Chào ' + s.player.name + '!' : titles[tab]}</h3>
        <Coin n={s.player.coins} />
        {online ? <Wifi size={18} color="#187761" /> : <WifiOff aria-label="Đang nối lại" size={20} />}
      </div>
      <div className="townpage" key={tab}>
        {q.isError ? (
          <div className="quiet">
            {q.error.message}
            <button className="soft" onClick={() => q.refetch()}>
              Thử lại
            </button>
          </div>
        ) : !d || (q.isPlaceholderData && home) ? (
          <p>Đang mở phố hội…</p>
        ) : home ? (
          <div className="village">
            {Object.keys(titles)
              .slice(0, s.admin ? 13 : 12)
              .map((v, i) => (
                <button
                  key={v}
                  aria-label={titles[v]}
                  onClick={() => open(v)}
                  className={'stall stall' + i}
                >
                  <Art i={images[i]} size={82} />
                  <span>{titles[v]}</span>
                  {v === 'notes' && !!d.pending && <b>{d.pending}</b>}
                </button>
              ))}
          </div>
        ) : (
          <>
            {q.isPlaceholderData && <small>Đang cập nhật…</small>}
            <Panel {...props} />
            {(next || cursor > 0) && (
              <div className="inline paging">
                <button
                  className="soft"
                  disabled={!cursor}
                  onClick={() =>
                    open(tab, {
                      ...f,
                      cursor: String(cursor - 16),
                      after: anchors.current[cursor / 16 - 1] || '',
                    })
                  }
                >
                  Trước
                </button>
                <b>{1 + cursor / 16}</b>
                <button
                  className="soft"
                  disabled={!next || q.isPlaceholderData}
                  onClick={() => {
                    anchors.current[cursor / 16] = f.after || ''
                    open(tab, { ...f, cursor: String(cursor + 16), after: d.next || '' })
                  }}
                >
                  Sau
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
