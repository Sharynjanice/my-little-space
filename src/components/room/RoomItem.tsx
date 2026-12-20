import { useEffect, useRef, useState } from 'react'
import { getItem, isCreationFrame, itemCategory, itemInTheme } from '@/data/items'
import { getVisitor } from '@/visitors/data'
import { CreationFrame } from './CreationFrame'
import { LivingItem } from './LivingItem'
import type { MascotEvent } from '@/data/dialogues'
import { useThemeLayout } from '@/hooks/useThemeLayout'
import { useSettingsStore } from '@/store/useSettingsStore'
import type { PlacedItem } from '@/store/useRoomStore'
import { useRoomStore } from '@/store/useRoomStore'
import { useThemeAsset } from '@/theme/useThemeAsset'
import { Mascot } from '@/components/mascots/Mascot'
import { SpeechBubble } from '@/components/mascots/SpeechBubble'
import { useMascotChat } from '@/hooks/useMascotChat'
import type { MascotId } from '@/store/useProfileStore'

interface Props {
  item: PlacedItem
  editing: boolean
  selected: boolean
  isNight: boolean
  onSelect: (uid: string) => void
  /** appui long hors mode déco → passer en mode déco avec cet objet sélectionné */
  onLongPress: (uid: string) => void
  /** Réaction demandée à cette mascotte (action de l'utilisateur) */
  cue?: { event: MascotEvent; n: number }
}

/**
 * Objet ou mascotte posé dans la pièce, ancré par son pied (x / y en %).
 * Mode décoration : glisser pour déplacer (position enregistrée au relâchement).
 * Hors mode décoration : toucher une mascotte la fait rebondir.
 */
export function RoomItem({ item, editing, selected, isNight, onSelect, onLongPress, cue }: Props) {
  const def = getItem(item.itemId)
  const asset = useThemeAsset()
  const theme = useSettingsStore((s) => s.theme)
  const { itemScale } = useThemeLayout()
  const update = useRoomStore((s) => s.update)
  const [draft, setDraft] = useState<{ x: number; y: number } | null>(null)
  const [taps, setTaps] = useState(0)
  /** un visiteur installé dit un mot quand on le touche */
  const [vline, setVline] = useState('')
  const chat = useMascotChat((def?.file ?? 'cat') as MascotId, isNight, 'cottage')
  const sayRef = useRef(chat.say)
  sayRef.current = chat.say
  useEffect(() => {
    if (cue) sayRef.current(true, cue.event)
  }, [cue])
  const press = useRef<{ timer: number; x: number; y: number; fired: boolean } | null>(null)
  const drag = useRef<{ sx: number; sy: number; ox: number; oy: number; w: number; h: number; moved: boolean } | null>(null)
  if (!def || !itemInTheme(def, theme)) return null

  const x = draft?.x ?? item.x
  const y = draft?.y ?? item.y
  const isMascot = def.kind === 'mascot'

  const cancelPress = () => {
    if (press.current) window.clearTimeout(press.current.timer)
  }
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!editing) {
      // appui long (0,45 s sans bouger) = déplacer cet objet
      cancelPress()
      const p = { x: e.clientX, y: e.clientY, fired: false, timer: 0 }
      p.timer = window.setTimeout(() => {
        p.fired = true
        onLongPress(item.uid)
      }, 450)
      press.current = p
      return
    }
    e.stopPropagation()
    onSelect(item.uid)
    const scene = e.currentTarget.closest('[data-room]')!.getBoundingClientRect()
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { sx: e.clientX, sy: e.clientY, ox: item.x, oy: item.y, w: scene.width, h: scene.height, moved: false }
  }
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const pr = press.current
    if (pr && !pr.fired && Math.hypot(e.clientX - pr.x, e.clientY - pr.y) > 8) cancelPress() // c'est un défilement
    const d = drag.current
    if (!d) return
    const dx = ((e.clientX - d.sx) / d.w) * 100
    const dy = ((e.clientY - d.sy) / d.h) * 100
    if (Math.abs(dx) + Math.abs(dy) > 0.4) d.moved = true
    setDraft({ x: Math.min(98, Math.max(2, d.ox + dx)), y: Math.min(99, Math.max(15, d.oy + dy)) })
  }
  const onPointerUp = () => {
    cancelPress()
    const d = drag.current
    drag.current = null
    if (d?.moved && draft) update(item.uid, draft)
    setDraft(null)
  }
  const onClick = () => {
    if (press.current?.fired) return // l'appui long a déjà ouvert le mode déco
    if (!editing && isMascot) {
      setTaps((t) => t + 1)
      chat.say()
    }
    if (!editing && def.kind === 'visitor') {
      const v = getVisitor(def.id.slice(8))
      if (v) setVline(v.lines[Math.floor(Math.random() * v.lines.length)])
    }
  }

  const z = def.layer === 'wall' ? 1 : 10 + Math.round(y * 10) + (selected ? 2000 : 0)
  const pad = 100 - def.foot

  return (
    <div
      className="pointer-events-none absolute aspect-square"
      style={{
        left: `${x}%`,
        top: `${y}%`,
        width: `${def.width * item.scale * itemScale}%`,
        transform: `translate(-50%, -${def.foot}%) rotate(${item.rotation}deg)`,
        transformOrigin: `50% ${def.foot}%`,
        zIndex: z,
      }}
    >
      {isCreationFrame(item.itemId) ? (
        <CreationFrame creationId={item.itemId.slice(9)} />
      ) : def.kind === 'living' ? (
        <LivingItem kind={def.file} night={isNight} />
      ) : def.kind === 'mascot' ? (
        <Mascot mascot={def.file} sleeping={isNight} foot={def.foot} tapCount={taps} />
      ) : (
        <img src={asset(itemCategory(def), def.file)} alt="" draggable={false} className="h-full w-full select-none object-contain" />
      )}
      {vline && !selected && (
        <div className="absolute left-1/2 top-[14%] w-0">
          <SpeechBubble text={vline} onDone={() => setVline('')} align={x < 30 ? 'left' : x > 70 ? 'right' : 'center'} />
        </div>
      )}
      {isMascot && chat.line && !selected && (
        <div className="absolute left-1/2 top-[14%] w-0">
          <SpeechBubble text={chat.line} onDone={chat.hush} align={x < 30 ? 'left' : x > 70 ? 'right' : 'center'} />
        </div>
      )}
      {/* Zone tactile resserrée sur l'objet (les PNG ont des marges transparentes) */}
      <div
        role="button"
        aria-label={editing ? `Choisir : ${def.name}` : isMascot ? `Caresser : ${def.name}` : def.kind === 'visitor' ? `Parler avec ${def.name}` : `${def.name} (appui long ou bouton Décorer pour le déplacer)`}
        aria-pressed={editing ? selected : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={cancelPress}
        onContextMenu={(e) => e.preventDefault()}
        onClick={onClick}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' && e.key !== ' ') return
          e.preventDefault()
          if (editing) onSelect(item.uid)
          else onClick()
        }}
        className={`absolute rounded-[28%] pointer-events-auto [-webkit-touch-callout:none] ${editing ? 'cursor-grab touch-none active:cursor-grabbing' : ''} ${
          selected ? 'outline-2 outline-offset-2 outline-dashed outline-accent bg-paper/10' : editing ? 'outline-1 outline-dashed outline-paper/70' : ''
        }`}
        style={{ left: '16%', right: '16%', top: '14%', bottom: `${Math.max(pad - 4, 2)}%` }}
      />
    </div>
  )
}
