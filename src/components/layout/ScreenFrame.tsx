import type { ReactNode } from 'react'
import { useIdleChrome } from '@/hooks/useIdleChrome'

interface Props {
  children: ReactNode
  /** Contenu en haut à gauche (retour, titre…) */
  topLeft?: ReactNode
  /** Contenu en haut à droite (jour/nuit…) */
  topRight?: ReactNode
  /** Barre d'action du bas, courte et contextuelle */
  dock?: ReactNode
  /**
   * Délai (ms) avant que les barres s'effacent pour laisser toute la place à la scène.
   * 0 = toujours visibles (ex. mode décoration en cours).
   */
  fadeAfter?: number
}

/**
 * Gabarit plein écran commun : scène en fond + barres flottantes discrètes qui respectent
 * les zones sûres Android. Les barres s'effacent seules et reviennent au toucher.
 */
export function ScreenFrame({ children, topLeft, topRight, dock, fadeAfter = 4500 }: Props) {
  const visible = useIdleChrome(fadeAfter, fadeAfter > 0)
  // au repos, les barres pâlissent mais restent touchables : le premier toucher agit tout de suite
  const chrome = `transition-[opacity,translate] duration-500 ${visible ? 'opacity-100' : 'opacity-30'}`
  return (
    <div className="screen-enter relative h-dvh w-full overflow-hidden bg-parchment">
      {children}
      <header
        className={`pointer-events-none absolute inset-x-0 top-0 z-[300] flex items-start justify-between gap-3 px-2.5 pt-[calc(env(safe-area-inset-top)+0.5rem)] ${chrome} ${visible ? '' : '-translate-y-2'}`}
      >
        <div className="pointer-events-auto flex items-center gap-2">{topLeft}</div>
        <div className="pointer-events-auto flex items-center gap-2">{topRight}</div>
      </header>
      {dock && (
        <nav
          className={`pointer-events-none absolute inset-x-0 bottom-0 z-[300] flex justify-center px-3 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] ${chrome} ${visible ? '' : 'translate-y-2'}`}
        >
          <div className="paper-card pointer-events-auto flex items-end gap-2.5 px-3 pb-1 pt-1.5">{dock}</div>
        </nav>
      )}
    </div>
  )
}
