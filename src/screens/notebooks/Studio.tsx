import { useEffect, useState } from 'react'
import { NotebookLayout } from '@/components/notebook/NotebookLayout'
import { toast } from '@/components/ui/Toast'
import { db } from '@/db/db'
import { Editor } from '@/atelier/Editor'
import { Gallery, NewCreationSheet } from '@/atelier/Gallery'
import { creationFromImage, getCurrentId, migrateOldDraft, setCurrentId } from '@/atelier/actions'
import { PROMPTS, pick } from '@/atelier/ideas'
import { Moodboard } from './Moodboard'

type Tab = 'create' | 'gallery' | 'board'

/** Atelier : toile à calques (Créer), galerie des créations, moodboard. */
export function Studio({ place }: { place: string }) {
  const [tab, setTab] = useState<Tab>('create')
  const [current, setCurrent] = useState<string | undefined>(getCurrentId)
  const [creating, setCreating] = useState(false)
  const [idea] = useState(() => pick(PROMPTS))

  // le brouillon de l'ancien atelier devient une création ; la création en cours doit exister
  useEffect(() => {
    void (async () => {
      await migrateOldDraft()
      const id = getCurrentId()
      if (id && !(await db.creations.get(id))) setCurrentId(undefined)
      setCurrent(getCurrentId())
    })()
  }, [])

  const open = (id: string) => {
    setCurrentId(id)
    setCurrent(id)
    setTab('create')
  }

  return (
    <NotebookLayout
      place={place}
      title="Atelier créatif"
      sub={
        <div role="tablist" className="mx-auto mt-2 flex w-fit gap-1 rounded-full bg-paper/70 p-1">
          {([
            ['create', 'Créer'],
            ['gallery', 'Galerie'],
            ['board', 'Moodboard'],
          ] as const).map(([t, label]) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`min-h-10 rounded-full px-4 font-serif text-base transition-colors ${tab === t ? 'bg-paper text-ink shadow-cozy' : 'text-ink-soft'}`}>
              {label}
            </button>
          ))}
        </div>
      }
    >
      {tab === 'create' &&
        (current ? (
          <Editor
            key={current}
            id={current}
            onLeave={() => {
              setCurrent(getCurrentId())
              setTab('gallery')
            }}
            onNew={() => setCreating(true)}
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-4 px-8 text-center">
            <p className="font-hand text-2xl leading-snug text-ink-soft">Une feuille, des couleurs, tes photos, tes mots.</p>
            <button type="button" onClick={() => setCreating(true)} className="min-h-12 rounded-full bg-accent px-6 font-serif text-lg text-paper shadow-cozy active:scale-95">
              Nouvelle création
            </button>
            <p className="max-w-xs font-hand text-lg leading-snug text-ink">✦ idée : {idea}</p>
          </div>
        ))}
      {tab === 'gallery' && <Gallery onOpen={open} onNew={() => setCreating(true)} />}
      {tab === 'board' && (
        <Moodboard
          onRetouch={async (c) => {
            if (!c.image) return
            const id = await creationFromImage(c.image, 'Retouche')
            toast('Croquis ouvert dans l’atelier ✿')
            open(id)
          }}
        />
      )}
      {creating && (
        <NewCreationSheet
          onClose={() => setCreating(false)}
          onCreated={(id) => {
            setCreating(false)
            open(id)
          }}
        />
      )}
    </NotebookLayout>
  )
}
