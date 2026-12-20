import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import type { BuildingDef } from '@/data/buildings'
import { getItem } from '@/data/items'
import { ScreenFrame } from '@/components/layout/ScreenFrame'
import { SceneViewport } from '@/components/map/SceneViewport'
import { DayNightScene } from '@/components/interior/DayNightScene'
import { RoomLayer } from '@/components/room/RoomLayer'
import { CompanionMascot } from '@/components/mascots/CompanionMascot'
import { PlaceCard } from '@/components/interior/PlaceCard'
import { playSfx } from '@/lib/audio'
import { haptic } from '@/lib/haptics'
import { InventorySheet, type InventoryTab } from '@/components/room/InventorySheet'
import { DayNightButton } from '@/components/ui/DayNightButton'
import { IconButton } from '@/components/ui/IconButton'
import { GlyphButton } from '@/components/ui/GlyphButton'
import { VisitorLayer } from '@/visitors/Visit'
import { toast } from '@/components/ui/Toast'
import { useRoomStore, SCALE_RANGE, ROTATION_RANGE } from '@/store/useRoomStore'
import { useIsNight } from '@/hooks/useIsNight'
import { isDebugMode } from '@/hooks/useDebugMode'
import { useBackHandler } from '@/platform/backButton'

/**
 * Maison principale : la seule pièce modulable.
 * Mode normal  : on profite de la pièce, on caresse les mascottes.
 * Mode déco    : coffre d'inventaire + glisser / pivoter / redimensionner / ranger.
 */
export function CottageScreen({ building, ready }: { building: BuildingDef; ready: boolean }) {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const isNight = useIsNight()
  const debug = isDebugMode()
  const [editing, setEditing] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const [sheet, setSheet] = useState<InventoryTab | null>(null)
  const [visitors, setVisitors] = useState(false)
  const placed = useRoomStore((s) => s.placed)
  const { nudgeScale, nudgeRotation, nudgeMove, remove } = useRoomStore()
  const [moving, setMoving] = useState(false)
  useEffect(() => setMoving(false), [selected])
  // au clavier : les flèches déplacent l'objet choisi
  useEffect(() => {
    if (!editing || !selected) return
    const DIR: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
    const onKey = (e: KeyboardEvent) => {
      const d = DIR[e.key]
      if (!d || (e.target as HTMLElement)?.closest('input,textarea')) return
      e.preventDefault()
      nudgeMove(selected, d[0], d[1])
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [editing, selected, nudgeMove])
  const sel = placed.find((p) => p.uid === selected)
  const hasMascotInRoom = placed.some((p) => getItem(p.itemId)?.kind === 'mascot')

  // Arrivée depuis le bouton Mascottes de la carte : #/b/cottage?panel=mascots
  useEffect(() => {
    if (params.get('panel') === 'mascots') {
      setEditing(true)
      setSheet('mascots')
      setParams({}, { replace: true })
    }
  }, [params, setParams])

  // astuce, une fois par session
  useEffect(() => {
    if (sessionStorage.getItem('mls:hint-room')) return
    const t = window.setTimeout(() => {
      toast('Astuce : touche une mascotte pour papoter, appui long sur un objet pour le déplacer ✿')
      try {
        sessionStorage.setItem('mls:hint-room', '1')
      } catch {
        /* stockage indisponible */
      }
    }, 900)
    return () => window.clearTimeout(t)
  }, [])

  const openSheet = (t: InventoryTab) => {
    setEditing(true)
    setSheet(t)
  }
  const finish = () => {
    setEditing(false)
    setSelected(null)
    setSheet(null)
  }
  const goMap = () => navigate('/', { replace: true })
  // retour Android : désélectionner, puis quitter le mode déco
  useBackHandler(editing && !selected, finish)
  useBackHandler(!!selected, () => setSelected(null))

  const dock = !editing ? (
    <>
      <IconButton icon="inventory" label="Décorer" showLabel onClick={() => openSheet('items')} />
      <GlyphButton glyph="❀" label="Visiteurs" onClick={() => setVisitors(true)} />
    </>
  ) : sel && moving ? (
    <>
      <GlyphButton glyph="←" label="Vers la gauche" onClick={() => nudgeMove(sel.uid, -1, 0)} />
      <GlyphButton glyph="↑" label="Vers le haut" onClick={() => nudgeMove(sel.uid, 0, -1)} />
      <GlyphButton glyph="↓" label="Vers le bas" onClick={() => nudgeMove(sel.uid, 0, 1)} />
      <GlyphButton glyph="→" label="Vers la droite" onClick={() => nudgeMove(sel.uid, 1, 0)} />
      <GlyphButton glyph="✓" label="Placé" onClick={() => setMoving(false)} />
    </>
  ) : sel ? (
    <>
      <GlyphButton glyph="✥" label="Déplacer" onClick={() => setMoving(true)} />
      <GlyphButton glyph="↺" label="Pivoter à gauche" onClick={() => nudgeRotation(sel.uid, -1)} disabled={sel.rotation <= ROTATION_RANGE.min} />
      <GlyphButton glyph="↻" label="Pivoter à droite" onClick={() => nudgeRotation(sel.uid, 1)} disabled={sel.rotation >= ROTATION_RANGE.max} />
      <GlyphButton glyph="−" label="Réduire" onClick={() => nudgeScale(sel.uid, -1)} disabled={sel.scale <= SCALE_RANGE.min} />
      <GlyphButton glyph="+" label="Agrandir" onClick={() => nudgeScale(sel.uid, 1)} disabled={sel.scale >= SCALE_RANGE.max} />
      <GlyphButton
        glyph="✕"
        label="Ranger"
        onClick={() => {
          remove(sel.uid)
          setSelected(null)
        }}
      />
      <GlyphButton glyph="✓" label="OK" onClick={finish} />
    </>
  ) : (
    <>
      <IconButton icon="inventory" label="Coffre" showLabel onClick={() => setSheet('items')} />
      <IconButton icon="mascots" label="Mascottes" showLabel onClick={() => setSheet('mascots')} />
      <GlyphButton glyph="✓" label="Terminer" onClick={finish} />
    </>
  )

  return (
    <ScreenFrame
      topLeft={
        <>
          <IconButton icon="back" label="Retour à la carte" onClick={goMap} />
          <PlaceCard
            building={building}
            subtitle={editing ? (sel ? `${getItem(sel.itemId)?.name} · glisse pour déplacer` : 'Mode décoration') : undefined}
          />
        </>
      }
      topRight={<DayNightButton />}
      dock={dock}
      fadeAfter={editing || sheet || visitors ? 0 : 4500}
    >
      <div className={`h-full transition-opacity duration-300 ${ready ? 'opacity-100' : 'opacity-0'}`}>
        <SceneViewport kind="interior" focusX={building.interiorFocusX}>
          <DayNightScene interiorKey={building.interiorKey} isNight={isNight} alt={`Intérieur — ${building.name}`} />
          <RoomLayer
            editing={editing}
            selected={selected}
            isNight={isNight}
            // toucher le sol vide en mode déco = terminer
            onSelect={(uid) => (uid ? setSelected(uid) : finish())}
            onLongPress={(uid) => {
              haptic.select()
              setEditing(true)
              setSelected(uid)
            }}
          />
        </SceneViewport>
      </div>
      {!hasMascotInRoom && !editing && <CompanionMascot mode="visit" place="cottage" />}
      {sheet && (
        <InventorySheet
          tab={sheet}
          onTab={setSheet}
          onClose={() => {
            setSheet(null)
            if (!selected) setEditing(false) // rien choisi : on revient au mode normal
          }}
          onArrange={() => setSheet(null)}
          onPick={(uid) => {
            playSfx('tick')
            haptic.tap()
            setSelected(uid)
            setSheet(null)
          }}
          debug={debug}
        />
      )}
      {!editing && <VisitorLayer book={visitors} setBook={setVisitors} />}
    </ScreenFrame>
  )
}
