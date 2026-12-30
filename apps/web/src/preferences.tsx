import { useState } from 'react'
import { client, ui, level, scene, Icon, go, type Screen } from './ui'
export function reduced() {
  return (
    document.documentElement.dataset.quality === 'low' ||
    localStorage.motion === 'off' ||
    matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}
function graphics() {
  const quality = localStorage.quality || 'auto',
    el = document.documentElement
  el.dataset.quality =
    quality === 'auto'
      ? navigator.hardwareConcurrency <= 4
        ? 'low'
        : innerWidth < 780
          ? 'medium'
          : 'high'
      : quality
  el.classList.toggle('quiet', reduced())
  el.classList.toggle('hidden-tab', document.hidden)
}
graphics()
document.addEventListener('visibilitychange', graphics)
export function Connection() {
  const { offline, update, busy } = ui()
  if (!offline && !update) return null
  return (
    <div role="status" className="network">
      {offline ? (
        <button onClick={() => void client.invalidateQueries()}>Mất kết nối · Thử đồng bộ</button>
      ) : (
        <button disabled={busy} onClick={update}>
          Có bản mới · Cập nhật
        </button>
      )}
    </div>
  )
}
export function Preferences() {
  const install = ui((v) => v.install)
  const [quality, set] = useState(localStorage.quality || 'auto')
  return (
    <div className="prefs">
      <button onClick={() => go('spring', 'guide')}>Xem lại 12 bước nhập chợ</button>
      <label>
        Đồ họa
        <select
          value={quality}
          onChange={(e) => {
            set((localStorage.quality = e.target.value))
            graphics()
          }}
        >
          {['auto', 'low', 'medium', 'high'].map((v, i) => (
            <option value={v} key={v}>
              {['Tự động', 'Thấp', 'Trung bình', 'Cao'][i]}
            </option>
          ))}
        </select>
      </label>
      <label>
        Giảm chuyển động
        <input
          type="checkbox"
          defaultChecked={localStorage.motion === 'off'}
          onChange={(e) => {
            localStorage.motion = e.target.checked ? 'off' : 'on'
            graphics()
          }}
        />
      </label>
      {['master', 'music', 'fx', 'ambient'].map((v, i) => (
        <label key={v}>
          {['Âm lượng tổng', 'Nhạc nền', 'Tương tác', 'Môi trường'][i]}
          <input
            type="range"
            defaultValue={level(v)}
            onChange={(e) => {
              localStorage.setItem('vol-' + v, e.target.value)
              scene()
            }}
          />
        </label>
      ))}
      {install ? (
        <button onClick={install}>Cài FoxMarket</button>
      ) : (
        !matchMedia('(display-mode: standalone)').matches && (
          <small>Cài từ menu trình duyệt hoặc chọn Chia sẻ → Thêm vào màn hình chính trên iOS.</small>
        )
      )}
      <small>FoxMarket 0.4.0</small>
    </div>
  )
}
export function Scenery({ s }: Screen) {
  return (
    <div
      aria-hidden
      className={
        'scenery ' + (s.world.phase === 'Tối' ? 'night' : s.world.phase === 'Chiều' ? 'dusk' : '')
      }
    >
      <img className="swing" src="/images/d0.webp" alt="" />
      <img className="sapling" src="/images/d1.webp" alt="" />
      <span className="drift" />
      <span className="steam" />
      {[
        2,
        5,
        ...s.player.ops.staff
          .filter((v) => v.task && !v.task.paused)
          .slice(0, 2)
          .map(() => 16),
      ].map((id, i) => (
        <span key={i} className={'walker person' + i}>
          <Icon i={id} size={44} />
        </span>
      ))}
      {Array.from({ length: 8 }, (_, i) => (
        <i key={i} style={{ left: i * 8 + 3 + '%', animationDelay: -i * 1.3 + 's' }} />
      ))}
    </div>
  )
}
