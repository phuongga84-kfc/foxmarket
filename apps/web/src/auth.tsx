import { Preferences } from './preferences'
import { useState } from 'react'
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ChevronRight, LogOut } from 'lucide-react'
import { trades, starter } from '../../../packages/shared'
import { AudioButtons, Icon, client, api, run, go, toast, type Screen } from './ui'
export async function logout() {
  try {
    await api('auth/logout', {})
    client.clear()
    client.setQueryData(['world'], null)
    go('map')
  } catch {
    toast('Chưa thể đăng xuất.')
  }
}
export function Auth() {
  const [signup, toggle] = useState(false),
    [visible, show] = useState(false),
    [error, set] = useState(''),
    [wait, waiting] = useState(false)
  return (
    <main className="welcome">
      <div className="landscape"></div>
      <div className="brand">
        <h1>
          Fox<span>Market</span>
        </h1>
        <div>
          <span>Phiên chợ Tết</span>
        </div>
      </div>
      <div className="sound">
        <AudioButtons />
      </div>
      <form
        className="paper auth"
        onSubmit={async (e) => {
          e.preventDefault()
          if (wait) return
          waiting(true)
          set('')
          try {
            await api(
              'auth/' + (signup ? 'register' : 'login'),
              Object.fromEntries(new FormData(e.currentTarget)),
            )
            await client.invalidateQueries({ queryKey: ['world'] })
          } catch (e) {
            set((e as Error).message)
          } finally {
            waiting(false)
          }
        }}
      >
        <div className="flower">
          <Icon i={12} size={72} />
        </div>
        <div className="tabs">
          {['Đăng nhập', 'Đăng ký'].map((label, i) => (
            <button
              type="button"
              key={i}
              aria-pressed={signup === !!i}
              onClick={() => {
                toggle(!!i)
                set('')
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <label>Email</label>
        <div className="field">
          <Mail />
          <input
            name="email"
            type="email"
            aria-label="Email"
            autoComplete="email"
            required
            placeholder="Nhập email của bạn"
          />
        </div>
        <label>Mật khẩu</label>
        <div className="field">
          <LockKeyhole />
          <input
            name="password"
            type={visible ? 'text' : 'password'}
            aria-label="Mật khẩu"
            minLength={8}
            maxLength={128}
            autoComplete={signup ? 'new-password' : 'current-password'}
            required
            placeholder={signup ? 'Ít nhất 8 ký tự' : 'Nhập mật khẩu'}
          />
          <button
            type="button"
            aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            onClick={() => show(!visible)}
          >
            {visible ? <EyeOff /> : <Eye />}
          </button>
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button className="primary enter" disabled={wait}>
          {wait ? 'Đang kết nối…' : signup ? 'Tạo tài khoản' : 'Vào chợ'} <ArrowRight />
        </button>
        <div className="divider">
          <Icon i={12} size={24} />
        </div>
        <p className="switch">
          {signup ? 'Đã có tài khoản?' : 'Chưa có tài khoản?'}{' '}
          <button
            type="button"
            onClick={() => {
              toggle(!signup)
              set('')
            }}
          >
            {signup ? 'Đăng nhập' : 'Đăng ký ngay'}
          </button>
        </p>
      </form>
      <div className="credit">FoxLabs</div>
    </main>
  )
}
export function Character({ s }: Screen) {
  const p = s.player,
    [avatar, pick] = useState(p.avatar),
    [name, edit] = useState(p.name)
  return (
    <div className="stack text-center">
      <Icon i={avatar} size={98} />
      <div className="avatars">
        {Array.from({ length: 8 }, (_, i) => (
          <button
            key={i}
            aria-label={'Ảnh ' + (i + 1)}
            aria-pressed={i === avatar}
            onClick={() => pick(i)}
          >
            <Icon i={i} size={48} />
          </button>
        ))}
      </div>
      <input
        aria-label="Tên nhân vật"
        placeholder="Tên nhân vật của bạn"
        value={name}
        maxLength={22}
        onChange={(e) => edit(e.target.value)}
      />
      <button
        className="primary w-full"
        disabled={name.trim().length < 2}
        onClick={() => run('profile', { avatar, name }, 'map')}
      >
        {p.level ? 'Lưu hồ sơ' : 'Tiếp theo'} <ArrowRight size={18} />
      </button>
      {p.level > 0 && (
        <>
          <button className="primary" onClick={() => go('spring', 'style')}>
            Tủ áo và trang trí
          </button>
          <Preferences />
          <p>
            {trades[p.trade]} · {p.xp} kinh nghiệm
          </p>
          <AudioButtons />
          {s.admin && (
            <button className="soft" onClick={() => go('admin')}>
              Quản trị
            </button>
          )}
        </>
      )}
      <button className="link" onClick={logout}>
        <LogOut size={17} /> Đăng xuất
      </button>
    </div>
  )
}
export function Onboard({ s }: Screen) {
  const p = s.player
  return (
    <main className="onboard">
      <div className="paper intro">
        <small>Khởi đầu · {p.quest + 1} / 3</small>
        <h2>{s.quests[p.quest]}</h2>
        {p.quest === 0 ? (
          <Character s={s} />
        ) : p.quest === 1 ? (
          <div className="stack">
            {trades.map((t, i) => (
              <button className="choice" key={t} onClick={() => run('trade', { trade: i })}>
                <Icon i={s.items.find((x) => x.id === starter[i])!} size={65} />
                <div>
                  <b>{t}</b>
                  <small>
                    Học làm {s.items.find((x) => x.id === starter[i])!.name.toLocaleLowerCase()}
                  </small>
                </div>
                <ChevronRight />
              </button>
            ))}
          </div>
        ) : (
          <div className="stack">
            <Icon i={8} size={188} />
            <b>
              {p.name} · {trades[p.trade]}
            </b>
            <p>10.000 xu, kho 50 ô và nguyên liệu cho ba mẻ đầu.</p>
            <button className="primary" onClick={() => run('start')}>
              Nhận sạp hàng <ArrowRight />
            </button>
          </div>
        )}
      </div>
    </main>
  )
}
