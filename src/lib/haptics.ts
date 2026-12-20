import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'
import { isNative } from '@/platform/native'
import { useSettingsStore } from '@/store/useSettingsStore'

/** Vibrations légères (désactivables dans le carnet de bord). */
const on = () => useSettingsStore.getState().haptics

export const haptic = {
  /** toucher une mascotte, poser un objet, une étoile… */
  tap() {
    if (!on()) return
    if (isNative) void Haptics.impact({ style: ImpactStyle.Light })
    else navigator.vibrate?.(8)
  },
  /** croquis épinglé, objet débloqué… */
  success() {
    if (!on()) return
    if (isNative) void Haptics.notification({ type: NotificationType.Success })
    else navigator.vibrate?.([10, 40, 10])
  },
  /** appui long reconnu */
  select() {
    if (!on()) return
    if (isNative) void Haptics.selectionChanged()
    else navigator.vibrate?.(15)
  },
}
