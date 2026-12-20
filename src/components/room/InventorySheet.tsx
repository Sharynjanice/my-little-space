import { itemCategory, itemsForTheme, unlockHint, type ItemDef } from '@/data/items'
import { useModal } from '@/a11y/useModal'
import { useWritingCounts } from '@/lib/writing'
import { LivingDrawing } from './LivingItem'
import { useSettingsStore } from '@/store/useSettingsStore'
import { useProgressStore } from '@/store/useProgressStore'
import { useRoomStore } from '@/store/useRoomStore'
import { mascotFile } from '@/theme/assets'
import { useThemeAsset } from '@/theme/useThemeAsset'
import { IconButton } from '@/components/ui/IconButton'
import { useBackHandler } from '@/platform/backButton'
import { emitMascotEvent } from '@/lib/mascotEvents'

export type InventoryTab = 'items' | 'mascots'

interface Props {
  tab: InventoryTab
  onTab: (t: InventoryTab) => void
  onClose: () => void
  /** garder le mode déco pour déplacer les objets déjà posés (sans glisser) */
  onArrange?: () => void
  /** Objet posé ou déjà présent → on le sélectionne dans la pièce */
  onPick: (uid: string) => void
  debug?: boolean
}

/** Coffre d'inventaire : feuille du bas, deux onglets, objets débloqués / verrouillés. */
export function InventorySheet({ tab, onTab, onClose, onPick, onArrange, debug }: Props) {
  const asset = useThemeAsset()
  const unlocked = useProgressStore((s) => s.unlocked)
  const counts = useWritingCounts()
  const unlockAll = useProgressStore((s) => s.unlockAll)
  const placed = useRoomStore((s) => s.placed)
  const add = useRoomStore((s) => s.add)
  const remove = useRoomStore((s) => s.remove)

  useBackHandler(true, onClose)
  const theme = useSettingsStore((s) => s.theme)
  // les visiteurs vivent avec les mascottes ; on ne montre que ceux qu'on a déjà accueillis (pas de spoiler)
  const list = itemsForTheme(theme).filter((i) =>
    tab === 'mascots' ? i.kind === 'mascot' || (i.kind === 'visitor' && unlocked.includes(i.id)) : i.kind !== 'mascot' && i.kind !== 'visitor',
  )
  const modal = useModal('Coffre de la Maison')
  const thumb = (i: ItemDef) => (i.kind === 'mascot' ? asset('mascots', mascotFile(i.file, false)) : i.kind === 'living' ? '' : asset(itemCategory(i), i.file))

  return (
    <div {...modal} className="fixed inset-0 z-[500] flex flex-col justify-end outline-none">
      <button type="button" aria-hidden tabIndex={-1} className="absolute inset-0 bg-ink/25" onClick={onClose} />
      <section className="sheet-enter relative max-h-[62dvh] overflow-y-auto rounded-t-3xl bg-paper px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-3 shadow-cozy">
        <div className="mx-auto mb-2 h-1.5 w-12 rounded-full bg-ink/15" />
        <header className="mb-3 flex items-center justify-between gap-3">
          <div role="tablist" className="flex gap-1 rounded-full bg-parchment p-1">
            {(['items', 'mascots'] as const).map((t) => (
              <button
                key={t}
                role="tab"
                type="button"
                aria-selected={tab === t}
                onClick={() => onTab(t)}
                className={`min-h-11 rounded-full px-4 font-serif text-lg transition-colors ${tab === t ? 'bg-paper text-ink shadow-cozy' : 'text-ink-soft'}`}
              >
                {t === 'items' ? 'Meubles & déco' : 'Habitants'}
              </button>
            ))}
          </div>
          <IconButton icon="close" label="Fermer" onClick={onClose} />
        </header>
        {onArrange && placed.length > 0 && (
          <button type="button" onClick={onArrange} className="mb-3 min-h-11 w-full rounded-full font-serif text-lg text-ink ring-1 ring-ink/15 active:scale-95">
            ✥ Arranger les objets de la pièce
          </button>
        )}

        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {list.map((i) => {
            const isUnlocked = unlocked.includes(i.id)
            const here = placed.find((p) => p.itemId === i.id)
            return (
              <li key={i.id}>
                <button
                  type="button"
                  disabled={!isUnlocked}
                  onClick={() => {
                    if (!here) emitMascotEvent('itemPlaced')
                    onPick(here ? here.uid : add(i.id).uid)
                  }}
                  className="relative flex w-full flex-col items-center rounded-2xl bg-parchment/70 p-2 ring-1 ring-ink/10 transition-transform active:scale-95 disabled:active:scale-100"
                >
                  {i.kind === 'living' ? (
                    <span className={`block aspect-square w-full p-1 ${isUnlocked ? '' : 'opacity-40 brightness-0 contrast-0'}`}>
                      <LivingDrawing kind={i.file} counts={counts} />
                    </span>
                  ) : (
                    <img src={thumb(i)} alt="" draggable={false} className={`aspect-square w-full object-contain ${isUnlocked ? '' : 'opacity-40 brightness-0 contrast-0'}`} />
                  )}
                  <span className="font-serif text-base leading-tight text-ink">{isUnlocked ? i.name : '???'}</span>
                  <span className="min-h-[2.4em] font-hand text-[0.9375rem] leading-tight text-ink-soft">
                    {!isUnlocked ? unlockHint(i, theme) : here ? 'Dans la pièce' : 'Toucher pour poser'}
                  </span>
                  {here && <span className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full bg-leaf text-sm text-paper">✓</span>}
                </button>
                {here && (
                  <button type="button" onClick={() => remove(here.uid)} className="mt-1 min-h-11 w-full font-hand text-lg text-accent">
                    {i.kind === 'mascot' ? 'Renvoyer' : 'Ranger'}
                  </button>
                )}
              </li>
            )
          })}
        </ul>
        {debug && (
          <button type="button" onClick={unlockAll} className="mt-4 min-h-11 w-full rounded-xl border border-dashed border-ink/30 font-mono text-sm text-ink-soft">
            [debug] tout débloquer
          </button>
        )}
      </section>
    </div>
  )
}
