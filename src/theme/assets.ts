import type { AssetCategory } from './types'

/**
 * Manifeste des noms de fichiers (identiques dans chaque thème).
 * Les composants n'écrivent jamais un chemin à la main : ils passent par ces constantes
 * + getThemeAsset(), ce qui évite les fautes de frappe et permet le changement de thème.
 */
export const ASSET_FILES = {
  map: { world: 'map-world.png' },
  buildings: {
    cottage: 'building-cottage.png',
    bakery: 'building-bakery-cafe.png',
    bookshop: 'building-bookshop.png',
    greenhouse: 'building-greenhouse.png',
    atelier: 'building-atelier.png',
  },
  ui: {
    back: 'ui-icon-back.png',
    map: 'ui-icon-map.png',
    journal: 'ui-icon-journal.png',
    inventory: 'ui-icon-inventory.png',
    mascots: 'ui-icon-mascots.png',
    dayNight: 'ui-icon-day-night.png',
    add: 'ui-icon-add.png',
    close: 'ui-icon-close.png',
  },
} as const satisfies Partial<Record<AssetCategory, Record<string, string>>>

/** Nom du fichier d'intérieur, ex. interiorFile('bakery', true) → 'interior-bakery-night.jpeg' */
export const interiorFile = (key: string, isNight: boolean) =>
  `interior-${key}-${isNight ? 'night' : 'day'}.jpeg`

/** Nom du fichier de mascotte, ex. mascotFile('cat', true) → 'mascot-cat-sleep.png' */
export const mascotFile = (key: string, sleeping: boolean) =>
  `mascot-${key}${sleeping ? '-sleep' : ''}.png`
