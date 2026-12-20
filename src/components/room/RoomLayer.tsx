import { useEffect, useState } from 'react'
import { getItem } from '@/data/items'
import type { MascotEvent } from '@/data/dialogues'
import { onMascotEvent } from '@/lib/mascotEvents'
import { useRoomStore } from '@/store/useRoomStore'
import { RoomItem } from './RoomItem'

interface Props {
  editing: boolean
  selected: string | null
  isNight: boolean
  onSelect: (uid: string | null) => void
  onLongPress: (uid: string) => void
}

/** Calque de la pièce modulable, superposé à l'intérieur du cottage (mêmes % que l'image). */
export function RoomLayer({ editing, selected, isNight, onSelect, onLongPress }: Props) {
  const placed = useRoomStore((s) => s.placed)
  // une seule mascotte de la pièce (au hasard) réagit à une action : pas de chœur
  const [cue, setCue] = useState<{ uid: string; event: MascotEvent; n: number } | null>(null)
  useEffect(
    () =>
      onMascotEvent((event) => {
        const mascots = useRoomStore.getState().placed.filter((p) => getItem(p.itemId)?.kind === 'mascot')
        if (!mascots.length) return
        const uid = mascots[Math.floor(Math.random() * mascots.length)].uid
        window.setTimeout(() => setCue((c) => ({ uid, event, n: (c?.n ?? 0) + 1 })), 600)
      }),
    [],
  )
  return (
    <div data-room className="pointer-events-none absolute inset-0">
      {editing && (
        // Toucher le décor vide = désélectionner (le panoramique reste possible)
        <div className="pointer-events-auto absolute inset-0" onClick={() => onSelect(null)} />
      )}
      {placed.map((p) => (
        <RoomItem key={p.uid} item={p} editing={editing} selected={selected === p.uid} isNight={isNight} onSelect={onSelect} onLongPress={onLongPress} cue={cue?.uid === p.uid ? cue : undefined} />
      ))}
    </div>
  )
}
