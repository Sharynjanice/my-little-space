import { useState } from 'react'
import { useModal } from '@/a11y/useModal'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, stamp, type BoardCard } from '@/db/db'
import { useAutosave } from '@/hooks/useAutosave'
import { useBlobUrl } from '@/hooks/useBlobUrl'
import { saveImage } from '@/lib/image'
import { usePhotoPicker } from '@/components/notebook/fields'
import { IconButton } from '@/components/ui/IconButton'
import { useBackHandler } from '@/platform/backButton'

const tilt = () => Math.round(Math.random() * 6 - 3)

function NoteCard({ card }: { card: BoardCard }) {
  const [c, patch] = useAutosave(card, db.board)
  return (
    <textarea
      value={c.text}
      onChange={(e) => patch({ text: e.target.value })}
      placeholder="Une idée, une couleur, un mot…"
      rows={4}
      className="w-full resize-none bg-transparent font-hand text-[1.375rem] leading-snug text-ink outline-none placeholder:text-ink-soft/60 select-text"
    />
  )
}

function ImageCard({ card, onOpen }: { card: BoardCard; onOpen: () => void }) {
  const url = useBlobUrl(card.image)
  return (
    <button type="button" onClick={onOpen} className="block w-full" aria-label="Agrandir">
      {url && <img src={url} alt="" className="w-full rounded-sm" />}
    </button>
  )
}

function Lightbox({ cards, start, onClose, onRetouch }: { cards: BoardCard[]; start: number; onClose: () => void; onRetouch: (c: BoardCard) => void }) {
  useBackHandler(true, onClose)
  const modal = useModal('Moodboard en grand')
  return (
    <div {...modal} className="fixed inset-0 z-[600] flex flex-col bg-ink/85 outline-none">
      <div className="flex justify-end p-3 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
        <IconButton icon="close" label="Fermer" onClick={onClose} />
      </div>
      <div
        ref={(el) => {
          if (el && !el.dataset.init) {
            el.dataset.init = '1'
            el.scrollLeft = start * el.clientWidth
          }
        }}
        className="pager flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto"
      >
        {cards.map((c) => (
          <LightboxSlide key={c.id} card={c} onRetouch={onRetouch} />
        ))}
      </div>
    </div>
  )
}

function LightboxSlide({ card, onRetouch }: { card: BoardCard; onRetouch: (c: BoardCard) => void }) {
  const url = useBlobUrl(card.image)
  return (
    <figure className="flex h-full w-full shrink-0 snap-center flex-col items-center justify-center gap-4 px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)]">
      {url && <img src={url} alt="" className="max-h-[75dvh] max-w-full rounded-lg object-contain shadow-cozy" />}
      {card.type === 'sketch' && card.image && (
        <button type="button" onClick={() => onRetouch(card)} className="min-h-11 rounded-full bg-accent px-5 font-hand text-xl text-paper">
          retoucher dans l’atelier
        </button>
      )}
      {card.image && (
        <button type="button" onClick={() => saveImage(card.image!, `moodboard-${card.id.slice(0, 6)}.${card.image!.type.split('/')[1] ?? 'png'}`)} className="min-h-11 rounded-full bg-paper px-5 font-hand text-xl text-ink">
          enregistrer l’image
        </button>
      )}
    </figure>
  )
}

/** Tableau d'inspirations : photos, notes rapides et croquis épinglés (cartes inclinées). */
export function Moodboard({ onRetouch }: { onRetouch: (c: BoardCard) => void }) {
  const cards = useLiveQuery(() => db.board.orderBy('createdAt').reverse().toArray(), [])
  const [open, setOpen] = useState<number | null>(null)
  const picker = usePhotoPicker(async (blobs) => {
    await db.board.bulkAdd(blobs.map((image) => ({ ...stamp(), type: 'photo' as const, image, text: '', tilt: tilt() })))
  }, true)
  const addNote = () => db.board.add({ ...stamp(), type: 'note', text: '', tilt: tilt() })
  const images = (cards ?? []).filter((c) => c.image)

  return (
    <div className="h-full overflow-y-auto px-3 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-2">
      {picker.input}
      <div className="mx-auto max-w-xl">
        <div className="mb-4 flex gap-2">
          <button type="button" onClick={picker.open} disabled={picker.busy} className="min-h-12 flex-1 rounded-full bg-paper font-hand text-xl text-ink shadow-cozy ring-1 ring-ink/10 active:scale-95">
            {picker.busy ? 'un instant…' : '+ photo'}
          </button>
          <button type="button" onClick={addNote} className="min-h-12 flex-1 rounded-full bg-paper font-hand text-xl text-ink shadow-cozy ring-1 ring-ink/10 active:scale-95">
            + note
          </button>
        </div>
        {cards && !cards.length && <p className="pt-10 text-center font-hand text-2xl text-ink-soft">Épingle ici tes photos, idées et croquis.</p>}
        <div className="columns-2 gap-4">
          {cards?.map((c) => (
            <div key={c.id} className="mb-5 break-inside-avoid pt-2">
              <div className={`board-card relative p-2 ${c.type === 'note' ? 'is-note' : ''}`} style={{ rotate: `${c.tilt}deg` }}>
                <span aria-hidden className="board-pin" />
                {c.type === 'note' ? <NoteCard card={c} /> : <ImageCard card={c} onOpen={() => setOpen(images.findIndex((i) => i.id === c.id))} />}
                <button type="button" aria-label="Retirer du moodboard" onClick={() => db.board.delete(c.id)} className="absolute -bottom-3 -right-2 grid size-11 place-items-center rounded-full bg-paper font-serif text-lg text-ink-soft shadow-cozy">×</button>
              </div>
            </div>
          ))}
        </div>
      </div>
      {open !== null && open >= 0 && <Lightbox cards={images} start={open} onClose={() => setOpen(null)} onRetouch={onRetouch} />}
    </div>
  )
}
