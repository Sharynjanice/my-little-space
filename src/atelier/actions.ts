import { db, stamp, today } from '@/db/db'
import { saveImage } from '@/lib/image'
import { emitMascotEvent } from '@/lib/mascotEvents'
import { useRoomStore } from '@/store/useRoomStore'
import { BASE, FORMATS, newLayerId, type Creation, type FormatId, type Layer, type PaintLayer, type PhotoLayer, type StickerLayer, type TextLayer } from './model'
import { canvasBlob, renderCreation } from './render'

/* ------------------------------------------------------------------ création en cours */

const CURRENT = 'mls:atelier-current'
export const getCurrentId = () => localStorage.getItem(CURRENT) ?? undefined
export const setCurrentId = (id?: string) => (id ? localStorage.setItem(CURRENT, id) : localStorage.removeItem(CURRENT))

/* ------------------------------------------------------------------ calques */

export const paintLayer = (name = 'Dessin 1', image?: Blob): PaintLayer => ({ id: newLayerId(), kind: 'paint', name, opacity: 1, image })

export async function photoLayer(image: Blob, x: number, y: number, widthPx: number, extra: Partial<PhotoLayer> = {}): Promise<PhotoLayer> {
  const bmp = await createImageBitmap(image)
  const aspect = bmp.height / bmp.width
  bmp.close()
  return { id: newLayerId(), kind: 'photo', name: 'Photo', opacity: 1, image, aspect, x, y, scale: widthPx / BASE.photo, rot: 0, frame: 'none', ...extra }
}

export const stickerLayer = (sticker: string, color: string, x: number, y: number, extra: Partial<StickerLayer> = {}): StickerLayer => ({
  id: newLayerId(),
  kind: 'sticker',
  name: 'Sticker',
  opacity: 1,
  sticker,
  color,
  x,
  y,
  scale: 1,
  rot: 0,
  ...extra,
})

export const textLayer = (text: string, x: number, y: number, extra: Partial<TextLayer> = {}): TextLayer => ({
  id: newLayerId(),
  kind: 'text',
  name: 'Texte',
  opacity: 1,
  text,
  font: 'carnet',
  color: '#4a3424',
  style: 'none',
  align: 'center',
  x,
  y,
  scale: 1,
  rot: 0,
  ...extra,
})

/* ------------------------------------------------------------------ créations */

export async function createCreation(format: FormatId, paper: string, layers?: Layer[], title = 'Sans titre') {
  const c: Creation = { ...stamp(), title, format, paper, layers: layers ?? [paintLayer()] }
  c.thumb = await canvasBlob(await renderCreation(c, 480), 'image/webp', 0.85)
  await db.creations.add(c)
  setCurrentId(c.id)
  return c.id
}

export type Template = 'blank' | 'collage' | 'scrapbook' | 'postcard' | 'moodboard'

export const TEMPLATES: { id: Template; label: string; hint: string; photos: number; format?: FormatId; paper?: string }[] = [
  { id: 'blank', label: 'Feuille blanche', hint: 'dessin, croquis, tout est permis', photos: 0 },
  { id: 'collage', label: 'Collage express', hint: 'tes photos en polaroïds, posées pour toi', photos: 6 },
  { id: 'scrapbook', label: 'Page de scrapbook', hint: 'photos scotchées, date et étiquettes', photos: 3, paper: 'kraft' },
  { id: 'postcard', label: 'Carte postale', hint: 'une photo, un petit mot', photos: 1, format: 'landscape', paper: 'creme' },
  { id: 'moodboard', label: 'Moodboard', hint: 'grille de photos + palette tirée des images', photos: 4, format: 'square', paper: 'creme' },
]

const rnd = (a: number, b: number) => a + Math.random() * (b - a)
const dateFr = () => new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })

/** Mise en page automatique d'un modèle avec les photos choisies. */
export async function buildTemplate(t: Template, format: FormatId, photos: Blob[], ink: string, accent: string, palette?: string[]): Promise<{ layers: Layer[]; title: string }> {
  const { w: W, h: H } = FORMATS[format]
  const layers: Layer[] = []
  const paint = paintLayer()
  if (t === 'blank') return { layers: [paint], title: 'Sans titre' }

  if (t === 'collage') {
    const n = photos.length
    const cols = n <= 2 ? 1 : 2
    const rows = Math.ceil(n / cols)
    const cw = W / cols
    const ch = (H * 0.82) / rows
    for (let i = 0; i < n; i++) {
      const col = i % cols
      const row = Math.floor(i / cols)
      const x = cw * (col + 0.5) + rnd(-30, 30)
      const y = H * 0.14 + ch * (row + 0.5) + rnd(-20, 20)
      const width = Math.min(cw * 0.78, ch * 0.7)
      layers.push(await photoLayer(photos[i], x, y, width, { frame: 'polaroid', rot: rnd(-7, 7) }))
    }
    layers.push(textLayer('mes petits bonheurs', W / 2, H * 0.07, { font: 'carnet', color: ink, scale: 1.3 }))
    layers.push(paint)
    return { layers, title: 'Collage' }
  }

  if (t === 'scrapbook') {
    const spots = [
      [0.32, 0.3, -5],
      [0.68, 0.52, 4],
      [0.36, 0.76, -2],
    ]
    for (let i = 0; i < photos.length; i++) {
      const [px, py, r] = spots[i % spots.length]
      layers.push(await photoLayer(photos[i], W * px, H * py, W * 0.5, { frame: 'tape', rot: r + rnd(-2, 2) }))
    }
    layers.push(textLayer(dateFr(), W * 0.72, H * 0.1, { font: 'machine', color: ink, style: 'label', scale: 0.7, rot: 3 }))
    layers.push(stickerLayer('stamp:blossom', accent, W * 0.84, H * 0.84, { scale: 0.8, rot: 10 }))
    layers.push(stickerLayer('stamp:sparkles', accent, W * 0.12, H * 0.08, { scale: 0.5 }))
    layers.push(paint)
    return { layers, title: 'Page de scrapbook' }
  }

  if (t === 'postcard') {
    if (photos[0]) layers.push(await photoLayer(photos[0], W * 0.3, H * 0.5, W * 0.46, { frame: 'shadow', rot: -3 }))
    layers.push(textLayer('Bons baisers de…', W * 0.73, H * 0.3, { font: 'calligraphie', color: ink, scale: 0.95 }))
    layers.push(textLayer('Écris ton petit mot ici\navec tes mots à toi', W * 0.73, H * 0.55, { font: 'carnet', color: ink, scale: 0.8 }))
    layers.push(stickerLayer('stamp:frame', accent, W * 0.88, H * 0.14, { scale: 0.7 }))
    layers.push(stickerLayer('stamp:heart', accent, W * 0.88, H * 0.14, { scale: 0.35 }))
    layers.push(paint)
    return { layers, title: 'Carte postale' }
  }

  // moodboard : grille 2×2 + palette
  const cell = W * 0.42
  const pos = [
    [0.27, 0.27],
    [0.73, 0.27],
    [0.27, 0.69],
    [0.73, 0.69],
  ]
  for (let i = 0; i < Math.min(4, photos.length); i++) {
    layers.push(await photoLayer(photos[i], W * pos[i][0], H * pos[i][1], cell, { frame: 'none' }))
  }
  const colors = palette?.length ? palette : [accent, ink]
  colors.slice(0, 6).forEach((col, i) => {
    layers.push(stickerLayer('stamp:pebble', col, W * (0.12 + i * 0.152), H * 0.93, { scale: 0.42 }))
  })
  layers.push(textLayer('moodboard', W / 2, H * 0.05, { font: 'moderne', color: ink, scale: 0.7 }))
  layers.push(paint)
  return { layers, title: 'Moodboard' }
}

export async function duplicateCreation(id: string) {
  const c = await db.creations.get(id)
  if (!c) return
  const copy: Creation = { ...c, ...stamp(), title: `${c.title} (copie)`, layers: c.layers.map((l) => ({ ...l, id: newLayerId() })) }
  await db.creations.add(copy)
  return copy.id
}

export async function deleteCreation(id: string) {
  await db.creations.delete(id)
  if (getCurrentId() === id) setCurrentId(undefined)
  // retire les cadres accrochés dans la Maison (tous thèmes)
  const key = `creation:${id}`
  const s = useRoomStore.getState()
  useRoomStore.setState({
    placed: s.placed.filter((p) => p.itemId !== key),
    byTheme: Object.fromEntries(Object.entries(s.byTheme).map(([t, list]) => [t, list?.filter((p) => p.itemId !== key)])),
  })
}

/** Ouvre une image (croquis du moodboard…) comme nouvelle création, dans un calque de dessin. */
export async function creationFromImage(image: Blob, title: string) {
  const { w, h } = FORMATS.portrait
  const bmp = await createImageBitmap(image)
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  const s = Math.min(w / bmp.width, h / bmp.height)
  cv.getContext('2d')!.drawImage(bmp, (w - bmp.width * s) / 2, (h - bmp.height * s) / 2, bmp.width * s, bmp.height * s)
  bmp.close()
  const blob = await canvasBlob(cv, 'image/webp', 0.92)
  return createCreation('portrait', 'creme', [paintLayer('Dessin 1', blob)], title)
}

/** Ancien brouillon du dessin (avant l'étape E) → première création. */
export async function migrateOldDraft() {
  const d = await db.drafts.get('studio')
  if (!d) return
  await creationFromImage(d.image, 'Mon dessin')
  await db.drafts.delete('studio')
}

/* ------------------------------------------------------------------ export et envois */

const fileName = (c: Creation) => `${(c.title || 'creation').toLowerCase().replace(/[^a-z0-9à-ÿ]+/gi, '-').replace(/^-|-$/g, '')}-${today()}.png`

export async function exportCreation(c: Creation, accent?: string) {
  const canvas = await renderCreation(c, undefined, undefined, accent)
  await saveImage(await canvasBlob(canvas, 'image/png'), fileName(c))
  emitMascotEvent('creation')
}

/** Image légère pour les carnets (WebP, 1200 px max). */
export async function creationImage(c: Creation, accent?: string) {
  const { w, h } = FORMATS[c.format]
  const width = Math.min(w, (w / Math.max(w, h)) * 1200)
  return canvasBlob(await renderCreation(c, width, undefined, accent), 'image/webp', 0.86)
}

export type SendTarget = { kind: 'house' } | { kind: 'board' } | { kind: 'memory' } | { kind: 'reading'; id?: string } | { kind: 'recipe'; id?: string }

export async function sendCreation(c: Creation, target: SendTarget, accent?: string) {
  if (target.kind === 'house') {
    useRoomStore.getState().add(`creation:${c.id}`)
    emitMascotEvent('itemPlaced')
    return
  }
  const image = await creationImage(c, accent)
  const title = c.title && c.title !== 'Sans titre' ? c.title : ''
  if (target.kind === 'board') await db.board.add({ ...stamp(), type: 'sketch', image, text: '', tilt: Math.round(Math.random() * 6 - 3) })
  else if (target.kind === 'memory') await db.memories.add({ ...stamp(), photos: [image], date: today(), place: '', caption: title })
  else if (target.kind === 'reading') {
    if (target.id) await db.readings.update(target.id, { cover: image, updatedAt: Date.now() })
    else await db.readings.add({ ...stamp(), title, author: '', cover: image, rating: 0, quotes: [], notes: '' })
  } else if (target.kind === 'recipe') {
    if (target.id) await db.recipes.update(target.id, { photo: image, updatedAt: Date.now() })
    else await db.recipes.add({ ...stamp(), title, photo: image, prepTime: '', ingredients: [], steps: [] })
  }
  emitMascotEvent('creation')
}
