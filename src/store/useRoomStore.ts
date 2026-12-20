import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { getItem, itemInTheme, itemSpot } from '@/data/items'
import { LAYOUTS } from '@/theme/layouts'
import { resolveTheme } from '@/theme/themes'
import type { ThemeId } from '@/theme/types'
import { useSettingsStore } from './useSettingsStore'
import { appStorage } from './storage'

/** Objet posé dans la pièce. x / y = pied de l'objet en % de la pièce. */
export interface PlacedItem {
  uid: string
  itemId: string
  x: number
  y: number
  scale: number
  rotation: number
}

export const SCALE_RANGE = { min: 0.6, max: 1.5, step: 0.1 }
export const ROTATION_RANGE = { min: -20, max: 20, step: 5 }

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
const uid = () => (crypto.randomUUID?.() ?? Math.random().toString(36).slice(2)) as string

const place = (itemId: string, theme: ThemeId = useSettingsStore.getState().theme): PlacedItem => {
  const def = getItem(itemId)!
  const spot = itemSpot(def, theme)
  return { uid: uid(), itemId, x: spot.x, y: spot.y, scale: 1, rotation: 0 }
}

interface RoomState {
  placed: PlacedItem[]
  add: (itemId: string) => PlacedItem
  update: (uid: string, patch: Partial<Omit<PlacedItem, 'uid' | 'itemId'>>) => void
  nudgeScale: (uid: string, dir: 1 | -1) => void
  nudgeRotation: (uid: string, dir: 1 | -1) => void
  /** déplacer sans glisser (accessibilité) : pas de 3 % */
  nudgeMove: (uid: string, dx: number, dy: number) => void
  remove: (uid: string) => void
  reset: () => void
  /** Thème dont la pièce est actuellement chargée dans `placed` */
  activeTheme: ThemeId
  /** Pièces des autres thèmes (chaque illustration a sa propre déco) */
  byTheme: Partial<Record<ThemeId, PlacedItem[]>>
  /**
   * Change de pièce quand le thème change. Première visite d'un thème : on reprend les mêmes
   * objets, reposés aux emplacements prévus pour cette illustration.
   */
  syncTheme: (theme: ThemeId) => void
}

/** Pièce de départ : un fauteuil et le chat, pour qu'elle ne soit pas vide. */
/** Première visite de la Maison dans un thème : mêmes objets s'ils y existent, + ceux offerts par le thème. */
function firstRoom(from: PlacedItem[], theme: ThemeId): PlacedItem[] {
  const keep = from.filter((p) => {
    const def = getItem(p.itemId)
    return def && itemInTheme(def, theme)
  })
  const starter = (LAYOUTS[resolveTheme(theme)].starter ?? []).filter((id) => !keep.some((p) => p.itemId === id))
  return [...keep.map((p) => place(p.itemId, theme)), ...starter.map((id) => place(id, theme))]
}

const initial = (theme?: ThemeId): PlacedItem[] => [place('armchair', theme), place('cat', theme)]

export const useRoomStore = create<RoomState>()(
  persist(
    (set, get) => ({
      placed: initial('vintage'),
      activeTheme: 'vintage',
      byTheme: {},
      add: (itemId) => {
        const existing = get().placed.find((p) => p.itemId === itemId)
        if (existing) return existing // un exemplaire de chaque objet en V1
        const p = place(itemId)
        set({ placed: [...get().placed, p] })
        return p
      },
      update: (id, patch) =>
        set({
          placed: get().placed.map((p) =>
            p.uid === id
              ? {
                  ...p,
                  ...patch,
                  x: clamp(patch.x ?? p.x, 2, 98),
                  y: clamp(patch.y ?? p.y, 15, 99),
                }
              : p,
          ),
        }),
      nudgeScale: (id, dir) => {
        const p = get().placed.find((q) => q.uid === id)
        if (!p) return
        const s = +clamp(p.scale + dir * SCALE_RANGE.step, SCALE_RANGE.min, SCALE_RANGE.max).toFixed(2)
        get().update(id, { scale: s })
      },
      nudgeMove: (id, dx, dy) => {
        const p = get().placed.find((q) => q.uid === id)
        if (p) get().update(id, { x: p.x + dx * 3, y: p.y + dy * 3 })
      },
      nudgeRotation: (id, dir) => {
        const p = get().placed.find((q) => q.uid === id)
        if (!p) return
        get().update(id, { rotation: clamp(p.rotation + dir * ROTATION_RANGE.step, ROTATION_RANGE.min, ROTATION_RANGE.max) })
      },
      remove: (id) => set({ placed: get().placed.filter((p) => p.uid !== id) }),
      reset: () => {
        const theme = useSettingsStore.getState().theme
        set({ placed: firstRoom(initial(theme), theme) })
      },
      syncTheme: (theme) => {
        const { activeTheme, placed, byTheme } = get()
        if (activeTheme === theme) return
        const saved = { ...byTheme, [activeTheme]: placed }
        const next = byTheme[theme] ?? firstRoom(placed, theme)
        set({ placed: next, activeTheme: theme, byTheme: { ...saved, [theme]: undefined } })
      },
    }),
    { name: 'mls:room', version: 1, storage: appStorage },
  ),
)
