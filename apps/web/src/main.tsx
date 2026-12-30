import './pwa'
import { Connection, Scenery, reduced } from './preferences'
import { interact, scene } from './ui'
import { lazy, Suspense, useRef, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClientProvider, useQuery } from '@tanstack/react-query'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { live } from './live'
import './town.css'
import { Boxes, Store, FlaskConical, Hammer, ShoppingBasket, X, ChevronRight } from 'lucide-react'
import { rank, reserved, type State } from '../../../packages/shared'
import {
  pages,
  client,
  run,
  api,
  ui,
  Icon,
  Coin,
  go,
  sound,
  AudioButtons,
  type Page,
  type Screen,
} from './ui'
import { Auth, Character, Onboard } from './auth'
import { Market, Lab, Book, Make, Stock, Orders } from './commerce'
import { Admin, Offline, Shop, Stats, Receipt } from './manage'
import '@fontsource-variable/nunito'
import '@fontsource/baloo-2/800.css'
import './style.css'
import './advanced.css'
import './spring.css'
import { Skills, Tools, Forecast, Staff, Create } from './advanced'
const Mini = lazy(() => import('./Mini'))
gsap.registerPlugin(useGSAP)
const screens = {
  spring: lazy(() => import('./Spring')),
  town: lazy(() => import('./Town')),
  skills: Skills,
  tools: Tools,
  forecast: Forecast,
  staff: Staff,
  create: Create,
  shop: Shop,
  market: Market,
  lab: Lab,
  stock: Stock,
  book: Book,
  game: Mini,
  orders: Orders,
  make: Make,
  stats: Stats,
  profile: Character,
  admin: Admin,
  offline: Offline,
}
const pins = [
  ['market', ShoppingBasket, 19, 33],
  ['lab', FlaskConical, 80, 33],
  ['stock', Boxes, 15, 73],
  ['make', Hammer, 85, 70],
  ['shop', Store, 50, 56],
] as const
function World({ s }: Screen) {
  const { page, busy } = ui(),
    p = s.player
  useEffect(() => {
    scene(s.world.phase, [3, 4].includes(s.world.weatherId))
  }, [s.world.weatherId, s.world.phase])
  const Panel = p.report ? Receipt : page === 'map' ? null : screens[page]
  const panel = useRef<HTMLDialogElement>(null)
  const questPage: Page =
    p.quest === 3
      ? 'market'
      : p.quest === 4
        ? 'lab'
        : p.quest === 5
          ? p.game
            ? 'game'
            : 'book'
          : p.quest === 7
            ? 'make'
            : 'orders'
  useEffect(() => {
    const el = panel.current
    if (Panel && el && !el.open) el.showModal()
    return () => el?.close()
  }, [Panel, page, p.report?.id])
  useEffect(() => {
    const socket = live.connect()
    let timer = 0
    function refresh() {
      if (timer) return
      timer = window.setTimeout(() => {
        timer = 0
        void client.invalidateQueries({ queryKey: ['town'] })
        if (!ui.getState().busy) void client.invalidateQueries({ queryKey: ['world'] })
      }, 350)
    }
    let roomTimer = 0
    function roomRefresh() {
      if (roomTimer) return
      roomTimer = window.setTimeout(() => {
        roomTimer = 0
        void client.invalidateQueries({ queryKey: ['season'] })
        void client.invalidateQueries({
          queryKey: ['town', p.userId],
          predicate: (q) => q.queryKey[2] !== 'pending',
        })
      }, 500)
    }
    socket.on('town', roomRefresh)
    socket.on('inbox', refresh)
    socket.on('connect', refresh)
    socket.on('changed', (rev: number) => {
      if (!ui.getState().busy && (client.getQueryData<State>(['world'])?.player.rev || 0) < rev)
        client.invalidateQueries({ queryKey: ['world'] })
    })
    return () => {
      clearTimeout(timer)
      clearTimeout(roomTimer)
      socket
        .off('town', roomRefresh)
        .off('inbox', refresh)
        .off('connect', refresh)
        .off('changed')
        .disconnect()
    }
  }, [p.userId])
  const inbox = useQuery({
    queryKey: ['town', p.userId, 'pending'],
    queryFn: () => api<{ pending: number }>('town?tab=badge'),
    enabled: p.quest >= 10,
    refetchInterval: 60000,
  })
  useEffect(() => {
    scene()
    if (page === 'stock') sound('chest')
  }, [page])
  return (
    <main className="world">
      <div className={'map climate' + s.world.weatherId}>
        {page === 'map' && <Scenery s={s} />}
        <button className="pin springpin" onClick={() => go('spring')}>
          <img src="/images/z15.webp" width="42" alt="" />
          Du xuân
        </button>
        {p.quest >= 10 && (
          <button className="pin townpin" aria-label="Phố hội" onClick={() => go('town')}>
            <img src="/images/town0.webp" width="45" alt="" />
            Phố hội{!!inbox.data?.pending && <b>{inbox.data.pending}</b>}
          </button>
        )}
        {pins.map(([key, Symbol, left, top]) => (
          <button
            className={'pin ' + key + (p.quest < 9 && key === questPage ? ' guiding' : '')}
            key={key}
            style={{ left: left + '%', top: top + '%' }}
            onClick={() => go(key)}
          >
            <Symbol size={19} />
            {pages[key]}
          </button>
        ))}
      </div>
      <div className="almanac">
        <button onClick={() => go('forecast')}>
          <Icon i={32 + s.world.weatherId} size={34} />
          {s.world.phase} · {s.world.date} · {s.world.weather}
        </button>
        <button onClick={() => go('staff')}>
          <Icon i={16} size={34} />
          Nhân viên
        </button>
        <button onClick={() => go('skills')}>
          <Icon i={39} size={34} />
          Kỹ năng
        </button>
      </div>
      <header>
        <button className="player" onClick={() => go('profile')}>
          {p.album ? (
            <img
              src={'/images/' + (p.album.style.coat ? 'd' + (11 + p.album.style.coat) : 'z12') + '.webp'}
              width="48"
              alt=""
            />
          ) : (
            <Icon i={p.avatar} size={54} />
          )}
          <span>
            {p.name}
            <small>Cấp {rank(p)}</small>
          </span>
        </button>
        <button className="money" onClick={() => go('stats')}>
          <Coin n={p.coins} />
        </button>
        <AudioButtons />
      </header>
      {p.quest < 10 && (
        <button className="quest" onClick={() => (p.quest === 9 ? run('reward') : go(questPage))}>
          <Icon i={p.quest === 9 ? 15 : 0} size={52} />
          <span>
            <small>Hướng dẫn · {p.quest + 1}/10</small>
            {s.quests[p.quest]}
          </span>
          <ChevronRight />
        </button>
      )}
      <nav>
        {(
          [
            ['book', 14, 'Sổ tay'],
            ['stock', 8, 'Kho ' + reserved(p) + '/' + s.balance.levels[p.level - 1].capacity],
            ['orders', 15, 'Đơn hàng'],
            ['stats', 11, 'Thu chi'],
            ['offline', 13, 'Ngoại tuyến'],
          ] as const
        ).map(([key, i, label]) => (
          <button key={key} onClick={() => go(key)}>
            <Icon i={i} size={43} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
      {Panel && (
        <dialog
          ref={panel}
          key={page + (p.report?.id || '')}
          className={'paper modal ' + (page === 'town' ? 'town-modal' : '')}
          aria-label={p.report ? 'Chào mừng trở lại' : pages[page]}
          onCancel={(e) => {
            e.preventDefault()
            if (!p.report) go('map')
          }}
          onClick={(e) => {
            if (e.target === panel.current && !p.report) go('map')
          }}
        >
          <div className="sheet">
            <div className="head">
              <Icon i={12} size={38} />
              <h2>{p.report ? 'Chào mừng trở lại' : pages[page]}</h2>
              {!p.report && (
                <button className="round" aria-label="Đóng" onClick={() => go('map')}>
                  <X />
                </button>
              )}
            </div>
            <div className="sheet-body">
              <Connection />
              <fieldset disabled={busy} aria-busy={busy}>
                <Suspense fallback={<p>Đang mở…</p>}>
                  <Panel s={s} />
                </Suspense>
              </fieldset>
            </div>
            <Message />
          </div>
        </dialog>
      )}
    </main>
  )
}
function Message() {
  const msg = ui((x) => x.toast)
  const ref = useRef<HTMLDivElement>(null)
  const reward =
    /Đã nhận ·|Đã ghi dấu|Đã đặt giá|Lì xì|Đã mua|Đã nhận huy chương|Giao dịch thành công|Giao thành công|Đã nhập kho|Đã mở khóa|Nhận thưởng|Đã nâng cấp|Đã nhận thành quả/.test(
      msg,
    )
  useGSAP(
    () => {
      if (!msg || !ref.current || reduced()) return
      gsap.from(ref.current, { y: 10, scale: 0.95, autoAlpha: 0, duration: 0.25 })
      if (reward)
        gsap.to(ref.current.querySelectorAll('img'), {
          y: () => gsap.utils.random(-140, -70),
          x: (i) => (i - 3) * 30,
          rotation: () => gsap.utils.random(-145, 145),
          opacity: 0,
          stagger: 0.04,
          ease: 'power2.out',
          duration: 0.9,
        })
    },
    { dependencies: [msg], revertOnUpdate: true },
  )
  return msg ? (
    <div ref={ref} className="toast" role="status">
      {msg}
      {reward && (
        <span className="burst">
          {Array.from({ length: 7 }, (_, n) => (
            <Icon key={n} i={n % 2 ? 11 : 12} size={26} />
          ))}
        </span>
      )}
    </div>
  ) : null
}
function App() {
  const query = useQuery({
    queryKey: ['world'],
    queryFn: () => api<State | null>('state'),
    refetchInterval: (q) => (q.state.data ? 15000 : false),
  })
  const ref = useRef<HTMLDivElement>(null),
    s = query.data,
    page = ui((x) => x.page)
  useGSAP(
    () => {
      if (reduced()) return
      const els = ref.current?.querySelectorAll('.auth,.intro,.brand,.pin,.sheet-body')
      if (els?.length)
        gsap.from(els, {
          y: 12,
          opacity: 0,
          duration: 0.3,
          stagger: 0.035,
          clearProps: 'opacity,transform',
        })
    },
    { dependencies: [!!s, s?.player.level, page], scope: ref, revertOnUpdate: true },
  )
  return (
    <div
      ref={ref}
      onKeyDown={interact}
      onPointerDown={(e) => {
        interact()
        if ((e.target as HTMLElement).closest('button')) sound('tap')
      }}
    >
      {(!s?.player.level || (page === 'map' && !s.player.report)) && <Connection />}
      {query.isPending && navigator.onLine ? (
        <div className="loading">Đang mở chợ…</div>
      ) : (query.isError || query.isPending) && !s ? (
        <div className="loading">
          <button className="primary" onClick={() => query.refetch()}>
            Mất kết nối · Thử lại
          </button>
        </div>
      ) : !s ? (
        <Auth />
      ) : !s.player.level ? (
        <Onboard s={s} />
      ) : (
        <World s={s} />
      )}
      {(!s?.player.level || (page === 'map' && !s?.player.report)) && <Message />}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={client}>
    <App />
  </QueryClientProvider>,
)
