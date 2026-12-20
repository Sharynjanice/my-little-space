import { useEffect, useState } from 'react'
import { computeIsNight, useSettingsStore } from '@/store/useSettingsStore'
import { sunNight, useSkyStore } from '@/sky/store'

/**
 * État `isNight` dérivé : se met à jour tout seul chaque minute en mode auto.
 * En mode auto, si une ville est choisie, la nuit suit le vrai coucher du soleil.
 */
export function useIsNight() {
  const mode = useSettingsStore((s) => s.dayNightMode)
  const followSun = useSkyStore((s) => s.followSun && !!s.city)
  const weather = useSkyStore((s) => s.weather)
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    if (mode !== 'auto') return
    const id = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(id)
  }, [mode])

  if (mode === 'auto' && followSun) {
    const n = sunNight(weather, +now)
    if (n !== null) return n
  }
  return computeIsNight(mode, now)
}
