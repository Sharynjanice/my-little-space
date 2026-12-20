import { useState } from 'react'
import { Sheet } from '@/atelier/ui'
import { playSfx } from '@/lib/audio'
import { haptic } from '@/lib/haptics'
import { emitMascotEvent } from '@/lib/mascotEvents'
import { localDay } from '@/rituals/data'
import { useSky } from '@/sky/useSky'
import type { Season } from '@/sky/astro'
import { PLANT_STAGES, plantStage, useGardenStore } from './stores'

/** La plante, du grain à la floraison (8 étapes). */
const FLOWER: Record<Season, string> = { spring: '#f2a7bd', summer: 'var(--mls-accent)', autumn: '#e0904a', winter: '#f4f1ea' }

function Plant({ stage, watering, season }: { stage: number; watering: boolean; season: Season }) {
  const h = [0, 14, 22, 34, 44, 52, 56, 60][stage]
  const leaves = [0, 0, 2, 3, 6, 7, 7, 8][stage]
  const flowers = stage >= 7 ? 3 : stage >= 6 ? 1 : 0
  return (
    <svg viewBox="0 0 120 130" className="mx-auto h-56 w-56" aria-hidden>
      {watering &&
        [40, 52, 64, 76].map((x, i) => (
          <path key={x} className="water-drop" style={{ animationDelay: `${i * 0.15}s` }} d={`M${x} 8c-3 5-4 7-4 9a4 4 0 0 0 8 0c0-2-1-4-4-9z`} fill="#8fc1e3" />
        ))}
      <ellipse cx="60" cy="122" rx="36" ry="5" fill="var(--mls-ink)" opacity=".1" />
      {stage === 0 && <ellipse cx="60" cy="88" rx="4" ry="3" fill="#8a5a3b" />}
      {stage > 0 && <path d={`M60 92Q56 ${92 - h / 2} 60 ${92 - h}`} fill="none" stroke="var(--mls-leaf)" strokeWidth="3" strokeLinecap="round" />}
      {Array.from({ length: leaves }, (_, i) => {
        const t = (i + 1) / (leaves + 1)
        const y = 92 - h * t
        const s = i % 2 ? 1 : -1
        const len = 16 - t * 6
        return <ellipse key={i} cx={60 + s * (len / 2 + 1)} cy={y} rx={len / 2 + 1} ry="4.2" fill="var(--mls-leaf)" opacity={0.8 + (i % 3) * 0.07} transform={`rotate(${s * -30} ${60 + s} ${y})`} />
      })}
      {stage === 5 && <ellipse cx="60" cy={92 - h - 4} rx="4" ry="6" fill="var(--mls-accent)" opacity=".85" />}
      {Array.from({ length: flowers }, (_, i) => {
        const [dx, dy] = [[0, 0], [-14, 16], [14, 22]][i]
        return (
          <g key={i} transform={`translate(${60 + dx} ${92 - h - 4 + dy})`}>
            {[0, 72, 144, 216, 288].map((a) => (
              <ellipse key={a} cx="0" cy="-5" rx="3.6" ry="5.4" fill={FLOWER[season]} stroke={season === 'winter' ? '#d8cfbf' : 'none'} strokeWidth=".6" transform={`rotate(${a})`} />
            ))}
            <circle r="3" fill="#f6d77a" />
          </g>
        )
      })}
      <path d="M36 92h48l-6 30H42z" fill="#c98b62" />
      <rect x="33" y="88" width="54" height="8" rx="3" fill="#b77a52" />
      <ellipse cx="60" cy="89" rx="22" ry="2.4" fill="#6b4a32" />
      {/* petit signe de la saison autour du pot */}
      {season === 'winter' && <path d="M33 89q5-4 10 0t10 0 10 0 10 0 10 0 4 0v-2q-27-5-54 0z" fill="#fff" opacity=".9" />}
      {season === 'autumn' && <path transform="translate(94 118) rotate(-30)" d="M0 -6C5 -3 5 3 0 6C-5 3 -5 -3 0 -6Z" fill="#d67a3a" />}
      {season === 'spring' && <ellipse cx="26" cy="119" rx="3.4" ry="2.2" fill="#f2a7bd" transform="rotate(25 26 119)" />}
      {season === 'summer' && <circle cx="98" cy="20" r="7" fill="#f6d77a" opacity=".8" />}
    </svg>
  )
}

/** Serre : une plante qui pousse un peu à chaque jour où on l'arrose. Elle ne fane jamais. */
export function PlantSheet({ onClose }: { onClose: () => void }) {
  const { name, watered, setName, water } = useGardenStore()
  const today = localDay()
  const done = watered.includes(today)
  const stage = plantStage(watered.length)
  const [watering, setWatering] = useState(false)
  const { season } = useSky()
  return (
    <Sheet title={name || 'Ma plante'} onClose={onClose} tall>
      <Plant stage={stage} watering={watering} season={season} />
      <p className="text-center font-serif text-xl text-ink">{PLANT_STAGES[stage]}</p>
      <p className="mb-3 text-center font-hand text-base text-ink-soft">
        {watered.length ? `arrosée ${watered.length} jour${watered.length > 1 ? 's' : ''}` : 'pas encore arrosée'} · elle ne fane jamais, promis
      </p>
      <button
        type="button"
        disabled={done}
        onClick={() => {
          if (!water(today)) return
          setWatering(true)
          window.setTimeout(() => setWatering(false), 1600)
          playSfx('chime')
          haptic.success()
          emitMascotEvent('watered')
        }}
        className="mb-3 min-h-12 w-full rounded-full bg-accent font-serif text-lg text-paper shadow-cozy active:scale-95 disabled:bg-parchment disabled:text-ink-soft disabled:shadow-none"
      >
        {done ? 'Arrosée aujourd’hui ✿' : 'Arroser'}
      </button>
      <label className="block pb-2">
        <span className="mb-1 block font-hand text-lg text-accent">Son petit nom</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value.slice(0, 30))}
          placeholder="Basilic, Gérard, Pépette…"
          className="w-full rounded-xl border border-ink/15 bg-paper/80 px-3 py-2.5 font-serif text-[1.1875rem] text-ink outline-none select-text focus:border-accent"
        />
      </label>
    </Sheet>
  )
}
