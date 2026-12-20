import { useEffect } from 'react'
import { syncAmbience } from '@/lib/audio'
import { useIsNight } from '@/hooks/useIsNight'
import { useSettingsStore } from '@/store/useSettingsStore'

/** Garde l'ambiance sonore alignée sur le jour/nuit et les réglages. */
export function AudioDirector() {
  const isNight = useIsNight()
  const ambience = useSettingsStore((s) => s.ambience)
  const volume = useSettingsStore((s) => s.ambienceVolume)
  useEffect(() => syncAmbience(isNight), [isNight, ambience, volume])
  return null
}
