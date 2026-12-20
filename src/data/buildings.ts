import { ASSET_FILES } from '@/theme/assets'
import { LAYOUTS } from '@/theme/layouts'
import { resolveTheme } from '@/theme/themes'
import type { ThemeId } from '@/theme/types'

export type BuildingId = 'cottage' | 'bakery' | 'bookshop' | 'greenhouse' | 'atelier'

export interface BuildingDef {
  id: BuildingId
  name: string
  subtitle: string
  /** Fichier du bâtiment sur la carte */
  file: string
  /** Clé des intérieurs : interior-<interiorKey>-day.jpeg */
  interiorKey: string
  /**
   * Position sur map-world, en % de la carte (identique pour tous les thèmes).
   * x / y = centre de l'image du bâtiment ; width = largeur en % de la largeur de la carte.
   */
  map: { x: number; y: number; width: number }
  /**
   * Zone tactile réelle, en % de l'image du bâtiment (les PNG ont des marges transparentes) :
   * évite qu'un clic dans le vide ouvre le mauvais bâtiment.
   */
  hitbox: Rect
  /** Point de l'intérieur à centrer à l'ouverture sur téléphone portrait (x en % de l'image). */
  interiorFocusX: number
  /**
   * Carnet / outil du bâtiment (absent pour le cottage, qui est la pièce modulable).
   * hotspot = zone transparente cliquable sur l'objet central, en % de l'intérieur 1752×2336,
   * identique en jour et en nuit (images alignées) et pour tous les thèmes.
   */
  notebook?: { title: string; hotspot: Rect }
}

/** Rectangle en % : left / top / width / height */
export interface Rect {
  left: number
  top: number
  width: number
  height: number
}

const DEFAULT_HITBOX = { left: 12, top: 14, width: 76, height: 74 }

/**
 * Valeurs par défaut calées sur les clairières numérotées de map-world.png
 * (1 = bas de la carte … 5 = haut). Ajustables librement : activez ?debug=1 pour voir
 * les zones et lire les coordonnées % d'un toucher.
 */
export const BUILDINGS: BuildingDef[] = [
  {
    id: 'cottage',
    name: 'La Maison',
    subtitle: 'Ma pièce à décorer',
    file: ASSET_FILES.buildings.cottage,
    interiorKey: 'cottage',
    map: { x: 37, y: 74, width: 40 },
    hitbox: DEFAULT_HITBOX,
    interiorFocusX: 40,
  },
  {
    id: 'bakery',
    name: 'Boulangerie-Café',
    subtitle: 'Carnet de recettes',
    file: ASSET_FILES.buildings.bakery,
    interiorKey: 'bakery',
    map: { x: 71, y: 62, width: 38 },
    hitbox: DEFAULT_HITBOX,
    interiorFocusX: 62,
    notebook: { title: 'Carnet de recettes', hotspot: { left: 54, top: 57, width: 20, height: 9 } },
  },
  {
    id: 'bookshop',
    name: 'Librairie',
    subtitle: 'Journal de lecture',
    file: ASSET_FILES.buildings.bookshop,
    interiorKey: 'bookshop',
    map: { x: 27, y: 46, width: 38 },
    hitbox: DEFAULT_HITBOX,
    interiorFocusX: 42,
    notebook: { title: 'Journal de lecture', hotspot: { left: 25, top: 56, width: 20, height: 9 } },
  },
  {
    id: 'greenhouse',
    name: 'Serre Botanique',
    subtitle: 'Album scrapbook',
    file: ASSET_FILES.buildings.greenhouse,
    interiorKey: 'greenhouse',
    map: { x: 74, y: 34, width: 36 },
    hitbox: { left: 10, top: 18, width: 80, height: 68 },
    interiorFocusX: 45,
    notebook: { title: 'Album scrapbook', hotspot: { left: 31, top: 61, width: 23, height: 10 } },
  },
  {
    id: 'atelier',
    name: 'Atelier Créatif',
    subtitle: 'Studio & moodboard',
    file: ASSET_FILES.buildings.atelier,
    interiorKey: 'atelier',
    map: { x: 36, y: 20, width: 36 },
    hitbox: DEFAULT_HITBOX,
    interiorFocusX: 48,
    notebook: { title: 'Studio & moodboard', hotspot: { left: 32, top: 36, width: 28, height: 30 } },
  },
]

/**
 * Noms et petite description des 5 lieux selon le thème : mêmes fonctions, ambiance différente.
 * (Le titre du carnet, lui, reste descriptif : « Carnet de recettes »…)
 */
export const PLACE_NAMES: Record<ThemeId, Record<BuildingId, { name: string; subtitle: string }>> = {
  vintage: {
    cottage: { name: 'Le Cottage', subtitle: 'Ma pièce à décorer' },
    bakery: { name: 'Le Salon d’antan', subtitle: 'Recettes de grand-mère' },
    bookshop: { name: 'La Salle de lecture', subtitle: 'Journal de lecture' },
    greenhouse: { name: 'Le Jardin d’hiver', subtitle: 'Herbier & souvenirs' },
    atelier: { name: 'L’Atelier d’artiste', subtitle: 'Croquis & moodboard' },
  },
  sakura: {
    cottage: { name: 'La Demeure', subtitle: 'Mon cocon à décorer' },
    bakery: { name: 'La Maison du thé', subtitle: 'Recettes & pauses thé' },
    bookshop: { name: 'La Bibliothèque des pétales', subtitle: 'Lectures en fleurs' },
    greenhouse: { name: 'Le Jardin sakura', subtitle: 'Album de souvenirs' },
    atelier: { name: 'L’Atelier des songes', subtitle: 'Rêves, croquis & moodboard' },
  },
  mineral: {
    cottage: { name: 'La Maison', subtitle: 'Mon refuge à décorer' },
    bakery: { name: 'Le Salon de thé', subtitle: 'Recettes & rituels' },
    bookshop: { name: 'La Bibliothèque', subtitle: 'Lectures & notes' },
    greenhouse: { name: 'La Serre', subtitle: 'Souvenirs qui poussent' },
    atelier: { name: 'L’Atelier', subtitle: 'Créer, coller, dessiner' },
  },
}

/** Bâtiments avec la mise en page du thème (positions sur la carte, carnet dans l'intérieur). */
export function getBuildings(theme: ThemeId): BuildingDef[] {
  const t = resolveTheme(theme)
  const layout = LAYOUTS[t].buildings
  return BUILDINGS.map((base) => {
    const b = { ...base, ...PLACE_NAMES[t][base.id] }
    const l = layout?.[b.id]
    if (!l) return b
    return {
      ...b,
      map: l.map,
      hitbox: l.hitbox ?? b.hitbox,
      interiorFocusX: l.interiorFocusX,
      notebook: b.notebook && { ...b.notebook, hotspot: l.hotspot ?? b.notebook.hotspot },
    }
  })
}


