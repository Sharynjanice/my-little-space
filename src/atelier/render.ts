import { getThemeAsset } from '@/theme/getThemeAsset'
import type { AssetCategory, ThemeId } from '@/theme/types'
import { BASE, FONTS, FORMATS, TEXT_LINE, type Creation, type Layer, type ObjectLayer, type PhotoLayer, type TextLayer } from './model'
import { drawPaper } from './papers'
import { stampUrl } from './stamps'

/* ------------------------------------------------------------------ images */

const blobImages = new WeakMap<Blob, Promise<ImageBitmap>>()
const urlImages = new Map<string, Promise<HTMLImageElement>>()

export function blobImage(b: Blob) {
  let p = blobImages.get(b)
  if (!p) {
    p = createImageBitmap(b)
    blobImages.set(b, p)
  }
  return p
}

export function urlImage(url: string) {
  let p = urlImages.get(url)
  if (!p) {
    p = new Promise<HTMLImageElement>((res, rej) => {
      const img = new Image()
      img.decoding = 'async'
      img.onload = () => res(img)
      img.onerror = rej
      img.src = url
    })
    urlImages.set(url, p)
    if (urlImages.size > 120) urlImages.delete(urlImages.keys().next().value!)
  }
  return p
}

/** URL d'un sticker : tampon recoloré ou illustration d'un thème. */
export function stickerUrl(sticker: string, color: string) {
  if (sticker.startsWith('stamp:')) return stampUrl(sticker.slice(6), color)
  // sprite:<thème>/<catégorie>/<fichier>
  const [theme, category, file] = sticker.slice(7).split('/')
  return getThemeAsset(theme as ThemeId, category as AssetCategory, file)
}

/** Charge ce qu'il faut pour dessiner un objet (image + police). */
export async function prepareObject(l: ObjectLayer): Promise<CanvasImageSource | null> {
  if (l.kind === 'photo') return blobImage(l.image)
  if (l.kind === 'sticker') return urlImage(stickerUrl(l.sticker, l.color)).catch(() => null)
  const f = FONTS[l.font]
  try {
    await document.fonts.load(`${f.weight} 40px ${f.family}`, l.text || 'a')
  } catch {
    /* police système de repli */
  }
  return null
}

/* ------------------------------------------------------------------ géométrie */

export const textSize = (l: TextLayer) => BASE.text * l.scale * FONTS[l.font].adjust

const fontOf = (l: TextLayer) => `${FONTS[l.font].weight} ${textSize(l)}px ${FONTS[l.font].family}`

let measureCtx: CanvasRenderingContext2D | null = null
const mctx = () => (measureCtx ??= document.createElement('canvas').getContext('2d')!)

function textMetrics(l: TextLayer) {
  const c = mctx()
  c.font = fontOf(l)
  const size = textSize(l)
  const lines = (l.text || ' ').split('\n')
  const widths = lines.map((s) => c.measureText(s || ' ').width)
  const w = Math.max(...widths)
  const lh = size * TEXT_LINE
  const pad = l.style === 'none' ? size * 0.15 : l.style === 'bubble' ? size * 0.9 : size * 0.45
  return { lines, widths, w, h: lines.length * lh, lh, size, pad }
}

function photoGeom(l: PhotoLayer) {
  const w = BASE.photo * l.scale
  const h = l.frame === 'round' ? w : w * l.aspect
  const b = w * 0.05
  switch (l.frame) {
    case 'polaroid':
      return { img: { x: -w / 2, y: -h / 2, w, h }, box: { w: w + b * 2, h: h + b + w * 0.2 }, off: { x: 0, y: -(w * 0.2 - b) / 2 } }
    case 'shadow':
      return { img: { x: -w / 2, y: -h / 2, w, h }, box: { w: w * 1.12, h: h + w * 0.12 }, off: { x: 0, y: 0 } }
    case 'tape':
      return { img: { x: -w / 2, y: -h / 2, w, h }, box: { w: w * 1.16, h: h + w * 0.16 }, off: { x: 0, y: 0 } }
    default:
      return { img: { x: -w / 2, y: -h / 2, w, h }, box: { w, h }, off: { x: 0, y: 0 } }
  }
}

/** Boîte englobante locale de l'objet (centrée sur 0,0, avant rotation). */
export function objectBounds(l: ObjectLayer): { w: number; h: number } {
  if (l.kind === 'photo') return photoGeom(l).box
  if (l.kind === 'sticker') {
    const s = BASE.sticker * l.scale
    return { w: s, h: s }
  }
  const m = textMetrics(l)
  const extra = l.style === 'bubble' ? m.size * 0.6 : 0
  return { w: m.w + m.pad * 2, h: m.h + m.pad * 2 + extra }
}

/* ------------------------------------------------------------------ dessin */

function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
}

function tape(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, rot: number, color: string) {
  c.save()
  c.translate(x, y)
  c.rotate(rot)
  c.fillStyle = color
  c.globalAlpha *= 0.62
  c.beginPath()
  const zig = h / 4
  c.moveTo(-w / 2, -h / 2)
  c.lineTo(w / 2, -h / 2)
  for (let i = 0; i < 4; i++) c.lineTo(w / 2 + (i % 2 ? 0 : zig * 0.5), -h / 2 + zig * (i + 1))
  c.lineTo(-w / 2, h / 2)
  for (let i = 0; i < 4; i++) c.lineTo(-w / 2 - (i % 2 ? 0 : zig * 0.5), h / 2 - zig * (i + 1))
  c.closePath()
  c.fill()
  c.restore()
}

/**
 * Dessine l'objet centré sur l'origine du contexte (sans position ni rotation),
 * cadre compris. Utilisé à l'identique par l'éditeur et par l'export.
 */
export function drawObjectLocal(c: CanvasRenderingContext2D, l: ObjectLayer, img: CanvasImageSource | null, accent = '#b5654a') {
  if (l.kind === 'sticker') {
    const s = BASE.sticker * l.scale
    if (img) c.drawImage(img, -s / 2, -s / 2, s, s)
    return
  }
  if (l.kind === 'photo') {
    const g = photoGeom(l)
    const { x, y, w, h } = g.img
    c.save()
    c.translate(g.off.x, g.off.y)
    if (l.frame === 'polaroid') {
      const b = w * 0.05
      c.save()
      c.shadowColor = 'rgba(40,25,10,.28)'
      c.shadowBlur = w * 0.04
      c.shadowOffsetY = w * 0.012
      c.fillStyle = '#fffdf8'
      c.fillRect(x - b, y - b, w + b * 2, h + b + w * 0.2)
      c.restore()
    }
    if (l.frame === 'shadow') {
      c.save()
      c.shadowColor = 'rgba(40,25,10,.35)'
      c.shadowBlur = w * 0.05
      c.shadowOffsetY = w * 0.02
      c.fillStyle = '#fff'
      c.fillRect(x, y, w, h)
      c.restore()
    }
    c.save()
    if (l.frame === 'round') {
      c.beginPath()
      c.arc(0, 0, w / 2, 0, Math.PI * 2)
      c.clip()
    }
    if (img) {
      // recadrage « cover » pour le rond, sinon image entière
      const iw = (img as ImageBitmap).width
      const ih = (img as ImageBitmap).height
      if (l.frame === 'round') {
        const s = Math.max(w / iw, h / ih)
        c.drawImage(img, -iw * s * 0.5, -ih * s * 0.5, iw * s, ih * s)
      } else c.drawImage(img, x, y, w, h)
    }
    c.restore()
    if (l.frame === 'round') {
      c.strokeStyle = '#fffdf8'
      c.lineWidth = w * 0.025
      c.beginPath()
      c.arc(0, 0, w / 2, 0, Math.PI * 2)
      c.stroke()
    }
    if (l.frame === 'tape') {
      tape(c, x + w * 0.08, y + w * 0.02, w * 0.32, w * 0.09, -0.6, accent)
      tape(c, x + w - w * 0.08, y + w * 0.02, w * 0.32, w * 0.09, 0.6, accent)
    }
    c.restore()
    return
  }
  // texte
  const m = textMetrics(l)
  const bw = m.w + m.pad * 2
  const bh = m.h + m.pad * 2
  const top = -(bh + (l.style === 'bubble' ? m.size * 0.6 : 0)) / 2
  if (l.style === 'label') {
    c.save()
    c.shadowColor = 'rgba(40,25,10,.22)'
    c.shadowBlur = m.size * 0.3
    c.shadowOffsetY = m.size * 0.08
    c.fillStyle = '#fffdf6'
    roundRect(c, -bw / 2, top, bw, bh, m.size * 0.25)
    c.fill()
    c.restore()
  } else if (l.style === 'tape') {
    tape(c, 0, top + bh / 2, bw, bh * 0.9, 0, accent)
  } else if (l.style === 'bubble') {
    c.save()
    c.fillStyle = '#fffdf6'
    c.strokeStyle = l.color
    c.lineWidth = Math.max(2, m.size * 0.06)
    c.beginPath()
    c.ellipse(0, top + bh / 2, bw / 2, bh / 2, 0, 0, Math.PI * 2)
    c.fill()
    c.stroke()
    c.beginPath()
    c.moveTo(-bw * 0.12, top + bh * 0.92)
    c.lineTo(-bw * 0.22, top + bh + m.size * 0.55)
    c.lineTo(bw * 0.02, top + bh * 0.97)
    c.fill()
    c.stroke()
    c.restore()
  }
  c.font = fontOf(l)
  c.fillStyle = l.color
  c.textBaseline = 'middle'
  c.textAlign = l.align
  const ax = l.align === 'left' ? -m.w / 2 : l.align === 'right' ? m.w / 2 : 0
  m.lines.forEach((line, i) => c.fillText(line, ax, top + m.pad + m.lh * (i + 0.5)))
}

/** Place le repère de l'objet (position, rotation, miroir). */
export function applyObjectTransform(c: CanvasRenderingContext2D, l: ObjectLayer) {
  c.translate(l.x, l.y)
  c.rotate((l.rot * Math.PI) / 180)
  if (l.flip) c.scale(-1, 1)
}

/* ------------------------------------------------------------------ rendu complet */

export type PaintSource = (l: Layer) => CanvasImageSource | Blob | undefined

/**
 * Rend la création entière dans un canvas (export, miniature, envoi vers un carnet).
 * `width` = largeur voulue ; la hauteur suit le format.
 */
export async function renderCreation(c: Creation, width?: number, paint?: PaintSource, accent?: string) {
  const { w: W, h: H } = FORMATS[c.format]
  const outW = Math.round(width ?? W)
  const k = outW / W
  const canvas = document.createElement('canvas')
  canvas.width = outW
  canvas.height = Math.round(H * k)
  const ctx = canvas.getContext('2d')!
  drawPaper(ctx, c.paper, canvas.width, canvas.height, W)
  ctx.scale(k, k)
  for (const l of c.layers) {
    if (l.hidden || l.opacity <= 0) continue
    ctx.save()
    ctx.globalAlpha = l.opacity
    if (l.kind === 'paint') {
      const src = paint?.(l) ?? l.image
      if (src) {
        const img = src instanceof Blob ? await blobImage(src) : src
        ctx.drawImage(img, 0, 0, W, H)
      }
    } else {
      const img = await prepareObject(l)
      applyObjectTransform(ctx, l)
      drawObjectLocal(ctx, l, img, accent)
    }
    ctx.restore()
  }
  return canvas
}

export const canvasBlob = (canvas: HTMLCanvasElement, type = 'image/png', q = 0.9) =>
  new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('toBlob'))), type, q))

/* ------------------------------------------------------------------ palette d'une photo */

/** 6 couleurs dominantes d'une image (quantification simple, triées par présence). */
export async function extractPalette(b: Blob, n = 6): Promise<string[]> {
  const img = await blobImage(b)
  const s = 64
  const cv = document.createElement('canvas')
  cv.width = s
  cv.height = s
  const c = cv.getContext('2d', { willReadFrequently: true })!
  c.drawImage(img, 0, 0, s, s)
  const d = c.getImageData(0, 0, s, s).data
  const buckets = new Map<number, { r: number; g: number; b: number; n: number }>()
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 128) continue
    const key = ((d[i] >> 5) << 6) | ((d[i + 1] >> 5) << 3) | (d[i + 2] >> 5)
    const e = buckets.get(key) ?? { r: 0, g: 0, b: 0, n: 0 }
    e.r += d[i]
    e.g += d[i + 1]
    e.b += d[i + 2]
    e.n++
    buckets.set(key, e)
  }
  const sorted = [...buckets.values()].sort((a, b) => b.n - a.n).map((e) => [e.r / e.n, e.g / e.n, e.b / e.n])
  const out: number[][] = []
  for (const col of sorted) {
    if (out.every((o) => Math.hypot(o[0] - col[0], o[1] - col[1], o[2] - col[2]) > 48)) out.push(col)
    if (out.length >= n) break
  }
  return out.map((col) => '#' + col.map((v) => Math.round(v).toString(16).padStart(2, '0')).join(''))
}
