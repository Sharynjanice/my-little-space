import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { appStorage } from '@/store/storage'

export interface Met {
  first: string
  last: string
  visits: number
  welcomed: boolean
}

/** Visiteurs : qui est déjà passé, et qui frappe à la porte aujourd'hui. */
interface VisitorsState {
  met: Record<string, Met>
  /** journal des visites (jour, visiteur) pour le résumé du mois */
  log: { day: string; id: string }[]
  /** visiteur qui attend à la porte (pour la journée) */
  pending: { id: string; day: string } | null
  /** dernier jour où quelqu'un a frappé (une visite par jour au plus) */
  lastDay: string
  /** les visiteurs peuvent passer (désactivable) */
  enabled: boolean
  knock: (id: string, day: string) => void
  /** il entre : on le rencontre (compte une visite) */
  meet: (id: string, day: string) => void
  welcome: (id: string) => void
  dismiss: () => void
  setEnabled: (v: boolean) => void
}

export const useVisitorsStore = create<VisitorsState>()(
  persist(
    (set, get) => ({
      met: {},
      log: [],
      pending: null,
      lastDay: '',
      enabled: true,
      knock: (id, day) => set({ pending: { id, day }, lastDay: day }),
      meet: (id, day) => {
        const m = get().met[id]
        const fresh = m?.last !== day
        set({
          met: { ...get().met, [id]: { first: m?.first ?? day, last: day, visits: (m?.visits ?? 0) + (fresh ? 1 : 0), welcomed: m?.welcomed ?? false } },
          log: fresh ? [...(get().log ?? []), { day, id }].slice(-400) : get().log,
        })
      },
      welcome: (id) => {
        const m = get().met[id]
        if (m) set({ met: { ...get().met, [id]: { ...m, welcomed: true } } })
      },
      dismiss: () => set({ pending: null }),
      setEnabled: (enabled) => set({ enabled }),
    }),
    { name: 'mls:visitors', version: 1, storage: appStorage },
  ),
)
