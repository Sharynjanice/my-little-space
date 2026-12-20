import type { BuildingId } from '@/data/buildings'
import type { MascotId } from '@/store/useProfileStore'
import type { ThemeId } from '@/theme/types'

/**
 * Répliques des mascottes.
 *  - {name} est remplacé par le prénom (ou « toi »).
 *  - awake = mascotte éveillée ; asleep = elle dort (nuit).
 *  - Une réplique peut être liée à un lieu, à un moment de la journée ou à une action :
 *    elle n'est alors dite que dans ce contexte (et y est favorisée).
 * Une ligne peut aussi venir d'un JSON, d'une base ou d'une génération : registerLines().
 */
export type DialogueCategory = 'cosy' | 'funny' | 'trivia'
export type MascotState = 'awake' | 'asleep'
/** Lieu où la mascotte parle : un des 5 bâtiments, ou la carte (accueil) */
export type Place = BuildingId | 'map'
/** morning 5-11 h · afternoon 11-18 h · evening 18-22 h · night 22-5 h */
export type Moment = 'morning' | 'afternoon' | 'evening' | 'night'
/** Actions de l'utilisateur auxquelles une mascotte peut réagir */
export type MascotEvent =
  | 'hello' // arrivée dans l'app
  | 'unlock' // objet débloqué
  | 'newEntry' // nouvelle fiche dans un carnet
  | 'photo' // photo ajoutée
  | 'creation' // dessin / création épinglée
  | 'itemPlaced' // objet posé dans la Maison
  | 'themeChanged' // nouveau thème
  | 'moodBright' // météo de l'humeur : soleil, éclaircies, arc-en-ciel
  | 'moodGrey' // nuageux, brume, neige
  | 'moodStorm' // pluie, orage
  | 'dailyAnswered' // question du jour remplie
  | 'letterSealed' // lettre au futur scellée
  | 'letterOpened' // lettre au futur ouverte
  | 'teaReady' // fin de la pause thé
  | 'watered' // plante de la serre arrosée
  | 'skySun' // vrai ciel : grand soleil
  | 'skyRain' // vrai ciel : pluie, bruine, orage
  | 'skySnow' // vrai ciel : neige
  | 'fullMoon' // pleine lune ce soir
  | 'newSeason' // une nouvelle saison commence
  | 'seasonal' // recette ou ingrédient de saison
  | 'visitor' // un visiteur des émotions s'installe à la Maison
  | 'pigeon' // Plume apporte un pli d'un·e ami·e

export interface DialogueLine {
  text: string
  /** '*' = toutes les mascottes */
  mascot: MascotId | '*'
  /** '*' = tous les thèmes (banque de personnalité) */
  theme: ThemeId | '*'
  state: MascotState
  category: DialogueCategory
  place?: Place
  moment?: Moment
  event?: MascotEvent
  /** poids relatif (défaut 1) */
  weight?: number
}

/** Forme d'écriture confortable d'une banque de répliques (par mascotte). */
export interface MascotBank {
  awake?: Partial<Record<DialogueCategory, string[]>>
  places?: Partial<Record<Place, string[]>>
  moments?: Partial<Record<Moment, string[]>>
  events?: Partial<Record<MascotEvent, string[]>>
  asleep?: string[]
}
export type ThemeScript = Partial<Record<MascotId | '*', MascotBank>>

export function flatten(theme: ThemeId | '*', script: ThemeScript): DialogueLine[] {
  const out: DialogueLine[] = []
  for (const [mascot, s] of Object.entries(script) as [MascotId | '*', MascotBank][]) {
    const base = { mascot, theme, state: 'awake' as const, category: 'cosy' as const }
    for (const [category, lines] of Object.entries(s.awake ?? {}) as [DialogueCategory, string[]][])
      for (const text of lines) out.push({ ...base, text, category })
    for (const [place, lines] of Object.entries(s.places ?? {}) as [Place, string[]][])
      for (const text of lines) out.push({ ...base, text, place })
    for (const [moment, lines] of Object.entries(s.moments ?? {}) as [Moment, string[]][])
      for (const text of lines) out.push({ ...base, text, moment })
    for (const [event, lines] of Object.entries(s.events ?? {}) as [MascotEvent, string[]][])
      for (const text of lines) out.push({ ...base, text, event })
    for (const text of s.asleep ?? []) out.push({ ...base, text, state: 'asleep' })
  }
  return out
}

export function momentOf(date = new Date()): Moment {
  const h = date.getHours()
  return h >= 5 && h < 11 ? 'morning' : h >= 11 && h < 18 ? 'afternoon' : h >= 18 && h < 22 ? 'evening' : 'night'
}
