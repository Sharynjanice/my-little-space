import { memo, useEffect, useRef, useState } from 'react'
import type { ObjectLayer } from './model'
import { drawObjectLocal, objectBounds, prepareObject } from './render'

/**
 * Objet de la toile (photo, sticker, texte), dessiné dans son propre canvas avec
 * EXACTEMENT le code de l'export. Position / rotation en CSS (pas de redessin au déplacement).
 */
export const ObjectView = memo(function ObjectView({ layer: l, accent }: { layer: ObjectLayer; accent: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [box, setBox] = useState(() => objectBounds(l))
  // ce qui change le dessin (pas la position)
  const look =
    l.kind === 'photo'
      ? [l.image, l.frame, l.scale, l.aspect]
      : l.kind === 'sticker'
        ? [l.sticker, l.color, l.scale]
        : [l.text, l.font, l.color, l.style, l.align, l.scale]

  useEffect(() => {
    let alive = true
    void prepareObject(l).then((img) => {
      if (!alive || !ref.current) return
      const b = objectBounds(l)
      // résolution plafonnée (mémoire) ; l'affichage reste en px de feuille
      const res = Math.min(1, 2048 / Math.max(b.w, b.h))
      const cv = ref.current
      cv.width = Math.max(1, Math.ceil(b.w * res))
      cv.height = Math.max(1, Math.ceil(b.h * res))
      const c = cv.getContext('2d')!
      c.setTransform(res, 0, 0, res, cv.width / 2, cv.height / 2)
      drawObjectLocal(c, l, img, accent)
      setBox(b)
    })
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...look, accent])

  return (
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute"
      style={{
        left: l.x - box.w / 2,
        top: l.y - box.h / 2,
        width: box.w,
        height: box.h,
        transform: `rotate(${l.rot}deg)${l.flip ? ' scaleX(-1)' : ''}`,
        opacity: l.opacity,
        display: l.hidden ? 'none' : undefined,
      }}
    />
  )
})
