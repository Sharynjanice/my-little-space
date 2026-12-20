import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, stamp, today, type Memory } from '@/db/db'
import { useAutosave } from '@/hooks/useAutosave'
import { useBlobUrl } from '@/hooks/useBlobUrl'
import { NotebookLayout } from '@/components/notebook/NotebookLayout'
import { EntryPager } from '@/components/notebook/EntryPager'
import { NotebookIndex } from '@/components/notebook/NotebookIndex'
import { useNotebookView, ViewTabs } from '@/components/notebook/useNotebookView'
import { DeleteEntry, EmptyState, Field, Page, TextArea, TextInput, usePhotoPicker } from '@/components/notebook/fields'

function Polaroid({ blob, tilt, onRemove }: { blob: Blob; tilt: number; onRemove: () => void }) {
  const url = useBlobUrl(blob)
  return (
    <figure className="polaroid relative" style={{ rotate: `${tilt}deg` }}>
      {url && <img src={url} alt="" className="aspect-square w-full object-cover" />}
      <button type="button" aria-label="Retirer la photo" onClick={onRemove} className="absolute -right-3 -top-3 grid size-11 place-items-center rounded-full bg-paper font-serif text-xl text-ink-soft shadow-cozy">×</button>
    </figure>
  )
}

function MemoryPage({ entry }: { entry: Memory }) {
  const [m, patch] = useAutosave(entry, db.memories)
  const picker = usePhotoPicker((blobs) => patch({ photos: [...m.photos, ...blobs] }), true)
  // inclinaisons stables d'une photo à l'autre
  const tilts = useMemo(() => m.photos.map((_, i) => [-3, 2.5, -1.5, 3.5, -2.5, 1.5][i % 6]), [m.photos])
  return (
    <Page>
      {picker.input}
      <div className="grid grid-cols-2 gap-5 px-1 pt-2">
        {m.photos.map((p, i) => (
          <Polaroid key={i} blob={p} tilt={tilts[i]} onRemove={() => patch({ photos: m.photos.filter((_, j) => j !== i) })} />
        ))}
        <button type="button" onClick={picker.open} disabled={picker.busy} className="polaroid grid aspect-[0.86] place-items-center border-2 border-dashed border-ink/20 font-hand text-xl text-ink-soft">
          {picker.busy ? 'un instant…' : '+ photos'}
        </button>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Date">
          <TextInput type="date" value={m.date} onChange={(e) => patch({ date: e.target.value })} />
        </Field>
        <Field label="Lieu">
          <TextInput value={m.place} onChange={(e) => patch({ place: e.target.value })} placeholder="Où étais-tu ?" />
        </Field>
      </div>
      <Field label="Légende souvenir">
        <TextArea big value={m.caption} onChange={(caption) => patch({ caption })} placeholder="Ce jour-là…" />
      </Field>
      <DeleteEntry onDelete={() => db.memories.delete(m.id)} label="Supprimer ce souvenir" />
    </Page>
  )
}

export function Scrapbook({ place }: { place: string }) {
  const entries = useLiveQuery(() => db.memories.orderBy('createdAt').reverse().toArray(), [])
  const nb = useNotebookView()
  const add = async () => {
    const m: Memory = { ...stamp(), photos: [], date: today(), place: '', caption: '' }
    await db.memories.add(m)
    nb.show(m.id)
  }
  return (
    <NotebookLayout place={place} title="Album scrapbook" onAdd={add} sub={entries?.length ? <ViewTabs view={nb.view} onChange={nb.setView} /> : undefined} addLabel="Nouveau souvenir">
      {nb.view === 'index' && entries?.length ? (
        <NotebookIndex
          entries={entries}
          describe={(m) => ({ title: m.place || m.caption.split('\n')[0], sub: m.date ? new Date(m.date + 'T12:00').toLocaleDateString('fr-FR', { dateStyle: 'long' }) : '', image: m.photos[0] })}
          haystack={(m) => [m.place, m.caption, m.date, m.date ? new Date(m.date + 'T12:00').toLocaleDateString('fr-FR', { dateStyle: 'long' }) : ''].join(' ')}
          onOpen={nb.show}
          placeholder="Chercher un lieu, une date, un souvenir…"
          untitled="Souvenir sans légende"
        />
      ) : (
      <EntryPager
        entries={entries}
        focus={nb.focus}
        renderPage={(m) => <MemoryPage key={m.id} entry={m} />}
        empty={<EmptyState text="Colle ici tes plus jolis souvenirs." cta="Créer un souvenir" onCta={add} />}
      />
      )}
    </NotebookLayout>
  )
}
