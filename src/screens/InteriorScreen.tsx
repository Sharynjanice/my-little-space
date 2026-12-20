import { useEffect } from 'react'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router'
import { CottageScreen } from './CottageScreen'
import { getItem, itemInTheme, toPlace } from '@/data/items'
import { getBuildings } from '@/data/buildings'
import { useSettingsStore } from '@/store/useSettingsStore'
import { useProgressStore } from '@/store/useProgressStore'
import { useBuilding } from '@/hooks/useThemeLayout'
import { ScreenFrame } from '@/components/layout/ScreenFrame'
import { SceneViewport } from '@/components/map/SceneViewport'
import { DayNightScene } from '@/components/interior/DayNightScene'
import { Hotspot } from '@/components/interior/Hotspot'
import { CompanionMascot } from '@/components/mascots/CompanionMascot'
import { PlaceCard } from '@/components/interior/PlaceCard'
import { playSfx } from '@/lib/audio'
import { haptic } from '@/lib/haptics'
import { DayNightButton } from '@/components/ui/DayNightButton'
import { IconButton } from '@/components/ui/IconButton'
import { toast } from '@/components/ui/Toast'
import { interiorFile } from '@/theme/assets'
import { useThemeAsset } from '@/theme/useThemeAsset'
import { useIsNight } from '@/hooks/useIsNight'
import { usePreloadImages } from '@/hooks/usePreloadImages'
import { isDebugMode } from '@/hooks/useDebugMode'
import { emitMascotEvent } from '@/lib/mascotEvents'
import { useState } from 'react'
import { GlyphButton } from '@/components/ui/GlyphButton'
import { TeaSheet } from '@/places/Tea'
import { PlantSheet } from '@/places/Garden'
import { GardenTwoSheet } from '@/pigeon/GardenTwo'

/**
 * Intérieur d'un bâtiment : scène jour/nuit en fondu + hotspot du carnet.
 * Le cottage (pièce modulable) est délégué à CottageScreen.
 */
export function InteriorScreen() {
  const { buildingId } = useParams()
  const building = useBuilding(buildingId)
  const navigate = useNavigate()
  const asset = useThemeAsset()
  const isNight = useIsNight()
  const debug = isDebugMode()
  const key = building?.interiorKey ?? ''
  // On attend que jour ET nuit soient décodés : la première bascule est déjà fluide
  const ready = usePreloadImages(key ? [asset('interiors', interiorFile(key, isNight)), asset('interiors', interiorFile(key, !isNight))] : [])

  const registerVisit = useProgressStore((s) => s.registerVisit)
  const [params] = useSearchParams()
  const [extra, setExtra] = useState<'tea' | 'plant' | 'two' | null>(buildingId === 'greenhouse' && params.get('jardin') ? 'two' : null)

  // Déblocage V1 : visiter un bâtiment offre un objet pour la Maison
  useEffect(() => {
    if (!building) return
    const theme = useSettingsStore.getState().theme
    // les objets d'un autre thème sont débloqués en silence (ils apparaîtront avec leur thème)
    const fresh = registerVisit(building.id, isNight).filter((id) => {
      const def = getItem(id)
      return def && itemInTheme(def, theme)
    })
    if (fresh.length) {
      const list = fresh.map((id) => getItem(id)!.name)
      const names = list.length > 1 ? `${list.slice(0, -1).join(', ')} et ${list.at(-1)}` : list[0]
      const home = getBuildings(theme).find((b) => b.id === 'cottage')!.name
      window.setTimeout(() => {
        toast(`Débloqué : ${names} ✿ à retrouver ${toPlace(home)}`)
        playSfx('chime')
        haptic.success()
        emitMascotEvent('unlock')
      }, 700)
    }
  }, [building, isNight, registerVisit])

  if (!building) return <Navigate to="/" replace />
  if (building.id === 'cottage') return <CottageScreen building={building} ready={ready} />

  const goMap = () => navigate('/', { replace: true })
  const openNotebook = () => navigate(`/b/${building.id}/carnet`)

  return (
    <ScreenFrame
      topLeft={
        <>
          <IconButton icon="back" label="Retour à la carte" onClick={goMap} />
          <PlaceCard building={building} />
        </>
      }
      topRight={<DayNightButton />}
      fadeAfter={extra ? 0 : undefined}
      dock={
        <>
          {building.notebook && <IconButton icon="journal" label={building.notebook.title} showLabel onClick={openNotebook} />}
          {building.id === 'bakery' && <GlyphButton glyph="☕︎" label="Pause thé" onClick={() => setExtra('tea')} />}
          {building.id === 'greenhouse' && (
            <>
              <GlyphButton glyph="❦" label="Ma plante" onClick={() => setExtra('plant')} />
              <GlyphButton glyph="❁" label="Jardin à deux" onClick={() => setExtra('two')} />
            </>
          )}
        </>
      }
    >
      <div className={`h-full transition-opacity duration-300 ${ready ? 'opacity-100' : 'opacity-0'}`}>
        <SceneViewport kind="interior" focusX={building.interiorFocusX}>
          <DayNightScene interiorKey={building.interiorKey} isNight={isNight} alt={`Intérieur — ${building.name}`} />
          {building.notebook && (
            <Hotspot rect={building.notebook.hotspot} label={building.notebook.title} onOpen={openNotebook} debug={debug} />
          )}
        </SceneViewport>
      </div>
      <CompanionMascot mode="visit" place={building.id} />
      {extra === 'tea' && <TeaSheet onClose={() => setExtra(null)} />}
      {extra === 'plant' && <PlantSheet onClose={() => setExtra(null)} />}
      {extra === 'two' && <GardenTwoSheet onClose={() => setExtra(null)} />}
    </ScreenFrame>
  )
}
