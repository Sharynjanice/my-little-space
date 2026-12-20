import { useEffect, useRef, useState, type ReactNode } from 'react'
import { playSfx } from '@/lib/audio'

interface Props<T extends { id: string }> {
  entries: T[] | undefined
  renderPage: (entry: T) => ReactNode
  /** fiche à afficher (après création, ou choisie dans le sommaire) ; n change à chaque demande */
  focus?: { id: string; n: number } | null
  empty: ReactNode
}

/**
 * Pager des fiches : une fiche = une page pleine largeur, défilement vertical libre,
 * balayage gauche/droite entre les fiches (scroll-snap natif → fluide sur Android).
 */
export function EntryPager<T extends { id: string }>({ entries, renderPage, focus, empty }: Props<T>) {
  const ref = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const count = entries?.length ?? 0

  const firstScroll = useRef(true)
  useEffect(() => {
    if (!focus || !entries || !ref.current) return
    const i = entries.findIndex((e) => e.id === focus.id)
    if (i < 0) return
    // à l'ouverture (depuis le sommaire) : saut direct ; ensuite : glissement doux
    ref.current.scrollTo({ left: i * ref.current.clientWidth, behavior: firstScroll.current ? 'instant' : 'smooth' })
    firstScroll.current = false
    setIndex(i)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus, entries?.length])

  const onScroll = () => {
    const el = ref.current
    if (!el) return
    const i = Math.round(el.scrollLeft / el.clientWidth)
    if (i !== index) {
      setIndex(i)
      playSfx('page')
    }
  }
  const go = (d: number) => {
    const el = ref.current
    if (el) el.scrollTo({ left: (index + d) * el.clientWidth, behavior: 'smooth' })
  }

  if (!entries) return null
  if (!count) return <div className="grid h-full place-items-center px-8 text-center">{empty}</div>

  return (
    <div className="flex h-full flex-col">
      <div ref={ref} onScroll={onScroll} className="pager flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overflow-y-hidden">
        {entries.map((e) => (
          <section key={e.id} className="h-full w-full shrink-0 snap-center snap-always overflow-y-auto overscroll-contain px-4 pb-[calc(env(safe-area-inset-bottom)+5rem)] pt-3">
            <div className="mx-auto max-w-xl">{renderPage(e)}</div>
          </section>
        ))}
      </div>
      {count > 1 && (
        <nav className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center gap-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
          <button type="button" aria-label="Fiche précédente" disabled={index === 0} onClick={() => go(-1)} className="pointer-events-auto grid size-11 place-items-center rounded-full bg-paper/90 font-serif text-xl text-ink shadow-cozy disabled:opacity-30">‹</button>
          <span className="paper-card pointer-events-auto px-3 py-1 font-hand text-lg text-ink">{Math.min(index + 1, count)} / {count}</span>
          <button type="button" aria-label="Fiche suivante" disabled={index >= count - 1} onClick={() => go(1)} className="pointer-events-auto grid size-11 place-items-center rounded-full bg-paper/90 font-serif text-xl text-ink shadow-cozy disabled:opacity-30">›</button>
        </nav>
      )}
    </div>
  )
}
