import { createJSONStorage, type StateStorage } from 'zustand/middleware'
import { Preferences } from '@capacitor/preferences'
import { isNative } from '@/platform/native'

/**
 * Adaptateur de persistance des petits réglages (thème, jour/nuit, pièce, déblocages).
 *
 * - Navigateur : localStorage.
 * - Android : @capacitor/preferences (SharedPreferences natives, jamais purgées par la
 *   WebView). Au premier lancement natif, on récupère ce qui était dans localStorage.
 * Les contenus lourds (carnets, photos, dessins) sont dans IndexedDB (src/db/db.ts).
 */
// try/catch : certains contextes (iframe isolée, navigation privée) refusent localStorage
const safe = <T,>(fn: () => T, fallback: T) => {
  try {
    return fn()
  } catch {
    return fallback
  }
}
const webBackend: StateStorage = {
  getItem: (key) => safe(() => localStorage.getItem(key), null),
  setItem: (key, value) => safe(() => localStorage.setItem(key, value), undefined),
  removeItem: (key) => safe(() => localStorage.removeItem(key), undefined),
}

const nativeBackend: StateStorage = {
  getItem: async (key) => {
    const { value } = await Preferences.get({ key })
    if (value !== null) return value
    const legacy = safe(() => localStorage.getItem(key), null) // migration douce
    if (legacy !== null) await Preferences.set({ key, value: legacy })
    return legacy
  },
  setItem: (key, value) => Preferences.set({ key, value }),
  removeItem: (key) => Preferences.remove({ key }),
}

export const appStorage = createJSONStorage(() => (isNative ? nativeBackend : webBackend))
