import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { appStorage } from '@/store/storage'
import { newId } from '@/db/db'
import type { SharedGarden, Spot } from './codec'

export interface Friend {
  id: string
  name: string
  lastAt: number
}

/** Plume : mon identifiant de jardinier·e, mes ami·es (vu·es dans des plis reçus) et les jardins à deux. */
interface PigeonState {
  me: string
  friends: Record<string, Friend>
  gardens: SharedGarden[]
  meetFriend: (id: string, name: string) => void
  newGarden: (friendName: string) => SharedGarden
  saveGarden: (g: SharedGarden) => void
  /** fusionne un jardin reçu ; renvoie le jardin à jour */
  mergeGarden: (remote: SharedGarden, from: { id: string; name: string }) => SharedGarden
}

const union = (a: string[] = [], b: string[] = []) => [...new Set([...a, ...b])].sort()

/** Deux versions d'un même pot : la plantation la plus récente gagne, les arrosages s'additionnent. */
function mergeSpot(a: Spot | null, b: Spot | null): Spot | null {
  if (!a) return b
  if (!b) return a
  if (a.flower !== b.flower || a.by !== b.by) return a.at >= b.at ? a : b
  const water: Record<string, string[]> = { ...a.water }
  for (const [k, v] of Object.entries(b.water)) water[k] = union(water[k], v)
  return { ...a, at: Math.max(a.at, b.at), water }
}

export const usePigeonStore = create<PigeonState>()(
  persist(
    (set, get) => ({
      me: newId(),
      friends: {},
      gardens: [],
      meetFriend: (id, name) => set({ friends: { ...get().friends, [id]: { id, name, lastAt: Date.now() } } }),
      newGarden: (friendName) => {
        const g: SharedGarden = { id: newId(), friendName, createdAt: Date.now(), spots: Array(6).fill(null) }
        set({ gardens: [...get().gardens, g] })
        return g
      },
      saveGarden: (g) => set({ gardens: get().gardens.map((x) => (x.id === g.id ? g : x)) }),
      mergeGarden: (remote, from) => {
        const local = get().gardens.find((g) => g.id === remote.id)
        const merged: SharedGarden = local
          ? { ...local, friendId: local.friendId ?? from.id, friendName: from.name || local.friendName, spots: local.spots.map((s, i) => mergeSpot(s, remote.spots[i] ?? null)) }
          : { ...remote, friendId: from.id, friendName: from.name }
        set({ gardens: local ? get().gardens.map((g) => (g.id === merged.id ? merged : g)) : [...get().gardens, merged] })
        return merged
      },
    }),
    { name: 'mls:pigeon', version: 1, storage: appStorage },
  ),
)

/** Nombre de jours d'arrosage (toutes personnes confondues) et jours arrosés à deux. */
export function spotGrowth(s: Spot) {
  const all = Object.values(s.water)
  const days = new Set(all.flat())
  const both = all.length > 1 ? [...days].filter((d) => all.every((w) => w.includes(d))).length : 0
  return { days: days.size, stage: Math.min(4, days.size), both }
}
