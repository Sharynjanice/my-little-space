import { create } from 'zustand'
import type { CalmSound } from '@/lib/audio'

/** Mode doux : ouvert de n'importe où, sans rien écrire. Préférences gardées sur l'appareil. */
type Prefs = { sound: CalmSound | 'none'; breathe: boolean }
const KEY = 'mls:calm'
const load = (): Prefs => {
  try {
    return { sound: 'rain', breathe: true, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
  } catch {
    return { sound: 'rain', breathe: true }
  }
}

interface CalmState extends Prefs {
  open: boolean
  setOpen: (open: boolean) => void
  setPrefs: (p: Partial<Prefs>) => void
}

export const useCalmStore = create<CalmState>()((set, get) => ({
  ...load(),
  open: false,
  setOpen: (open) => set({ open }),
  setPrefs: (p) => {
    set(p)
    const { sound, breathe } = get()
    try {
      localStorage.setItem(KEY, JSON.stringify({ sound, breathe }))
    } catch {
      /* stockage refusé : tant pis, on garde en mémoire */
    }
  },
}))

export const openCalm = () => useCalmStore.getState().setOpen(true)
