import { useLiveQuery } from 'dexie-react-hooks'
import { useModal } from '@/a11y/useModal'
import { useNavigate } from 'react-router'
import { useBuildings } from '@/hooks/useThemeLayout'
import { db } from '@/db/db'
import { useThemeAsset } from '@/theme/useThemeAsset'
import { IconButton } from '@/components/ui/IconButton'
import { useBackHandler } from '@/platform/backButton'

/** Raccourci depuis la carte : les 4 carnets et leur nombre de fiches. */
export function NotebooksSheet({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate()
  const asset = useThemeAsset()
  const buildings = useBuildings()
  useBackHandler(true, onClose)
  const counts = useLiveQuery(async () => ({
    bakery: await db.recipes.count(),
    bookshop: await db.readings.count(),
    greenhouse: await db.memories.count(),
    atelier: await db.creations.count(),
  }))
  const modal = useModal('Mes carnets')
  const unit: Record<string, string> = { bakery: 'recette', bookshop: 'livre', greenhouse: 'souvenir', atelier: 'création' }

  return (
    <div {...modal} className="fixed inset-0 z-[500] flex flex-col justify-end outline-none">
      <button type="button" aria-hidden tabIndex={-1} className="absolute inset-0 bg-ink/25" onClick={onClose} />
      <section className="sheet-enter relative rounded-t-3xl bg-paper px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-3 shadow-cozy">
        <div className="mx-auto mb-2 h-1.5 w-12 rounded-full bg-ink/15" />
        <header className="mb-2 flex items-center justify-between">
          <h2 className="font-serif text-2xl font-semibold text-ink">Mes carnets</h2>
          <IconButton icon="close" label="Fermer" onClick={onClose} />
        </header>
        <ul className="space-y-2">
          {buildings.filter((b) => b.notebook).map((b) => {
            const n = counts?.[b.id as keyof typeof counts] ?? 0
            return (
              <li key={b.id}>
                <button type="button" onClick={() => navigate(`/b/${b.id}/carnet`)} className="flex min-h-16 w-full items-center gap-3 rounded-2xl bg-parchment/70 p-2 text-left ring-1 ring-ink/10 active:scale-[0.98]">
                  <img src={asset('buildings', b.file)} alt="" className="size-14 object-contain" />
                  <span className="flex-1 leading-tight">
                    <span className="block font-serif text-lg text-ink">{b.notebook!.title}</span>
                    <span className="font-hand text-lg text-ink-soft">
                      {b.name} · {n} {unit[b.id]}{n > 1 ? 's' : ''}
                    </span>
                  </span>
                  <span className="pr-2 font-serif text-2xl text-ink-soft">›</span>
                </button>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
