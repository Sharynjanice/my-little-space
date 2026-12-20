import { useState } from 'react'
import type { BuildingDef } from '@/data/buildings'
import { useThemeAsset } from '@/theme/useThemeAsset'
import { SpriteGround } from '@/sky/mapfx/MapFx'

interface Props {
  building: BuildingDef
  onOpen: (b: BuildingDef) => void
  debug?: boolean
  showLabel?: boolean
  /** neige ou pluie sur le toit */
  ground?: 'snow' | 'wet' | null
}

/**
 * Bâtiment posé sur la carte. L'image est décorative (pointer-events: none) ;
 * seule la hitbox interne est cliquable, pour ignorer les marges transparentes du PNG.
 */
export function BuildingHotspot({ building, onOpen, debug, showLabel = true, ground = null }: Props) {
  const asset = useThemeAsset()
  const [opening, setOpening] = useState(false)
  const { x, y, width } = building.map
  const hb = building.hitbox

  const open = () => {
    if (opening) return
    setOpening(true)
    // laisse le petit « pop » se jouer avant de changer d'écran
    window.setTimeout(() => onOpen(building), 180)
  }

  return (
    <div
      className={`building pointer-events-none absolute aspect-square ${opening ? 'is-opening' : ''}`}
      style={{ left: `${x}%`, top: `${y}%`, width: `${width}%`, transform: 'translate(-50%, -50%)', zIndex: Math.round(y) }}
    >
      <img
        src={asset('buildings', building.file)}
        alt=""
        draggable={false}
        className="building-img h-full w-full select-none object-contain"
      />
      <SpriteGround src={asset('buildings', building.file)} ground={ground} />
      <button
        type="button"
        onClick={open}
        aria-label={`${building.name} — ${building.subtitle}`}
        className={`building-hit pointer-events-auto absolute rounded-[40%] outline-none focus-visible:ring-4 focus-visible:ring-accent/60 ${debug ? 'bg-rose-500/25 ring-2 ring-rose-600' : ''}`}
        style={{ left: `${hb.left}%`, top: `${hb.top}%`, width: `${hb.width}%`, height: `${hb.height}%` }}
      />
      {showLabel && (
        <span className="building-label paper-card absolute bottom-[4%] left-1/2 -translate-x-1/2 whitespace-nowrap px-2.5 py-0.5 font-hand text-[clamp(12px,2vh,16px)] leading-tight text-ink">
          {building.name}
        </span>
      )}
    </div>
  )
}
