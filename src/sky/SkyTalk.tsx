import { useEffect } from 'react'
import { emitMascotEvent } from '@/lib/mascotEvents'
import { localDay } from '@/rituals/data'
import type { MascotEvent } from '@/data/dialogues'
import { useSkyStore } from './store'
import { useSky } from './useSky'
import { daysIntoSeason } from './astro'

/** Une fois par jour, la mascotte commente le ciel (nouvelle saison, pleine lune, neige, pluie, soleil). */
export function SkyTalk({ isNight }: { isNight: boolean }) {
  const sky = useSky()
  const last = useSkyStore((s) => s.lastSkyTalk)
  const set = useSkyStore((s) => s.set)
  const kind = sky.weather?.kind
  useEffect(() => {
    const today = localDay()
    if (last === today) return
    let ev: MascotEvent | null = null
    if (daysIntoSeason() < 3) ev = 'newSeason'
    else if (isNight && sky.moon.illumination > 0.97) ev = 'fullMoon'
    else if (kind === 'snow') ev = 'skySnow'
    else if (kind === 'rain' || kind === 'storm' || kind === 'drizzle') ev = 'skyRain'
    else if (kind === 'clear' && !isNight) ev = 'skySun'
    if (!ev) return
    const e = ev
    // après le bonjour de l'accueil (et son délai entre deux réactions)
    const t = window.setTimeout(() => {
      set({ lastSkyTalk: today })
      emitMascotEvent(e)
    }, 24_000)
    return () => window.clearTimeout(t)
  }, [last, kind, isNight, sky.moon.illumination, set])
  return null
}
