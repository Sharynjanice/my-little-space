import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db/db'
import { useBlobUrl } from '@/hooks/useBlobUrl'
import { useSettingsStore } from '@/store/useSettingsStore'
import { resolveTheme } from '@/theme/themes'

/** Cadre selon l'univers : bois sombre, bois clair, fin laiton. */
const FRAME = {
  vintage: { border: '#6b4a2f', inner: '#e9dcc0', width: '7%' },
  sakura: { border: '#e7cfb2', inner: '#fff7f2', width: '6%' },
  mineral: { border: '#c3a061', inner: '#faf6ee', width: '3.5%' },
} as const

const WIDTH: Record<string, number> = { portrait: 72, story: 54, square: 90, landscape: 100 }

/** Une création de l'Atelier accrochée au mur de la Maison. */
export function CreationFrame({ creationId }: { creationId: string }) {
  const c = useLiveQuery(() => db.creations.get(creationId), [creationId])
  const url = useBlobUrl(c?.thumb)
  const theme = resolveTheme(useSettingsStore((s) => s.theme))
  const f = FRAME[theme as keyof typeof FRAME] ?? FRAME.vintage
  if (!c || !url) return null
  return (
    <div className="flex h-full w-full items-end justify-center">
      <div style={{ width: `${WIDTH[c.format] ?? 80}%`, background: f.border, padding: f.width, boxShadow: '0 6px 14px rgba(40,25,10,.35)', borderRadius: 3 }}>
        <div style={{ background: f.inner, padding: '5%' }}>
          <img src={url} alt={c.title} draggable={false} className="block w-full select-none" />
        </div>
      </div>
    </div>
  )
}
