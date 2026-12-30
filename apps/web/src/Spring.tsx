import { type PointerEvent, useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api, client, go, ui, toast, sound, scene, serverTime, type Page, type Screen } from './ui'
import { live } from './live'
import { zodiac, pieces, coats, classes, type Spring, type Style } from '../../../packages/shared/season'
import { trades } from '../../../packages/shared'
import { Fox, Display } from './Display'
import { Heart, Flag, Check, Lock } from 'lucide-react'
const tabs = {
  home: 'Lịch hội',
  tree: 'Điều ước',
  style: 'Trang trí',
  album: 'Sưu tập',
  guide: 'Dẫn đường',
  rank: 'Bảng vàng',
  admin: 'Điều hành',
}
const date = (n: number) =>
  new Date(n).toLocaleString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
const img = (i: number, d = 'z') => '/images/' + d + i + '.webp'
type Props = Screen & { data: Spring; send: (payload: Record<string, unknown>) => Promise<boolean> }
export default function Festival({ s }: Screen) {
  const tab = ui((v) => v.target) || 'home',
    uid = s.player.userId
  const q = useQuery({
    queryKey: ['season', uid],
    queryFn: () => api<Spring>('season'),
    refetchInterval: 60000,
  })
  const d = q.data
  const theme = d?.events.some((v) => v.id === 'eve' && v.live)
    ? 'midnight'
    : d?.events.some((v) => v.id === 'light' && v.live)
      ? 'lanterns'
      : 'spring'
  useEffect(() => {
    scene(undefined, undefined, theme)
    return () => scene(undefined, undefined, '')
  }, [theme])
  useEffect(() => {
    const join = () => {
      live.emit('watch', 'events', () => {})
    }
    join()
    live.on('connect', join)
    return () => {
      live.off('connect', join)
      if (live.connected) live.emit('watch', 'people', () => {})
    }
  }, [])
  async function send(payload: Record<string, unknown>) {
    if (ui.getState().busy) return false
    ui.setState({ busy: true })
    try {
      const r = await api<{ message: string }>('town/spring', payload)
      await Promise.all([q.refetch(), client.refetchQueries({ queryKey: ['world'] })])
      if (payload.id === 'practice') go('game')
      else if (payload.id === 'visit') go('town', 'shop/' + payload.friend)
      else {
        toast(r.message)
        sound(payload.op === 'buy' ? 'buy' : payload.op === 'wish' ? 'notice' : 'packet')
      }
      return true
    } catch (e) {
      toast((e as Error).message)
      return false
    } finally {
      ui.setState({ busy: false })
    }
  }
  if (!d)
    return (
      <p>{q.isError ? <button onClick={() => q.refetch()}>Thử tải lại lịch</button> : 'Đang mở sổ…'}</p>
    )
  const props = { data: d, send, s }
  return (
    <div className="spring">
      <div className="ribbons">
        {Object.entries(tabs).map(
          ([k, v]) =>
            (k !== 'admin' || s.admin) && (
              <button
                key={k}
                aria-pressed={tab === k}
                onClick={() => {
                  go('spring', k)
                  document.querySelector('.sheet-body')?.scrollTo(0, 0)
                }}
              >
                {v}
              </button>
            ),
        )}
      </div>
      {tab === 'style' ? (
        <Decor {...props} />
      ) : tab === 'tree' ? (
        <Tree {...props} />
      ) : tab === 'album' ? (
        <Collection {...props} />
      ) : tab === 'guide' ? (
        <Guide />
      ) : tab === 'admin' && s.admin ? (
        <Control {...props} />
      ) : tab === 'rank' ? (
        <>
          <h3>
            {d.season.theme} · {d.entry.points} điểm
          </h3>
          {!d.hall.length && <p>Chưa có người ghi điểm mùa này.</p>}
          {d.hall.map((r, i) => (
            <div className="srow" key={r.user}>
              <b>
                {i + 1} · {r.name}
              </b>
              {r.points} điểm
            </div>
          ))}
          <h3>Những mùa đã qua</h3>
          {!d.archive.length && <small>Kỷ vật được giữ lại sau khi kết mùa.</small>}
          {d.archive.map((r) => (
            <p key={r.key}>
              {r.key} · {r.points} điểm · {r.badges.length} dấu hội
            </p>
          ))}
        </>
      ) : (
        <Schedule {...props} />
      )}
    </div>
  )
}
function Clock({ data: d }: { data: Spring }) {
  const [time, set] = useState(serverTime)
  const { start, midnight, end, paused } = d.season
  const eve = d.events.some((v) => v.id === 'eve' && v.live)
  useEffect(() => {
    const t = setInterval(() => {
      if (!document.hidden) set(serverTime())
    }, 1000)
    return () => clearInterval(t)
  }, [])
  const nextBoundary = Math.min(
    ...d.events
      .flatMap((e) => [e.from, e.to])
      .concat([start, midnight, end])
      .filter((n) => n > d.now),
  )
  useEffect(() => {
    if (!Number.isFinite(nextBoundary)) return
    const t = setTimeout(
      () => void client.invalidateQueries({ queryKey: ['season'] }),
      Math.min(2147483647, Math.max(300, nextBoundary - serverTime() + 150)),
    )
    return () => clearTimeout(t)
  }, [nextBoundary, d.now])
  const mark = [start, midnight, end].find((v) => time < v)
  const secs = Math.max(0, Math.ceil(((mark || time) - time) / 1000))
  useEffect(() => {
    if (eve && time >= midnight && time - midnight < 1000) sound('fire')
  }, [time, eve, midnight])
  return (
    <div className={'banner ' + (eve ? 'sky' : '')}>
      {eve && Array.from({ length: 5 }, (_, i) => <i key={i} />)}
      <img src={img(eve ? 15 : 14)} alt="" />
      <div>
        <small>
          {paused
            ? 'TẠM NGHỈ'
            : mark === start
              ? 'SẮP MỞ HỘI'
              : mark === midnight
                ? 'ĐẾM NGƯỢC GIAO THỪA'
                : mark
                  ? 'MỪNG NĂM MỚI'
                  : 'ĐÃ KHÉP LẠI'}
        </small>
        <h3>{d.season.theme}</h3>
        {!!mark && !paused && (
          <b>
            {mark === end ? 'Còn ' : ''}
            {Math.floor(secs / 86400)} ngày ·{' '}
            {[3600, 60, 1]
              .map((i) => String(Math.floor(secs / i) % (i === 3600 ? 24 : 60)).padStart(2, '0'))
              .join(':')}
          </b>
        )}
        <small>
          {date(start)} – {date(end)} · giờ Việt Nam
        </small>
      </div>
    </div>
  )
}
function Schedule({ s, data: d, send }: Props) {
  const [lot, pick] = useState(''),
    [group, choose] = useState(0)
  const action = (id: string, extra = {}) => send({ op: 'event', id, ...extra })
  const friends = useQuery({
    queryKey: ['springFriends', s.player.userId],
    queryFn: () => api<{ cards: { id: string; name: string }[] }>('town?tab=people&mode=friends'),
    enabled: d.events.some((e) => e.id === 'first' && e.live),
  })
  return (
    <>
      <Clock data={d} />
      <div className="quick">
        <button onClick={() => go('spring', 'tree')}>Treo điều ước</button>
        <button onClick={() => go('spring', 'guide')}>Khám phá chợ</button>
      </div>
      <small>Mỗi thử thách hoàn thành ghi 10 điểm mùa. Mở thẻ để xem cách tham gia.</small>
      {d.events
        .map((e, i) => ({ e, i }))
        .sort((a, b) => Number(b.e.live) - Number(a.e.live))
        .map(({ e, i }) => (
          <details key={e.id} open={e.live || undefined} className={e.live ? 'live' : ''}>
            <summary>
              <img
                src={img([5, 14, 11, 15, 12, 3, 0][i], [0, 2, 5, 6].includes(i) ? 'd' : 'z')}
                alt=""
              />
              <span>
                {e.name}
                <small>
                  {date(e.from)} – {date(e.to)}
                </small>
              </span>
              <em>
                {e.done
                  ? 'Đã nhận'
                  : d.season.paused || d.season.disabled.includes(e.id)
                    ? 'Tạm nghỉ'
                    : e.live
                      ? 'Đang mở'
                      : d.now >= e.to
                        ? 'Đã qua'
                        : 'Sắp tới'}
              </em>
            </summary>
            <p>{e.description}</p>
            {e.progress !== undefined && (
              <small>
                Cả chợ · {e.progress}/{d.season.goal} người
              </small>
            )}
            {e.live && (
              <>
                {['tao', 'fair'].includes(e.id) && (
                  <select aria-label="Thành phẩm" value={lot} onChange={(ev) => pick(ev.target.value)}>
                    <option value="">Chọn món tự làm</option>
                    {s.player.inventory
                      .filter((v) => v.producer === s.player.userId && !v.expired)
                      .map((v) => (
                        <option value={v.lot} key={v.lot}>
                          {s.items.find((i) => i.id === v.itemId)?.name} · {v.quality}/100
                        </option>
                      ))}
                  </select>
                )}
                {e.id === 'fair' && (
                  <select
                    aria-label="Hạng mục"
                    value={group}
                    onChange={(ev) => choose(+ev.target.value)}
                  >
                    {classes.map((v, i) => (
                      <option value={i} key={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                )}
                {e.id === 'wrap' && <button onClick={() => action('practice')}>Vào gói bánh</button>}
                {e.id === 'eve' && (
                  <button onClick={() => action('attend')}>
                    Điểm danh · {d.attending} người trong 90 giây
                  </button>
                )}
                {e.id === 'market' && (
                  <button disabled={d.entry.badges.includes('seller')} onClick={() => action('seller')}>
                    Thi bán hàng · giao 3 đơn hôm nay
                  </button>
                )}
                {e.id === 'first' &&
                  (!friends.data?.cards.length ? (
                    <button onClick={() => go('town', 'people')}>Tìm bạn khai xuân</button>
                  ) : (
                    friends.data.cards.map((v) => (
                      <button
                        key={v.id}
                        disabled={d.entry.badges.includes('visit')}
                        onClick={() => action('visit', { friend: v.id })}
                      >
                        Ghé {v.name}
                      </button>
                    ))
                  ))}
                <button
                  className="primary"
                  disabled={e.id === 'fair' ? d.entry.badges.includes('fair' + group) : e.done}
                  onClick={() => action(e.id, { ...(lot ? { lot } : {}), group })}
                >
                  {
                    [
                      'Dâng lễ',
                      'In tranh',
                      'Góp bánh',
                      'Nhận áo giao thừa',
                      'Mở lì xì · ' + d.prices.gift + ' xu',
                      'Trưng bày',
                      'Làm đèn',
                    ][i]
                  }
                </button>
                {e.progress !== undefined && (
                  <button
                    disabled={
                      !e.done ||
                      e.progress < d.season.goal ||
                      d.entry.badges.includes(i === 2 ? 'basket' : 'lantern')
                    }
                    onClick={() => action(i === 2 ? 'basket' : 'lantern')}
                  >
                    Nhận quà chung
                  </button>
                )}
              </>
            )}
          </details>
        ))}
      {d.shows.map((v) => (
        <div className="sbox" key={v.id}>
          <b>
            {classes[v.group]} · {v.name}
          </b>
          <Display style={v.style} />
          {v.label}
          <button
            disabled={v.user === s.player.userId || !d.events[5].live}
            onClick={() => send({ op: 'react', type: 'vote', id: v.id })}
          >
            Bình chọn · {v.votes}
          </button>
        </div>
      ))}
    </>
  )
}
function Tree({ s, data: d, send }: Props) {
  const [ink, set] = useState(0),
    [secret, hide] = useState(false),
    [text, edit] = useState('')
  return (
    <>
      <div className="banner wishtree">
        <img src={img(13)} alt="Cây đào treo thẻ" />
        <div>
          <h3>Cây điều ước</h3>
          <p>Gửi một điều lành đến phiên chợ.</p>
        </div>
      </div>
      <textarea
        maxLength={120}
        value={text}
        onChange={(e) => edit(e.target.value)}
        aria-label="Điều ước"
        placeholder="Năm nay mình mong…"
      />
      <div className="srow">
        <select aria-label="Màu thẻ" value={ink} onChange={(e) => set(+e.target.value)}>
          {['Đỏ son', 'Ngọc', 'Vàng', 'Đào'].map((v, i) => (
            <option key={i} value={i}>
              {v}
            </option>
          ))}
        </select>
        <label>
          <input type="checkbox" checked={secret} onChange={(e) => hide(e.target.checked)} /> Riêng tư
        </label>
        <button
          className="primary"
          disabled={text.trim().length < 3}
          onClick={async () => {
            if (await send({ op: 'wish', ink, secret, text })) edit('')
          }}
        >
          Treo thẻ
        </button>
      </div>
      <small>3 thẻ mỗi 24 giờ, cách nhau 1 phút. Đừng ghi thông tin cá nhân.</small>
      {d.wishes.map((w) => (
        <div className={'sbox ink' + w.ink} key={w.id}>
          <small>
            {w.secret ? 'Chỉ mình tôi' : w.name} · {date(w.at)} · {w.key}
          </small>
          <p>{w.text}</p>
          {w.user !== s.player.userId ? (
            <div className="quick">
              {['heart', 'bless', 'report'].map((type, i) => (
                <button
                  key={i}
                  aria-label={['Thả tim', 'Chúc Tết', 'Báo vi phạm'][i]}
                  onClick={() => send({ op: 'react', id: w.id, type })}
                >
                  {
                    [
                      <>
                        <Heart size={15} />
                        {w.hearts}
                      </>,
                      'Chúc Tết',
                      <Flag size={15} />,
                    ][i]
                  }
                </button>
              ))}
            </div>
          ) : (
            <small>{w.hearts} lượt yêu thích</small>
          )}
        </div>
      ))}
    </>
  )
}
function Decor({ s, data: d, send }: Props) {
  const a = d.album,
    [v, set] = useState<Style>(a.style),
    [pick, select] = useState(0)
  const move = (slot: number, item = pick) => {
    if (!a.items.includes(item)) return
    const target = v.layout.find((v) => v.slot === slot),
      origin = v.layout.find((v) => v.item === item)
    if (target && target.item !== item) {
      select(target.item)
      toast('Chọn một ô trống để di chuyển.')
      return
    }
    set({
      ...v,
      layout: [...v.layout.filter((k) => k.item !== item), { item, slot, flip: origin?.flip || false }],
    })
    select(item)
  }
  const [over, hover] = useState(-1)
  const ghost = useRef<HTMLImageElement>(null)
  const cellAt = (e: PointerEvent<HTMLButtonElement>) => {
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-spot]')
    return el ? Number(el.dataset.spot) : -1
  }
  const drag = (item?: number) =>
    item === undefined
      ? {}
      : {
          onPointerDown(e: PointerEvent<HTMLButtonElement>) {
            if (e.pointerType === 'touch' || !e.isPrimary || e.button !== 0) return
            e.currentTarget.setPointerCapture(e.pointerId)
            if (ghost.current) ghost.current.src = img(item, 'd')
          },
          onPointerMove(e: PointerEvent<HTMLButtonElement>) {
            if (e.pointerType === 'touch' || !e.currentTarget.hasPointerCapture(e.pointerId)) return
            hover(cellAt(e))
            if (ghost.current) {
              ghost.current.hidden = false
              ghost.current.style.transform =
                'translate(' + e.clientX + 'px,' + e.clientY + 'px) translate(-50%,-50%)'
            }
          },
          onPointerUp(e: PointerEvent<HTMLButtonElement>) {
            if (e.pointerType === 'touch' || !e.currentTarget.hasPointerCapture(e.pointerId)) return
            const slot = cellAt(e)
            if (slot >= 0) move(slot, item)
          },
          onLostPointerCapture() {
            hover(-1)
            if (ghost.current) ghost.current.hidden = true
          },
        }
  const placed = v.layout.some((j) => j.item === pick)
  return (
    <>
      <div className="fitting">
        <Fox style={v} />
        <div>
          {(['fur', 'charm', 'mood'] as const).map((k, i) => (
            <label key={k}>
              {['Lông', 'Ghim', 'Cảm xúc'][i]}
              <select value={v[k]} onChange={(e) => set({ ...v, [k]: +e.target.value })}>
                {[
                  ['Cam', 'Mật', 'Bạc', 'Hồng'],
                  ['Không', 'Hoa', 'Tim', 'Sao'],
                  ['Bình yên', 'Nắng', 'Vui', 'Ngân nga'],
                ][i].map((n, j) => (
                  <option key={n} value={j}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </div>
      <div className="wardrobe">
        {coats.map((name, i) => (
          <button
            key={i}
            title={name}
            aria-label={name}
            aria-pressed={v.coat === i}
            onClick={() =>
              a.coats.includes(i)
                ? set({ ...v, coat: i })
                : i === 4
                  ? toast('Nhận tại giao thừa.')
                  : i === 3 && s.player.trade !== 4
                    ? toast('Đạt sạp cấp 5 để nhận.')
                    : send({ op: 'buy', kind: i === 3 ? 'sew' : 'coat', item: i })
            }
          >
            <img src={i ? img(11 + i, 'd') : img(12)} alt="" />
            <small>
              {a.coats.includes(i)
                ? name.split(' ·')[0]
                : i === 4
                  ? 'Lễ hội'
                  : i === 3
                    ? 'May'
                    : d.prices.coat + ' xu'}
            </small>
          </button>
        ))}
      </div>
      <small>Áo đào cần 1 vải và 1 chỉ của nghề thời trang hoặc dấu Vững nghiệp.</small>
      <h3>Bày sạp · cấp {s.player.level}</h3>
      <small>Chọn đồ bên dưới rồi chạm ô trống hoặc kéo thả. Chạm món đã bày để di chuyển.</small>
      <img className="drag-piece" ref={ghost} hidden draggable={false} alt="" />
      <div className="cells">
        {Array.from({ length: s.player.level * 2 + 2 }, (_, i) => {
          const pos = v.layout.find((a) => a.slot === i)
          return (
            <button
              key={i}
              aria-label={'Ô ' + (i + 1) + (pos ? ' · ' + pieces[pos.item] : '')}
              aria-pressed={pos?.item === pick}
              data-spot={i}
              className={over === i ? 'over' : ''}
              {...drag(pos?.item)}
              onClick={() => (pos ? select(pos.item) : move(i))}
            >
              {pos ? (
                <img
                  draggable={false}
                  src={img(pos.item, 'd')}
                  alt=""
                  style={{ transform: pos.flip ? 'scaleX(-1)' : '' }}
                />
              ) : (
                '+'
              )}
            </button>
          )
        })}
      </div>
      <div className="quick">
        <b>{pieces[pick]}</b>
        <button
          disabled={!placed}
          onClick={() =>
            set({ ...v, layout: v.layout.map((x) => (x.item === pick ? { ...x, flip: !x.flip } : x)) })
          }
        >
          Lật
        </button>
        <button
          disabled={!placed}
          onClick={() => set({ ...v, layout: v.layout.filter((x) => x.item !== pick) })}
        >
          Tháo
        </button>
      </div>
      <div className="wardrobe decor">
        {pieces.map((name, i) => (
          <button
            key={name}
            aria-label={name}
            title={name}
            aria-pressed={pick === i}
            {...drag(a.items.includes(i) ? i : undefined)}
            onClick={() =>
              a.items.includes(i)
                ? select(i)
                : i >= 10
                  ? toast('Kỷ vật Hội gói bánh.')
                  : send({ op: 'buy', kind: 'item', item: i })
            }
          >
            <img draggable={false} src={img(i, 'd')} alt="" />
            <small>{a.items.includes(i) ? name : i >= 10 ? 'Hội bánh' : d.prices.decor + ' xu'}</small>
          </button>
        ))}
      </div>
      <details>
        <summary>Xem trước cửa tiệm</summary>
        <Display style={v} />
      </details>
      <div className="quick">
        <button onClick={() => set({ ...v, layout: [] })}>Dọn sạp</button>
        <button onClick={() => set(a.style)}>Hoàn tác</button>
        <button className="primary" onClick={() => send({ op: 'style', style: v })}>
          Lưu bố cục
        </button>
      </div>
    </>
  )
}
function Collection({ data: d, send }: Props) {
  const [pick, set] = useState(0)
  const mission = (i: number) => {
    const m = d.missions[i]
    return (
      <div className="srow">
        <div>
          <b>{m.title}</b>
          <small>{m.desc}</small>
        </div>
        {m.done ? (
          <Check />
        ) : (
          <button disabled={!m.ready} onClick={() => send({ op: 'stamp', id: m.id })}>
            {m.ready ? 'Nhận' : 'Chưa đạt'}
          </button>
        )}
      </div>
    )
  }
  return (
    <>
      <h3>12 con giáp · {d.album.stamps.length}/12</h3>
      <div className="animals">
        {zodiac.map((v, i) => (
          <button key={v} aria-pressed={pick === i} onClick={() => set(i)}>
            <img src={img(i)} alt="" loading="lazy" />
            <small>
              {!d.album.stamps.includes(i) && <Lock size={12} />} {v}
            </small>
          </button>
        ))}
      </div>
      {mission(pick + 2)}
      <h3>Việc ở sạp</h3>
      {mission(0)}
      {mission(1)}
    </>
  )
}
const steps: [Page, string, string][] = [
  ['profile', 'Tạo nhân vật', 'Đổi tên và chân dung trong hồ sơ.'],
  ['skills', 'Chọn nghề', 'Bắt đầu với nghề chính rồi mở thêm nhánh kỹ năng.'],
  ['shop', 'Nhận sạp', 'Ghé sạp để xem sức chứa và các quầy.'],
  ['market', 'Mua nguyên liệu', 'Lấy đủ nguyên liệu theo gợi ý của nghề.'],
  ['lab', 'Nghiên cứu', 'Thử một tổ hợp và chọn kỹ thuật phù hợp.'],
  ['book', 'Vượt thử thách', 'Mở sổ để chơi lại những món đã tìm ra.'],
  ['make', 'Sản xuất', 'Chọn công thức đã học rồi thu thành phẩm.'],
  ['orders', 'Bán hàng', 'Nhận đơn và chào giá trong ngân sách.'],
  ['shop', 'Nâng cấp', 'Tích xu để có thêm chỗ bày hàng.'],
  ['staff', 'Thuê người', 'Xem lương và phân công một ca.'],
  ['offline', 'Kinh doanh khi vắng', 'Chọn mặt hàng và giữ vốn cho tối đa 4 giờ.'],
  ['town', 'Tham gia cộng đồng', 'Mời bạn bè và tìm người mua.'],
]
function Guide() {
  const [i, step] = useState(0),
    [p, title, tip] = steps[i]
  return (
    <>
      <div className="foxy">
        <img src={img(12)} width="94" alt="" />
        <div>
          <small>Cáo dẫn đường · {i + 1}/12</small>
          <h3>{title}</h3>
          {tip}
        </div>
      </div>
      <progress className="w-full" max={12} value={i + 1} />
      <div className="quick">
        <button onClick={() => go('map')}>Bỏ qua</button>
        <button onClick={() => step((i + 1) % 12)}>{i === 11 ? 'Xem lại' : 'Bước sau'}</button>
        <button className="primary" onClick={() => go(p)}>
          Đến đây
        </button>
      </div>
      <h3>Các nẻo chợ</h3>
      <div className="districts">
        {[
          ['Cổng chợ', 'map'],
          ['Quảng trường', 'town'],
          ['Chợ nguyên liệu', 'market'],
          ['Tuyển dụng', 'staff'],
          ['Đấu giá', 'town', 'auction'],
          ['Thương hội', 'town', 'guilds'],
          ['Khu lễ hội', 'spring', 'home'],
          ['Cây điều ước', 'spring', 'tree'],
          ['Sạp của tôi', 'shop'],
          ...trades.map((v, i) => [v, 'town', 'listing/' + i]),
        ].map(([n, k, t]) => (
          <button key={n} onClick={() => go(k as Page, t)}>
            {n}
          </button>
        ))}
      </div>
    </>
  )
}
function Control({ data: d, send }: Props) {
  const [reason, set] = useState(''),
    [id, pick] = useState('')
  const control = (action: string, target: string, key = d.season.key) => {
    if (confirm('Xác nhận thao tác ' + action + ' với ' + target + ' mùa ' + key + ' và ghi nhật ký?'))
      void send({ op: 'control', action, target, key, reason, confirm: true })
  }
  return (
    <>
      <p>
        {d.review?.queue} · {d.review?.due} phiên quá hạn
      </p>
      <input
        aria-label="Lý do"
        value={reason}
        onChange={(e) => set(e.target.value)}
        placeholder="Lý do quản trị, ít nhất 5 ký tự"
      />
      {d.calendar
        .filter((v) => v.end > d.now)
        .map((v) => (
          <div className="sbox" key={v.key}>
            <b>{v.theme}</b>
            <button onClick={() => control('toggle', 'season', v.key)}>
              {v.paused ? 'Mở' : 'Dừng'} mùa
            </button>
            {d.events.map((e) => (
              <button key={e.id} onClick={() => control('toggle', e.id, v.key)}>
                {v.disabled.includes(e.id) ? 'Bật' : 'Tắt'} {e.name}
              </button>
            ))}
          </div>
        ))}
      <details>
        <summary>Mở mùa sau khi xác minh lịch âm</summary>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const values = Object.fromEntries(new FormData(e.currentTarget))
            if (confirm('Đã đối chiếu ngày âm và xác nhận lịch giờ Việt Nam?'))
              void send({ ...values, op: 'create', goal: Number(values.goal), reason, confirm: true })
          }}
        >
          {['theme', 'start', 'midnight', 'end', 'goal'].map((k, i) => (
            <label key={k}>
              {['Chủ đề', 'Mở từ', 'Mùng 1', 'Đóng từ', 'Mục tiêu chung'][i]}
              <input name={k} required type={i === 0 ? 'text' : i === 4 ? 'number' : 'date'} />
            </label>
          ))}
          <button>Tạo mùa</button>
        </form>
      </details>
      <details>
        <summary>Kiểm duyệt và nhân viên</summary>
        <input placeholder="ID chủ sạp" value={id} onChange={(e) => pick(e.target.value)} />
        <button onClick={() => control('brand', id)}>Gỡ thương hiệu</button>
        <button onClick={() => control('rest', id)}>Tạm dừng ca</button>
        {d.review?.wishes.map((v) => (
          <p key={v.id}>
            {v.reports || 0} báo cáo · {v.text} <button onClick={() => control('hide', v.id)}>Ẩn</button>
          </p>
        ))}
      </details>
      <details>
        <summary>Lịch sử ngoại tuyến</summary>
        {d.review?.offline.map((v, i) => (
          <small key={i}>
            {date(Date.parse(v.at))} · {v.userId} · {v.delta} xu
          </small>
        ))}
      </details>
    </>
  )
}
