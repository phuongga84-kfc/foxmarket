import Phaser from 'phaser'
import { useEffect, useRef, useState } from 'react'
import { useNow } from './commerce'
import { Icon, sound, go, path, run, serverTime, type Screen } from './ui'
export default function Mini({ s }: Screen) {
  const now = useNow(s)
  const host = useRef<HTMLDivElement>(null),
    [ready, start] = useState(false)
  const g = s.player.game,
    r = s.player.result
  const id = g?.recipeId || r?.recipeId,
    item = s.items.find((i) => i.id === id)
  const step = g?.step
  const live = useRef(s)
  live.current = s
  useEffect(() => {
    if (!host.current || !step || !g || !item || !ready) return
    const trade = item.trade
    let locked = false
    const reduced =
      localStorage.motion === 'off' ||
      localStorage.quality === 'low' ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    const game = new Phaser.Game({
      type: Phaser.CANVAS,
      width: 480,
      height: 300,
      parent: host.current,
      backgroundColor: [
        '#ffdfa2',
        '#d3ecb3',
        '#ffd2be',
        '#ffdfcf',
        '#fcd5e3',
        '#d4ecd5',
        '#ffe6a0',
        '#f8d3b1',
      ][trade],
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      scene: {
        preload(this: Phaser.Scene) {
          this.load.image('item', path(item))
          this.load.image('branch', '/images/friends12.webp')
          if (step.type === 'choose')
            step.options.forEach((id, i) =>
              this.load.image('opt' + i, path(live.current.items.find((x) => x.id === id)!)),
            )
        },
        create(this: Phaser.Scene) {
          this.game.canvas.dataset.step = String(g.index)
          this.game.canvas.dataset.loaded = 'yes'

          const caption = (x: number, y: number, t: string, size = 20) =>
            this.add
              .text(x, y, t, {
                fontFamily: 'Nunito Variable, sans-serif',
                fontSize: size + 'px',
                fontStyle: 'bold',
                color: '#642e1d',
              })
              .setOrigin(0.5)
          const art = this.add.image(240, 76, 'item').setDisplaySize(128, 128)
          const send = async (value: number) => {
            if (locked) return
            locked = true
            sound('work')
            if (!reduced) this.tweens.add({ targets: art, y: 61, duration: 120, yoyo: true })
            const answer = await run('move', { id: g.id, token: step.token, value })
            if (!answer) locked = false
          }
          if (step.type === 'stir') {
            art.setPosition(240, 135).setDisplaySize(103, 103)
            this.add.circle(240, 135, 94, 0xffbe81, 0.22).setStrokeStyle(14, 0xb65d2b)
            const angle = (Math.PI * step.target) / 50
            this.add.circle(240 + 94 * Math.cos(angle), 135 + 94 * Math.sin(angle), 18, 0x2d9c67)
            caption(240, 268, 'Chạm vòng nồi tại dấu xanh')
            this.input.on('pointerdown', (p: Phaser.Input.Pointer) =>
              send(
                Math.round(
                  (((Math.atan2(p.y - 135, p.x - 240) + Math.PI * 2) % (2 * Math.PI)) * 50) / Math.PI,
                ),
              ),
            )
          } else if (step.type === 'sew' || step.type === 'cut') {
            this.add.rectangle(240, 184, 410, 70, 0xfef3cc)
            for (let x = 40; x < 440; x += 20) this.add.rectangle(x, 184, 12, 3, 0xa6622a)
            this.add.circle(40 + step.target * 4, 184, 19, 0x379157)
            caption(
              240,
              258,
              step.type === 'sew' ? 'Chạm điểm xanh để luồn kim' : 'Chạm dấu xanh để cắt',
            )
            this.input.on('pointerdown', (p: Phaser.Input.Pointer) =>
              send(Phaser.Math.Clamp(Math.round((p.x - 40) / 4), 0, 100)),
            )
          } else if (step.type === 'pour' || step.type === 'mold') {
            const liquid = step.type === 'pour'
            art.setPosition(127, 122).setDisplaySize(170, 170)
            this.add.rectangle(331, 133, 84, 208, 0xfff9da).setStrokeStyle(3, 0x703735)
            const fill = this.add
              .rectangle(331, 233, 80, 1, liquid ? 0xe7a22c : 0xc67d52)
              .setOrigin(0.5, 1)
            this.add.rectangle(331, 233 - step.target * 2, 112, 13, 0x329257)
            caption(240, 268, liquid ? 'Chạm cốc tại vạch xanh' : 'Chạm thước tại lực ép màu xanh')
            this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
              const n = Phaser.Math.Clamp(Math.round((233 - p.y) / 2), 0, 100)
              fill.displayHeight = n * 2
              void send(n)
            })
          } else if (step.options.length) {
            step.options.forEach((v, i) => {
              const x = 90 + i * 150
              this.add.rectangle(x, 216, 134, 130, 0xfff8dd).setStrokeStyle(3, 0xdc9b4b)
              if (step.type === 'color') this.add.circle(x, 203, 33, [0xe74737, 0xffbf16, 0x2f9966][i])
              else
                this.add
                  .image(
                    x,
                    201,
                    step.type === 'place' ? 'item' : step.type === 'trim' ? 'branch' : 'opt' + i,
                  )
                  .setDisplaySize(75, 75)
              caption(
                x,
                256,
                step.type === 'choose' ? live.current.items.find((a) => a.id === v)!.name : v,
                17,
              )
              this.add
                .zone(x, 216, 140, 140)
                .setInteractive({ useHandCursor: true })
                .on('pointerdown', () => send(i))
            })
          } else {
            const bar =
              step.type === 'water'
                ? 0x439be2
                : step.type === 'feed'
                  ? 0xb68148
                  : step.type === 'align'
                    ? 0xe88356
                    : 0xf9a127
            this.add.rectangle(240, 185, 400, 38, bar).setStrokeStyle(3, 0x854525)
            const tx = 40 + step.target * 4
            this.add.rectangle(tx, 185, 60, 36, 0x4eb060)
            this.add.rectangle(tx, 185, 4, 39, 0xffffff)
            const hand = this.add.rectangle(40, 184, 12, 53, 0x642e1d).setStrokeStyle(2, 0xfff0cf)
            if (step.type === 'time') {
              caption(240, 253, 'Chạm khi kim vào vùng xanh')
              this.events.on('update', () => {
                hand.x =
                  40 +
                  400 * Math.abs((((serverTime() - step.since) % step.period) * 2) / step.period - 1)
              })
              this.input.on('pointerdown', () => send(0))
            } else {
              let value = 0
              const title = caption(240, 250, 'Chạm thanh để chỉnh', 18)
              this.add.rectangle(363, 250, 150, 56, 0x1d764a)
              caption(363, 250, 'Xác nhận', 18).setColor('#ffffff')
              title.x = 141
              const change = (p: Phaser.Input.Pointer) => {
                if (p.y > 225 || p.y < 128) return
                value = Phaser.Math.Clamp(Math.round((p.x - 40) / 4), 0, 100)
                hand.x = 40 + 4 * value
                title.setText(value + ' / ' + step.target)
                if (step.type === 'align') art.x = 240 + (value - step.target) * 1.5
                else art.setScale(0.48 + value / 340)
              }
              this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
                if (p.y >= 222 && p.y <= 282 && p.x > 285 && p.x < 444) void send(value)
                else change(p)
              })
              this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
                if (p.isDown) change(p)
              })
            }
          }
        },
      },
    })
    return () => {
      game.canvas?.remove()
      game.destroy(true)
    }
  }, [step?.token, ready])
  if (!item)
    return (
      <button className="primary" onClick={() => go('book')}>
        Chọn công thức
      </button>
    )
  if (!g && r)
    return (
      <div className="stack">
        <Icon i={item} size={135} />
        <h2>
          {r.score}/100 · {r.win ? 'Thành công' : 'Thử lại nhé'}
        </h2>
        <p>
          {item.name} · {r.practice ? 'Luyện tập' : r.win ? 'Đã mở khóa' : 'Chưa đạt điểm yêu cầu'}
        </p>
        {r.win && !r.practice ? (
          <button className="primary" onClick={() => go('make', item.id)}>
            Đến xưởng sản xuất
          </button>
        ) : (
          <button
            className="primary"
            onClick={() => {
              start(false)
              run('play', { id: item.id, practice: r.practice })
            }}
          >
            Chơi lại
          </button>
        )}
        <button className="soft" onClick={() => go('book')}>
          Sổ công thức
        </button>
      </div>
    )
  if (!g) return null
  return (
    <div className="stack text-center">
      <h3>
        {
          [
            'Bếp xuân',
            'Vườn hoa',
            'Góc thủ công',
            'Bếp kẹo',
            'Nhà may',
            'Trà quán',
            'Gói quà',
            'Lò gốm',
          ][item.trade]
        }{' '}
        · {item.name}
      </h3>
      {ready ? (
        <>
          <div className="row w-full">
            <b>
              Lượt {g.index + 1}/{g.count}
            </b>
            <b>
              {g.points} điểm · {Math.max(0, Math.ceil((g.expires - now) / 1000))}s
            </b>
          </div>
          <h2>{g.step.title}</h2>
          <div className="canvas" role="group" aria-label={g.step.title} ref={host} />
          <small>
            Cần {g.pass} điểm · {g.practice ? 'Luyện tập' : 'Khám phá'}
          </small>
        </>
      ) : (
        <>
          <Icon i={item} size={128} />
          <p>
            {
              [
                'Chọn lần lượt hai nguyên liệu được yêu cầu. Ở hai lượt cuối, chạm vào khung lúc kim chạy vào giữa vùng xanh.',
                'Kéo thanh nước và phân vào giữa vùng xanh rồi xác nhận. Chọn đúng vị trí hoa cần tỉa.',
                'Chọn vật liệu theo đúng thứ tự. Kéo thanh đến vạch giữa vùng xanh để ghép chi tiết, sau đó chọn màu.',
                'Chọn nguyên liệu, chạm dấu xanh trên vòng khuấy, chỉnh khuôn và căn giờ.',
                'Chạm vạch cắt, luồn kim theo dấu và chọn đúng màu chỉ.',
                'Rót đến vạch xanh, chỉnh tỷ lệ rồi chạm đúng nhịp.',
                'Chọn vị trí đặt quà, chỉnh nơ rồi chọn màu.',
                'Ép khuôn đúng lực, định vị vết cắt, căn chi tiết rồi canh giờ nung.',
              ][item.trade]
            }
          </p>
          <b>
            Độ khó {g.difficulty || 1} · 4 lượt · Đạt {g.pass}/100 điểm · 3 phút
          </b>
          <button className="primary" onClick={() => start(true)}>
            Bắt đầu chơi
          </button>
        </>
      )}
    </div>
  )
}
