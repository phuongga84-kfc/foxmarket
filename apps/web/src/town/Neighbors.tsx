import { Display } from '../Display'
import { packs, roles, trades, unlocked } from '../../../../packages/shared'
import { guildNames, guildRoles, type Brand } from '../../../../packages/shared/community'
import { Icon, Coin } from '../ui'
import { Art, Amount, get, Lot, time, type Props } from './common'
import { Market } from './Market'
import { useState } from 'react'
const colors = ['#ac3020', '#127063', '#7d3e85', '#934710']
const emblems = [4, 12, 13, 14]
export function Sign({ b, level }: { b: Brand; level: number }) {
  return (
    <div
      className={'sign decor' + b.decor}
      style={{ backgroundColor: colors[b.color], borderRadius: [15, 35, 3, 50][b.sign] }}
    >
      <Art i={emblems[b.logo]} size={88} />
      <div>
        <h3>{b.title || 'Tiệm mùa xuân'}</h3>
        {b.slogan || 'Mời bạn ghé chơi!'}
        <small>
          Cấp {level} · {packs[b.pack]}
        </small>
      </div>
      <Art i={[11, 0, 2, 12, 13][level - 1] ?? 11} />
    </div>
  )
}
export function Branding({ s, data, send }: Props) {
  const [b, set] = useState(data.me.brand)
  return (
    <>
      <Sign b={b} level={s.player.level} />
      <form
        className="fields ticket"
        onSubmit={(e) => {
          e.preventDefault()
          void send('brand', b)
        }}
      >
        <label>
          Thương hiệu
          <input
            required
            maxLength={25}
            minLength={2}
            value={b.title}
            onChange={(e) => set({ ...b, title: e.target.value })}
          />
        </label>
        <label>
          Lời chào
          <input
            maxLength={80}
            value={b.slogan}
            onChange={(e) => set({ ...b, slogan: e.target.value })}
          />
        </label>
        {(['logo', 'color', 'sign', 'pack', 'decor'] as const).map((k, i) => (
          <label key={k}>
            {['Biểu tượng', 'Màu biển', 'Kiểu biển', 'Bao bì', 'Trang trí'][i]}
            <select value={b[k]} onChange={(e) => set({ ...b, [k]: +e.target.value })}>
              {[
                ['Cáo', 'Huy hiệu', 'Phượng', 'Hộp quà'],
                ['Đỏ son', 'Ngọc', 'Tím', 'Mật'],
                ['Gỗ', 'Vòm', 'Vuông', 'Bầu'],
                packs,
                ['Hoa mai', 'Pháo hoa', 'Lồng đèn', 'Đào hồng'],
              ][i].map((v, j) => (
                <option key={v} value={j}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        ))}
        <details>
          <summary>Tủ trưng bày · {b.catalog.length}/12</summary>
          {s.items
            .filter((i) => unlocked(s.player, i.id))
            .map((i) => (
              <label key={i.id}>
                <input
                  type="checkbox"
                  checked={b.catalog.includes(i.id)}
                  onChange={(e) =>
                    set({
                      ...b,
                      catalog: e.target.checked
                        ? [...b.catalog, i.id]
                        : b.catalog.filter((v) => v !== i.id),
                    })
                  }
                />{' '}
                {i.name}
              </label>
            ))}
        </details>
        <button className="primary">Treo biển</button>
      </form>
      <h3>Quyền riêng tư</h3>
      {(['private', 'hidden', 'invites', 'visits', 'dm', 'offline'] as const).map((k, i) => (
        <label className="inline" key={k}>
          <input
            type="checkbox"
            checked={data.me.privacy[k]}
            onChange={(e) => send('privacy', { ...data.me.privacy, [k]: e.target.checked })}
          />
          {
            [
              'Hồ sơ chỉ dành cho bạn bè',
              'Ẩn trạng thái trực tuyến',
              'Nhận lời mời',
              'Cho phép ghé thăm',
              'Nhận tin nhắn riêng',
              'Bán ký gửi khi vắng mặt · tối đa 4 giờ',
            ][i]
          }
        </label>
      ))}
    </>
  )
}
export function Neighbors(props: Props) {
  const { data, send, tab, s, open, update } = props,
    me = data.me,
    visit = tab === 'shop'
  return (
    <>
      {!visit && (
        <>
          <form
            className="inline"
            onSubmit={(e) => {
              e.preventDefault()
              update({ q: get(new FormData(e.currentTarget), 'q') })
            }}
          >
            <input
              placeholder="Tên bạn hoặc thương hiệu"
              aria-label="Tên bạn hoặc thương hiệu"
              name="q"
            />
            <button className="soft">Tìm bạn</button>
          </form>
          <div className="inline">
            {['all', 'friends', 'requests'].map((mode, i) => (
              <button className="chip" key={mode} onClick={() => open(tab, { mode })}>
                {['Mọi người', 'Bạn bè', 'Lời mời · ' + me.requests.length][i]}
              </button>
            ))}
          </div>
        </>
      )}
      {!data.cards.length && <p>Chưa có hàng xóm trong mục này.</p>}
      {data.cards.map((c) => {
        const id = c.id,
          b = { id },
          friend = me.friends.includes(id)
        return (
          <article className="ticket" key={id}>
            {visit && (
              <>
                <Sign b={c.brand} level={c.level} />
                {c.style && <Display style={c.style} />}
                <p>
                  {s.balance.levels[c.level - 1]?.name} ·{' '}
                  {c.workers.map((k) => roles[k]).join(', ') || 'Đang nghỉ ca'}
                </p>
                <p>{c.badges.join(' · ')}</p>
                <div className="inline">
                  {c.brand.catalog.map((k) => {
                    const i = s.items.find((i) => i.id === k)
                    return (
                      i && (
                        <span key={k}>
                          <Icon i={i} />
                          {i.name}
                        </span>
                      )
                    )
                  })}
                </div>
                <p>
                  {c.shared
                    .map((k) => s.items.find((i) => i.id === k)?.name)
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </>
            )}
            <div className="inline">
              <Icon i={c.avatar} />
              <div className="grow">
                <h3>
                  {c.brand.title || c.name} {c.online ? '●' : ''}
                </h3>
                <small>
                  {c.name} · {id.slice(0, 8)} ·{' '}
                  {c.locked
                    ? 'Riêng tư'
                    : trades[c.trade] + ' · Cấp ' + c.level + ' · ' + c.rep + ' uy tín'}
                </small>
              </div>
              {c.reviews > 0 && <b>★ {(c.stars / c.reviews).toFixed(1)}</b>}
            </div>
            {me.blocks.includes(id) ? (
              <button className="soft" onClick={() => send('unblock', b)}>
                Bỏ chặn
              </button>
            ) : (
              <>
                <div className="inline">
                  {visit ? (
                    <button className="chip" onClick={() => send('like', b)}>
                      ♥ {c.likes}
                    </button>
                  ) : (
                    c.visits && (
                      <button className="soft" onClick={() => open('shop', { target: id })}>
                        Ghé thăm
                      </button>
                    )
                  )}
                  {me.requests.includes(id) ? (
                    <>
                      <button className="primary" onClick={() => send('approve', b)}>
                        Đồng ý
                      </button>
                      <button className="chip" onClick={() => send('decline', b)}>
                        Từ chối
                      </button>
                    </>
                  ) : friend ? (
                    <>
                      <button className="soft" onClick={() => open('gift', { target: id })}>
                        Tặng quà
                      </button>
                      <button className="chip" onClick={() => open('contract', { target: id })}>
                        Đặt riêng
                      </button>
                    </>
                  ) : (
                    <button className="soft" onClick={() => send('request', b)}>
                      Kết bạn
                    </button>
                  )}
                  <button
                    className="chip"
                    onClick={() => open('chat', { room: (friend ? 'friend:' : 'dm:') + id })}
                  >
                    Nhắn tin
                  </button>
                  {me.guild && (
                    <button className="chip" onClick={() => send('invite', b)}>
                      Mời vào hội
                    </button>
                  )}
                </div>
                {visit && (
                  <>
                    <div className="inline">
                      {['🌸', '🧧', '❤️'].map((text) => (
                        <button className="chip" key={text} onClick={() => send('wish', { id, text })}>
                          {text}
                        </button>
                      ))}
                      <select
                        aria-label="Đánh giá"
                        value=""
                        onChange={(e) => send('review', { id, score: +e.target.value })}
                      >
                        <option value="">Đánh giá sau mua</option>
                        {[1, 2, 3, 4, 5].map((v) => (
                          <option key={v} value={v}>
                            {v} sao
                          </option>
                        ))}
                      </select>
                    </div>
                    <form
                      className="inline"
                      onSubmit={(e) => {
                        e.preventDefault()
                        void send('wish', { id, text: get(new FormData(e.currentTarget), 'text') })
                      }}
                    >
                      <input name="text" placeholder="Chúc mừng năm mới" maxLength={90} />
                      <button className="chip">Chúc Tết</button>
                    </form>
                  </>
                )}
                <details>
                  <summary>Tùy chọn</summary>
                  <div className="inline">
                    {friend && (
                      <button className="chip" onClick={() => send('unfriend', b)}>
                        Hủy kết bạn
                      </button>
                    )}
                    <button className="chip" onClick={() => send('block', b)}>
                      Chặn
                    </button>
                  </div>
                  <form
                    className="inline"
                    onSubmit={(e) => {
                      e.preventDefault()
                      void send('report', { id, reason: get(new FormData(e.currentTarget), 'reason') })
                    }}
                  >
                    <input placeholder="Lý do" name="reason" required />
                    <button className="chip">Báo cáo</button>
                  </form>
                </details>
              </>
            )}
          </article>
        )
      })}
      {visit && (
        <>
          <h3>Hàng đang bày</h3>
          <Market {...props} />
        </>
      )}
    </>
  )
}
export function Guild({ f, s, data, open, send }: Props) {
  const g = data.guilds[0],
    uid = s.player.userId
  if (!data.me.guild || !g)
    return (
      <>
        <details className="ticket">
          <summary>Thành lập · Cấp 3 · 50.000 xu</summary>
          <form
            className="fields"
            onSubmit={(e) => {
              e.preventDefault()
              const d = new FormData(e.currentTarget)
              void send('found', {
                title: get(d, 'title'),
                description: get(d, 'description'),
                rules: get(d, 'rules'),
                logo: +get(d, 'logo'),
                private: d.has('private'),
              })
            }}
          >
            <label>
              Tên hội
              <input required name="title" maxLength={26} />
            </label>
            <label>
              Mô tả
              <input name="description" maxLength={100} />
            </label>
            <label>
              Quy định
              <input name="rules" maxLength={120} />
            </label>
            <label>
              Biểu tượng
              <select name="logo">
                {['Cáo', 'Huy hiệu', 'Phượng', 'Quà'].map((v, i) => (
                  <option key={v} value={i}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <input name="private" type="checkbox" /> Chỉ nhận lời mời
            </label>
            <button className="primary">Lập hội</button>
          </form>
        </details>
        <button
          className="chip"
          onClick={() => open('guilds', { mode: f.mode === 'invites' ? 'all' : 'invites' })}
        >
          {f.mode === 'invites' ? 'Tất cả' : 'Lời mời · ' + data.me.invites.length}
        </button>
        {data.guilds.map((v) => (
          <article className="ticket" key={v.id}>
            <div className="inline">
              <Art i={emblems[v.logo]} />
              <h3>{v.title}</h3>
              <span>
                {guildNames[v.level - 1]} · {Object.keys(v.members).length}/{10 * v.level}
              </span>
            </div>
            <p>
              {v.description} · {v.rules}
            </p>
            <button
              className="soft"
              disabled={v.private && !data.me.invites.includes(v.id)}
              onClick={() => send('join', { id: v.id })}
            >
              {v.private && !data.me.invites.includes(v.id) ? 'Cần lời mời' : 'Gia nhập'}
            </button>
          </article>
        ))}
      </>
    )
  const role = g.members[uid]
  return (
    <>
      <div className="sign">
        <Art i={emblems[g.logo]} />
        <div>
          <h3>{g.title}</h3>
          {guildNames[g.level - 1]} · {guildRoles[role]}
          <small>
            {g.description} · {g.rules}
          </small>
        </div>
      </div>
      <div className="inline">
        <button className="soft" onClick={() => open('chat', { room: 'guild' })}>
          Trò chuyện
        </button>
        <button className="chip" onClick={() => open('people')}>
          Tìm thành viên
        </button>
        {role > 0 && (
          <button className="chip" onClick={() => send('leave')}>
            Rời hội
          </button>
        )}
      </div>
      <article className="ticket">
        <div className="inline">
          <h3>Quỹ chung</h3>
          <Coin n={g.fund} />
        </div>
        <p>
          {g.xp} kinh nghiệm · {g.rep} uy tín · {g.completed} hợp đồng
        </p>
        {role < 2 && g.level < 5 && (
          <details>
            <summary>Nâng hội</summary>
            <p>
              Cần {50 * g.level} điểm, {5 * g.level} uy tín và {g.level} hợp đồng. Nhiệm vụ tiêu hao
              thành phẩm trong kho chung.
            </p>
            <button className="soft" onClick={() => send('upgrade')}>
              Nâng hội · {g.level * 10000} xu
            </button>
          </details>
        )}
        <form
          className="fields"
          onSubmit={(e) => {
            e.preventDefault()
            const d = new FormData(e.currentTarget)
            void send('deposit', { lot: get(d, 'lot') || undefined, qty: +get(d, 'qty') })
          }}
        >
          <Lot s={s} empty="Xu" />
          <Amount />
          <button className="primary">Đóng góp</button>
        </form>
      </article>
      <article className="ticket">
        <h3>Kho thương hội</h3>
        {g.stock.map((v) => (
          <p key={v.lot.lot}>
            {v.item.name} ×{v.lot.qty} · {v.lot.quality} điểm
          </p>
        ))}
        {role !== 5 && (
          <form
            className="fields"
            onSubmit={(e) => {
              e.preventDefault()
              const d = new FormData(e.currentTarget)
              void send(get(d, 'action'), { lot: get(d, 'lot') || undefined, qty: +get(d, 'qty') })
            }}
          >
            <Lot s={s} items={g.stock.map((v) => v.lot)} empty="Xu" />
            <Amount />
            <label>
              Công việc
              <select name="action">
                {role !== 4 && <option value="withdraw">Rút tài nguyên</option>}
                {(role < 2 || role === 4) && <option value="project">Giao nhiệm vụ</option>}
              </select>
            </label>
            <button className="soft">Xác nhận</button>
          </form>
        )}
        <details>
          <summary>Nhật ký</summary>
          {g.log.map((v, i) => (
            <small key={i}>{v}</small>
          ))}
        </details>
      </article>
      <h3>
        Thành viên · {data.cards.length}/{g.level * 10}
      </h3>
      {data.cards.map((c) => (
        <div key={c.id} className="inline ticket">
          <Icon i={c.avatar} />
          <b>{c.name}</b>
          {role === 0 && c.id !== uid ? (
            <select
              aria-label={'Vai trò ' + c.name}
              value={g.members[c.id]}
              onChange={(e) => send('role', { id: c.id, role: +e.target.value })}
            >
              {guildRoles.map((r, i) => (
                <option key={r} value={i}>
                  {r}
                </option>
              ))}
            </select>
          ) : (
            guildRoles[g.members[c.id]]
          )}
          {c.id !== uid && (
            <button className="chip" onClick={() => open('gift', { target: c.id })}>
              Tặng
            </button>
          )}
        </div>
      ))}
    </>
  )
}
export function Chat({ s, f, open, send, data }: Props) {
  const room = f.room || 'global'
  const [text, set] = useState('')
  return (
    <>
      <div className="inline">
        {['global', 'local', 'guild'].map((v, i) => (
          <button
            className="chip"
            aria-pressed={room === v}
            key={v}
            onClick={() => open('chat', { room: v })}
          >
            {['Toàn chợ', 'Khu nghề', 'Thương hội'][i]}
          </button>
        ))}
        <button className="chip" onClick={() => open('people', { mode: 'friends' })}>
          Bạn bè
        </button>
      </div>
      {room.includes(':') && <b>Tin riêng · {room.split(':')[1].slice(0, 8)}</b>}
      <small>Lưu 7 ngày · Không chia sẻ thông tin riêng tư</small>
      {data.messages.map((v) => (
        <article key={v.id} className={'bubble ' + (v.user === s.player.userId ? 'own' : '')}>
          <small>
            {v.name} · {time(v.at)}
          </small>
          {v.text}
          {v.link && (
            <button
              className="chip"
              onClick={() =>
                v.link === 'shop' ? open('shop', { target: v.user }) : open('listing', { item: v.link! })
              }
            >
              {v.link === 'shop' ? 'Ghé sạp' : s.items.find((i) => i.id === v.link)?.name || 'Sản phẩm'}
            </button>
          )}
          {v.user !== s.player.userId && !v.removed && (
            <button
              className="flag"
              onClick={() =>
                send('report', { id: v.user, message: v.id, reason: 'Tin nhắn cần kiểm tra' })
              }
            >
              Báo cáo
            </button>
          )}
        </article>
      ))}
      <form
        className="ticket composer"
        onSubmit={async (e) => {
          e.preventDefault()
          const link = get(new FormData(e.currentTarget), 'link')
          if (await send('chat', { text, room, link: link || undefined })) set('')
        }}
      >
        <div className="inline">
          <input
            aria-label="Lời nhắn"
            required
            value={text}
            onChange={(e) => set(e.target.value)}
            placeholder="Gửi lời chúc…"
            maxLength={240}
          />
          <button className="primary">Gửi</button>
        </div>
        <div className="inline">
          {['🌸', '🧧', '🦊'].map((v) => (
            <button key={v} type="button" className="chip" onClick={() => set((text + v).slice(0, 240))}>
              {v}
            </button>
          ))}
          <select name="link" aria-label="Chia sẻ">
            <option value="">Đính kèm…</option>
            <option value="shop">Sạp của tôi</option>
            {s.items.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name}
              </option>
            ))}
          </select>
        </div>
      </form>
    </>
  )
}
