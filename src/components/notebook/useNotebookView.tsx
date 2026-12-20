import { useState } from 'react'
import { useBackHandler } from '@/platform/backButton'

export type NotebookView = 'pages' | 'index'

/** État commun d'un carnet : vue Fiches / Sommaire + fiche à afficher. */
export function useNotebookView() {
  const [view, setView] = useState<NotebookView>('pages')
  const [focus, setFocus] = useState<{ id: string; n: number } | null>(null)
  const show = (id: string) => {
    setFocus({ id, n: Date.now() })
    setView('pages')
  }
  useBackHandler(view === 'index', () => setView('pages')) // retour Android : sommaire → fiches
  return { view, setView, focus, show }
}

export function ViewTabs({ view, onChange }: { view: NotebookView; onChange: (v: NotebookView) => void }) {
  return (
    <div role="tablist" className="mx-auto mt-2 flex w-fit gap-1 rounded-full bg-paper/70 p-1">
      {(
        [
          ['pages', 'Fiches'],
          ['index', 'Sommaire'],
        ] as const
      ).map(([v, label]) => (
        <button key={v} type="button" role="tab" aria-selected={view === v} onClick={() => onChange(v)} className={`min-h-10 rounded-full px-4 font-serif text-base transition-colors ${view === v ? 'bg-paper text-ink shadow-cozy' : 'text-ink-soft'}`}>
          {label}
        </button>
      ))}
    </div>
  )
}
