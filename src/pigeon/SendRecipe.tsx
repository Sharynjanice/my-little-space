import { useState } from 'react'
import type { Recipe } from '@/db/db'
import { Sheet } from '@/atelier/ui'
import { playSfx } from '@/lib/audio'
import { haptic } from '@/lib/haptics'
import { gardenWith, makePli, sendPli, tinyPhoto, type Sent } from './post'
import { SentNote, ToField } from './Courrier'

/** Envoyer une recette du carnet à quelqu'un : elle arrivera directement dans son carnet. */
export function SendRecipeSheet({ recipe, onClose }: { recipe: Recipe; onClose: () => void }) {
  const [to, setTo] = useState('')
  const [note, setNote] = useState('')
  const [withPhoto, setWithPhoto] = useState(!!recipe.photo)
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState<Sent | null>(null)
  const clean = (l: string[]) => l.map((x) => x.trim()).filter(Boolean).slice(0, 60)
  const send = async () => {
    setBusy(true)
    try {
      const photo = withPhoto ? await tinyPhoto(recipe.photo).catch(() => undefined) : undefined
      const pli = makePli(
        { kind: 'recipe', title: recipe.title.trim(), prepTime: recipe.prepTime.trim(), ingredients: clean(recipe.ingredients), steps: clean(recipe.steps), photo, note: note.trim() || undefined },
        to,
        gardenWith(to),
      )
      setSent(await sendPli(pli))
      playSfx('chime')
      haptic.success()
    } catch {
      /* partage annulé */
    } finally {
      setBusy(false)
    }
  }
  return (
    <Sheet title="Envoyer la recette" onClose={onClose}>
      {sent ? (
        <SentNote kind="recipe" sent={sent} to={to} onDone={onClose} />
      ) : (
        <div className="space-y-3 pb-2">
          <p className="font-serif text-lg text-ink">{recipe.title || 'Recette sans nom'}</p>
          <ToField value={to} onChange={setTo} />
          <input value={note} onChange={(e) => setNote(e.target.value.slice(0, 200))} placeholder="Un petit mot (facultatif)" className="w-full rounded-xl border border-ink/15 bg-paper/80 px-3 py-2.5 font-serif text-[1.1875rem] text-ink outline-none select-text focus:border-accent" />
          {recipe.photo && (
            <label className="flex min-h-11 items-center gap-2 font-hand text-lg text-ink">
              <input type="checkbox" checked={withPhoto} onChange={(e) => setWithPhoto(e.target.checked)} className="size-5 accent-[var(--mls-accent)]" />
              joindre une petite photo du plat
            </label>
          )}
          <button type="button" disabled={busy} onClick={send} className="min-h-12 w-full rounded-full bg-accent font-serif text-lg text-paper shadow-cozy active:scale-95 disabled:opacity-50">
            Confier à Plume
          </button>
        </div>
      )}
    </Sheet>
  )
}
