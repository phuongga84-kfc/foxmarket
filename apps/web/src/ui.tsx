import { create } from 'zustand'
import { Howl } from 'howler'
import { QueryClient } from '@tanstack/react-query'
import { Music, Volume2, VolumeX, Minus, Plus } from 'lucide-react'
import { type Item, type State, num } from '../../../packages/shared'
export const pages = {
  spring: 'Du xuân',
  town: 'Phố hội',
  map: 'Bản đồ',
  staff: 'Nhân viên',
  skills: 'Cây kỹ năng',
  tools: 'Thiết bị',
  forecast: 'Bản tin chợ',
  create: 'Góc sáng tạo',
  shop: 'Sạp của tôi',
  market: 'Chợ nguyên liệu',
  stock: 'Kho đồ',
  lab: 'Bàn nghiên cứu',
  book: 'Sổ công thức',
  make: 'Xưởng sản xuất',
  orders: 'Đơn hàng',
  stats: 'Sổ thu chi',
  profile: 'Hồ sơ',
  offline: 'Khi vắng mặt',
  game: 'Thử thách',
  admin: 'Quản trị',
}
export type Page = keyof typeof pages
interface UI {
  page: Page
  target: string
  busy: boolean
  toast: string
  offline: boolean
  update?: () => void
  install?: () => void
  fx: boolean
  music: boolean
}
export const ui = create<UI>(() => ({
  page: 'map',
  target: '',
  busy: false,
  toast: '',
  offline: !navigator.onLine,
  fx: localStorage.fx !== 'off',
  music: localStorage.music === 'on',
}))
export function go(page: Page, target = '') {
  ui.setState({ page, target })
}
export const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
let offset = 0
export function serverTime() {
  return performance.now() + offset
}
export async function api<T>(path: string, data?: unknown): Promise<T> {
  if (!navigator.onLine) throw Error('Mất kết nối. Hãy thử lại khi có mạng.')
  const sent = performance.now()
  const res = await fetch('/api/' + path, {
    method: data === undefined ? 'GET' : 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Fox': '1',
      'Idempotency-Key': crypto.randomUUID(),
    },
    cache: 'no-store',
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(25000),
  }).catch(() => {
    ui.setState({ offline: true })
    throw Error('Chưa thể xác nhận. Hãy kiểm tra lại khi kết nối.')
  })
  if (ui.getState().offline) ui.setState({ offline: false })
  const out = await res.json()
  if (out?.now) offset = out.now - (sent + performance.now()) / 2
  if (!res.ok) {
    if (res.status === 401 && path === 'state') return null as T
    throw Error(out.error || 'Kết nối bị gián đoạn.')
  }
  return out
}
let timeout: number
export function toast(msg: string) {
  window.clearTimeout(timeout)
  ui.setState({ toast: msg })
  timeout = window.setTimeout(() => ui.setState({ toast: '' }), 3000)
}
const sounds: Record<string, Howl> = {}
const tracks = [
  'market',
  'community',
  'noon',
  'sunset',
  'night',
  'lab',
  'make',
  'spring',
  'midnight',
  'lanterns',
  'fair',
]
const ambients = ['birds', 'crowd', 'steps', 'kitchen', 'festival', 'rain']
let unlocked = false,
  phase = 'Sáng',
  wet = false,
  theme = ''
export const level = (key: string) =>
  Number(
    localStorage.getItem('vol-' + key) ??
      ({ master: 80, music: 32, fx: 72, ambient: 16 } as Record<string, number>)[key],
  )
export function scene(time = phase, rain = wet, event = theme) {
  phase = time
  wet = rain
  theme = event
  if (!unlocked || document.hidden) return
  const { page, music, fx } = ui.getState()
  const track =
    page === 'spring'
      ? theme || 'spring'
      : page === 'town'
        ? 'community'
        : page === 'lab' || page === 'make'
          ? page
          : phase === 'Trưa'
            ? 'noon'
            : phase === 'Chiều'
              ? 'sunset'
              : phase === 'Tối'
                ? 'night'
                : 'market'
  const env =
    page === 'spring'
      ? 'festival'
      : page === 'make'
        ? 'kitchen'
        : page === 'staff'
          ? 'steps'
          : page === 'town'
            ? 'crowd'
            : rain
              ? 'rain'
              : 'birds'
  for (const [name, h] of Object.entries(sounds)) {
    const m = tracks.includes(name),
      loop = m || ambients.includes(name)
    if ((loop && (m ? !music || name !== track : name !== env || !level('ambient'))) || (!loop && !fx))
      h.stop()
    else h.volume((level('master') * level(m ? 'music' : loop ? 'ambient' : 'fx')) / 10000)
  }
  if (music) play(track, 'music')
  if (level('ambient')) play(env, 'ambient')
}
function play(name: string, bus: string) {
  const v = (level('master') * level(bus)) / 10000
  if (!v || !unlocked || document.hidden) return
  const h = (sounds[name] ??= new Howl({
    src: ['/audio/' + name + '.mp3'],
    volume: v,
    loop: bus !== 'fx',
  }))
  if (!h.playing()) h.play()
}
export function sound(name: string) {
  if (name === 'market') {
    scene()
    return
  }
  if (ui.getState().fx) play(name, 'fx')
}
export function interact() {
  unlocked = true
  scene()
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) Object.values(sounds).forEach((h) => h.pause())
  else scene()
})
export function AudioButtons() {
  const { music, fx } = ui()
  return (
    <div className="flex gap-2">
      <button
        className={'round ' + (!music ? 'mute' : '')}
        aria-label={music ? 'Tắt nhạc' : 'Bật nhạc'}
        title="Nhạc nền"
        onClick={() => {
          localStorage.music = music ? 'off' : 'on'
          ui.setState({ music: !music })
          scene()
        }}
      >
        <Music size={21} />
      </button>
      <button
        className="round"
        aria-label={fx ? 'Tắt hiệu ứng' : 'Bật hiệu ứng'}
        title="Hiệu ứng"
        onClick={() => {
          localStorage.fx = fx ? 'off' : 'on'
          ui.setState({ fx: !fx })
          scene()
          sound('coin')
        }}
      >
        {fx ? <Volume2 /> : <VolumeX />}
      </button>
    </div>
  )
}
export async function run(action: string, body: unknown = {}, next?: Page) {
  if (ui.getState().busy) return
  ui.setState({ busy: true })
  try {
    const state = await api<State>('game/' + action, body)
    await client.cancelQueries({ queryKey: ['world'] })
    client.setQueryData(['world'], state)
    if (next) go(next)
    const finished = action === 'move' && !state.player.game
    if (action === 'research' && state.player.game) go('game')
    if ((action === 'research' && state.player.game) || action === 'play' || action === 'order')
      toast('')
    else if (action !== 'move' || finished) toast(state.message || '')
    const effect: Record<string, string> = {
      hire: 'hire',
      produce: 'work',
      assign: 'work',
      equip: 'work',
      train: 'hire',
      skill: 'unlock',
      variant: 'unlock',
      collect: 'made',
      buy: 'buy',
      deliver: 'coin',
      reward: 'coin',
      claim: 'coin',
      upgrade: 'level',
      start: 'success',
    }
    if (finished)
      sound(state.player.result?.win ? (state.player.result.practice ? 'success' : 'unlock') : 'fail')
    else if (effect[action]) sound(effect[action])
    return state
  } catch (e) {
    toast((e as Error).message)
    void client.invalidateQueries({ queryKey: ['world'] })
  } finally {
    ui.setState({ busy: false })
  }
}
export function path(i: Item) {
  if (i.art) return '/images/' + i.art + '.webp'
  return (
    '/images/' +
    (i.kind === 'product' ? 'products' + i.sprite : i.sprite === 25 ? 'products24' : 'raw' + i.sprite) +
    '.webp'
  )
}
export function Icon({ i, size = 46 }: { i: Item | number; size?: number }) {
  return (
    <img
      draggable={false}
      src={
        typeof i === 'number'
          ? i >= 16
            ? '/images/guild' + (i - 16) + '.webp'
            : '/images/friends' + i + '.webp'
          : path(i)
      }
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className="object-contain shrink-0"
      alt=""
    />
  )
}
export const Coin = ({ n }: { n: number }) => (
  <span className="coin">
    <Icon i={11} size={23} />
    {num(Math.round(n))}
  </span>
)
export function Counter({
  value,
  set,
  max = 50,
  min = 1,
}: {
  value: number
  set: (n: number) => void
  max?: number
  min?: number
}) {
  return (
    <span className="qty">
      <button aria-label="Giảm" disabled={value <= min} onClick={() => set(value - 1)}>
        <Minus size={16} />
      </button>
      <b>{value}</b>
      <button aria-label="Tăng" disabled={value >= max} onClick={() => set(value + 1)}>
        <Plus size={16} />
      </button>
    </span>
  )
}
export type Screen = { s: State }
