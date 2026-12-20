import type { MascotId } from '@/store/useProfileStore'
import type { ThemeId } from '@/theme/types'
import { flatten, momentOf, type DialogueLine, type MascotEvent, type Place } from './types'
import { core } from './core'
import { vintage } from './vintage'
import { sakura } from './sakura'
import { mineral } from './mineral'

export type { DialogueLine, MascotEvent, Place } from './types'

let LINES: DialogueLine[] = [
  ...flatten('*', core),
  ...flatten('vintage', vintage),
  ...flatten('sakura', sakura),
  ...flatten('mineral', mineral),
]

/** Ajout de répliques venues d'ailleurs (JSON, base, génération…) sans toucher au code. */
export function registerLines(lines: DialogueLine[]) {
  LINES = [...LINES, ...lines]
  bags.clear()
}

export interface LineContext {
  place?: Place
  event?: MascotEvent
  date?: Date
}

/** Les répliques de la personnalité (tous thèmes) + celles de l'ambiance du thème. */
function candidates(mascot: MascotId, theme: ThemeId, asleep: boolean, ctx: LineContext) {
  const state = asleep ? 'asleep' : 'awake'
  const mine = LINES.filter(
    (l) => (l.theme === '*' || l.theme === theme) && l.state === state && (l.mascot === mascot || l.mascot === '*'),
  )
  if (ctx.event) {
    const ev = mine.filter((l) => l.event === ctx.event)
    // réplique propre à la mascotte d'abord, sinon générique
    const own = ev.filter((l) => l.mascot === mascot)
    if (own.length || ev.length) return own.length ? own : ev
  }
  const moment = momentOf(ctx.date)
  return mine
    .filter((l) => !l.event && (!l.place || l.place === ctx.place) && (!l.moment || l.moment === moment))
    .map((l) => ({
      ...l,
      // le contexte (lieu, heure) et la personnalité propre passent devant les répliques génériques
      weight: (l.weight ?? 1) * (l.place || l.moment ? 3 : 1) * (l.mascot === mascot ? 2 : 1),
    }))
}

/** Sacs de tirage : pas de répétition tant que toutes les répliques n'ont pas été dites. */
const bags = new Map<string, DialogueLine[]>()
let last = ''

export function pickLine(mascot: MascotId, theme: ThemeId, asleep: boolean, name: string, ctx: LineContext = {}): string {
  const key = `${mascot}|${theme}|${asleep}|${ctx.event ?? ''}|${ctx.place ?? ''}|${momentOf(ctx.date)}`
  let bag = bags.get(key)
  if (!bag?.length) {
    bag = candidates(mascot, theme, asleep, ctx).flatMap((l) => Array(l.weight ?? 1).fill(l))
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[bag[i], bag[j]] = [bag[j], bag[i]]
    }
    bags.set(key, bag)
  }
  let line = bag.pop()
  // pas deux fois la même d'affilée (les poids dupliquent des lignes dans le sac)
  while (line && line.text === last && bag.length) line = bag.pop()
  last = line?.text ?? ''
  return (line?.text ?? '…').replaceAll('{name}', name || 'toi')
}

/** Nombre de répliques disponibles (pour les tests et le README). */
