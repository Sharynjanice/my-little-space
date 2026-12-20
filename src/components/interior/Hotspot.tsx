import type { Rect } from '@/data/buildings'
import { ASSET_FILES } from '@/theme/assets'
import { useThemeAsset } from '@/theme/useThemeAsset'

interface Props {
  rect: Rect
  label: string
  onOpen: () => void
  debug?: boolean
}

/**
 * Zone cliquable transparente posée sur l'objet central d'un intérieur,
 * avec un repère discret : halo qui pulse doucement + petite bulle d'icône.
 * La zone tactile fait au moins 48 px même si l'objet est petit à l'écran.
 */
export function Hotspot({ rect, label, onOpen, debug }: Props) {
  const asset = useThemeAsset()
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Ouvrir : ${label}`}
      className={`hotspot group absolute z-10 min-h-12 min-w-12 rounded-[30%] outline-none focus-visible:ring-4 focus-visible:ring-accent/60 ${debug ? 'bg-rose-500/25 ring-2 ring-rose-600' : ''}`}
      style={{ left: `${rect.left}%`, top: `${rect.top}%`, width: `${rect.width}%`, height: `${rect.height}%` }}
    >
      <span aria-hidden className="hotspot-glow pointer-events-none absolute inset-[-8%] rounded-[40%]" />
      <span
        aria-hidden
        className="hotspot-bubble pointer-events-none absolute -top-3 left-1/2 grid size-8 -translate-x-1/2 -translate-y-full place-items-center rounded-full bg-paper/90 shadow-cozy ring-1 ring-ink/15 transition-transform duration-200 group-hover:scale-110 group-active:scale-90"
      >
        <img src={asset('ui', ASSET_FILES.ui.journal)} alt="" draggable={false} className="size-[80%] object-contain" />
      </span>
    </button>
  )
}
