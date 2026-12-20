import { useState } from 'react'
import { useNavigate } from 'react-router'
import type { BuildingDef } from '@/data/buildings'
import { useBuildings } from '@/hooks/useThemeLayout'
import { useThemeAsset } from '@/theme/useThemeAsset'
import { ASSET_FILES } from '@/theme/assets'
import { useBackHandler } from '@/platform/backButton'
import { playSfx } from '@/lib/audio'
import { haptic } from '@/lib/haptics'

interface Props {
  building: BuildingDef
  /** Remplace la description (ex. « Mode décoration ») */
  subtitle?: string
}

/**
 * Nom du lieu, en haut. Au toucher, il déplie les autres lieux : on passe de l'un à l'autre
 * sans repasser par la carte (la carte reste à un toucher, en bas de la liste).
 */
export function PlaceCard({ building, subtitle }: Props) {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const asset = useThemeAsset()
  const others = useBuildings().filter((b) => b.id !== building.id)
  useBackHandler(open, () => setOpen(false))

  const go = (path: string) => {
    setOpen(false)
    playSfx('tick')
    haptic.tap()
    navigate(path, { replace: true })
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="paper-card flex min-h-11 items-center gap-1.5 px-2.5 py-0.5 text-left leading-tight active:scale-[0.97]"
      >
        <span>
          <span className="block font-serif text-base font-semibold text-ink">{building.name}</span>
          <span className="block font-hand text-sm text-ink-soft">{subtitle ?? building.subtitle}</span>
          <span className="sr-only">, changer de lieu</span>
        </span>
        <span aria-hidden className={`text-xs text-ink-soft transition-transform ${open ? 'rotate-180' : ''}`}>
          ▾
        </span>
      </button>
      {open && (
        <>
          <button type="button" aria-label="Fermer" className="fixed inset-0 z-[-1] cursor-default" onClick={() => setOpen(false)} />
          <ul data-keep-chrome className="paper-card bubble-in absolute left-0 top-full mt-1.5 w-60 overflow-hidden p-1">
            {others.map((b) => (
              <li key={b.id}>
                <button
                  type="button"
                  onClick={() => go(`/b/${b.id}`)}
                  className="flex min-h-12 w-full items-center gap-2 rounded-xl px-1.5 text-left active:bg-ink/5"
                >
                  <img src={asset('buildings', b.file)} alt="" className="size-10 object-contain" />
                  <span className="leading-tight">
                    <span className="block font-serif text-[0.9375rem] text-ink">{b.name}</span>
                    <span className="block font-hand text-[0.8125rem] text-ink-soft">{b.subtitle}</span>
                  </span>
                </button>
              </li>
            ))}
            <li className="mt-1 border-t border-ink/10 pt-1">
              <button type="button" onClick={() => go('/')} className="flex min-h-11 w-full items-center gap-2 rounded-xl px-2.5 text-left font-serif text-[0.9375rem] text-ink-soft active:bg-ink/5">
                <img src={asset('ui', ASSET_FILES.ui.map)} alt="" className="size-7" /> Voir la carte
              </button>
            </li>
          </ul>
        </>
      )}
    </div>
  )
}
