import { useEffect, useState } from 'react'
import { NotebooksSheet } from '@/components/notebook/NotebooksSheet'
import { SettingsSheet } from '@/components/settings/SettingsSheet'
import { CompanionMascot } from '@/components/mascots/CompanionMascot'
import { useNavigate } from 'react-router'
import { BUILDINGS } from '@/data/buildings'
import { interiorFile } from '@/theme/assets'
import { useThemeAsset } from '@/theme/useThemeAsset'
import { DayNightButton } from '@/components/ui/DayNightButton'
import { WorldMap } from '@/components/map/WorldMap'
import { ScreenFrame } from '@/components/layout/ScreenFrame'
import { IconButton } from '@/components/ui/IconButton'
import { useIsNight } from '@/hooks/useIsNight'
import { isDebugMode } from '@/hooks/useDebugMode'
import { TodaySheet } from '@/rituals/TodaySheet'
import { WeatherLayer } from '@/rituals/WeatherLayer'
import { TodayButton, LetterBanner } from '@/rituals/TodayButton'
import { SkyChip } from '@/sky/SkyChip'
import { SkySheet } from '@/sky/SkySheet'
import { SkyTalk } from '@/sky/SkyTalk'
import { VisitorLayer } from '@/visitors/Visit'
import { GlyphButton } from '@/components/ui/GlyphButton'
import { openCalm } from '@/calm/store'
import { WrappedBanner } from '@/wrapped/Wrapped'

export function MapScreen() {
  const navigate = useNavigate()
  const isNight = useIsNight()
  const debug = isDebugMode()
  const [notebooks, setNotebooks] = useState(false)
  const [settings, setSettings] = useState(false)
  const [today, setToday] = useState(false)
  const [skyOpen, setSkyOpen] = useState(false)
  const [book, setBook] = useState(false)
  const asset = useThemeAsset()

  // Pendant que l'on regarde la carte, on précharge discrètement les intérieurs du moment
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 800))
    idle(() => BUILDINGS.forEach((b) => (new Image().src = asset('interiors', interiorFile(b.interiorKey, isNight)))))
  }, [asset, isNight])

  return (
    <ScreenFrame
      fadeAfter={notebooks || settings || today || skyOpen || book ? 0 : 6000}
      topLeft={
        <button type="button" onClick={() => setSettings(true)} aria-label="My Little Space : mon carnet de bord, réglages et sauvegarde" className="paper-card flex min-h-11 items-center gap-1.5 px-3 py-1 active:scale-95">
          <h1 className="font-serif text-lg font-semibold tracking-wide text-ink">My Little Space</h1>
          <span aria-hidden className="font-serif text-lg text-ink-soft">⋯</span>
        </button>
      }
      topRight={
        <>
          <SkyChip isNight={isNight} onClick={() => setSkyOpen(true)} />
          <DayNightButton />
        </>
      }
      dock={
        <>
          <IconButton icon="journal" label="Carnets" showLabel onClick={() => setNotebooks(true)} />
          <TodayButton onClick={() => setToday(true)} />
          <GlyphButton glyph="♡" label="Pas ok" onClick={openCalm} />
        </>
      }
    >
      <WorldMap isNight={isNight} debug={debug} onOpenBuilding={(b) => navigate(`/b/${b.id}`)} />
      <WeatherLayer isNight={isNight} />
      <LetterBanner />
      <WrappedBanner />
      <CompanionMascot mode="home" place="map" />
      {notebooks && <NotebooksSheet onClose={() => setNotebooks(false)} />}
      {settings && <SettingsSheet onClose={() => setSettings(false)} />}
      {today && <TodaySheet onClose={() => setToday(false)} />}
      {skyOpen && <SkySheet onClose={() => setSkyOpen(false)} />}
      <SkyTalk isNight={isNight} />
      <VisitorLayer book={book} setBook={setBook} />
    </ScreenFrame>
  )
}
