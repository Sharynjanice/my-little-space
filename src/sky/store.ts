import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { appStorage } from '@/store/storage'
import { fetchWeather, type City, type RealWeather } from './weather'

/** Ciel réel : la ville choisie, la dernière météo connue et les préférences du ciel. */
interface SkyState {
  city: City | null
  weather: RealWeather | null
  /** le ciel du village : la vraie météo, ou la météo de mon humeur */
  source: 'real' | 'mood'
  /** jour et nuit suivent le vrai lever / coucher du soleil (mode auto) */
  followSun: boolean
  /** les petits effets de saison (pétales, feuilles, lucioles, givre) */
  seasonFx: boolean
  /** dernier jour où une mascotte a commenté le ciel */
  lastSkyTalk: string
  loading: boolean
  error: boolean
  setCity: (c: City | null) => void
  set: (p: Partial<Pick<SkyState, 'source' | 'followSun' | 'seasonFx' | 'lastSkyTalk'>>) => void
  refresh: (force?: boolean) => Promise<void>
}

/** Rafraîchit au plus toutes les 30 min ; une météo de plus de 3 h n'est plus montrée. */
export const REFRESH_MS = 30 * 60_000
export const STALE_MS = 3 * 3600_000

export const useSkyStore = create<SkyState>()(
  persist(
    (set, get) => ({
      city: null,
      weather: null,
      source: 'real',
      followSun: true,
      seasonFx: true,
      lastSkyTalk: '',
      loading: false,
      error: false,
      setCity: (city) => {
        set({ city, weather: null, error: false })
        if (city) void get().refresh(true)
      },
      set: (p) => set(p),
      refresh: async (force) => {
        const { city, weather, loading } = get()
        if (!city || loading) return
        if (!force && weather && Date.now() - weather.fetchedAt < REFRESH_MS) return
        if (typeof navigator !== 'undefined' && navigator.onLine === false) return
        set({ loading: true })
        try {
          const w = await fetchWeather(city)
          // la ville a pu changer pendant la requête
          if (get().city === city) set({ weather: w, error: false })
        } catch {
          set({ error: true })
        } finally {
          set({ loading: false })
        }
      },
    }),
    {
      name: 'mls:sky',
      version: 1,
      storage: appStorage,
      partialize: ({ city, weather, source, followSun, seasonFx, lastSkyTalk }) => ({ city, weather, source, followSun, seasonFx, lastSkyTalk }),
    },
  ),
)

/** La météo réelle si elle est assez récente pour être montrée. */
export const freshWeather = (w: RealWeather | null, now = Date.now()) => (w && now - w.fetchedAt < STALE_MS ? w : null)

/** Nuit d'après le vrai soleil (avec 20 min de crépuscule), ou null si on ne sait pas. */
export function sunNight(w: RealWeather | null, now = Date.now()): boolean | null {
  if (!w?.sun.length) return null
  const DUSK = 20 * 60_000
  // hors des jours connus : on décale les horaires connus au jour voulu (le soleil bouge lentement)
  const DAY = 86_400_000
  const first = w.sun[0]
  const shift = Math.round((now - first.rise) / DAY)
  if (Math.abs(shift) > 30) return null
  const days = shift >= 0 && shift < w.sun.length ? w.sun : [{ rise: first.rise + shift * DAY, set: first.set + shift * DAY }]
  return !days.some((d) => now >= d.rise - DUSK && now < d.set + DUSK)
}
