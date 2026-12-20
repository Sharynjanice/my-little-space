import { useState } from 'react'
import { produceMonth, SEASON_NAMES } from './astro'
import { MONTH_NAMES, PRODUCE, RECIPE_IDEAS } from './produce'
import { useSky } from './useSky'

/** Carnet de recettes : ce qui est de saison ce mois-ci, et une idée pour donner envie. */
export function SeasonBanner({ onIdea }: { onIdea: (title: string) => void }) {
  const { season, city } = useSky()
  const month = produceMonth(new Date(), city?.lat ?? 45)
  const p = PRODUCE[month]
  const ideas = RECIPE_IDEAS[season]
  const [i, setI] = useState(() => new Date().getDate() % ideas.length)
  const [open, setOpen] = useState(false)
  const idea = ideas[i % ideas.length]
  return (
    <div className="mb-3 rounded-2xl bg-leaf/10 px-3 py-2 ring-1 ring-leaf/25">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex min-h-11 w-full items-center justify-between gap-2 text-left">
        <span className="min-w-0 leading-tight">
          <span className="block font-hand text-lg text-accent">
            {SEASON_NAMES[season]} · de saison en {MONTH_NAMES[month]}
          </span>
          <span className="block truncate font-serif text-[1rem] text-ink">{[...p.legumes.slice(0, 3), ...p.fruits.slice(0, 2)].join(', ')}…</span>
        </span>
        <span aria-hidden className="shrink-0 font-serif text-xl text-ink-soft">
          {open ? '−' : '+'}
        </span>
      </button>
      {open && (
        <div className="space-y-2 pb-1 pt-1">
          <p className="font-serif text-[1rem] leading-snug text-ink">
            <b className="font-semibold">Fruits</b> : {p.fruits.join(', ')}
          </p>
          <p className="font-serif text-[1rem] leading-snug text-ink">
            <b className="font-semibold">Légumes</b> : {p.legumes.join(', ')}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-hand text-lg text-ink-soft">Une idée :</span>
            <span className="font-serif text-[1rem] text-ink">{idea}</span>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => onIdea(idea)} className="min-h-11 rounded-full bg-accent px-4 font-serif text-[1rem] text-paper shadow-cozy active:scale-95">
              L’écrire
            </button>
            <button type="button" onClick={() => setI((x) => x + 1)} className="min-h-11 rounded-full px-4 font-serif text-[1rem] text-ink ring-1 ring-ink/15 active:scale-95">
              Une autre
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
