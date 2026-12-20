import { useEffect, useRef, useState, type ReactNode } from 'react'
import { SplashScreen } from '@capacitor/splash-screen'
import { BUILDINGS } from '@/data/buildings'
import { ASSET_FILES } from '@/theme/assets'
import { resolveTheme } from '@/theme/themes'
import { useThemeAsset } from '@/theme/useThemeAsset'
import { usePreloadImages } from '@/hooks/usePreloadImages'
import { useSettingsStore } from '@/store/useSettingsStore'
import { useRoomStore } from '@/store/useRoomStore'
import { useProgressStore } from '@/store/useProgressStore'
import { useProfileStore } from '@/store/useProfileStore'
import { isNative } from '@/platform/native'

const STORES = [useSettingsStore, useRoomStore, useProgressStore, useProfileStore]
const allHydrated = () => STORES.every((s) => s.persist.hasHydrated())

/** Attend la relecture des réglages (asynchrone sur Android) et le décodage des images clés. */
function useHydrated() {
  const [ok, setOk] = useState(allHydrated)
  useEffect(() => {
    if (ok) return
    const unsubs = STORES.map((s) => s.persist.onFinishHydration(() => allHydrated() && setOk(true)))
    if (allHydrated()) setOk(true)
    return () => unsubs.forEach((u) => u())
  }, [ok])
  return ok
}

/** Écran d'accueil cosy le temps de charger ; masque ensuite le splash natif. */
export function BootGate({ children }: { children: ReactNode }) {
  const asset = useThemeAsset()
  const hydrated = useHydrated()
  const theme = useSettingsStore((s) => s.theme)
  // chaque thème garde sa propre déco de la Maison
  useEffect(() => {
    if (hydrated) useRoomStore.getState().syncTheme(resolveTheme(theme))
  }, [hydrated, theme])
  const imagesReady = usePreloadImages([
    asset('map', ASSET_FILES.map.world),
    ...BUILDINGS.map((b) => asset('buildings', b.file)),
    ...Object.values(ASSET_FILES.ui).map((f) => asset('ui', f)),
  ])
  // une fois ouvert, on ne revient plus à l'écran d'accueil (ex. changement de thème : les images arrivent en douceur)
  const booted = useRef(false)
  if (hydrated && imagesReady) booted.current = true
  const ready = booted.current

  useEffect(() => {
    if (ready && isNative) void SplashScreen.hide({ fadeOutDuration: 250 })
  }, [ready])

  if (!ready)
    return (
      <div className="grid h-dvh place-items-center bg-parchment">
        <div className="text-center">
          <p className="font-serif text-3xl font-semibold text-ink">My Little Space</p>
          <p className="mt-2 animate-pulse font-hand text-xl text-ink-soft">on ouvre les volets…</p>
        </div>
      </div>
    )
  return <>{children}</>
}
