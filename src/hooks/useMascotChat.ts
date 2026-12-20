import { useCallback, useState } from 'react'
import { pickLine, type MascotEvent, type Place } from '@/data/dialogues'
import type { MascotId } from '@/store/useProfileStore'
import { useProfileStore } from '@/store/useProfileStore'
import { useSettingsStore } from '@/store/useSettingsStore'
import { resolveTheme } from '@/theme/themes'
import { playSfx } from '@/lib/audio'
import { haptic } from '@/lib/haptics'

/**
 * Fait parler une mascotte : réplique adaptée au thème, à l'état (éveillée / endormie),
 * au lieu, au moment de la journée et éventuellement à une action, + petit son + vibration.
 */
export function useMascotChat(mascot: MascotId, asleep: boolean, place?: Place) {
  const [line, setLine] = useState<string | null>(null)
  const theme = resolveTheme(useSettingsStore((s) => s.theme))
  const name = useProfileStore((s) => s.name)
  /** quiet = sans son ni vibration (réplique spontanée, sans geste de l'utilisateur) */
  const say = useCallback(
    (quiet = false, event?: MascotEvent) => {
      setLine(pickLine(mascot, theme, asleep, name, { place, event }))
      if (quiet) return
      playSfx('pop')
      haptic.tap()
    },
    [mascot, theme, asleep, name, place],
  )
  const hush = useCallback(() => setLine(null), [])
  return { line, say, hush }
}
