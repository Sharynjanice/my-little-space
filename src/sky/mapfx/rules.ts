import type { ThemeId } from '@/theme/types'
import type { GlassRule, WaterRule } from './masks'

/** Où est l'eau sur chaque carte. Vintage : rivière pâle, guidée par son tracé (fractions de la carte). */
export const WATER: Record<ThemeId, WaterRule> = {
  vintage: {
    hue: [140, 250],
    sat: 0.03,
    light: 0.55,
    include: [
      {
        pts: [[0.179, 0.354], [0.286, 0.37], [0.357, 0.391], [0.379, 0.429], [0.429, 0.45], [0.5, 0.472], [0.536, 0.504], [0.514, 0.547], [0.457, 0.573], [0.371, 0.595], [0.286, 0.622], [0.264, 0.654], [0.214, 0.686], [0.143, 0.707], [0.057, 0.729], [0, 0.75]],
        r: 0.03,
      },
      { pts: [[0.57, 0.177], [0.743, 0.177]], r: 0.022 },
    ],
    exclude: [{ x: 0, y: 0, w: 1, h: 0.1 }],
  },
  sakura: { hue: [170, 215], sat: 0.12, light: 0.5, exclude: [{ x: 0, y: 0, w: 1, h: 0.16 }] },
  mineral: { hue: [165, 205], sat: 0.15, light: 0.35 },
}

/** Feuillage coloré à repérer en plus (cerisiers roses). */
export const CANOPY: Partial<Record<ThemeId, [number, number]>> = { sakura: [315, 375] }

/** Les fenêtres de chaque intérieur, [x0, y0, x1, y1] en fractions de l'image (repérées à la main). */
const G = (green: boolean, ...rects: [number, number, number, number][]): GlassRule => ({ rects, green })
/** vintage : ciel sépia, chaud et pâle */
const W = (green: boolean, ...rects: [number, number, number, number][]): GlassRule => ({ rects, green, warm: true })
export const GLASS: Record<ThemeId, Record<string, GlassRule>> = {
  vintage: {
    atelier: W(true, [0.48, 0.01, 0.9, 0.27], [0.25, 0.36, 0.44, 0.47], [0.84, 0.36, 0.98, 0.52]),
    bakery: W(true, [0.53, 0.25, 0.71, 0.47]),
    bookshop: W(true, [0.51, 0.23, 0.72, 0.49]),
    cottage: W(true, [0.53, 0.25, 0.72, 0.49]),
    greenhouse: G(false, [0, 0, 1, 0.6]),
  },
  sakura: {
    atelier: G(true, [0.21, 0.12, 0.38, 0.53], [0.66, 0.12, 0.9, 0.62]),
    bakery: G(true, [0.22, 0.12, 0.37, 0.46], [0.6, 0.12, 0.99, 0.5]),
    bookshop: G(true, [0.22, 0.15, 0.33, 0.53], [0.66, 0.13, 0.87, 0.52]),
    cottage: G(true, [0.62, 0.17, 0.85, 0.53]),
    greenhouse: G(false, [0, 0, 1, 0.56]),
  },
  mineral: {
    atelier: G(true, [0.27, 0, 0.73, 0.1], [0.34, 0.33, 0.86, 0.66], [0.82, 0.38, 0.96, 0.62]),
    bakery: G(true, [0.24, 0.25, 0.66, 0.62], [0.8, 0.32, 0.92, 0.62]),
    bookshop: G(true, [0.2, 0, 0.8, 0.09], [0.29, 0.24, 0.74, 0.62]),
    cottage: G(true, [0.1, 0.27, 0.48, 0.58], [0.86, 0.38, 0.96, 0.65]),
    greenhouse: G(false, [0, 0, 1, 0.65]),
  },
}
