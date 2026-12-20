import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DEFAULT_UNLOCKED, ITEMS, itemsUnlockedByVisit } from '@/data/items'
import type { BuildingId } from '@/data/buildings'
import { appStorage } from './storage'

interface ProgressState {
  unlocked: string[]
  /** Enregistre une visite et renvoie les objets nouvellement débloqués. */
  registerVisit: (building: BuildingId, isNight: boolean) => string[]
  /** Mode test (?debug=1) */
  unlockAll: () => void
  resetUnlocks: () => void
}

export const useProgressStore = create<ProgressState>()(
  persist(
    (set, get) => ({
      unlocked: DEFAULT_UNLOCKED,
      registerVisit: (building, isNight) => {
        const have = new Set(get().unlocked)
        const fresh = itemsUnlockedByVisit(building, isNight).filter((id) => !have.has(id))
        if (fresh.length) set({ unlocked: [...have, ...fresh] })
        return fresh
      },
      unlockAll: () => set({ unlocked: ITEMS.map((i) => i.id) }),
      resetUnlocks: () => set({ unlocked: DEFAULT_UNLOCKED }),
    }),
    {
      name: 'mls:progress',
      version: 1,
      storage: appStorage,
      // les objets offerts d'office par un thème ajouté plus tard sont acquis eux aussi
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<ProgressState>
        return { ...current, ...p, unlocked: [...new Set([...(p.unlocked ?? []), ...DEFAULT_UNLOCKED])] }
      },
    },
  ),
)
