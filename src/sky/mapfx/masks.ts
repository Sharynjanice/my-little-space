/*
 * Masques calculés à partir des illustrations elles-mêmes (aucune image en plus dans l'appli) :
 *  - l'eau (rivières, mare, mer) pour l'animer ;
 *  - le dessus des choses (toits, arbres, pierres) pour y poser la neige ou un reflet de pluie ;
 *  - l'herbe, pour la blanchir sous la neige.
 * Fonctions pures sur des pixels RGBA, pour pouvoir les tester hors navigateur.
 */

export interface Px {
  data: Uint8ClampedArray | Uint8Array
  width: number
  height: number
}
/** zone à ignorer pour l'eau (ex. le ciel), en fractions de l'image */
export interface Rect {
  x: number
  y: number
  w: number
  h: number
}
export interface WaterRule {
  /** teinte (degrés) min / max */
  hue: [number, number]
  sat: number
  /** luminosité minimale (0-1) */
  light?: number
  /** bleu minimum par rapport au rouge (0-255), pour les eaux grisées */
  minBR?: number
  exclude?: Rect[]
  /** si l'eau est trop pâle pour la couleur seule : tracés (fractions) qui la contiennent, rayon r */
  include?: { pts: [number, number][]; r: number }[]
}

/** distance d'un point à un segment */
function segDist(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax
  const dy = by - ay
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(px - ax - t * dx, py - ay - t * dy)
}
function inPaths(x: number, y: number, aspect: number, paths: { pts: [number, number][]; r: number }[]) {
  for (const p of paths)
    for (let k = 0; k < p.pts.length; k++) {
      const a = p.pts[k]
      const b = p.pts[k + 1] ?? a
      if (segDist(x, y * aspect, a[0], a[1] * aspect, b[0], b[1] * aspect) <= p.r) return true
    }
  return false
}

function hsv(r: number, g: number, b: number) {
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const d = max - min
  let h = 0
  if (d) {
    if (max === r) h = ((g - b) / d) % 6
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h *= 60
    if (h < 0) h += 360
  }
  return [h, max ? d / max : 0, max / 255] as const
}

/** Flou en boîte séparable sur un masque (lisse les bords, enlève les poussières). */
export function boxBlur(m: Float32Array, w: number, h: number, r: number) {
  const tmp = new Float32Array(m.length)
  const out = new Float32Array(m.length)
  const n = 2 * r + 1
  for (let y = 0; y < h; y++) {
    let acc = 0
    for (let x = -r; x <= r; x++) acc += m[y * w + Math.min(w - 1, Math.max(0, x))]
    for (let x = 0; x < w; x++) {
      tmp[y * w + x] = acc / n
      acc += m[y * w + Math.min(w - 1, x + r + 1)] - m[y * w + Math.max(0, x - r)]
    }
  }
  for (let x = 0; x < w; x++) {
    let acc = 0
    for (let y = -r; y <= r; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x]
    for (let y = 0; y < h; y++) {
      out[y * w + x] = acc / n
      acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x]
    }
  }
  return out
}

const inRects = (x: number, y: number, rects: Rect[] = []) => rects.some((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h)

/** L'eau : couleur bleue / turquoise, nettoyée et adoucie. Valeurs 0-1. */
export function waterMask({ data, width: w, height: h }: Px, rule: WaterRule) {
  const raw = new Float32Array(w * h)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      if (data[i * 4 + 3] < 200 || inRects(x / w, y / h, rule.exclude)) continue
      if (rule.include && !inPaths(x / w, y / h, h / w, rule.include)) continue
      const [hh, s, v] = hsv(data[i * 4], data[i * 4 + 1], data[i * 4 + 2])
      if (rule.include) {
        // dans le tracé de la rivière : tout ce qui n'est ni herbe ni berge sombre
        if (v >= (rule.light ?? 0.5) && !(hh >= 38 && hh <= 125 && s > 0.17) && !((hh < 50 || hh > 320) && s > 0.2)) raw[i] = 1
      } else if (hh >= rule.hue[0] && hh <= rule.hue[1] && s >= rule.sat && v >= (rule.light ?? 0.3) && data[i * 4 + 2] - data[i * 4] >= (rule.minBR ?? 0)) raw[i] = 1
    }
  // garde les vraies étendues d'eau (pas les petits reflets bleus isolés), bords doux
  const r = Math.max(2, Math.round(w / 300))
  const dense = boxBlur(raw, w, h, r)
  for (let i = 0; i < dense.length; i++) dense[i] = dense[i] > 0.55 ? 1 : 0
  return boxBlur(dense, w, h, Math.max(1, r >> 1))
}

/**
 * Le dessus des choses : là où, en descendant, on passe d'un fond clair à un objet plus sombre
 * ou plus coloré (cime des arbres, toits, pierres). On épaissit vers le bas pour faire un « chapeau ».
 * `alphaOnly` : pour un sprite détouré, le dessus = premier pixel opaque de chaque colonne.
 */
export function capMask({ data, width: w, height: h }: Px, opts: { thickness: number; alphaOnly?: boolean; skip?: Float32Array; seed?: number; canopyHue?: [number, number] }) {
  const lum = new Float32Array(w * h)
  for (let i = 0; i < w * h; i++) lum[i] = (0.3 * data[i * 4] + 0.59 * data[i * 4 + 1] + 0.11 * data[i * 4 + 2]) / 255
  const out = new Float32Array(w * h)
  const t = Math.max(2, opts.thickness)
  const d = Math.max(2, Math.round(t / 2))
  const solid = Math.max(3, Math.round(t / 1.5))
  const seed = opts.seed ?? 1
  // épaisseur qui ondule doucement le long du bord, comme de la vraie neige
  const wave = (x: number) => 0.8 + 0.2 * Math.sin(x * 0.06 + seed) * Math.sin(x * 0.023 + seed * 2)
  // sprite détouré : la neige tient sur les pentes douces, pas sur les murs verticaux
  let topY: Int32Array | null = null
  if (opts.alphaOnly) {
    topY = new Int32Array(w).fill(h)
    for (let x = 0; x < w; x++)
      for (let y = 0; y < h; y++)
        if (data[(y * w + x) * 4 + 3] >= 128) {
          topY[x] = y
          break
        }
  }
  const s = Math.max(2, Math.round(t / 3))
  for (let x = 0; x < w; x++) {
    let tt = Math.round(t * wave(x))
    if (topY) {
      const slope = Math.abs(topY[Math.min(w - 1, x + s)] - topY[Math.max(0, x - s)]) / (2 * s)
      tt = Math.round(tt * Math.max(0, 1 - Math.max(0, slope - 1.2) / 1.5))
      if (tt < 2) continue
    }
    for (let y = d; y < h; y++) {
      const i = y * w + x
      if (data[i * 4 + 3] < 128) continue
      let top = false
      if (opts.alphaOnly) {
        // pas sur la fumée ni les bords pâles : un vrai bord opaque et coloré
        const [, ss, vv] = hsv(data[i * 4], data[i * 4 + 1], data[i * 4 + 2])
        top = data[(i - d * w) * 4 + 3] < 40 && data[i * 4 + 3] > 220 && !(vv > 0.85 && ss < 0.12)
      }
      else {
        const above = i - d * w
        if (data[above * 4 + 3] < 40) top = true
        else {
          const dl = lum[above] - lum[i]
          const sat = (Math.max(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) - Math.min(data[i * 4], data[i * 4 + 1], data[i * 4 + 2])) / 255
          // feuillage coloré (cerisiers) : le haut d'une tache de couleur
          const ch = opts.canopyHue
          const isCanopy = (j: number) => {
            if (!ch) return false
            const [hh, ss, vv] = hsv(data[j * 4], data[j * 4 + 1], data[j * 4 + 2])
            const hx = hh < 30 ? hh + 360 : hh
            return hx >= ch[0] && hx <= ch[1] && ss > 0.15 && vv > 0.6
          }
          if (ch && isCanopy(i) && isCanopy(i + Math.min(h - 1 - y, solid) * w) && !isCanopy(above)) {
            top = true
          } else {
          // un vrai objet (pas un simple trait d'encre) : plus sombre sur plusieurs pixels
          top = dl > 0.09 && sat > 0.14
          for (let k = 1; top && k <= solid; k++) top = y + k < h && lum[above] - lum[i + k * w] > 0.07
          }
        }
      }
      if (!top || (opts.skip && opts.skip[i] > 0.3)) continue
      for (let k = 0; k < tt && y + k < h; k++) {
        const j = (y + k) * w + x
        if (data[j * 4 + 3] < 128) break
        out[j] = Math.max(out[j], k < tt * 0.6 ? 1 : 1 - ((k - tt * 0.6) / (tt * 0.4)) ** 2)
      }
    }
  }
  return boxBlur(out, w, h, 1)
}

/** L'herbe et les feuillages (verts), à blanchir sous la neige. Valeurs 0-1. */
export function greenMask({ data, width: w, height: h }: Px) {
  const out = new Float32Array(w * h)
  for (let i = 0; i < w * h; i++) {
    if (data[i * 4 + 3] < 128) continue
    const [hh, s, v] = hsv(data[i * 4], data[i * 4 + 1], data[i * 4 + 2])
    if (hh > 55 && hh < 160 && s > 0.12 && v > 0.25) out[i] = Math.min(1, s * 2.2)
  }
  return boxBlur(out, w, h, 2)
}

/** Une fenêtre (fractions de l'image) ; green : la verdure du dehors compte comme « vue ». */
export interface GlassRule {
  rects: [number, number, number, number][]
  green?: boolean
  warm?: boolean
}

/**
 * Les vitres d'un intérieur : dans les fenêtres repérées, ce qui ressemble au dehors
 * (ciel pâle et froid, bleu de la mer, verdure claire au loin). Les montants, rideaux et murs restent hors masque.
 */
export function glassMask({ data, width: w, height: h }: Px, rule: GlassRule) {
  const m = new Float32Array(w * h)
  for (const [x0, y0, x1, y1] of rule.rects) {
    const ax = Math.floor(x0 * w), bx = Math.ceil(x1 * w), ay = Math.floor(y0 * h), by = Math.ceil(y1 * h)
    for (let y = Math.max(0, ay); y < Math.min(h, by); y++)
      for (let x = Math.max(0, ax); x < Math.min(w, bx); x++) {
        const i = y * w + x
        const r = data[i * 4] / 255, g = data[i * 4 + 1] / 255, b = data[i * 4 + 2] / 255
        const lum = 0.299 * r + 0.587 * g + 0.114 * b
        const [hue, sat] = hsv(data[i * 4], data[i * 4 + 1], data[i * 4 + 2])
        let v = 0
        if (lum > 0.66 && b >= r - 0.03) v = 1 // ciel pâle, nuages
        else if (rule.warm && lum > 0.7 && sat < 0.3) v = 1 // ciel sépia (aquarelle vintage)
        else if (hue >= 165 && hue <= 250 && sat > 0.08 && lum > 0.38) v = 1 // ciel bleu, mer
        else if (rule.green && hue >= 65 && hue < 165 && lum > 0.42 && sat < 0.6) v = 0.85 // collines au loin
        m[i] = v
      }
  }
  return boxBlur(m, w, h, 1)
}
