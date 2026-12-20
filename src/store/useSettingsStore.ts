import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ThemeId } from '@/theme/types'
import { DEFAULT_THEME } from '@/theme/themes'
import { appStorage } from './storage'

/** 'auto' = suit l'heure de l'appareil ; 'day' / 'night' = choix manuel persistant. */
export type DayNightMode = 'auto' | 'day' | 'night'

/** Confort & accessibilité */
export interface A11y {
  /** 'auto' = taille du texte du téléphone ; sinon facteur (1 = 100 %) */
  textScale: 'auto' | number
  /** 'auto' = suit le réglage « supprimer les animations » du téléphone */
  reduceMotion: 'auto' | boolean
  /** les boutons ne s'effacent jamais */
  keepChrome: boolean
  /** textes secondaires plus foncés */
  strongContrast: boolean
  /** animations du décor : 'auto' = allégées si le téléphone peine */
  perf?: 'auto' | 'lite' | 'full'
}
export const A11Y_DEFAULT: A11y = { textScale: 'auto', reduceMotion: 'auto', keepChrome: false, strongContrast: false, perf: 'auto' }

interface SettingsState {
  theme: ThemeId
  dayNightMode: DayNightMode
  /** Ambiance sonore (coupée par défaut : Android joue le son même en mode silencieux) */
  ambience: boolean
  ambienceVolume: number // 0..1
  sfx: boolean
  haptics: boolean
  /** La mascotte compagne passe de temps en temps dans les lieux (désactivable) */
  mascotVisits: boolean
  /** la météo de l'humeur du jour se voit sur la carte */
  moodOnMap: boolean
  a11y: A11y
  setA11y: (p: Partial<A11y>) => void
  setAudio: (p: Partial<Pick<SettingsState, 'ambience' | 'ambienceVolume' | 'sfx' | 'haptics' | 'mascotVisits' | 'moodOnMap'>>) => void
  setTheme: (theme: ThemeId) => void
  setDayNightMode: (mode: DayNightMode) => void
  /** Bouton ui-icon-day-night : bascule manuelle à partir de l'état affiché. */
  toggleDayNight: () => void
}

/** Nuit entre 19 h et 7 h (heure locale) en mode auto. */
export const isNightHour = (date = new Date()) => {
  const h = date.getHours()
  return h >= 19 || h < 7
}

export const computeIsNight = (mode: DayNightMode, date = new Date()) =>
  mode === 'auto' ? isNightHour(date) : mode === 'night'

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      theme: DEFAULT_THEME,
      dayNightMode: 'auto',
      ambience: false,
      ambienceVolume: 0.5,
      sfx: true,
      haptics: true,
      mascotVisits: true,
      moodOnMap: true,
      a11y: A11Y_DEFAULT,
      setA11y: (p) => set({ a11y: { ...A11Y_DEFAULT, ...get().a11y, ...p } }),
      setAudio: (p) => set(p),
      setTheme: (theme) => set({ theme }),
      setDayNightMode: (dayNightMode) => set({ dayNightMode }),
      toggleDayNight: () => set({ dayNightMode: computeIsNight(get().dayNightMode) ? 'day' : 'night' }),
    }),
    { name: 'mls:settings', version: 1, storage: appStorage },
  ),
)
