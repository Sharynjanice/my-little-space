import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { Courrier } from '@/pigeon/Courrier'
import { db, stamp, type Reading } from '@/db/db'
import { useAutosave } from '@/hooks/useAutosave'
import { NotebookLayout } from '@/components/notebook/NotebookLayout'
import { EntryPager } from '@/components/notebook/EntryPager'
import { NotebookIndex } from '@/components/notebook/NotebookIndex'
import { useNotebookView, ViewTabs } from '@/components/notebook/useNotebookView'
import { DeleteEntry, EmptyState, Field, ListField, Page, PhotoField, StarRating, TextArea, TextInput, TitleInput } from '@/components/notebook/fields'

function ReadingPage({ entry }: { entry: Reading }) {
  const [b, patch] = useAutosave(entry, db.readings)
  return (
    <Page>
      <TitleInput value={b.title} onChange={(title) => patch({ title })} placeholder="Titre du livre" />
      <div className="flex gap-4">
        <div className="w-28 shrink-0">
          <PhotoField blob={b.cover} onChange={(cover) => patch({ cover })} label="couverture" aspect="2 / 3" />
        </div>
        <div className="min-w-0 flex-1 space-y-4">
          <Field label="Auteur·ice">
            <TextInput value={b.author} onChange={(e) => patch({ author: e.target.value })} placeholder="Nom" />
          </Field>
          <div>
            <p className="mb-1 font-hand text-xl text-accent">Ma note</p>
            <StarRating value={b.rating} onChange={(rating) => patch({ rating })} />
          </div>
        </div>
      </div>
      <div>
        <p className="mb-1 font-hand text-xl text-accent">Citations favorites</p>
        <ListField items={b.quotes} onChange={(quotes) => patch({ quotes })} placeholder="« … »" multiline />
      </div>
      <Field label="Mon avis">
        <TextArea big value={b.notes} onChange={(notes) => patch({ notes })} placeholder="Ce que ce livre m’a fait ressentir…" />
      </Field>
      <DeleteEntry onDelete={() => db.readings.delete(b.id)} />
    </Page>
  )
}

export function ReadingJournal({ place }: { place: string }) {
  const entries = useLiveQuery(() => db.readings.orderBy('createdAt').reverse().toArray(), [])
  const nb = useNotebookView()
  const [params] = useSearchParams()
  const [tab, setTab] = useState<'books' | 'mail'>(params.get('courrier') || params.get('lettres') ? 'mail' : 'books')
  const tabs = (
    <div role="tablist" className="mx-auto mt-2 flex w-fit gap-1 rounded-full bg-paper/70 p-1">
      {([
        ['books', 'Lectures'],
        ['mail', 'Lettres'],
      ] as const).map(([t, label]) => (
        <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`min-h-10 rounded-full px-4 font-serif text-base transition-colors ${tab === t ? 'bg-paper text-ink shadow-cozy' : 'text-ink-soft'}`}>
          {label}
        </button>
      ))}
    </div>
  )
  if (tab === 'mail')
    return (
      <NotebookLayout place={place} title="Mes lettres" sub={tabs}>
        <Courrier />
      </NotebookLayout>
    )
  const add = async () => {
    const r: Reading = { ...stamp(), title: '', author: '', rating: 0, quotes: [''], notes: '' }
    await db.readings.add(r)
    nb.show(r.id)
  }
  return (
    <NotebookLayout place={place} title="Journal de lecture" onAdd={add} sub={<>{tabs}{entries?.length ? <ViewTabs view={nb.view} onChange={nb.setView} /> : null}</>} addLabel="Nouveau livre">
      {nb.view === 'index' && entries?.length ? (
        <NotebookIndex
          entries={entries}
          describe={(b) => ({ title: b.title, sub: [b.author, b.rating ? '★'.repeat(b.rating) : ''].filter(Boolean).join(' · '), image: b.cover })}
          haystack={(b) => [b.title, b.author, ...b.quotes, b.notes].join(' ')}
          onOpen={nb.show}
          placeholder="Chercher un livre, un·e auteur·ice, une citation…"
          untitled="Livre sans titre"
        />
      ) : (
      <EntryPager
        entries={entries}
        focus={nb.focus}
        renderPage={(r) => <ReadingPage key={r.id} entry={r} />}
        empty={<EmptyState text="Quel livre t’accompagne en ce moment ?" cta="Ajouter un livre" onCta={add} />}
      />
      )}
    </NotebookLayout>
  )
}
