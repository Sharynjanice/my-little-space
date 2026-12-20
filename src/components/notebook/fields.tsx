import { useEffect, useRef, useState, type ReactNode } from 'react'
import { compressImage } from '@/lib/image'
import { useBlobUrl } from '@/hooks/useBlobUrl'
import { toast } from '@/components/ui/Toast'
import { haptic } from '@/lib/haptics'
import { playSfx } from '@/lib/audio'
import { emitMascotEvent } from '@/lib/mascotEvents'

/* Champs des carnets : grands, lisibles (≥ 18 px, pas de zoom auto Android), habillés au thème. */

export function Page({ children }: { children: ReactNode }) {
  return <article className="page-card space-y-5 px-5 py-6">{children}</article>
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block font-hand text-xl text-accent">{label}</span>
      {children}
    </label>
  )
}

const inputCls = 'w-full rounded-xl border border-ink/15 bg-paper/80 px-3 py-2.5 font-serif text-[1.1875rem] text-ink placeholder:text-ink-soft/60 outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/25 select-text'

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${inputCls} ${props.className ?? ''}`} />
}

/** Zone de texte qui grandit avec son contenu (pas de petite boîte à faire défiler). */
export function TextArea({ value, onChange, placeholder, big }: { value: string; onChange: (v: string) => void; placeholder?: string; big?: boolean }) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight + 2}px`
  }, [value])
  return (
    <textarea
      ref={ref}
      rows={big ? 5 : 2}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className={`${inputCls} resize-none leading-relaxed`}
    />
  )
}

/** Titre de fiche : grand, sans cadre, façon titre manuscrit. */
export function TitleInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <input
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className="w-full border-b-2 border-dashed border-ink/20 bg-transparent pb-1 font-serif text-[1.75rem] font-semibold text-ink outline-none placeholder:text-ink-soft/50 focus:border-accent select-text"
    />
  )
}

/** Liste éditable (ingrédients, étapes, citations). */
export function ListField({ items, onChange, placeholder, numbered, multiline }: { items: string[]; onChange: (v: string[]) => void; placeholder: string; numbered?: boolean; multiline?: boolean }) {
  const set = (i: number, v: string) => onChange(items.map((x, j) => (j === i ? v : x)))
  const del = (i: number) => onChange(items.filter((_, j) => j !== i))
  return (
    <div className="space-y-2">
      {items.map((it, i) => (
        <div key={i} className="flex items-start gap-2">
          <span className="mt-2.5 w-6 shrink-0 text-right font-hand text-xl text-ink-soft">{numbered ? `${i + 1}.` : '•'}</span>
          <div className="flex-1">{multiline ? <TextArea value={it} onChange={(v) => set(i, v)} placeholder={placeholder} /> : <TextInput value={it} placeholder={placeholder} onChange={(e) => set(i, e.target.value)} />}</div>
          <button type="button" aria-label="Retirer" onClick={() => del(i)} className="mt-1 grid size-11 shrink-0 place-items-center rounded-full font-serif text-xl text-ink-soft active:bg-ink/5">×</button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...items, ''])} className="min-h-11 rounded-full border border-dashed border-accent/50 px-4 font-hand text-xl text-accent active:bg-accent/10">
        + ajouter
      </button>
    </div>
  )
}

/** Note interactive 1 à 5 étoiles (toucher l'étoile active la remet à zéro). */
export function StarRating({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div role="radiogroup" aria-label="Note" className="flex">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} étoile${n > 1 ? 's' : ''}`}
          onClick={() => {
            haptic.tap()
            playSfx('tick')
            onChange(value === n ? 0 : n)
          }}
          className={`grid h-12 w-10 place-items-center text-[2.125rem] leading-none transition-transform active:scale-90 ${n <= value ? 'text-accent' : 'text-ink/20'}`}
        >
          ★
        </button>
      ))}
    </div>
  )
}

/** Sélecteur de photo depuis la galerie (compressée avant stockage). */
export function usePhotoPicker(onPicked: (blobs: Blob[]) => void, multiple = false) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const el = (
    <input
      ref={input}
      type="file"
      accept="image/*"
      multiple={multiple}
      hidden
      onChange={async (e) => {
        const files = [...(e.target.files ?? [])]
        e.target.value = ''
        if (!files.length) return
        setBusy(true)
        try {
          onPicked(await Promise.all(files.map((f) => compressImage(f))))
          emitMascotEvent('photo')
        } catch {
          toast('Impossible de lire cette image')
        } finally {
          setBusy(false)
        }
      }}
    />
  )
  return { open: () => input.current?.click(), input: el, busy }
}

export function PhotoField({ blob, onChange, label, aspect = '4 / 3' }: { blob?: Blob; onChange: (b?: Blob) => void; label: string; aspect?: string }) {
  const url = useBlobUrl(blob)
  const picker = usePhotoPicker((b) => onChange(b[0]))
  return (
    <div>
      {picker.input}
      {url ? (
        <div className="relative">
          <img src={url} alt="" className="w-full rounded-xl object-cover shadow-cozy" style={{ aspectRatio: aspect }} />
          <div className="absolute bottom-2 right-2 flex gap-2">
            <button type="button" onClick={picker.open} className="min-h-11 rounded-full bg-paper/90 px-4 font-hand text-lg text-ink shadow-cozy">changer</button>
            <button type="button" onClick={() => onChange(undefined)} className="min-h-11 rounded-full bg-paper/90 px-4 font-hand text-lg text-accent shadow-cozy">retirer</button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={picker.open} disabled={picker.busy} className="grid w-full place-items-center rounded-xl border-2 border-dashed border-ink/20 bg-paper/50 font-hand text-xl text-ink-soft active:bg-paper" style={{ aspectRatio: aspect }}>
          {picker.busy ? 'un instant…' : `+ ${label}`}
        </button>
      )}
    </div>
  )
}

/** Suppression en deux temps (pas de boîte de dialogue système). */
export function DeleteEntry({ onDelete, label = 'Supprimer cette fiche' }: { onDelete: () => void; label?: string }) {
  const [ask, setAsk] = useState(false)
  return (
    <div className="flex justify-center pt-2">
      {ask ? (
        <div className="flex items-center gap-2 font-hand text-xl">
          <span className="text-ink-soft">Vraiment ?</span>
          <button type="button" onClick={onDelete} className="min-h-11 rounded-full bg-accent px-4 text-paper">oui, supprimer</button>
          <button type="button" onClick={() => setAsk(false)} className="min-h-11 rounded-full px-4 text-ink">non</button>
        </div>
      ) : (
        <button type="button" onClick={() => setAsk(true)} className="min-h-11 px-4 font-hand text-lg text-ink-soft underline decoration-dotted">
          {label}
        </button>
      )}
    </div>
  )
}

export function EmptyState({ text, cta, onCta }: { text: string; cta: string; onCta: () => void }) {
  return (
    <div className="space-y-5">
      <p className="font-hand text-2xl text-ink-soft">{text}</p>
      <button type="button" onClick={onCta} className="min-h-12 rounded-full bg-accent px-6 font-serif text-lg text-paper shadow-cozy active:scale-95">
        {cta}
      </button>
    </div>
  )
}
