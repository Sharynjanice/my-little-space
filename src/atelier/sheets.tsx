import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db/db'
import { useBlobUrl } from '@/hooks/useBlobUrl'
import { useBuildings } from '@/hooks/useThemeLayout'
import { usePhotoPicker } from '@/components/notebook/fields'
import { toast } from '@/components/ui/Toast'
import { itemsForTheme, toPlace } from '@/data/items'
import { playSfx } from '@/lib/audio'
import { haptic } from '@/lib/haptics'
import { useProgressStore } from '@/store/useProgressStore'
import { useSettingsStore } from '@/store/useSettingsStore'
import { mascotFile } from '@/theme/assets'
import { resolveTheme } from '@/theme/themes'
import { sendCreation, type SendTarget } from './actions'
import { FONTS, FORMATS, type Creation, type FontId, type FormatId, type Layer, type TextLayer, type TextStyle } from './model'
import { LABELS, QUOTES } from './ideas'
import { drawPaper, PAPERS } from './papers'
import { stampUrl, STAMPS } from './stamps'
import { stickerUrl } from './render'
import { useThemePalette } from './panels'
import { Chip, Sheet, Slider } from './ui'

/* ------------------------------------------------------------------ photos */

function Thumb({ blob, picked, onClick, label }: { blob?: Blob; picked?: boolean; onClick: () => void; label?: string }) {
  const url = useBlobUrl(blob)
  return (
    <button type="button" onClick={onClick} aria-pressed={picked} aria-label={label ?? 'Photo'} className={`relative aspect-square overflow-hidden rounded-xl bg-parchment ring-2 ${picked ? 'ring-accent' : 'ring-transparent'}`}>
      {url && <img src={url} alt="" className="h-full w-full object-cover" />}
      {picked && <span className="absolute right-1 top-1 grid size-7 place-items-center rounded-full bg-accent font-serif text-base text-paper">✓</span>}
    </button>
  )
}

type Source = 'memories' | 'board' | 'readings' | 'recipes' | 'creations'

/** Ajouter des photos : téléphone, ou images déjà rangées dans les autres lieux. */
export function PhotoSheet({ onPick, onClose, max = 12 }: { onPick: (b: Blob[]) => void; onClose: () => void; max?: number }) {
  const buildings = useBuildings()
  const name = (id: string) => buildings.find((b) => b.id === id)?.name ?? ''
  const [src, setSrc] = useState<Source>('memories')
  const [picked, setPicked] = useState<Blob[]>([])
  const picker = usePhotoPicker((b) => onPick(b.slice(0, max)), max > 1)
  const images = useLiveQuery(async (): Promise<{ id: string; blob: Blob }[]> => {
    if (src === 'memories') return (await db.memories.orderBy('createdAt').reverse().toArray()).flatMap((m) => m.photos.map((p, i) => ({ id: `${m.id}-${i}`, blob: p })))
    if (src === 'board') return (await db.board.orderBy('createdAt').reverse().toArray()).filter((c) => c.image).map((c) => ({ id: c.id, blob: c.image! }))
    if (src === 'readings') return (await db.readings.orderBy('createdAt').reverse().toArray()).filter((r) => r.cover).map((r) => ({ id: r.id, blob: r.cover! }))
    if (src === 'recipes') return (await db.recipes.orderBy('createdAt').reverse().toArray()).filter((r) => r.photo).map((r) => ({ id: r.id, blob: r.photo! }))
    return (await db.creations.orderBy('updatedAt').reverse().toArray()).filter((c) => c.thumb).map((c) => ({ id: c.id, blob: c.thumb! }))
  }, [src])
  const toggle = (b: Blob) => setPicked((p) => (p.includes(b) ? p.filter((x) => x !== b) : max === 1 ? [b] : [...p, b].slice(0, max)))
  const sources: [Source, string][] = [
    ['memories', `Souvenirs · ${name('greenhouse')}`],
    ['board', 'Moodboard'],
    ['readings', `Lectures · ${name('bookshop')}`],
    ['recipes', `Recettes · ${name('bakery')}`],
    ['creations', 'Mes créations'],
  ]
  return (
    <Sheet title={max === 1 ? 'Choisir une photo' : 'Ajouter des photos'} onClose={onClose} tall>
      {picker.input}
      <button type="button" onClick={picker.open} disabled={picker.busy} className="mb-3 min-h-12 w-full rounded-full bg-accent font-serif text-lg text-paper shadow-cozy active:scale-95">
        {picker.busy ? 'un instant…' : 'Depuis mon téléphone'}
      </button>
      <p className="mb-1 font-hand text-lg text-ink-soft">ou depuis tes carnets :</p>
      <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1">
        {sources.map(([id, label]) => (
          <Chip key={id} active={src === id} onClick={() => setSrc(id)} className="font-hand text-base">
            {label}
          </Chip>
        ))}
      </div>
      {images && !images.length && <p className="py-6 text-center font-hand text-lg text-ink-soft">Rien ici pour l’instant.</p>}
      <div className="grid grid-cols-3 gap-2 pb-2">
        {images?.map((im) => <Thumb key={im.id} blob={im.blob} picked={picked.includes(im.blob)} onClick={() => toggle(im.blob)} />)}
      </div>
      {picked.length > 0 && (
        <button type="button" onClick={() => onPick(picked)} className="sticky bottom-0 min-h-12 w-full rounded-full bg-accent font-serif text-lg text-paper shadow-cozy">
          Ajouter {picked.length > 1 ? `ces ${picked.length} images` : 'cette image'}
        </button>
      )}
    </Sheet>
  )
}

/* ------------------------------------------------------------------ stickers */

type StickerTab = 'stamps' | 'mascots' | 'decor'

export function StickerSheet({ color, onPick, onClose }: { color: string; onPick: (sticker: string, color: string) => void; onClose: () => void }) {
  const theme = resolveTheme(useSettingsStore((s) => s.theme))
  const unlocked = useProgressStore((s) => s.unlocked)
  const palette = useThemePalette()
  const [tab, setTab] = useState<StickerTab>('stamps')
  const [col, setCol] = useState(color)
  const mascots = ['cat', 'bear', 'mushroom', 'ghost'].flatMap((m) => [false, true].map((sleep) => `sprite:${theme}/mascots/${mascotFile(m, sleep)}`))
  const decor = itemsForTheme(theme)
    .filter((i) => (i.kind === 'decor' || i.kind === 'furniture') && unlocked.includes(i.id))
    .map((i) => ({ id: `sprite:${theme}/${i.kind}/${i.file}`, name: i.name }))
  return (
    <Sheet title="Stickers & tampons" onClose={onClose} tall>
      <div className="mb-2 flex gap-1.5">
        <Chip active={tab === 'stamps'} onClick={() => setTab('stamps')} className="font-hand text-base">Tampons</Chip>
        <Chip active={tab === 'mascots'} onClick={() => setTab('mascots')} className="font-hand text-base">Mascottes</Chip>
        <Chip active={tab === 'decor'} onClick={() => setTab('decor')} className="font-hand text-base">Objets</Chip>
      </div>
      {tab === 'stamps' && (
        <>
          <div className="mb-2 flex gap-0.5 overflow-x-auto">
            {[...new Set([color, ...palette])].map((c) => (
              <button key={c} type="button" aria-label={`Couleur ${c}`} aria-pressed={col === c} onClick={() => setCol(c)} className="grid size-10 shrink-0 place-items-center">
                <span className={`block size-7 rounded-full ring-2 ${col === c ? 'ring-ink' : 'ring-ink/10'}`} style={{ background: c }} />
              </button>
            ))}
          </div>
          <div className="grid grid-cols-5 gap-2 pb-2">
            {STAMPS.map((s) => (
              <button key={s.id} type="button" aria-label={s.label} title={s.label} onClick={() => onPick(`stamp:${s.id}`, col)} className="aspect-square rounded-xl bg-parchment/60 p-1.5 ring-1 ring-ink/10 active:scale-90">
                <img src={stampUrl(s.id, col)} alt="" className="h-full w-full" />
              </button>
            ))}
          </div>
        </>
      )}
      {tab === 'mascots' && (
        <div className="grid grid-cols-4 gap-2 pb-2">
          {mascots.map((m) => (
            <button key={m} type="button" aria-label="Mascotte" onClick={() => onPick(m, col)} className="aspect-square rounded-xl bg-parchment/60 ring-1 ring-ink/10 active:scale-90">
              <img src={stickerUrl(m, col)} alt="" className="h-full w-full object-contain" />
            </button>
          ))}
        </div>
      )}
      {tab === 'decor' && (
        <>
          <div className="grid grid-cols-4 gap-2 pb-2">
            {decor.map((d) => (
              <button key={d.id} type="button" aria-label={d.name} title={d.name} onClick={() => onPick(d.id, col)} className="aspect-square rounded-xl bg-parchment/60 ring-1 ring-ink/10 active:scale-90">
                <img src={stickerUrl(d.id, col)} alt="" className="h-full w-full object-contain" />
              </button>
            ))}
          </div>
          <p className="pb-2 text-center font-hand text-base text-ink-soft">Les objets que tu débloques dans le village arrivent ici aussi.</p>
        </>
      )}
    </Sheet>
  )
}

/* ------------------------------------------------------------------ texte */

const STYLES: { id: TextStyle; label: string }[] = [
  { id: 'none', label: 'Simple' },
  { id: 'label', label: 'Étiquette' },
  { id: 'tape', label: 'Washi' },
  { id: 'bubble', label: 'Bulle' },
]

export function TextSheet({ initial, ink, onDone, onClose }: { initial: TextLayer | null; ink: string; onDone: (p: Partial<TextLayer>) => void; onClose: () => void }) {
  const palette = useThemePalette()
  const [text, setText] = useState(initial?.text ?? '')
  const [font, setFont] = useState<FontId>(initial?.font ?? 'carnet')
  const [style, setStyle] = useState<TextStyle>(initial?.style ?? 'none')
  const [align, setAlign] = useState<TextLayer['align']>(initial?.align ?? 'center')
  const [color, setColor] = useState(initial?.color ?? ink)
  const [ideas, setIdeas] = useState(false)
  const ok = text.trim().length > 0
  return (
    <Sheet title={initial ? 'Modifier le texte' : 'Ajouter un texte'} onClose={onClose} tall>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        autoFocus={!initial}
        placeholder="Un mot, une date, une citation…"
        className="mb-2 w-full resize-none rounded-xl border border-ink/15 bg-paper/80 px-3 py-2 text-[1.375rem] leading-snug text-ink outline-none select-text focus:border-accent"
        style={{ fontFamily: FONTS[font].family, fontWeight: FONTS[font].weight, color }}
      />
      <button type="button" onClick={() => setIdeas((v) => !v)} className="mb-2 min-h-11 font-hand text-lg text-accent underline decoration-dotted">
        {ideas ? 'cacher les idées' : 'besoin d’une idée ?'}
      </button>
      {ideas && (
        <div className="mb-3 space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {LABELS.map((l) => (
              <Chip key={l} onClick={() => setText(l)} className="font-hand text-base">{l}</Chip>
            ))}
          </div>
          <ul className="space-y-1">
            {QUOTES.map((q) => (
              <li key={q}>
                <button type="button" onClick={() => setText(q)} className="min-h-11 w-full rounded-xl bg-parchment/60 px-3 py-1.5 text-left font-hand text-lg leading-snug text-ink">
                  « {q} »
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="mb-1 font-hand text-base text-ink-soft">Police</p>
      <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1">
        {(Object.keys(FONTS) as FontId[]).map((f) => (
          <Chip key={f} active={font === f} onClick={() => setFont(f)} style={{ fontFamily: FONTS[f].family, fontWeight: FONTS[f].weight, fontSize: 18 * FONTS[f].adjust }}>
            {FONTS[f].label}
          </Chip>
        ))}
      </div>
      <p className="mb-1 font-hand text-base text-ink-soft">Style</p>
      <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1">
        {STYLES.map((s) => (
          <Chip key={s.id} active={style === s.id} onClick={() => setStyle(s.id)} className="font-hand text-base">{s.label}</Chip>
        ))}
        <span className="mx-1 w-px shrink-0 bg-ink/10" />
        {(['left', 'center', 'right'] as const).map((a) => (
          <Chip key={a} active={align === a} onClick={() => setAlign(a)} label={a === 'left' ? 'Aligné à gauche' : a === 'right' ? 'Aligné à droite' : 'Centré'}>
            {a === 'left' ? '⇤' : a === 'right' ? '⇥' : '↔'}
          </Chip>
        ))}
      </div>
      <div className="mb-3 flex gap-0.5 overflow-x-auto">
        {[...new Set([ink, ...palette, '#fffdf6', '#2f2a26'])].map((c) => (
          <button key={c} type="button" aria-label={`Couleur ${c}`} aria-pressed={color === c} onClick={() => setColor(c)} className="grid size-10 shrink-0 place-items-center">
            <span className={`block size-7 rounded-full ring-2 ${color === c ? 'ring-ink' : 'ring-ink/10'}`} style={{ background: c }} />
          </button>
        ))}
      </div>
      <button type="button" disabled={!ok} onClick={() => onDone({ text, font, style, align, color })} className="sticky bottom-0 min-h-12 w-full rounded-full bg-accent font-serif text-lg text-paper shadow-cozy disabled:opacity-40">
        {initial ? 'Mettre à jour' : 'Poser sur la feuille'}
      </button>
    </Sheet>
  )
}

/* ------------------------------------------------------------------ calques */

function MiniPaint({ canvas }: { canvas?: HTMLCanvasElement }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (!ref.current || !canvas) return
    const c = ref.current.getContext('2d')!
    c.clearRect(0, 0, 96, 96)
    const s = Math.min(96 / canvas.width, 96 / canvas.height)
    c.drawImage(canvas, (96 - canvas.width * s) / 2, (96 - canvas.height * s) / 2, canvas.width * s, canvas.height * s)
  }, [canvas])
  return <canvas ref={ref} width={96} height={96} className="h-full w-full" />
}

function LayerPreview({ layer: l, canvas }: { layer: Layer; canvas?: HTMLCanvasElement }) {
  const url = useBlobUrl(l.kind === 'photo' ? l.image : undefined)
  return (
    <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-[repeating-conic-gradient(#0000000d_0_25%,transparent_0_50%)] bg-[length:12px_12px] ring-1 ring-ink/10">
      {l.kind === 'paint' && <MiniPaint canvas={canvas} />}
      {l.kind === 'photo' && url && <img src={url} alt="" className="h-full w-full object-cover" />}
      {l.kind === 'sticker' && <img src={stickerUrl(l.sticker, l.color)} alt="" className="h-full w-full object-contain p-0.5" />}
      {l.kind === 'text' && <span className="font-serif text-lg text-ink" style={{ color: l.color }}>Aa</span>}
    </span>
  )
}

const kindLabel = (l: Layer) => (l.kind === 'paint' ? 'dessin' : l.kind === 'photo' ? 'photo' : l.kind === 'sticker' ? 'sticker' : `« ${l.text.slice(0, 18)}${l.text.length > 18 ? '…' : ''} »`)

export function LayersSheet({
  layers,
  canvases,
  selected,
  target,
  canAddPaint,
  onPick,
  onPatch,
  onAction,
  onMerge,
  onAddPaint,
  onClose,
}: {
  layers: Layer[]
  canvases: Map<string, HTMLCanvasElement>
  selected: string | null
  target: string | null
  canAddPaint: boolean
  onPick: (l: Layer) => void
  onPatch: (id: string, p: Partial<Layer>) => void
  onAction: (id: string, a: 'up' | 'down' | 'duplicate' | 'delete') => void
  onMerge: (id: string) => void
  onAddPaint: () => void
  onClose: () => void
}) {
  const [open, setOpen] = useState<string | null>(null)
  const top = [...layers].reverse()
  return (
    <Sheet title="Calques" onClose={onClose} tall>
      <p className="mb-2 font-hand text-base leading-snug text-ink-soft">Le premier de la liste est tout devant. Touche un calque pour le choisir.</p>
      <ul className="space-y-1.5 pb-2">
        {top.map((l, i) => {
          const below = top[i + 1]
          const isOpen = open === l.id
          return (
            <li key={l.id} className={`rounded-2xl ring-1 ${selected === l.id || target === l.id ? 'bg-accent/10 ring-accent/50' : 'bg-parchment/60 ring-ink/10'}`}>
              <div className="flex items-center gap-1 p-1.5">
                <button type="button" onClick={() => onPick(l)} className="flex min-h-12 min-w-0 flex-1 items-center gap-2 text-left">
                  <LayerPreview layer={l} canvas={canvases.get(l.id)} />
                  <span className="min-w-0 leading-tight">
                    <span className={`block truncate font-serif text-base text-ink ${l.hidden ? 'opacity-40' : ''}`}>{l.name}</span>
                    <span className="block truncate font-hand text-sm text-ink-soft">{target === l.id ? '✎ tu dessines ici' : kindLabel(l)}</span>
                  </span>
                </button>
                <button type="button" aria-label={l.hidden ? 'Afficher' : 'Masquer'} aria-pressed={!l.hidden} onClick={() => onPatch(l.id, { hidden: !l.hidden })} className="grid size-11 place-items-center font-serif text-xl text-ink">
                  {l.hidden ? '◌' : '◉'}
                </button>
                <button type="button" aria-label="Monter" disabled={i === 0} onClick={() => onAction(l.id, 'up')} className="grid size-11 place-items-center font-serif text-xl text-ink disabled:opacity-25">⇡</button>
                <button type="button" aria-label="Descendre" disabled={i === top.length - 1} onClick={() => onAction(l.id, 'down')} className="grid size-11 place-items-center font-serif text-xl text-ink disabled:opacity-25">⇣</button>
                <button type="button" aria-label="Plus d’options" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : l.id)} className="grid size-11 place-items-center font-serif text-xl text-ink">
                  {isOpen ? '▴' : '▾'}
                </button>
              </div>
              {isOpen && (
                <div className="space-y-1 px-3 pb-2">
                  <Slider label="Opacité" value={Math.round(l.opacity * 100)} min={0} max={100} onChange={(v) => onPatch(l.id, { opacity: v / 100 })} format={(v) => `${v}%`} />
                  <div className="flex flex-wrap gap-1.5">
                    <Chip onClick={() => onAction(l.id, 'duplicate')} className="font-hand text-base">dupliquer</Chip>
                    {l.kind === 'paint' && below?.kind === 'paint' && (
                      <Chip onClick={() => onMerge(l.id)} className="font-hand text-base">fusionner avec le dessous</Chip>
                    )}
                    <Chip onClick={() => onAction(l.id, 'delete')} className="font-hand text-base text-accent">supprimer</Chip>
                  </div>
                </div>
              )}
            </li>
          )
        })}
      </ul>
      {canAddPaint && (
        <button type="button" onClick={onAddPaint} className="sticky bottom-0 min-h-12 w-full rounded-full bg-accent font-serif text-lg text-paper shadow-cozy">
          + Nouveau calque de dessin
        </button>
      )}
    </Sheet>
  )
}

/* ------------------------------------------------------------------ papier */

export function PaperPreview({ id, format, className = '' }: { id: string; format: FormatId; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const f = FORMATS[format]
  useEffect(() => {
    const cv = ref.current
    if (!cv) return
    cv.width = 150
    cv.height = Math.round((150 * f.h) / f.w)
    drawPaper(cv.getContext('2d')!, id, cv.width, cv.height, f.w)
  }, [id, format])
  return <canvas ref={ref} className={`w-full rounded-lg ring-1 ring-ink/10 ${className}`} />
}

export function PaperSheet({ paper, format, onPick, onClose }: { paper: string; format: FormatId; onPick: (id: string) => void; onClose: () => void }) {
  return (
    <Sheet title="Fond & papier" onClose={onClose} tall>
      <div className="grid grid-cols-3 gap-3 pb-2">
        {PAPERS.map((p) => (
          <button key={p.id} type="button" aria-pressed={paper === p.id} onClick={() => onPick(p.id)} className={`rounded-xl p-1 ring-2 ${paper === p.id ? 'ring-accent' : 'ring-transparent'}`}>
            <PaperPreview id={p.id} format={format} />
            <span className="mt-1 block font-hand text-base text-ink">{p.label}</span>
          </button>
        ))}
      </div>
    </Sheet>
  )
}

/* ------------------------------------------------------------------ envoyer */

export function SendSheet({ getCreation, accent, onClose }: { getCreation: () => Promise<Creation>; accent: string; onClose: () => void }) {
  const buildings = useBuildings()
  const name = (id: string) => buildings.find((b) => b.id === id)?.name ?? ''
  const [pickList, setPickList] = useState<'reading' | 'recipe' | null>(null)
  const [busy, setBusy] = useState(false)
  const readings = useLiveQuery(() => db.readings.orderBy('createdAt').reverse().limit(30).toArray(), [])
  const recipes = useLiveQuery(() => db.recipes.orderBy('createdAt').reverse().limit(30).toArray(), [])

  const send = async (t: SendTarget, where: string) => {
    if (busy) return
    setBusy(true)
    try {
      await sendCreation(await getCreation(), t, accent)
      playSfx('chime')
      haptic.success()
      toast(`Envoyée ${where} ✿`)
      onClose()
    } catch {
      toast('Oups, l’envoi n’a pas marché')
    } finally {
      setBusy(false)
    }
  }

  const Row = ({ glyph, title, sub, onClick }: { glyph: string; title: string; sub: string; onClick: () => void }) => (
    <li>
      <button type="button" disabled={busy} onClick={onClick} className="flex min-h-14 w-full items-center gap-3 rounded-2xl bg-parchment/70 p-2.5 text-left ring-1 ring-ink/10 active:scale-[0.98] disabled:opacity-50">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-paper font-serif text-xl text-accent shadow-cozy">{glyph}</span>
        <span className="leading-tight">
          <span className="block font-serif text-lg text-ink">{title}</span>
          <span className="font-hand text-base text-ink-soft">{sub}</span>
        </span>
      </button>
    </li>
  )

  if (pickList) {
    const list = pickList === 'reading' ? readings : recipes
    const place = name(pickList === 'reading' ? 'bookshop' : 'bakery')
    return (
      <Sheet title={pickList === 'reading' ? 'Quelle lecture ?' : 'Quelle recette ?'} onClose={() => setPickList(null)} tall>
        <ul className="space-y-1.5 pb-2">
          <Row glyph="+" title={pickList === 'reading' ? 'Nouvelle lecture' : 'Nouvelle recette'} sub="avec cette création en image" onClick={() => send({ kind: pickList }, toPlace(place))} />
          {list?.map((r) => (
            <Row key={r.id} glyph="›" title={r.title || 'Sans titre'} sub={pickList === 'reading' ? 'remplacer la couverture' : 'remplacer la photo'} onClick={() => send({ kind: pickList, id: r.id }, toPlace(place))} />
          ))}
        </ul>
      </Sheet>
    )
  }

  return (
    <Sheet title="Envoyer vers…" onClose={onClose} tall>
      <ul className="space-y-1.5 pb-2">
        <Row glyph="⌂" title={`Accrocher ${toPlace(name('cottage'))}`} sub="encadrée au mur, à placer en mode déco" onClick={() => send({ kind: 'house' }, toPlace(name('cottage')))} />
        <Row glyph="✿" title="Épingler au moodboard" sub={name('atelier')} onClick={() => send({ kind: 'board' }, 'au moodboard')} />
        <Row glyph="❦" title="Ajouter aux souvenirs" sub={`album de ${name('greenhouse')}`} onClick={() => send({ kind: 'memory' }, toPlace(name('greenhouse')))} />
        <Row glyph="❧" title="Couverture d’une lecture" sub={`journal de ${name('bookshop')}`} onClick={() => setPickList('reading')} />
        <Row glyph="☕︎" title="Photo d’une recette" sub={`carnet de ${name('bakery')}`} onClick={() => setPickList('recipe')} />
      </ul>
    </Sheet>
  )
}

/* ------------------------------------------------------------------ menu */

export function MenuSheet({
  title,
  onRename,
  onPaper,
  onExport,
  onSend,
  onNew,
  onDuplicate,
  onDelete,
  onClose,
}: {
  title: string
  onRename: (t: string) => void
  onPaper: () => void
  onExport: () => void
  onSend: () => void
  onNew: () => void
  onDuplicate: () => void
  onDelete: () => void
  onClose: () => void
}) {
  const [t, setT] = useState(title)
  const [confirm, setConfirm] = useState(false)
  const item = 'flex min-h-12 w-full items-center gap-3 rounded-2xl bg-parchment/70 px-3 text-left font-serif text-lg text-ink ring-1 ring-ink/10 active:scale-[0.98]'
  return (
    <Sheet title="Ma création" onClose={onClose} tall>
      <label className="mb-3 block">
        <span className="mb-1 block font-hand text-lg text-accent">Titre</span>
        <input
          value={t}
          onChange={(e) => {
            setT(e.target.value)
            onRename(e.target.value)
          }}
          className="w-full rounded-xl border border-ink/15 bg-paper/80 px-3 py-2.5 font-serif text-[1.1875rem] text-ink outline-none select-text focus:border-accent"
        />
      </label>
      <div className="space-y-1.5 pb-2">
        <button type="button" className={item} onClick={onPaper}>▤ Fond & papier</button>
        <button type="button" className={item} onClick={onSend}>➶ Envoyer vers un autre lieu</button>
        <button type="button" className={item} onClick={onExport}>⤓ Enregistrer / partager l’image</button>
        <button type="button" className={item} onClick={onDuplicate}>⧉ Dupliquer</button>
        <button type="button" className={item} onClick={onNew}>＋ Nouvelle création</button>
        {confirm ? (
          <div className="flex items-center gap-2 rounded-2xl bg-accent/10 p-2">
            <span className="flex-1 font-hand text-lg text-ink">Supprimer pour de bon ?</span>
            <button type="button" onClick={onDelete} className="min-h-11 rounded-full bg-accent px-4 font-hand text-lg text-paper">oui</button>
            <button type="button" onClick={() => setConfirm(false)} className="min-h-11 rounded-full bg-paper px-4 font-hand text-lg text-ink">non</button>
          </div>
        ) : (
          <button type="button" className={`${item} text-accent`} onClick={() => setConfirm(true)}>✕ Supprimer</button>
        )}
      </div>
    </Sheet>
  )
}
