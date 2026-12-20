import { create } from 'zustand'

/** Mois affiché dans la story (null = fermée). */
export const useWrappedStore = create<{ month: string | null; open: (m: string) => void; close: () => void }>()((set) => ({
  month: null,
  open: (month) => set({ month }),
  close: () => set({ month: null }),
}))
export const openWrapped = (m: string) => useWrappedStore.getState().open(m)

const SEEN = 'mls:wrapped-seen'
export const wrappedSeen = () => {
  try {
    return localStorage.getItem(SEEN) ?? ''
  } catch {
    return ''
  }
}
export const markWrappedSeen = (m: string) => {
  try {
    localStorage.setItem(SEEN, m)
  } catch {
    /* rien */
  }
}
