import { useMemo, useState } from 'react'
import { useBlobUrl } from '@/hooks/useBlobUrl'

export interface EntrySummary {
  title: string
  sub: string
  image?: Blob
}

/** Recherche sans accents ni majuscules : « creme » trouve « Crème ». */
export const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

interface Props<T extends { id: string }> {
  entries: T[]
  describe: (e: T) => EntrySummary
  /** tout le texte cherchable de la fiche */
  haystack: (e: T) => string
  onOpen: (id: string) => void
  placeholder: string
  untitled: string
}

function Row({ s, untitled, onClick }: { s: EntrySummary; untitled: string; onClick: () => void }) {
  const url = useBlobUrl(s.image)
  return (
    <li>
      <button type="button" onClick={onClick} className="flex min-h-16 w-full items-center gap-3 rounded-2xl bg-paper/80 p-2 text-left ring-1 ring-ink/10 active:scale-[0.98]">
        {url ? (
          <img src={url} alt="" className="size-14 shrink-0 rounded-xl object-cover" />
        ) : (
          <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-xl bg-parchment font-hand text-2xl text-ink-soft">
            {(s.title || '?').slice(0, 1).toUpperCase()}
          </span>
        )}
        <span className="min-w-0 flex-1 leading-tight">
          <span className={`block truncate font-serif text-lg ${s.title ? 'text-ink' : 'italic text-ink-soft'}`}>{s.title || untitled}</span>
          {s.sub && <span className="block truncate font-hand text-lg text-ink-soft">{s.sub}</span>}
        </span>
        <span aria-hidden className="pr-2 font-serif text-2xl text-ink-soft">›</span>
      </button>
    </li>
  )
}

/** Sommaire d'un carnet : recherche + liste des fiches. */
export function NotebookIndex<T extends { id: string }>({ entries, describe, haystack, onOpen, placeholder, untitled }: Props<T>) {
  const [q, setQ] = useState('')
  const results = useMemo(() => {
    const words = norm(q).split(/\s+/).filter(Boolean)
    if (!words.length) return entries
    return entries.filter((e) => {
      const h = norm(haystack(e))
      return words.every((w) => h.includes(w))
    })
  }, [entries, q, haystack])

  return (
    <div className="h-full overflow-y-auto px-4 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-2">
      <div className="mx-auto max-w-xl space-y-3">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={placeholder}
          aria-label="Rechercher"
          className="w-full rounded-full border border-ink/15 bg-paper px-5 py-3 font-serif text-[1.1875rem] text-ink outline-none placeholder:text-ink-soft/60 focus:border-accent focus:ring-2 focus:ring-accent/25"
        />
        <p className="px-2 font-hand text-lg text-ink-soft">
          {q ? `${results.length} résultat${results.length > 1 ? 's' : ''}` : `${entries.length} fiche${entries.length > 1 ? 's' : ''}`}
        </p>
        <ul className="space-y-2">
          {results.map((e) => (
            <Row key={e.id} s={describe(e)} untitled={untitled} onClick={() => onOpen(e.id)} />
          ))}
        </ul>
        {q && !results.length && <p className="pt-6 text-center font-hand text-2xl text-ink-soft">Rien trouvé… essaie un autre mot.</p>}
      </div>
    </div>
  )
}
