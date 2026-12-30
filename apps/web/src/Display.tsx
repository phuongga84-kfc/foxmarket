import type { Style } from '../../../packages/shared/season'
import { pieces } from '../../../packages/shared/season'
import { Flower, Heart, Sun, Smile, Star, Music } from 'lucide-react'
export function Fox({ style: v }: { style: Style }) {
  const Charm = [null, Flower, Heart, Star][v.charm],
    Mood = [null, Sun, Smile, Music][v.mood]
  return (
    <span className="dress">
      <img
        style={{ filter: ['none', 'sepia(.65)', 'saturate(.3)', 'hue-rotate(-26deg)'][v.fur] }}
        src={'/images/' + (v.coat ? 'd' + (11 + v.coat) : 'z12') + '.webp'}
        alt="Cáo thương nhân"
      />
      {Charm && <Charm size={18} />}
      {Mood && <Mood size={24} />}
    </span>
  )
}
export function Display({ style: v }: { style: Style }) {
  return (
    <div className="display-case">
      <Fox style={v} />
      <div>
        {Array.from({ length: 12 }, (_, i) => {
          const a = v.layout.find((j) => j.slot === i)
          return (
            <span key={i}>
              {a && (
                <img
                  style={{ transform: a.flip ? 'scaleX(-1)' : '' }}
                  src={'/images/d' + a.item + '.webp'}
                  alt={pieces[a.item]}
                />
              )}
            </span>
          )
        })}
      </div>
    </div>
  )
}
