import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db/db'
import { localDay } from '@/rituals/data'
import type { WeatherId } from '@/rituals/data'
import type { TodayWriting } from './data'

const sameDay = (t: number | undefined, day: string) => !!t && localDay(new Date(t)) === day

/** Tout ce qui a été écrit aujourd'hui (lu sur l'appareil uniquement). */
export function useTodayWriting(day = localDay()): TodayWriting | undefined {
  return useLiveQuery(async () => {
    const [d, memories, readings, recipes, letters] = await Promise.all([
      db.days.get(day),
      db.memories.filter((m) => sameDay(m.updatedAt, day)).toArray(),
      db.readings.filter((r) => sameDay(r.updatedAt, day)).toArray(),
      db.recipes.filter((r) => sameDay(r.createdAt, day)).toArray(),
      db.letters.filter((l) => sameDay(l.updatedAt, day)).toArray(),
    ])
    const dd = d
    const texts = [
      dd?.note ?? '',
      dd?.answer ?? '',
      ...memories.map((m) => m.caption),
      ...readings.map((r) => `${r.notes} ${r.quotes.join(' ')}`),
      ...letters.map((l) => l.body),
    ].filter((t) => t.trim())
    return { weather: dd?.weather as WeatherId | undefined, texts, memory: memories.length > 0, recipe: recipes.length > 0 }
  }, [day])
}
