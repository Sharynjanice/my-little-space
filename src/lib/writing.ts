import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db/db'
import { ITEMS, getItem, itemInTheme, toPlace, type WritingMetric } from '@/data/items'
import { getBuildings } from '@/data/buildings'
import { toast } from '@/components/ui/Toast'
import { useProgressStore } from '@/store/useProgressStore'
import { useSettingsStore } from '@/store/useSettingsStore'
import { playSfx } from './audio'
import { haptic } from './haptics'
import { emitMascotEvent } from './mascotEvents'

export type WritingCounts = Record<WritingMetric, number>

/** Ce qu'on a vraiment écrit (une fiche vide ne compte pas). */
export async function writingCounts(): Promise<WritingCounts> {
  const [readings, recipes, memories, days, letters, creations] = await Promise.all([
    db.readings.filter((r) => !!(r.title.trim() || r.notes.trim())).count(),
    db.recipes.filter((r) => !!(r.title.trim() || r.steps.some((s) => s.trim()))).count(),
    db.memories.filter((m) => !!(m.caption.trim() || m.photos.length)).count(),
    db.days.filter((d) => !!d.answer?.trim()).count(),
    db.letters.count(),
    db.creations.count(),
  ])
  return { readings, recipes, memories, answers: days, letters, creations, total: readings + recipes + memories + days + letters + creations }
}

export function useWritingCounts() {
  return useLiveQuery(writingCounts, [])
}

let running = false
/** Débloque la déco vivante dont le seuil est atteint (toast doux, une seule fois). */
export async function checkWritingUnlocks() {
  if (running) return
  running = true
  try {
    const counts = await writingCounts()
    const { unlocked } = useProgressStore.getState()
    const fresh = ITEMS.filter((i) => i.unlock.type === 'writing' && !unlocked.includes(i.id) && counts[i.unlock.metric] >= i.unlock.count).map((i) => i.id)
    if (!fresh.length) return
    useProgressStore.setState({ unlocked: [...unlocked, ...fresh] })
    const theme = useSettingsStore.getState().theme
    const names = fresh.map((id) => getItem(id)!).filter((d) => itemInTheme(d, theme)).map((d) => d.name)
    if (!names.length) return
    const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} et ${names.at(-1)}` : names[0]
    const home = getBuildings(theme).find((b) => b.id === 'cottage')!.name
    toast(`Grâce à tes pages : ${list} ✿ à retrouver ${toPlace(home)}`)
    playSfx('chime')
    haptic.success()
    emitMascotEvent('unlock')
  } finally {
    running = false
  }
}
