import type { CSSProperties } from 'react'
import { useSettingsStore } from '@/store/useSettingsStore'
import { resolveTheme } from '@/theme/themes'
import { CANOPY, WATER } from './rules'
import { useFx } from './useMapFx'

const masked = (url: string): CSSProperties => ({ maskImage: `url(${url})`, WebkitMaskImage: `url(${url})` })

/**
 * Le paysage vivant, posé sur la carte sous les bâtiments : l'eau qui coule toujours,
 * la neige qui blanchit l'herbe et coiffe les arbres, ou le luisant de la pluie.
 */
export function MapGround({ src, ground }: { src: string; ground: 'snow' | 'wet' | null }) {
  const theme = resolveTheme(useSettingsStore((s) => s.theme))
  const fx = useFx(src, { kind: 'map', water: WATER[theme], canopy: CANOPY[theme] })
  return (
    <>
      {fx.water && (
        <div aria-hidden className={`water-fx ${ground === 'wet' ? 'is-rain' : ''} ${ground === 'snow' ? 'is-cold' : ''}`} data-theme-water={theme} style={masked(fx.water)}>
          <i />
          <i />
        </div>
      )}
      {ground === 'snow' && fx.snow && (
        <>
          <div aria-hidden className="snow-wash" />
          <img aria-hidden alt="" src={fx.snow} className="snow-fx" draggable={false} />
        </>
      )}
      {ground === 'wet' && (
        <>
          <div aria-hidden className="wet-wash" />
          {fx.caps && <div aria-hidden className="wet-sheen" style={masked(fx.caps)} />}
        </>
      )}
    </>
  )
}

/** Neige sur les toits, ou toits qui brillent sous la pluie, pour un bâtiment détouré. */
export function SpriteGround({ src, ground }: { src: string; ground: 'snow' | 'wet' | null }) {
  const fx = useFx(src, { kind: 'sprite' }, ground !== null)
  if (!ground || !fx.caps) return null
  return ground === 'snow' ? (
    <img aria-hidden alt="" src={fx.caps} className="snow-cap pointer-events-none absolute inset-0 h-full w-full object-contain" draggable={false} />
  ) : (
    <div aria-hidden className="wet-sheen is-sprite" style={masked(fx.caps)} />
  )
}
