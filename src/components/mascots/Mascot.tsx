import { useEffect, useMemo, useRef, useState } from 'react'
import { mascotFile } from '@/theme/assets'
import { useThemeAsset } from '@/theme/useThemeAsset'

interface Props {
  mascot: string
  /** Mode nuit : visuel *-sleep.png en continu */
  sleeping: boolean
  /** Point d'ancrage (pattes) en % de la hauteur du PNG */
  foot: number
  /** Incrémenté par le parent à chaque toucher (hors mode décoration) → rebond */
  tapCount: number
}

/**
 * Mascotte animée en code (sans GIF) :
 *  - balancement −1,5° ↔ +1,5° et respiration scaleY 1 → 1,03 sur ~3 s, ancrés aux pattes
 *  - clignement de jour : variante -sleep pendant 150 ms toutes les 4 à 5 s
 *  - toucher : petit rebond joyeux + cœur (ou « z » la nuit)
 * Les deux visuels sont superposés : le clignement ne recharge jamais d'image.
 */
export function Mascot({ mascot, sleeping, foot, tapCount }: Props) {
  const asset = useThemeAsset()
  const [blink, setBlink] = useState(false)
  const [bounces, setBounces] = useState<number[]>([])
  const bounceKey = useRef(0)
  // Décalage aléatoire : les mascottes ne respirent pas toutes en même temps
  const delays = useMemo(() => ({ sway: -Math.random() * 4, breathe: -Math.random() * 3 }), [])

  useEffect(() => {
    if (sleeping) return
    let t: number
    const loop = () => {
      t = window.setTimeout(() => {
        setBlink(true)
        t = window.setTimeout(() => {
          setBlink(false)
          loop()
        }, 150)
      }, 4000 + Math.random() * 1000)
    }
    loop()
    return () => window.clearTimeout(t)
  }, [sleeping])

  const showSleep = sleeping || blink
  const origin = `50% ${foot}%`

  useEffect(() => {
    if (!tapCount) return
    const k = ++bounceKey.current
    setBounces((b) => [...b, k])
    const t = window.setTimeout(() => setBounces((b) => b.filter((x) => x !== k)), 900)
    return () => window.clearTimeout(t)
  }, [tapCount])
  const bouncing = bounces.length > 0

  return (
    <div className="mascot-sway h-full w-full" style={{ transformOrigin: origin, animationDelay: `${delays.sway}s` }}>
      <div
        className={`mascot-breathe h-full w-full ${sleeping ? 'is-sleeping' : ''}`}
        style={{ transformOrigin: origin, animationDelay: `${delays.breathe}s` }}
      >
        <div
          key={bounces[bounces.length - 1] ?? 0}
          className={`relative h-full w-full ${bouncing ? 'mascot-bounce' : ''}`}
          style={{ transformOrigin: origin }}
        >
          <img src={asset('mascots', mascotFile(mascot, false))} alt="" draggable={false} className={`absolute inset-0 h-full w-full object-contain ${showSleep ? 'opacity-0' : ''}`} />
          <img src={asset('mascots', mascotFile(mascot, true))} alt="" draggable={false} className={`absolute inset-0 h-full w-full object-contain ${showSleep ? '' : 'opacity-0'}`} />
        </div>
      </div>
      {bounces.map((k) => (
        <span key={k} aria-hidden className="mascot-particle pointer-events-none absolute left-1/2 top-[15%] font-hand text-3xl text-accent">
          {sleeping ? 'z' : '♡'}
        </span>
      ))}
    </div>
  )
}
