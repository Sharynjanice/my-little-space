import { getBuildings, type BuildingId } from './buildings'
import { LAYOUTS } from '@/theme/layouts'
import { resolveTheme } from '@/theme/themes'
import type { ThemeId } from '@/theme/types'

export type ItemKind = 'furniture' | 'decor' | 'mascot' | 'living' | 'visitor'

/** Ce que l'on compte pour la déco vivante (fiches écrites dans les carnets). */
export type WritingMetric = 'readings' | 'recipes' | 'memories' | 'answers' | 'letters' | 'creations' | 'total'

/** Conditions de déblocage — extensible (étape 4 : nombre de fiches écrites, etc.). */
export type UnlockRule =
  | { type: 'default' }
  | { type: 'visit'; building: BuildingId }
  | { type: 'visitAtNight' }
  | { type: 'writing'; metric: WritingMetric; count: number }
  /** visiteur des émotions accueilli à la Maison */
  | { type: 'visitor' }

export interface ItemDef {
  id: string
  kind: ItemKind
  name: string
  /** Nom de fichier (catégorie déduite du kind). Mascottes : clé utilisée par mascotFile(). */
  file: string
  /** Largeur par défaut, en % de la largeur de la pièce (taille du canevas PNG, marges comprises). */
  width: number
  /** Hauteur du « pied » de l'objet dans son PNG (en %) : point d'ancrage sur le sol. */
  foot: number
  /** Position de pose par défaut (pied de l'objet), en % de la pièce. */
  spot: { x: number; y: number }
  /** 'wall' = accroché au mur, toujours derrière les objets posés au sol. */
  layer?: 'wall' | 'floor'
  unlock: UnlockRule
  /** Indice affiché sur un objet encore verrouillé */
  hint: string
  /** Thèmes qui dessinent cet objet (absent = tous). Ailleurs, il reste débloqué mais n'apparaît pas. */
  themes?: ThemeId[]
}

/**
 * Catalogue V1 : 8 meubles/déco + 4 mascottes. Pour arriver à 16+ objets il suffit
 * d'ajouter des lignes ici (et les PNG dans chaque thème) — aucune autre modification.
 */
export const ITEMS: ItemDef[] = [
  { id: 'armchair', kind: 'furniture', name: 'Fauteuil', file: 'furniture-armchair.png', width: 34, foot: 86, spot: { x: 64, y: 76 }, unlock: { type: 'default' }, hint: '', themes: ['vintage', 'sakura'] },
  { id: 'cushions', kind: 'decor', name: 'Coussins', file: 'decor-cushions.png', width: 20, foot: 82, spot: { x: 30, y: 85 }, unlock: { type: 'default' }, hint: '', themes: ['vintage', 'sakura'] },
  { id: 'vase', kind: 'decor', name: 'Vase fleuri', file: 'decor-vase.png', width: 12, foot: 92, spot: { x: 73, y: 51 }, unlock: { type: 'default' }, hint: '', themes: ['vintage', 'sakura'] },
  { id: 'framed-art', kind: 'decor', name: 'Herbier encadré', file: 'decor-framed-art.png', width: 14, foot: 85, spot: { x: 30, y: 40 }, layer: 'wall', unlock: { type: 'default' }, hint: '', themes: ['vintage', 'sakura'] },
  { id: 'tea-set', kind: 'decor', name: 'Service à thé', file: 'decor-tea-set.png', width: 14, foot: 85, spot: { x: 42, y: 78 }, unlock: { type: 'visit', building: 'bakery' }, hint: 'Visite la Boulangerie-Café', themes: ['vintage'] },
  { id: 'typewriter', kind: 'decor', name: 'Machine à écrire', file: 'decor-typewriter.png', width: 14, foot: 88, spot: { x: 61, y: 51 }, unlock: { type: 'visit', building: 'bookshop' }, hint: 'Visite la Librairie', themes: ['vintage', 'sakura'] },
  { id: 'globe', kind: 'decor', name: 'Globe', file: 'decor-globe.png', width: 13, foot: 90, spot: { x: 88, y: 55 }, unlock: { type: 'visit', building: 'greenhouse' }, hint: 'Visite la Serre Botanique', themes: ['vintage', 'sakura'] },
  { id: 'gramophone', kind: 'decor', name: 'Gramophone', file: 'decor-gramophone.png', width: 22, foot: 89, spot: { x: 52, y: 90 }, unlock: { type: 'visit', building: 'atelier' }, hint: 'Visite l’Atelier Créatif', themes: ['vintage', 'sakura'] },
  { id: 'lantern', kind: 'decor', name: 'Lanterne', file: 'decor-lantern.png', width: 13, foot: 83, spot: { x: 84, y: 88 }, unlock: { type: 'visit', building: 'bakery' }, hint: 'Visite la Boulangerie-Café', themes: ['sakura'] },
  { id: 'birdhouse', kind: 'decor', name: 'Nichoir', file: 'decor-birdhouse.png', width: 16, foot: 90, spot: { x: 18, y: 86 }, unlock: { type: 'visit', building: 'cottage' }, hint: 'Rentre à la Maison', themes: ['sakura'] },

  // Îlot minéral : sa propre collection, épurée et minérale
  { id: 'paper-lamp', kind: 'decor', name: 'Lampe en papier plissé', file: 'decor-paper-lamp.png', width: 20, foot: 81, spot: { x: 14, y: 88 }, unlock: { type: 'default' }, hint: '', themes: ['mineral'] },
  { id: 'stoneware-vase', kind: 'decor', name: 'Vase en grès', file: 'decor-stoneware-vase.png', width: 16, foot: 84, spot: { x: 56, y: 61 }, unlock: { type: 'default' }, hint: '', themes: ['mineral'] },
  { id: 'tea-tray', kind: 'decor', name: 'Plateau à thé en cèdre', file: 'decor-tea-tray.png', width: 18, foot: 71, spot: { x: 50, y: 98 }, unlock: { type: 'default' }, hint: '', themes: ['mineral'] },
  { id: 'candles', kind: 'decor', name: 'Bougies sculpturales', file: 'decor-candles.png', width: 13, foot: 75, spot: { x: 61, y: 77 }, unlock: { type: 'default' }, hint: '', themes: ['mineral'] },
  { id: 'hourglass', kind: 'decor', name: 'Sablier en verre soufflé', file: 'decor-hourglass.png', width: 10, foot: 79, spot: { x: 54, y: 76 }, unlock: { type: 'visit', building: 'bakery' }, hint: '', themes: ['mineral'] },
  { id: 'incense', kind: 'decor', name: 'Brûle-encens en laiton', file: 'decor-incense.png', width: 12, foot: 79, spot: { x: 44, y: 77 }, unlock: { type: 'visit', building: 'bakery' }, hint: '', themes: ['mineral'] },
  { id: 'magazine-rack', kind: 'decor', name: 'Porte-revues en cuir', file: 'decor-magazine-rack.png', width: 15, foot: 74, spot: { x: 72, y: 92 }, unlock: { type: 'visit', building: 'bookshop' }, hint: '', themes: ['mineral'] },
  { id: 'limestone-sculpture', kind: 'decor', name: 'Sculpture en calcaire', file: 'decor-limestone-sculpture.png', width: 12, foot: 75, spot: { x: 74, y: 61 }, unlock: { type: 'visit', building: 'bookshop' }, hint: '', themes: ['mineral'] },
  { id: 'terracotta-pot', kind: 'decor', name: 'Cache-pot en terre cuite', file: 'decor-terracotta-pot.png', width: 14, foot: 77, spot: { x: 26, y: 96 }, unlock: { type: 'visit', building: 'greenhouse' }, hint: '', themes: ['mineral'] },
  { id: 'fountain', kind: 'decor', name: 'Fontaine en travertin', file: 'decor-fountain.png', width: 22, foot: 82, spot: { x: 86, y: 92 }, unlock: { type: 'visit', building: 'greenhouse' }, hint: '', themes: ['mineral'] },
  { id: 'brass-mobile', kind: 'decor', name: 'Mobile laiton et pierre', file: 'decor-brass-mobile.png', width: 18, foot: 83, spot: { x: 30, y: 26 }, layer: 'wall', unlock: { type: 'visit', building: 'atelier' }, hint: '', themes: ['mineral'] },
  { id: 'organic-mirror', kind: 'decor', name: 'Miroir organique', file: 'decor-organic-mirror.png', width: 17, foot: 80, spot: { x: 86, y: 52 }, layer: 'wall', unlock: { type: 'visit', building: 'atelier' }, hint: '', themes: ['mineral'] },
  { id: 'rattan-screen', kind: 'decor', name: 'Paravent en rotin', file: 'decor-rattan-screen.png', width: 30, foot: 80, spot: { x: 90, y: 80 }, unlock: { type: 'visit', building: 'cottage' }, hint: '', themes: ['mineral'] },
  { id: 'wind-chime', kind: 'decor', name: 'Carillon en céramique', file: 'decor-wind-chime.png', width: 13, foot: 90, spot: { x: 46, y: 46 }, layer: 'wall', unlock: { type: 'visitAtNight' }, hint: '', themes: ['mineral'] },

  // Déco vivante : dessinée en code, elle grandit avec ce que tu écris (tous les thèmes)
  { id: 'book-stack', kind: 'living', name: 'Pile de livres lus', file: 'book-stack', width: 22, foot: 95, spot: { x: 22, y: 86 }, unlock: { type: 'writing', metric: 'readings', count: 1 }, hint: '' },
  { id: 'cake-stand', kind: 'living', name: 'Présentoir à douceurs', file: 'cake-stand', width: 20, foot: 95, spot: { x: 56, y: 62 }, unlock: { type: 'writing', metric: 'recipes', count: 1 }, hint: '' },
  { id: 'star-jar', kind: 'living', name: 'Bocal à étoiles', file: 'star-jar', width: 14, foot: 95, spot: { x: 42, y: 72 }, unlock: { type: 'writing', metric: 'answers', count: 3 }, hint: '' },
  { id: 'house-plant', kind: 'living', name: 'Plante qui pousse', file: 'house-plant', width: 26, foot: 95, spot: { x: 17, y: 96 }, unlock: { type: 'writing', metric: 'memories', count: 1 }, hint: '' },
  { id: 'letter-box', kind: 'living', name: 'Boîte à lettres du temps', file: 'letter-box', width: 18, foot: 95, spot: { x: 62, y: 92 }, unlock: { type: 'writing', metric: 'letters', count: 1 }, hint: '' },
  { id: 'garland', kind: 'living', name: 'Guirlande lumineuse', file: 'garland', width: 46, foot: 60, spot: { x: 50, y: 22 }, layer: 'wall', unlock: { type: 'writing', metric: 'total', count: 5 }, hint: '' },

  // Visiteurs des émotions : ils s'installent quand on les accueille (tous les thèmes)
  { id: 'visitor-bluetit', kind: 'visitor', name: 'Pépin la mésange', file: 'visitor-bluetit.png', width: 17, foot: 85, spot: { x: 64, y: 52 }, unlock: { type: 'visitor' }, hint: '' },
  { id: 'visitor-bear', kind: 'visitor', name: 'Miel l’ourson', file: 'visitor-bear.png', width: 18, foot: 91, spot: { x: 34, y: 86 }, unlock: { type: 'visitor' }, hint: '' },
  { id: 'visitor-hedgehog', kind: 'visitor', name: 'Noisette le hérisson', file: 'visitor-hedgehog.png', width: 17, foot: 85, spot: { x: 58, y: 90 }, unlock: { type: 'visitor' }, hint: '' },
  { id: 'visitor-mouse', kind: 'visitor', name: 'Grisette la souris', file: 'visitor-mouse.png', width: 14, foot: 90, spot: { x: 27, y: 74 }, unlock: { type: 'visitor' }, hint: '' },
  { id: 'visitor-fox', kind: 'visitor', name: 'Cannelle le renardeau', file: 'visitor-fox.png', width: 16, foot: 90, spot: { x: 64, y: 82 }, unlock: { type: 'visitor' }, hint: '' },
  { id: 'visitor-badger', kind: 'visitor', name: 'Barnabé le blaireau', file: 'visitor-badger.png', width: 16, foot: 86, spot: { x: 40, y: 72 }, unlock: { type: 'visitor' }, hint: '' },
  { id: 'visitor-rabbit', kind: 'visitor', name: 'Mirabelle la lapine', file: 'visitor-rabbit.png', width: 16, foot: 86, spot: { x: 54, y: 70 }, unlock: { type: 'visitor' }, hint: '' },

  { id: 'cat', kind: 'mascot', name: 'Chat', file: 'cat', width: 18, foot: 85, spot: { x: 46, y: 80 }, unlock: { type: 'default' }, hint: '' },
  { id: 'bear', kind: 'mascot', name: 'Ourson', file: 'bear', width: 20, foot: 89, spot: { x: 22, y: 89 }, unlock: { type: 'default' }, hint: '' },
  { id: 'mushroom', kind: 'mascot', name: 'Champignon', file: 'mushroom', width: 17, foot: 84, spot: { x: 78, y: 90 }, unlock: { type: 'visit', building: 'greenhouse' }, hint: 'Visite la Serre Botanique' },
  { id: 'ghost', kind: 'mascot', name: 'Fantôme', file: 'ghost', width: 17, foot: 80, spot: { x: 56, y: 66 }, unlock: { type: 'visitAtNight' }, hint: 'Visite un bâtiment la nuit…' },
]

/** Création de l'Atelier accrochée au mur de la Maison (id « creation:<id> »). */
const creationFrame = (id: string): ItemDef => ({
  id,
  kind: 'decor',
  name: 'Création encadrée',
  file: '',
  width: 15,
  foot: 100,
  spot: { x: 38 + Math.round(Math.random() * 24), y: 40 },
  layer: 'wall',
  unlock: { type: 'default' },
  hint: '',
})
export const isCreationFrame = (id: string) => id.startsWith('creation:')

export const getItem = (id: string) => (isCreationFrame(id) ? creationFrame(id) : ITEMS.find((i) => i.id === id))

/** « La Serre » → « la Serre » (en milieu de phrase) */
const lowerArticle = (name: string) => name.replace(/^(Le|La|Les|L’|L')/, (a) => a.toLowerCase())
/** « Le Cottage » → « au Cottage », « La Demeure » → « à la Demeure » */
export const toPlace = (name: string) =>
  name.startsWith('Le ') ? `au ${name.slice(3)}` : name.startsWith('Les ') ? `aux ${name.slice(4)}` : `à ${lowerArticle(name)}`

const WRITING_HINT: Record<WritingMetric, (n: number) => string> = {
  readings: (n) => (n > 1 ? `Note ${n} lectures` : 'Note ta première lecture'),
  recipes: (n) => (n > 1 ? `Écris ${n} recettes` : 'Écris ta première recette'),
  memories: (n) => (n > 1 ? `Garde ${n} souvenirs` : 'Garde ton premier souvenir'),
  answers: (n) => `Réponds ${n} fois à la question du jour`,
  letters: () => 'Écris une lettre à ton futur toi',
  creations: (n) => (n > 1 ? `Fais ${n} créations` : 'Fais ta première création'),
  total: (n) => `Remplis ${n} pages de tes carnets`,
}

/** Indice d'un objet verrouillé, avec le nom du lieu dans le thème courant. */
export function unlockHint(def: ItemDef, theme: ThemeId): string {
  const u = def.unlock
  if (u.type === 'visit') {
    const b = getBuildings(theme).find((x) => x.id === u.building)
    const name = b?.name ?? 'La Maison'
    return u.building === 'cottage' ? `Rentre ${toPlace(name)}` : `Visite ${lowerArticle(name)}`
  }
  if (u.type === 'visitAtNight') return 'Visite un lieu la nuit…'
  if (u.type === 'writing') return WRITING_HINT[u.metric](u.count)
  if (u.type === 'visitor') return 'Accueille ce visiteur quand il frappe à ta porte'
  return def.hint
}

/** Dossier d'images d'un objet (les visiteurs ont le leur, commun aux thèmes). */
export const itemCategory = (def: ItemDef) => (def.kind === 'visitor' ? 'visitors' : def.kind === 'furniture' ? 'furniture' : 'decor') as 'visitors' | 'furniture' | 'decor'

/** L'objet est-il dessiné dans ce thème ? */
export const itemInTheme = (def: ItemDef, theme: ThemeId) => !def.themes || def.themes.includes(resolveTheme(theme))

/** Catalogue visible dans un thème. */
export const itemsForTheme = (theme: ThemeId) => ITEMS.filter((i) => itemInTheme(i, theme))

/** Position de pose par défaut, adaptée à la pièce du thème. */
export const itemSpot = (def: ItemDef, theme: ThemeId) => LAYOUTS[resolveTheme(theme)].spots?.[def.id] ?? def.spot
export const DEFAULT_UNLOCKED = ITEMS.filter((i) => i.unlock.type === 'default').map((i) => i.id)

/** Objets débloqués par une visite (selon le bâtiment et l'heure). */
export function itemsUnlockedByVisit(building: BuildingId, isNight: boolean) {
  return ITEMS.filter(
    (i) =>
      (i.unlock.type === 'visit' && i.unlock.building === building) ||
      (i.unlock.type === 'visitAtNight' && isNight && building !== 'cottage'),
  ).map((i) => i.id)
}
