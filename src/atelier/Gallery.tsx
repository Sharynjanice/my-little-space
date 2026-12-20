import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db/db'
import { useBlobUrl } from '@/hooks/useBlobUrl'
import { toast } from '@/components/ui/Toast'
import { playSfx } from '@/lib/audio'
import { haptic } from '@/lib/haptics'
import { emitMascotEvent } from '@/lib/mascotEvents'
import { useSettingsStore } from '@/store/useSettingsStore'
import { resolveTheme } from '@/theme/themes'
import { buildTemplate, createCreation, deleteCreation, duplicateCreation, exportCreation, TEMPLATES, type Template } from './actions'
import { FORMATS, type Creation, type FormatId } from './model'
import { DEFAULT_PAPER, PAPERS } from './papers'
import { extractPalette } from './render'
import { PaperPreview, PhotoSheet, SendSheet } from './sheets'
import { cssColor } from './tools'
import { Chip, Sheet } from './ui'

function CreationCard({ c, onOpen }: { c: Creation; onOpen: () => void }) {
  const url = useBlobUrl(c.thumb)
  const f = FORMATS[c.format]
  return (
    <button type="button" onClick={onOpen} className="block w-full text-left active:scale-[0.98]">
      <span className="block overflow-hidden rounded-lg bg-parchment shadow-cozy ring-1 ring-ink/10" style={{ aspectRatio: `${f.w} / ${f.h}` }}>
        {url && <img src={url} alt="" className="h-full w-full object-cover" />}
      </span>
      <span className="mt-1 block truncate font-serif text-base text-ink">{c.title || 'Sans titre'}</span>
      <span className="block font-hand text-sm text-ink-soft">{new Date(c.updatedAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</span>
    </button>
  )
}

/** Galerie des créations de l'Atelier. */
export function Gallery({ onOpen, onNew }: { onOpen: (id: string) => void; onNew: () => void }) {
  const list = useLiveQuery(() => db.creations.orderBy('updatedAt').reverse().toArray(), [])
  const [actions, setActions] = useState<Creation | null>(null)
  const [send, setSend] = useState<Creation | null>(null)
  const [confirm, setConfirm] = useState(false)
  const accent = cssColor('--mls-accent', '#b5654a')
  const item = 'flex min-h-12 w-full items-center gap-3 rounded-2xl bg-parchment/70 px-3 text-left font-serif text-lg text-ink ring-1 ring-ink/10 active:scale-[0.98]'

  return (
    <div className="h-full overflow-y-auto px-3 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-2">
      <div className="mx-auto max-w-xl">
        <button type="button" onClick={onNew} className="mb-4 min-h-12 w-full rounded-full bg-accent font-serif text-lg text-paper shadow-cozy active:scale-95">
          + Nouvelle création
        </button>
        {list && !list.length && <p className="pt-8 text-center font-hand text-2xl leading-snug text-ink-soft">Ta galerie est encore vide.<br />Première création, on y va ?</p>}
        <div className="grid grid-cols-2 gap-x-4 gap-y-5">
          {list?.map((c) => (
            <CreationCard
              key={c.id}
              c={c}
              onOpen={() => {
                setConfirm(false)
                setActions(c)
              }}
            />
          ))}
        </div>
      </div>
      {actions && (
        <Sheet title={actions.title || 'Sans titre'} onClose={() => setActions(null)}>
          <div className="space-y-1.5 pb-2">
            <button type="button" className={item} onClick={() => { onOpen(actions.id); setActions(null) }}>✎ Continuer</button>
            <button type="button" className={item} onClick={() => { setSend(actions); setActions(null) }}>➶ Envoyer vers un autre lieu</button>
            <button
              type="button"
              className={item}
              onClick={async () => {
                const c = actions
                setActions(null)
                await exportCreation(c, accent)
                playSfx('chime')
                haptic.success()
              }}
            >
              ⤓ Enregistrer / partager l’image
            </button>
            <button
              type="button"
              className={item}
              onClick={async () => {
                setActions(null)
                await duplicateCreation(actions.id)
                toast('Copie ajoutée à la galerie ✿')
              }}
            >
              ⧉ Dupliquer
            </button>
            {confirm ? (
              <div className="flex items-center gap-2 rounded-2xl bg-accent/10 p-2">
                <span className="flex-1 font-hand text-lg text-ink">Supprimer pour de bon ?</span>
                <button type="button" onClick={async () => { await deleteCreation(actions.id); setActions(null); toast('Création supprimée') }} className="min-h-11 rounded-full bg-accent px-4 font-hand text-lg text-paper">oui</button>
                <button type="button" onClick={() => setConfirm(false)} className="min-h-11 rounded-full bg-paper px-4 font-hand text-lg text-ink">non</button>
              </div>
            ) : (
              <button type="button" className={`${item} text-accent`} onClick={() => setConfirm(true)}>✕ Supprimer</button>
            )}
          </div>
        </Sheet>
      )}
      {send && <SendSheet getCreation={async () => (await db.creations.get(send.id))!} accent={accent} onClose={() => setSend(null)} />}
    </div>
  )
}

const FORMAT_ICON: Record<FormatId, string> = { portrait: 'h-7 w-[21px]', square: 'size-6', story: 'h-8 w-[18px]', landscape: 'h-[21px] w-7' }

/** Nouvelle création : format, papier, modèle (avec photos pour les modèles qui en veulent). */
export function NewCreationSheet({ onCreated, onClose }: { onCreated: (id: string) => void; onClose: () => void }) {
  const theme = resolveTheme(useSettingsStore((s) => s.theme))
  const [format, setFormat] = useState<FormatId>('portrait')
  const [paper, setPaper] = useState(DEFAULT_PAPER[theme] ?? 'creme')
  const [template, setTemplate] = useState<Template>('blank')
  const [askPhotos, setAskPhotos] = useState(false)
  const [busy, setBusy] = useState(false)
  const t = TEMPLATES.find((x) => x.id === template)!

  const make = async (photos: Blob[]) => {
    setBusy(true)
    try {
      const fmt = t.format ?? format
      const pap = t.paper ?? paper
      const ink = cssColor('--mls-ink', '#4a3424')
      const accent = cssColor('--mls-accent', '#b5654a')
      const palette = template === 'moodboard' && photos.length ? (await Promise.all(photos.slice(0, 2).map((p) => extractPalette(p, 3)))).flat() : undefined
      const { layers, title } = await buildTemplate(template, fmt, photos, ink, accent, palette)
      const id = await createCreation(fmt, pap, layers, title)
      playSfx('page')
      haptic.tap()
      emitMascotEvent('newEntry')
      onCreated(id)
    } finally {
      setBusy(false)
    }
  }

  if (askPhotos) return <PhotoSheet max={t.photos} onClose={() => setAskPhotos(false)} onPick={(b) => { setAskPhotos(false); void make(b) }} />

  return (
    <Sheet title="Nouvelle création" onClose={onClose} tall>
      <p className="mb-1 font-hand text-lg text-accent">Modèle</p>
      <div className="mb-3 space-y-1.5">
        {TEMPLATES.map((x) => (
          <button key={x.id} type="button" aria-pressed={template === x.id} onClick={() => setTemplate(x.id)} className={`flex min-h-12 w-full flex-col justify-center rounded-2xl px-3 py-1.5 text-left ring-1 ${template === x.id ? 'bg-accent/15 ring-accent' : 'bg-parchment/60 ring-ink/10'}`}>
            <span className="font-serif text-lg text-ink">{x.label}</span>
            <span className="font-hand text-base leading-tight text-ink-soft">{x.hint}</span>
          </button>
        ))}
      </div>
      {!t.format && (
        <>
          <p className="mb-1 font-hand text-lg text-accent">Format</p>
          <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1">
            {(Object.keys(FORMATS) as FormatId[]).map((f) => (
              <Chip key={f} active={format === f} onClick={() => setFormat(f)} className="flex items-center gap-2 font-hand text-base">
                <span className={`inline-block rounded-[3px] border-2 border-ink/60 ${FORMAT_ICON[f]}`} />
                {FORMATS[f].label}
              </Chip>
            ))}
          </div>
        </>
      )}
      {!t.paper && (
        <>
          <p className="mb-1 font-hand text-lg text-accent">Papier</p>
          <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
            {PAPERS.map((p) => (
              <button key={p.id} type="button" aria-pressed={paper === p.id} aria-label={p.label} onClick={() => setPaper(p.id)} className={`w-16 shrink-0 rounded-lg p-0.5 ring-2 ${paper === p.id ? 'ring-accent' : 'ring-transparent'}`}>
                <PaperPreview id={p.id} format="square" />
                <span className="block truncate font-hand text-xs text-ink">{p.label}</span>
              </button>
            ))}
          </div>
        </>
      )}
      <button
        type="button"
        disabled={busy}
        onClick={() => (t.photos ? setAskPhotos(true) : void make([]))}
        className="sticky bottom-0 min-h-12 w-full rounded-full bg-accent font-serif text-lg text-paper shadow-cozy disabled:opacity-50"
      >
        {busy ? 'un instant…' : t.photos ? `Choisir ${t.photos > 1 ? `jusqu’à ${t.photos} photos` : 'une photo'}` : 'Commencer'}
      </button>
    </Sheet>
  )
}
