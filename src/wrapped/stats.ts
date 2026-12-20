import { db, type Recipe, type Reading } from '@/db/db'
import { localDay, WEATHERS, type WeatherId } from '@/rituals/data'
import { useGardenStore } from '@/places/stores'
import { useVisitorsStore } from '@/visitors/store'

/** Le mois en chiffres : seulement des comptes et des titres, jamais le texte du journal. */
export interface MonthStats {
  month: string // AAAA-MM
  name: string // « décembre »
  year: number
  /** météo de chaque jour du mois (null = rien noté) */
  weatherByDay: (WeatherId | null)[]
  weatherCounts: { id: WeatherId; n: number }[]
  topWeather: WeatherId | null
  daysLogged: number
  /** plus longue suite de jours avec une page « Mon jour » */
  streak: number
  answers: number
  recipes: number
  topRecipe: { title: string; photo?: Blob } | null
  readings: number
  topReading: { title: string; author: string; rating: number; cover?: Blob } | null
  memories: number
  photos: number
  creations: number
  letters: number
  watered: number
  visitors: { id: string; n: number }[]
  pages: number
}

const inMonth = (t: number | undefined, month: string) => !!t && localDay(new Date(t)).startsWith(month)
const filled = (s?: string) => !!s?.trim()

export async function monthStats(month: string): Promise<MonthStats> {
  const [y, m] = month.split('-').map(Number)
  const count = new Date(y, m, 0).getDate()
  const [days, recipes, readings, memories, creations, letters] = await Promise.all([
    db.days.where('id').startsWith(month).toArray(),
    db.recipes.filter((r) => inMonth(r.createdAt, month) && (filled(r.title) || r.steps.some(filled))).toArray(),
    db.readings.filter((r) => inMonth(r.createdAt, month) && (filled(r.title) || filled(r.notes))).toArray(),
    db.memories.filter((x) => (x.date ? x.date.startsWith(month) : inMonth(x.createdAt, month)) && (filled(x.caption) || x.photos.length > 0)).toArray(),
    db.creations.filter((c) => inMonth(c.createdAt, month)).count(),
    db.letters.filter((l) => inMonth(l.createdAt, month)).count(),
  ])
  const byId = new Map(days.map((d) => [d.id, d]))
  const weatherByDay = Array.from({ length: count }, (_, i) => (byId.get(`${month}-${String(i + 1).padStart(2, '0')}`)?.weather as WeatherId) ?? null)
  const weatherCounts = WEATHERS.map((w) => ({ id: w.id, n: weatherByDay.filter((x) => x === w.id).length })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n)
  let streak = 0
  let run = 0
  for (let i = 0; i < count; i++) {
    const d = byId.get(`${month}-${String(i + 1).padStart(2, '0')}`)
    run = d && (d.weather || filled(d.answer) || filled(d.note)) ? run + 1 : 0
    streak = Math.max(streak, run)
  }
  // recette phare : celle qui a une photo, puis la plus détaillée
  const score = (r: Recipe) => (r.photo ? 100 : 0) + r.ingredients.filter(filled).length + r.steps.filter(filled).length
  const topR = [...recipes].sort((a, b) => score(b) - score(a))[0]
  const rscore = (r: Reading) => r.rating * 10 + (r.cover ? 5 : 0) + r.quotes.length
  const topB = [...readings].sort((a, b) => rscore(b) - rscore(a))[0]
  const watered = useGardenStore.getState().watered.filter((d) => d.startsWith(month)).length
  const log = useVisitorsStore.getState().log ?? []
  const met = useVisitorsStore.getState().met
  const vc = new Map<string, number>()
  for (const v of log) if (v.day.startsWith(month)) vc.set(v.id, (vc.get(v.id) ?? 0) + 1)
  // visites d'avant le journal : on compte au moins la dernière
  for (const [id, mm] of Object.entries(met)) if (mm.last.startsWith(month) && !vc.has(id)) vc.set(id, 1)
  const visitors = [...vc].map(([id, n]) => ({ id, n })).sort((a, b) => b.n - a.n)
  const answers = days.filter((d) => filled(d.answer)).length
  const daysLogged = days.filter((d) => d.weather || filled(d.answer) || filled(d.note)).length
  const name = new Date(y, m - 1, 1).toLocaleDateString('fr-FR', { month: 'long' })
  return {
    month,
    name,
    year: y,
    weatherByDay,
    weatherCounts,
    topWeather: weatherCounts[0]?.id ?? null,
    daysLogged,
    streak,
    answers,
    recipes: recipes.length,
    topRecipe: topR ? { title: topR.title.trim() || 'Une recette sans nom', photo: topR.photo } : null,
    readings: readings.length,
    topReading: topB ? { title: topB.title.trim() || 'Un livre sans titre', author: topB.author, rating: topB.rating, cover: topB.cover } : null,
    memories: memories.length,
    photos: memories.reduce((a, x) => a + x.photos.length, 0),
    creations,
    letters,
    watered,
    visitors,
    pages: answers + recipes.length + readings.length + memories.length + creations + letters,
  }
}

export const prevMonth = (d = new Date()) => {
  const p = new Date(d.getFullYear(), d.getMonth() - 1, 1)
  return `${p.getFullYear()}-${String(p.getMonth() + 1).padStart(2, '0')}`
}
/** « de décembre », « d’avril » */
export const ofMonth = (name: string) => (/^[aeiouyh]/i.test(name) ? `d’${name}` : `de ${name}`)
