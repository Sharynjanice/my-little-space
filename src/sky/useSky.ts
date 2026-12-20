import { useEffect, useMemo, useState } from 'react'
import { freshWeather, REFRESH_MS, useSkyStore } from './store'
import { moonOf, seasonOf } from './astro'

/** Le ciel du moment : vraie météo (si fraîche), saison, lune. Rafraîchit tout seul. */
export function useSky() {
  const city = useSkyStore((s) => s.city)
  const weather = useSkyStore((s) => s.weather)
  const source = useSkyStore((s) => s.source)
  const seasonFx = useSkyStore((s) => s.seasonFx)
  const refresh = useSkyStore((s) => s.refresh)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    void refresh()
    const tick = () => {
      setNow(Date.now())
      if (document.visibilityState === 'visible') void refresh()
    }
    const id = window.setInterval(tick, Math.min(REFRESH_MS, 5 * 60_000))
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [refresh, city])

  const day = Math.floor(now / 3_600_000)
  const { season, moon } = useMemo(() => {
    const d = new Date(day * 3_600_000)
    return { season: seasonOf(d, city?.lat ?? 45), moon: moonOf(d) }
  }, [day, city?.lat])

  return { city, weather: freshWeather(weather, now), source, seasonFx, season, moon }
}
