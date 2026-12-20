import type { ButtonHTMLAttributes } from 'react'
import { ASSET_FILES } from '@/theme/assets'
import { useThemeAsset } from '@/theme/useThemeAsset'

type IconName = keyof typeof ASSET_FILES.ui

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: IconName
  /** Texte accessible (lu par TalkBack) — obligatoire */
  label: string
  /** Affiche le libellé sous l'icône (dock) */
  showLabel?: boolean
  size?: 'md' | 'lg'
}

/**
 * Bouton icône du thème. Pastille de 40 px, zone tactile ≥ 44×44 px,
 * pastille parchemin, retour visuel doux au toucher.
 */
export function IconButton({ icon, label, showLabel, size = 'md', className = '', ...rest }: Props) {
  const asset = useThemeAsset()
  const box = size === 'lg' ? 'size-12' : 'size-10'
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`group flex min-h-11 min-w-11 flex-col items-center justify-center gap-0.5 select-none disabled:opacity-50 ${className}`}
      {...rest}
    >
      <span
        className={`${box} grid place-items-center rounded-full bg-parchment/85 shadow-cozy ring-1 ring-ink/15 backdrop-blur-sm transition-transform duration-150 ease-out group-hover:scale-105 group-active:scale-90`}
      >
        <img src={asset('ui', ASSET_FILES.ui[icon])} alt="" draggable={false} className="size-[82%] object-contain" />
      </span>
      {showLabel && <span className="font-hand text-[0.8125rem] leading-none text-ink drop-shadow-[0_1px_0_rgba(255,250,240,.9)]">{label}</span>}
    </button>
  )
}
