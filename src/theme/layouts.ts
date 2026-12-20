import type { BuildingId, Rect } from '@/data/buildings'
import type { ThemeId } from './types'

/**
 * Mise en page propre à chaque thème : chaque pack d'illustrations a sa propre carte
 * (clairières à des endroits différents) et ses propres intérieurs (carnet posé ailleurs).
 * Tout est en % de l'image → identique sur tous les écrans.
 * Un thème sans entrée ici reprend la mise en page vintage (valeurs de data/buildings.ts).
 */
export interface BuildingLayout {
  /** x / y = centre de l'image du bâtiment ; width = largeur en % de la carte */
  map: { x: number; y: number; width: number }
  hitbox?: Rect
  /** Point de l'intérieur à centrer à l'ouverture sur téléphone */
  interiorFocusX: number
  /** Zone du carnet dans l'intérieur */
  hotspot?: Rect
}

export interface ThemeLayout {
  /** Dimensions natives de la carte (et des intérieurs si interiorScene est absent) */
  scene: { width: number; height: number }
  /** Dimensions natives des intérieurs, si elles diffèrent de la carte */
  interiorScene?: { width: number; height: number }
  /** Objets posés d'office à la première visite de la Maison dans ce thème */
  starter?: string[]
  /**
   * Facteur appliqué à la largeur des objets de la pièce (définie en % de la largeur
   * d'une pièce vintage 3:4). Une pièce 4:3 est ~1,78× plus large : 0,5625 garde la même taille à l'écran.
   */
  itemScale: number
  /** Position initiale propre au thème (pied de l'objet, en %) */
  spots?: Partial<Record<string, { x: number; y: number }>>
  /** Carte : position du panoramique à l'ouverture (% du défilement) */
  mapPanX?: number
  buildings?: Partial<Record<BuildingId, BuildingLayout>>
}

const VINTAGE: ThemeLayout = { scene: { width: 1752, height: 2336 }, itemScale: 1, mapPanX: 40 }

const SAKURA: ThemeLayout = {
  scene: { width: 2336, height: 1752 },
  itemScale: 0.5625,
  mapPanX: 50,
  buildings: {
    cottage: { map: { x: 51, y: 49, width: 22 }, interiorFocusX: 45 },
    bakery: { map: { x: 80, y: 69, width: 21 }, interiorFocusX: 56, hotspot: { left: 46, top: 77, width: 21, height: 13 } },
    bookshop: { map: { x: 23, y: 26, width: 20 }, interiorFocusX: 52, hotspot: { left: 45, top: 64, width: 17, height: 11 } },
    greenhouse: { map: { x: 28, y: 70, width: 21 }, interiorFocusX: 53, hotspot: { left: 43, top: 62, width: 20, height: 14 } },
    atelier: { map: { x: 77, y: 26, width: 20 }, interiorFocusX: 47, hotspot: { left: 40, top: 36, width: 15, height: 26 } },
  },
  spots: {
    armchair: { x: 38, y: 89 },
    cushions: { x: 22, y: 90 },
    vase: { x: 48, y: 48 },
    'framed-art': { x: 12, y: 24 },
    typewriter: { x: 63, y: 58 },
    globe: { x: 6, y: 58 },
    gramophone: { x: 28, y: 89 },
    lantern: { x: 86, y: 90 },
    birdhouse: { x: 18, y: 88 },
    cat: { x: 60, y: 86 },
    'visitor-bluetit': { x: 52, y: 62 },
    'visitor-bear': { x: 40, y: 92 },
    'visitor-hedgehog': { x: 54, y: 94 },
    'visitor-mouse': { x: 33, y: 92 },
    'visitor-fox': { x: 58, y: 86 },
    'visitor-badger': { x: 47, y: 84 },
    'visitor-rabbit': { x: 36, y: 80 },
    bear: { x: 50, y: 90 },
    mushroom: { x: 70, y: 90 },
    ghost: { x: 52, y: 74 },
  },
}

const MINERAL: ThemeLayout = {
  scene: { width: 2336, height: 1752 },
  interiorScene: { width: 2048, height: 2048 },
  itemScale: 0.75,
  mapPanX: 50,
  starter: ['paper-lamp', 'stoneware-vase'],
  buildings: {
    cottage: { map: { x: 50, y: 48, width: 17 }, hitbox: { left: 12, top: 24, width: 76, height: 58 }, interiorFocusX: 45 },
    bakery: { map: { x: 22.5, y: 46, width: 17 }, interiorFocusX: 60, hotspot: { left: 64, top: 53, width: 11, height: 16 } },
    bookshop: { map: { x: 50, y: 20, width: 17 }, interiorFocusX: 52, hotspot: { left: 47, top: 72, width: 13, height: 9 } },
    greenhouse: { map: { x: 77.5, y: 46, width: 17 }, interiorFocusX: 64, hotspot: { left: 64, top: 76, width: 17, height: 9 } },
    atelier: { map: { x: 50, y: 67, width: 17 }, interiorFocusX: 36, hotspot: { left: 24, top: 49, width: 16, height: 21 } },
  },
  spots: {
    fountain: { x: 86, y: 92 },
    'visitor-bluetit': { x: 48, y: 62 },
    'visitor-bear': { x: 36, y: 90 },
    'visitor-hedgehog': { x: 52, y: 96 },
    'visitor-mouse': { x: 30, y: 94 },
    'visitor-fox': { x: 60, y: 90 },
    'visitor-badger': { x: 44, y: 86 },
    'visitor-rabbit': { x: 58, y: 80 },
    'paper-lamp': { x: 24, y: 84 },
    'stoneware-vase': { x: 56, y: 61 },
    'rattan-screen': { x: 90, y: 80 },
    incense: { x: 44, y: 77 },
    'brass-mobile': { x: 30, y: 26 },
    'organic-mirror': { x: 86, y: 52 },
    candles: { x: 61, y: 77 },
    'wind-chime': { x: 46, y: 46 },
    'magazine-rack': { x: 72, y: 92 },
    'tea-tray': { x: 50, y: 98 },
    'limestone-sculpture': { x: 74, y: 61 },
    'terracotta-pot': { x: 26, y: 96 },
    hourglass: { x: 54, y: 76 },
    cat: { x: 50, y: 90 },
    bear: { x: 33, y: 93 },
    mushroom: { x: 63, y: 95 },
    ghost: { x: 60, y: 72 },
  },
}

export const LAYOUTS: Record<ThemeId, ThemeLayout> = { vintage: VINTAGE, sakura: SAKURA, mineral: MINERAL }
