/**
 * Pinceaux de l'Atelier. Un trait se dessine d'abord sur un calque « trait en cours »
 * à pleine opacité, puis est fusionné dans le calque avec l'opacité / le mélange du pinceau :
 * pas de surépaisseur là où le trait se recroise (rendu feutre / aquarelle propre).
 */

export type BrushId = 'pencil' | 'pen' | 'brush' | 'marker' | 'watercolor' | 'chalk' | 'spray' | 'eraser'

export interface BrushDef {
  id: BrushId
  label: string
  glyph: string
  /** taille et opacité proposées au premier choix */
  size: number
  alpha: number
  blend?: GlobalCompositeOperation
  /** flou appliqué à la fusion (en px de feuille, × taille) */
  blur?: number
}

export const BRUSHES: BrushDef[] = [
  { id: 'pencil', label: 'Crayon', glyph: '✏︎', size: 6, alpha: 0.9 },
  { id: 'pen', label: 'Plume', glyph: '✒︎', size: 8, alpha: 1 },
  { id: 'brush', label: 'Pinceau', glyph: '🖌︎', size: 22, alpha: 0.95 },
  { id: 'marker', label: 'Feutre', glyph: '▮', size: 26, alpha: 0.55, blend: 'multiply' },
  { id: 'watercolor', label: 'Aquarelle', glyph: '◍', size: 46, alpha: 0.4, blur: 0.18 },
  { id: 'chalk', label: 'Craie', glyph: '▒', size: 24, alpha: 0.9 },
  { id: 'spray', label: 'Bombe', glyph: '⁘', size: 50, alpha: 0.85 },
  { id: 'eraser', label: 'Gomme', glyph: '◌', size: 40, alpha: 1 },
]


const patterns = new Map<string, CanvasPattern>()

/** Texture granuleuse (crayon, craie) teintée dans la couleur choisie. */
function grainPattern(c: CanvasRenderingContext2D, color: string, coarse: boolean) {
  const key = `${color}|${coarse}`
  const hit = patterns.get(key)
  if (hit) return hit
  const s = coarse ? 48 : 32
  const cv = document.createElement('canvas')
  cv.width = s
  cv.height = s
  const g = cv.getContext('2d')!
  g.fillStyle = color
  g.fillRect(0, 0, s, s)
  const img = g.getImageData(0, 0, s, s)
  for (let i = 3; i < img.data.length; i += 4) {
    const r = Math.random()
    img.data[i] = coarse ? (r < 0.45 ? 0 : 255 * (0.5 + r * 0.5)) : 255 * (0.35 + r * 0.65)
  }
  g.putImageData(img, 0, 0)
  const p = c.createPattern(cv, 'repeat')!
  patterns.set(key, p)
  if (patterns.size > 40) patterns.delete(patterns.keys().next().value!)
  return p
}

export interface StrokePoint {
  x: number
  y: number
  p: number
  t: number
}

/**
 * Dessine le segment entre les deux derniers points (lissage par courbes quadratiques).
 * Retourne la largeur utilisée (pour le calcul de la zone modifiée).
 */
export function drawSegment(c: CanvasRenderingContext2D, brush: BrushDef, color: string, size: number, pts: StrokePoint[]) {
  const n = pts.length
  const cur = pts[n - 1]
  const prev = pts[n - 2] ?? cur
  const prev2 = pts[n - 3] ?? prev
  c.lineCap = 'round'
  c.lineJoin = 'round'

  if (brush.id === 'spray') {
    c.fillStyle = color
    const r = size / 2
    const dots = Math.round(size * 0.9)
    for (let i = 0; i < dots; i++) {
      const a = Math.random() * Math.PI * 2
      const d = r * Math.sqrt(Math.random())
      c.globalAlpha = 0.35 + Math.random() * 0.65
      c.fillRect(cur.x + Math.cos(a) * d, cur.y + Math.sin(a) * d, 1.6, 1.6)
    }
    c.globalAlpha = 1
    return size
  }

  let w = size
  if (brush.id === 'pen') {
    const dt = Math.max(1, cur.t - prev.t)
    const v = Math.hypot(cur.x - prev.x, cur.y - prev.y) / dt // px de feuille / ms
    w = size * Math.min(1.35, Math.max(0.4, 1.35 - v * 0.18))
  } else if (brush.id === 'brush') {
    w = size * (0.35 + cur.p * 1.2)
  } else if (brush.id === 'watercolor') {
    w = size * 1.2
  } else if (brush.id === 'eraser') {
    w = size
  }

  if (brush.id === 'pencil' || brush.id === 'chalk') c.strokeStyle = grainPattern(c, color, brush.id === 'chalk')
  else c.strokeStyle = color
  c.lineWidth = w

  const m1 = { x: (prev2.x + prev.x) / 2, y: (prev2.y + prev.y) / 2 }
  const m2 = { x: (prev.x + cur.x) / 2, y: (prev.y + cur.y) / 2 }
  c.beginPath()
  if (n < 3) {
    c.moveTo(prev.x, prev.y)
    c.lineTo(cur.x + 0.01, cur.y)
  } else {
    c.moveTo(m1.x, m1.y)
    c.quadraticCurveTo(prev.x, prev.y, m2.x, m2.y)
  }
  c.stroke()
  return w
}

/* ------------------------------------------------------------------ palettes */

export interface Palette {
  id: string
  label: string
  colors: string[]
}

export const PALETTES: Palette[] = [
  { id: 'encre', label: 'Encres', colors: ['#2f2a26', '#4a3424', '#7a5a43', '#b5654a', '#6f8fa8', '#3d5a6c', '#7c8f5a', '#fffdf6'] },
  { id: 'pastel', label: 'Pastel', colors: ['#f4c3cf', '#f7d9b8', '#f6ecb2', '#cfe6c3', '#bfe0e2', '#c6d2f0', '#dcc8ef', '#fffaf2'] },
  { id: 'foret', label: 'Forêt', colors: ['#2f3b2a', '#4f6b3a', '#7c8f5a', '#a9b77e', '#d8c98f', '#8a5a3b', '#5b4636', '#e8e0c8'] },
  { id: 'ocean', label: 'Océan', colors: ['#0f3b4c', '#1d6a7a', '#3aa3a6', '#8fd1c7', '#e7f1ec', '#f2d8a7', '#e39c7b', '#2c2c3a'] },
  { id: 'terre', label: 'Terre cuite', colors: ['#5e3023', '#9c4a2f', '#c4703f', '#e0a36a', '#ead7b9', '#8a9a7b', '#4f5d4a', '#f5efe4'] },
  { id: 'nuit', label: 'Nuit', colors: ['#1f2238', '#3a3552', '#6a5d8a', '#a597c9', '#f4d58d', '#f0b6a2', '#e9e4f5', '#fffdf6'] },
  { id: 'bonbon', label: 'Bonbon', colors: ['#ff6f91', '#ff9671', '#ffc75f', '#f9f871', '#7ed6a5', '#5ec5f2', '#b28dff', '#2f2a26'] },
]
