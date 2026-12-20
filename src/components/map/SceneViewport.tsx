import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { useThemeLayout } from '@/hooks/useThemeLayout'

interface Props {
  children: ReactNode
  /** Position horizontale initiale du panoramique, en % du défilement possible (50 = centré). */
  initialPanX?: number
  /** Alternative : point de l'image (x en %) à placer au centre de l'écran à l'ouverture. */
  focusX?: number
  className?: string
  /** 'interior' : utilise le format des intérieurs du thème (ex. carré pour Îlot minéral) */
  kind?: 'map' | 'interior'
  onPointerDown?: (e: React.PointerEvent<HTMLDivElement>) => void
}

/**
 * Cadre commun à la carte et (étape 2) aux intérieurs : image portrait 3:4 qui remplit
 * toute la hauteur de l'écran. Sur téléphone portrait (plus étroit que 3:4) on panote
 * horizontalement au doigt ; sur écran large l'image est centrée sur fond parchemin.
 * Les enfants sont positionnés en % de l'image → identique sur tous les écrans.
 */
export function SceneViewport({ children, initialPanX = 50, focusX, className = '', onPointerDown, kind = 'map' }: Props) {
  const scroller = useRef<HTMLDivElement>(null)
  const layout = useThemeLayout()
  const scene = (kind === 'interior' && layout.interiorScene) || layout.scene

  useLayoutEffect(() => {
    const el = scroller.current
    if (!el) return
    const max = el.scrollWidth - el.clientWidth
    if (max <= 0) return
    el.scrollLeft =
      focusX === undefined
        ? (max * initialPanX) / 100
        : Math.min(max, Math.max(0, (el.scrollWidth * focusX) / 100 - el.clientWidth / 2))
  }, [initialPanX, focusX, scene])

  return (
    <div ref={scroller} tabIndex={0} role="region" aria-label="Scène illustrée (glisser ou flèches pour se déplacer)" className={`scene-scroller isolate h-full w-full overflow-x-auto overflow-y-hidden ${className}`}>
      <div
        className="relative mx-auto h-full"
        style={{ aspectRatio: `${scene.width} / ${scene.height}` }}
        onPointerDown={onPointerDown}
      >
        {children}
      </div>
    </div>
  )
}
