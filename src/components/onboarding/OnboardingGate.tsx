import { useEffect, useState } from 'react'
import { db } from '@/db/db'
import { useProfileStore } from '@/store/useProfileStore'
import { Onboarding } from './Onboarding'

/**
 * Affiche l'intro tant que le profil n'est pas « onboardé ».
 * Si l'app contient déjà des carnets (mise à jour depuis une version sans profil),
 * on ne rejoue pas tout : seulement le prénom.
 */
export function OnboardingGate() {
  const onboarded = useProfileStore((s) => s.onboarded)
  const name = useProfileStore((s) => s.name)
  const [mode, setMode] = useState<'full' | 'returning' | null>(null)

  useEffect(() => {
    if (onboarded) return setMode(null)
    let alive = true
    void Promise.all([db.recipes.count(), db.readings.count(), db.memories.count(), db.board.count()]).then((c) => {
      if (!alive) return
      // « revoir l'intro » (prénom déjà connu) = intro complète ; données sans profil = juste le prénom
      setMode(c.some((n) => n > 0) && !name ? 'returning' : 'full')
    })
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onboarded])

  if (onboarded || !mode) return null
  return <Onboarding mode={mode} />
}
