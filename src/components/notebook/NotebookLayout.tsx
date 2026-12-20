import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { IconButton } from '@/components/ui/IconButton'
import { emitMascotEvent } from '@/lib/mascotEvents'
import { CompanionMascot } from '@/components/mascots/CompanionMascot'

interface Props {
  place: string
  title: string
  /** Action principale (« nouvelle fiche ») ; masquée si absente */
  onAdd?: () => void
  addLabel?: string
  children: ReactNode
  /** Sous-en-tête (onglets, compteur…) */
  sub?: ReactNode
}

/** Habillage commun des carnets : fond parchemin, en-tête cosy, fermer / ajouter. */
export function NotebookLayout({ place, title, onAdd, addLabel = 'Nouvelle fiche', children, sub }: Props) {
  const navigate = useNavigate()
  return (
    <div className="sheet-enter relative flex h-dvh flex-col bg-parchment">
      <header className="notebook-header relative z-10 px-2.5 pb-1.5 pt-[calc(env(safe-area-inset-top)+0.5rem)]">
        <div className="flex items-center justify-between gap-3">
          <div className="notebook-chrome">
            <IconButton icon="close" label="Fermer le carnet" onClick={() => navigate(-1)} />
          </div>
          <div className="min-w-0 flex-1 text-center leading-tight">
            <p className="font-hand text-base text-ink-soft">{place}</p>
            <h1 className="truncate font-serif text-xl font-semibold text-ink">{title}</h1>
          </div>
          <div className="notebook-chrome">{onAdd ? <IconButton icon="add" label={addLabel} onClick={() => { onAdd(); emitMascotEvent('newEntry') }} /> : <span className="block size-11" />}</div>
        </div>
        {sub && <div className="notebook-chrome">{sub}</div>}
      </header>
      <div className="relative min-h-0 flex-1">{children}</div>
      <CompanionMascot mode="react" />
    </div>
  )
}
