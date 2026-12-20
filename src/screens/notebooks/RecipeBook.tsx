import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { SendRecipeSheet } from '@/pigeon/SendRecipe'
import { db, stamp, type Recipe } from '@/db/db'
import { useAutosave } from '@/hooks/useAutosave'
import { NotebookLayout } from '@/components/notebook/NotebookLayout'
import { EntryPager } from '@/components/notebook/EntryPager'
import { NotebookIndex } from '@/components/notebook/NotebookIndex'
import { useNotebookView, ViewTabs } from '@/components/notebook/useNotebookView'
import { SeasonBanner } from '@/sky/SeasonBanner'
import { seasonalMatches } from '@/sky/produce'
import { produceMonth } from '@/sky/astro'
import { useSkyStore } from '@/sky/store'
import { emitMascotEvent } from '@/lib/mascotEvents'
import { DeleteEntry, EmptyState, Field, ListField, Page, PhotoField, TextInput, TitleInput } from '@/components/notebook/fields'

function RecipePage({ entry }: { entry: Recipe }) {
  const [r, patch] = useAutosave(entry, db.recipes)
  const [sending, setSending] = useState(false)
  return (
    <Page>
      <TitleInput value={r.title} onChange={(title) => patch({ title })} placeholder="Nom de la recette" />
      <PhotoField blob={r.photo} onChange={(photo) => patch({ photo })} label="photo du plat (facultatif)" />
      <Field label="Temps de préparation">
        <TextInput value={r.prepTime} onChange={(e) => patch({ prepTime: e.target.value })} placeholder="ex. 20 min + 35 min de cuisson" />
      </Field>
      <div>
        <p className="mb-1 font-hand text-xl text-accent">Ingrédients</p>
        <ListField items={r.ingredients} onChange={(ingredients) => patch({ ingredients })} placeholder="200 g de farine…" />
      </div>
      <div>
        <p className="mb-1 font-hand text-xl text-accent">Étapes</p>
        <ListField items={r.steps} onChange={(steps) => patch({ steps })} placeholder="Décris l’étape…" numbered multiline />
      </div>
      {r.title.trim() && (
        <button type="button" onClick={() => setSending(true)} className="mx-auto flex min-h-11 items-center gap-2 rounded-full px-4 font-hand text-lg text-accent ring-1 ring-accent/30 active:scale-95">
          🕊️ Envoyer à quelqu’un par Plume
        </button>
      )}
      {sending && <SendRecipeSheet recipe={r} onClose={() => setSending(false)} />}
      <DeleteEntry onDelete={() => db.recipes.delete(r.id)} />
    </Page>
  )
}

export function RecipeBook({ place }: { place: string }) {
  const entries = useLiveQuery(() => db.recipes.orderBy('createdAt').reverse().toArray(), [])
  const nb = useNotebookView()
  const lat = useSkyStore((s) => s.city?.lat ?? 45)
  const month = produceMonth(new Date(), lat)
  const add = async (title = '') => {
    const r: Recipe = { ...stamp(), title, prepTime: '', ingredients: [''], steps: [''] }
    await db.recipes.add(r)
    nb.show(r.id)
    if (title) emitMascotEvent('seasonal')
  }
  const banner = <SeasonBanner onIdea={(t) => void add(t)} />
  return (
    <NotebookLayout place={place} title="Carnet de recettes" onAdd={() => void add()} sub={entries?.length ? <ViewTabs view={nb.view} onChange={nb.setView} /> : undefined} addLabel="Nouvelle recette">
      {nb.view === 'index' && entries?.length ? (
        <>
        {banner}
        <NotebookIndex
          entries={entries}
          describe={(r) => ({
            title: r.title,
            sub: [
              seasonalMatches([r.title, ...r.ingredients], month).length ? '❀ de saison' : '',
              r.prepTime,
              r.ingredients.filter(Boolean).length ? `${r.ingredients.filter(Boolean).length} ingrédient${r.ingredients.filter(Boolean).length > 1 ? 's' : ''}` : '',
            ]
              .filter(Boolean)
              .join(' · '),
            image: r.photo,
          })}
          haystack={(r) => [r.title, r.prepTime, ...r.ingredients, ...r.steps].join(' ')}
          onOpen={nb.show}
          placeholder="Chercher une recette, un ingrédient…"
          untitled="Recette sans titre"
        />
        </>
      ) : (
      <EntryPager
        entries={entries}
        focus={nb.focus}
        renderPage={(r) => <RecipePage key={r.id} entry={r} />}
        empty={
          <>
            {banner}
            <EmptyState text="Ton carnet de recettes attend sa première gourmandise." cta="Écrire une recette" onCta={() => void add()} />
          </>
        }
      />
      )}
    </NotebookLayout>
  )
}
