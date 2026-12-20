import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { appStorage } from './storage'

export type MascotId = 'cat' | 'bear' | 'mushroom' | 'ghost'

interface ProfileState {
  /** Prénom ou surnom ('' = non renseigné → les mascottes disent « toi ») */
  name: string
  /** Intro terminée (ou passée) */
  onboarded: boolean
  /** Mascotte qui accompagne sur la carte et dans les bâtiments */
  companion: MascotId
  setName: (name: string) => void
  setCompanion: (m: MascotId) => void
  finishOnboarding: () => void
  /** « Revoir l'intro » depuis le carnet de bord (le prénom est conservé) */
  replayOnboarding: () => void
}

export const useProfileStore = create<ProfileState>()(
  persist(
    (set) => ({
      name: '',
      onboarded: false,
      companion: 'cat',
      setName: (name) => set({ name: name.trim().slice(0, 30) }),
      setCompanion: (companion) => set({ companion }),
      finishOnboarding: () => set({ onboarded: true }),
      replayOnboarding: () => set({ onboarded: false }),
    }),
    { name: 'mls:profile', version: 1, storage: appStorage },
  ),
)

/** Prénom à afficher dans une réplique */
export const displayName = (name: string) => name || 'toi'
