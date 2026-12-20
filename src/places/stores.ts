import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { appStorage } from '@/store/storage'

/** Plante de la serre : elle grandit à chaque jour d'arrosage (jamais de fanage, jamais de reproche). */
interface GardenState {
  name: string
  /** jours d'arrosage (AAAA-MM-JJ, heure locale) */
  watered: string[]
  setName: (n: string) => void
  water: (day: string) => boolean
}

export const useGardenStore = create<GardenState>()(
  persist(
    (set, get) => ({
      name: '',
      watered: [],
      setName: (name) => set({ name }),
      water: (day) => {
        if (get().watered.includes(day)) return false
        set({ watered: [...get().watered, day] })
        return true
      },
    }),
    { name: 'mls:garden', version: 1, storage: appStorage },
  ),
)

export const PLANT_STAGES = ['Une graine', 'Une pousse', 'Deux feuilles', 'Une jeune tige', 'Une petite touffe', 'Un bouton', 'Première fleur', 'En pleine floraison']
export const plantStage = (days: number) => Math.min(days, PLANT_STAGES.length - 1)

/** Minuteur de la pause thé (survit à la navigation, et au rechargement). */
interface TeaState {
  endsAt: number | null
  total: number
  tea: string
  start: (minutes: number, tea: string) => void
  stop: () => void
}

const TEA_KEY = 'mls:tea'
const saved = (() => {
  try {
    const t = JSON.parse(localStorage.getItem(TEA_KEY) ?? 'null')
    return t && t.endsAt > Date.now() ? t : null
  } catch {
    return null
  }
})()

export const useTeaStore = create<TeaState>()((set) => ({
  endsAt: saved?.endsAt ?? null,
  total: saved?.total ?? 0,
  tea: saved?.tea ?? '',
  start: (minutes, tea) => {
    const t = { endsAt: Date.now() + minutes * 60000, total: minutes * 60000, tea }
    localStorage.setItem(TEA_KEY, JSON.stringify(t))
    set(t)
  },
  stop: () => {
    localStorage.removeItem(TEA_KEY)
    set({ endsAt: null })
  },
}))

export const TEAS = [
  { id: 'vert', label: 'Thé vert', minutes: 3, color: '#b9c98a' },
  { id: 'noir', label: 'Thé noir', minutes: 4, color: '#a5653a' },
  { id: 'tisane', label: 'Tisane', minutes: 6, color: '#d9a35b' },
  { id: 'chocolat', label: 'Pause longue', minutes: 15, color: '#7a4b33' },
  { id: 'focus', label: 'Moment calme', minutes: 25, color: '#c98f6a' },
]
