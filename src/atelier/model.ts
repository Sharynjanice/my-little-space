/**
 * Modèle d'une création de l'Atelier : une feuille (format + papier) et une pile de calques.
 *  - calque « dessin » : pixels (Blob WebP transparent, à la taille de la feuille) ;
 *  - calques « objet » : photo, sticker ou texte, déplaçables / tournables / redimensionnables.
 * Les coordonnées sont en pixels de la feuille (indépendantes de l'écran) → export net.
 */

export type FormatId = 'portrait' | 'square' | 'story' | 'landscape'

export const FORMATS: Record<FormatId, { w: number; h: number; label: string }> = {
  portrait: { w: 1200, h: 1600, label: 'Page' },
  square: { w: 1400, h: 1400, label: 'Carré' },
  story: { w: 1080, h: 1920, label: 'Story' },
  landscape: { w: 1600, h: 1200, label: 'Carte postale' },
}

interface LayerBase {
  id: string
  name: string
  hidden?: boolean
  /** 0..1 */
  opacity: number
}

export interface PaintLayer extends LayerBase {
  kind: 'paint'
  image?: Blob
}

interface ObjectBase extends LayerBase {
  /** centre de l'objet, en px de la feuille */
  x: number
  y: number
  /** multiplicateur de la taille de base de l'objet */
  scale: number
  /** degrés */
  rot: number
  flip?: boolean
}

export type PhotoFrame = 'none' | 'polaroid' | 'tape' | 'round' | 'shadow'

export interface PhotoLayer extends ObjectBase {
  kind: 'photo'
  image: Blob
  /** hauteur / largeur de l'image */
  aspect: number
  frame: PhotoFrame
}

export interface StickerLayer extends ObjectBase {
  kind: 'sticker'
  /** 'stamp:heart' (tampon dessiné, colorable) ou 'sprite:<catégorie>/<fichier>' (illustration du thème) */
  sticker: string
  color: string
}

export type FontId = 'plume' | 'machine' | 'carnet' | 'elegante' | 'calligraphie' | 'moderne' | 'ronde'
export type TextStyle = 'none' | 'label' | 'tape' | 'bubble'

export interface TextLayer extends ObjectBase {
  kind: 'text'
  text: string
  font: FontId
  color: string
  style: TextStyle
  align: 'left' | 'center' | 'right'
}

export type ObjectLayer = PhotoLayer | StickerLayer | TextLayer
export type Layer = PaintLayer | ObjectLayer

export interface Creation {
  id: string
  createdAt: number
  updatedAt: number
  title: string
  format: FormatId
  paper: string
  /** du fond vers le dessus */
  layers: Layer[]
  /** miniature (galerie, cadre dans la Maison) */
  thumb?: Blob
}

export const isObject = (l: Layer): l is ObjectLayer => l.kind !== 'paint'

/** Taille de base des objets (px de feuille, à scale = 1). */
export const BASE = { photo: 560, sticker: 260, text: 72 }

export const FONTS: Record<FontId, { label: string; family: string; weight: number; adjust: number }> = {
  plume: { label: 'Plume', family: "'EB Garamond', Georgia, serif", weight: 400, adjust: 1 },
  elegante: { label: 'Élégante', family: "'Cormorant Garamond', Georgia, serif", weight: 600, adjust: 1.1 },
  moderne: { label: 'Moderne', family: "'Jost', 'Helvetica Neue', sans-serif", weight: 500, adjust: 0.92 },
  ronde: { label: 'Ronde', family: "'Quicksand', 'Helvetica Neue', sans-serif", weight: 500, adjust: 0.92 },
  machine: { label: 'Machine', family: "'Courier Prime', 'Courier New', monospace", weight: 400, adjust: 0.9 },
  carnet: { label: 'Carnet', family: "'Caveat', cursive", weight: 500, adjust: 1.25 },
  calligraphie: { label: 'Calligraphie', family: "'Dancing Script', cursive", weight: 500, adjust: 1.15 },
}

export const TEXT_LINE = 1.2

export const newLayerId = () => (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`) as string
