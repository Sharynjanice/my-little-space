/* Saisons et lune, calculées sur l'appareil (aucun réseau). */

export type Season = 'spring' | 'summer' | 'autumn' | 'winter'

export const SEASON_NAMES: Record<Season, string> = {
  spring: 'Printemps',
  summer: 'Été',
  autumn: 'Automne',
  winter: 'Hiver',
}

/** Début (mois 0-11, jour) de chaque saison astronomique dans l'hémisphère nord. */
const STARTS: [Season, number, number][] = [
  ['spring', 2, 20],
  ['summer', 5, 21],
  ['autumn', 8, 22],
  ['winter', 11, 21],
]
const FLIP: Record<Season, Season> = { spring: 'autumn', summer: 'winter', autumn: 'spring', winter: 'summer' }

/** Saison du jour ; `lat` négative = hémisphère sud (saisons inversées). */
export function seasonOf(date = new Date(), lat = 45): Season {
  const m = date.getMonth()
  const d = date.getDate()
  let s: Season = 'winter'
  for (const [id, sm, sd] of STARTS) if (m > sm || (m === sm && d >= sd)) s = id
  return lat < 0 ? FLIP[s] : s
}

/** Nombre de jours depuis le début de la saison en cours. */
export function daysIntoSeason(date = new Date()): number {
  const y = date.getFullYear()
  const starts = STARTS.flatMap(([, m, d]) => [new Date(y - 1, m, d), new Date(y, m, d)]).filter((s) => s <= date)
  const last = starts.reduce((a, b) => (b > a ? b : a))
  return Math.floor((+date - +last) / 86_400_000)
}

/** Mois « vécu » pour les produits de saison : décalé de 6 mois dans l'hémisphère sud. */
export const produceMonth = (date = new Date(), lat = 45) => (lat < 0 ? (date.getMonth() + 6) % 12 : date.getMonth())

/* ------------------------------------------------------------------ lune */

const SYNODIC = 29.530588853
const NEW_MOON_REF = Date.UTC(2000, 0, 6, 18, 14)

export interface Moon {
  /** 0 = nouvelle lune, 0.5 = pleine lune, → 1 */
  phase: number
  /** part éclairée, 0..1 */
  illumination: number
  /** âge en jours */
  age: number
  name: string
  /** jours avant la prochaine pleine lune */
  toFull: number
}

const MOON_NAMES = [
  'Nouvelle lune',
  'Premier croissant',
  'Premier quartier',
  'Lune gibbeuse croissante',
  'Pleine lune',
  'Lune gibbeuse décroissante',
  'Dernier quartier',
  'Dernier croissant',
]

export function moonOf(date = new Date()): Moon {
  const days = (+date - NEW_MOON_REF) / 86_400_000
  const age = ((days % SYNODIC) + SYNODIC) % SYNODIC
  const phase = age / SYNODIC
  const illumination = (1 - Math.cos(2 * Math.PI * phase)) / 2
  const name = MOON_NAMES[Math.floor(phase * 8 + 0.5) % 8]
  const toFull = ((SYNODIC / 2 - age + SYNODIC) % SYNODIC)
  return { phase, illumination, age, name, toFull }
}

/** Partie éclairée de la lune (centre 0,0, rayon r) pour un `<path>` SVG. */
export function moonPath(phase: number, r: number): string {
  const waxing = phase < 0.5
  const rx = Math.abs(Math.cos(2 * Math.PI * phase)) * r
  // demi-disque éclairé : à droite quand elle croît, à gauche quand elle décroît
  const limb = `M0 ${-r}A${r} ${r} 0 0 ${waxing ? 1 : 0} 0 ${r}`
  // terminateur : de bas en haut, bombé côté lumière (croissant) ou côté ombre (gibbeuse)
  const crescent = phase < 0.25 || phase > 0.75
  const sweep = waxing ? (crescent ? 0 : 1) : crescent ? 1 : 0
  return `${limb}A${rx.toFixed(2)} ${r} 0 0 ${sweep} 0 ${-r}Z`
}
