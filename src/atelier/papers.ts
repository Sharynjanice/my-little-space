/**
 * Papiers de fond, dessinés en code (aucun fichier à télécharger) et de façon déterministe :
 * le même papier donne exactement le même rendu à l'écran et à l'export.
 */

export interface Paper {
  id: string
  label: string
  /** couleur dominante (aperçu, encre par défaut) */
  base: string
  dark?: boolean
  draw: (c: CanvasRenderingContext2D, w: number, h: number, rnd: () => number) => void
}

/** Générateur pseudo-aléatoire reproductible (mulberry32). */
export function seeded(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const fill = (c: CanvasRenderingContext2D, color: string, w: number, h: number) => {
  c.fillStyle = color
  c.fillRect(0, 0, w, h)
}

/** Grain fin : petits points clairs / sombres très transparents. */
function grain(c: CanvasRenderingContext2D, w: number, h: number, rnd: () => number, amount = 0.04, density = 0.012) {
  const n = Math.round(w * h * density * 0.05)
  for (let i = 0; i < n; i++) {
    c.fillStyle = rnd() > 0.5 ? `rgba(0,0,0,${amount * rnd()})` : `rgba(255,255,255,${amount * 2 * rnd()})`
    const s = 1 + rnd() * 2.5
    c.fillRect(rnd() * w, rnd() * h, s, s)
  }
}

/** Fibres (papier kraft / ancien). */
function fibers(c: CanvasRenderingContext2D, w: number, h: number, rnd: () => number, color: string, n: number) {
  c.strokeStyle = color
  c.lineCap = 'round'
  for (let i = 0; i < n; i++) {
    const x = rnd() * w
    const y = rnd() * h
    const a = rnd() * Math.PI
    const len = 6 + rnd() * 26
    c.lineWidth = 0.6 + rnd() * 1.2
    c.globalAlpha = 0.15 + rnd() * 0.25
    c.beginPath()
    c.moveTo(x, y)
    c.quadraticCurveTo(x + Math.cos(a) * len * 0.5 + rnd() * 4, y + Math.sin(a) * len * 0.5, x + Math.cos(a) * len, y + Math.sin(a) * len)
    c.stroke()
  }
  c.globalAlpha = 1
}

function vignette(c: CanvasRenderingContext2D, w: number, h: number, color: string, strength: number) {
  const g = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.hypot(w, h) * 0.62)
  g.addColorStop(0, 'rgba(0,0,0,0)')
  g.addColorStop(1, color)
  c.globalAlpha = strength
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
  c.globalAlpha = 1
}

function blotches(c: CanvasRenderingContext2D, w: number, h: number, rnd: () => number, colors: string[], n: number) {
  for (let i = 0; i < n; i++) {
    const x = rnd() * w
    const y = rnd() * h
    const r = Math.min(w, h) * (0.12 + rnd() * 0.3)
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    const col = colors[Math.floor(rnd() * colors.length)]
    g.addColorStop(0, col)
    g.addColorStop(0.7, col)
    g.addColorStop(1, 'rgba(255,255,255,0)')
    c.globalAlpha = 0.07 + rnd() * 0.1
    c.fillStyle = g
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
  }
  c.globalAlpha = 1
}

export const PAPERS: Paper[] = [
  {
    id: 'creme',
    label: 'Crème',
    base: '#fbf6ea',
    draw: (c, w, h, r) => {
      fill(c, '#fbf6ea', w, h)
      grain(c, w, h, r, 0.035)
    },
  },
  {
    id: 'ancien',
    label: 'Papier ancien',
    base: '#efe0c0',
    draw: (c, w, h, r) => {
      fill(c, '#efe0c0', w, h)
      blotches(c, w, h, r, ['#c9a56a', '#b98d55'], 10)
      fibers(c, w, h, r, '#8a6a43', Math.round((w * h) / 9000))
      grain(c, w, h, r, 0.05)
      vignette(c, w, h, '#6b4a2a', 0.35)
    },
  },
  {
    id: 'kraft',
    label: 'Kraft',
    base: '#c9a77c',
    draw: (c, w, h, r) => {
      fill(c, '#c9a77c', w, h)
      fibers(c, w, h, r, '#7d5d3a', Math.round((w * h) / 2500))
      fibers(c, w, h, r, '#efdcbf', Math.round((w * h) / 6000))
      grain(c, w, h, r, 0.06)
    },
  },
  {
    id: 'ligne',
    label: 'Ligné',
    base: '#fdfaf2',
    draw: (c, w, h, r) => {
      fill(c, '#fdfaf2', w, h)
      grain(c, w, h, r, 0.025)
      const step = Math.round(h / 28)
      c.strokeStyle = 'rgba(111,143,168,.45)'
      c.lineWidth = 2
      for (let y = step * 3; y < h; y += step) {
        c.beginPath()
        c.moveTo(0, y)
        c.lineTo(w, y)
        c.stroke()
      }
      c.strokeStyle = 'rgba(192,84,84,.5)'
      c.beginPath()
      c.moveTo(w * 0.12, 0)
      c.lineTo(w * 0.12, h)
      c.stroke()
    },
  },
  {
    id: 'quadrille',
    label: 'Quadrillé',
    base: '#fdfaf2',
    draw: (c, w, h, r) => {
      fill(c, '#fdfaf2', w, h)
      grain(c, w, h, r, 0.025)
      const step = Math.round(Math.min(w, h) / 24)
      c.strokeStyle = 'rgba(111,143,168,.3)'
      c.lineWidth = 1.5
      for (let x = step; x < w; x += step) {
        c.beginPath()
        c.moveTo(x, 0)
        c.lineTo(x, h)
        c.stroke()
      }
      for (let y = step; y < h; y += step) {
        c.beginPath()
        c.moveTo(0, y)
        c.lineTo(w, y)
        c.stroke()
      }
    },
  },
  {
    id: 'pointille',
    label: 'Pointillé',
    base: '#fbf7ee',
    draw: (c, w, h, r) => {
      fill(c, '#fbf7ee', w, h)
      grain(c, w, h, r, 0.025)
      const step = Math.round(Math.min(w, h) / 22)
      c.fillStyle = 'rgba(74,52,36,.28)'
      for (let x = step; x < w; x += step)
        for (let y = step; y < h; y += step) {
          c.beginPath()
          c.arc(x, y, 2.6, 0, Math.PI * 2)
          c.fill()
        }
    },
  },
  {
    id: 'aquarelle',
    label: 'Aquarelle',
    base: '#fffdf8',
    draw: (c, w, h, r) => {
      fill(c, '#fffdf8', w, h)
      blotches(c, w, h, r, ['#d99aa5', '#9fbcd1', '#c5d1a0', '#e8c890'], 16)
      grain(c, w, h, r, 0.03)
    },
  },
  {
    id: 'sakura',
    label: 'Pétale',
    base: '#fbe7ea',
    draw: (c, w, h, r) => {
      fill(c, '#fbe7ea', w, h)
      blotches(c, w, h, r, ['#f4c3cf', '#ffffff'], 12)
      grain(c, w, h, r, 0.025)
    },
  },
  {
    id: 'travertin',
    label: 'Travertin',
    base: '#ece3d3',
    draw: (c, w, h, r) => {
      fill(c, '#ece3d3', w, h)
      c.strokeStyle = '#c9b89b'
      for (let i = 0; i < 26; i++) {
        let y = r() * h
        c.globalAlpha = 0.12 + r() * 0.2
        c.lineWidth = 1 + r() * 3
        c.beginPath()
        c.moveTo(0, y)
        for (let x = 0; x <= w; x += w / 12) {
          y += (r() - 0.5) * 14
          c.lineTo(x, y)
        }
        c.stroke()
      }
      c.globalAlpha = 1
      for (let i = 0; i < Math.round((w * h) / 12000); i++) {
        c.fillStyle = `rgba(150,128,96,${0.15 + r() * 0.25})`
        c.beginPath()
        c.ellipse(r() * w, r() * h, 1 + r() * 4, 1 + r() * 2, r() * 3, 0, Math.PI * 2)
        c.fill()
      }
      grain(c, w, h, r, 0.03)
    },
  },
  {
    id: 'nuit',
    label: 'Nuit étoilée',
    base: '#2b2f45',
    dark: true,
    draw: (c, w, h, r) => {
      const g = c.createLinearGradient(0, 0, 0, h)
      g.addColorStop(0, '#1f2238')
      g.addColorStop(1, '#3a3552')
      c.fillStyle = g
      c.fillRect(0, 0, w, h)
      for (let i = 0; i < Math.round((w * h) / 4000); i++) {
        c.fillStyle = `rgba(255,248,225,${0.2 + r() * 0.7})`
        c.beginPath()
        c.arc(r() * w, r() * h, 0.6 + r() * 2.2, 0, Math.PI * 2)
        c.fill()
      }
    },
  },
]

export const getPaper = (id: string) => PAPERS.find((p) => p.id === id) ?? PAPERS[0]

const hash = (s: string) => [...s].reduce((a, ch) => (Math.imul(a, 31) + ch.charCodeAt(0)) | 0, 7)

/** Dessine le papier dans un contexte (fond de l'éditeur, export, miniature). */
export function drawPaper(c: CanvasRenderingContext2D, id: string, w: number, h: number, docW = w) {
  const p = getPaper(id)
  c.save()
  // même motif quelle que soit la résolution : on dessine dans le repère de la feuille
  const k = w / docW
  c.scale(k, k)
  p.draw(c, docW, h / k, seeded(hash(id)))
  c.restore()
}

/** Papier conseillé selon le thème. */
export const DEFAULT_PAPER: Record<string, string> = { vintage: 'ancien', sakura: 'sakura', mineral: 'travertin' }
