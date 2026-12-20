import { Capacitor } from '@capacitor/core'

/** true dans l'app Android (Capacitor), false dans le navigateur. */
export const isNative = Capacitor.isNativePlatform()
