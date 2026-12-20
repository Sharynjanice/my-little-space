import { useEffect, useMemo, useState } from 'react'
import { Sheet } from '@/atelier/ui'
import { useThemeAsset } from '@/theme/useThemeAsset'
import { localDay } from '@/rituals/data'
import { playSfx } from '@/lib/audio'
import { haptic } from '@/lib/haptics'
import { emitMascotEvent } from '@/lib/mascotEvents'
import { toast } from '@/components/ui/Toast'
import { useProgressStore } from '@/store/useProgressStore'
import { useRoomStore } from '@/store/useRoomStore'
import { isDebugMode } from '@/hooks/useDebugMode'
import { getVisitor, guessEmotion, PIGEON, visitorFor, VISITORS, type Visitor } from './data'
import { useVisitorsStore } from './store'
import { useCalmStore } from '@/calm/store'
import { useTodayWriting } from './useTodayWriting'

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]
const art = (v: Visitor) => (v.she ? 'passée' : 'passé')

export function VisitorImage({ file, className = '' }: { file: string; className?: string }) {
  const asset = useThemeAsset()
  return <img src={asset('visitors', file)} alt="" draggable={false} className={`select-none object-contain ${className}`} />
}

/**
 * Sur la carte : lit discrètement les pages du jour et, au plus une fois par jour,
 * fait frapper à la porte le visiteur qui correspond à ce qui a été écrit.
 */
export function VisitorWatcher() {
  const writing = useTodayWriting()
  const { pending, lastDay, enabled, knock } = useVisitorsStore()
  const today = localDay()
  const guess = useMemo(() => (writing ? guessEmotion(writing) : null), [writing])
  // personne ne frappe pendant un moment doux avec l'ours
  const calm = useCalmStore((s) => s.open)
  useEffect(() => {
    if (calm || !enabled || !guess || lastDay === today || pending?.day === today) return
    const t = window.setTimeout(() => {
      knock(visitorFor(guess.emotion).id, today)
      playSfx('knock')
      haptic.select()
    }, 4000)
    return () => window.clearTimeout(t)
  }, [calm, enabled, guess, lastDay, pending, today, knock])
  return null
}

/** « Toc toc » : quelqu'un attend à la porte (jusqu'au soir). */
export function KnockBanner({ onOpen }: { onOpen: () => void }) {
  const pending = useVisitorsStore((s) => s.pending)
  if (!pending || pending.day !== localDay()) return null
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+5.25rem)] z-[310] flex justify-center">
      <button
        type="button"
        data-keep-chrome
        onClick={onOpen}
        className="bubble-in knock-shake pointer-events-auto flex min-h-11 items-center gap-2 rounded-full bg-paper/95 px-4 font-hand text-lg text-ink shadow-cozy ring-1 ring-accent/40"
      >
        <span aria-hidden className="font-serif text-accent">
          ✊︎
        </span>
        Toc toc… quelqu’un frappe à ta porte
      </button>
    </div>
  )
}

/** La visite : le visiteur entre, dit un mot, propose une petite attention, et peut s'installer. */
export function VisitorSheet({ id, onClose, onBook }: { id: string; onClose: () => void; onBook: () => void }) {
  const v = getVisitor(id)!
  const meet = useVisitorsStore((s) => s.meet)
  const welcome = useVisitorsStore((s) => s.welcome)
  const dismiss = useVisitorsStore((s) => s.dismiss)
  const welcomed = useVisitorsStore((s) => !!s.met[id]?.welcomed)
  const [line] = useState(() => pick(v.lines))
  const [g, setG] = useState(() => Math.floor(Math.random() * v.gestures.length))
  useEffect(() => {
    meet(id, localDay())
    dismiss()
  }, [id, meet, dismiss])

  const install = () => {
    welcome(id)
    const itemId = `visitor-${id}`
    useProgressStore.setState((s) => ({ unlocked: [...new Set([...s.unlocked, itemId])] }))
    // il prend tout de suite sa place dans la pièce (on peut le déplacer ou le ranger ensuite)
    const room = useRoomStore.getState()
    if (!room.placed.some((p) => p.itemId === itemId)) room.add(itemId)
    toast(`${v.name} s’installe à la Maison ✿`)
    playSfx('chime')
    haptic.success()
    emitMascotEvent('visitor')
    onClose()
  }

  return (
    <Sheet title={`${v.name}, ${v.species}`} onClose={onClose} tall>
      <div className="space-y-4 pb-2">
        <div className="relative mx-auto w-[min(70vw,16rem)]">
          <VisitorImage file={v.file} className="visitor-arrive aspect-square w-full" />
        </div>
        <p className="text-center font-hand text-lg leading-snug text-ink-soft">
          {v.she ? 'Elle' : 'Il'} est {art(v)} te voir. {v.because}
        </p>
        <p className="rounded-2xl bg-parchment/80 px-4 py-3 text-center font-serif text-xl leading-snug text-ink">« {line} »</p>
        <div className="rounded-2xl px-1">
          <p className="font-hand text-lg text-accent">Une petite attention, si tu veux</p>
          <p className="font-serif text-[1.0625rem] leading-snug text-ink">{v.gestures[g % v.gestures.length]}</p>
          <button type="button" onClick={() => setG((x) => x + 1)} className="min-h-11 font-hand text-lg text-ink-soft underline">
            une autre idée
          </button>
        </div>
        {welcomed ? (
          <button type="button" onClick={onClose} className="min-h-12 w-full rounded-full bg-accent font-serif text-lg text-paper shadow-cozy active:scale-95">
            Merci d’être {art(v)}
          </button>
        ) : (
          <button type="button" onClick={install} className="min-h-12 w-full rounded-full bg-accent font-serif text-lg text-paper shadow-cozy active:scale-95">
            L’accueillir à la Maison
          </button>
        )}
        <div className="flex justify-between gap-2">
          {!welcomed && (
            <button type="button" onClick={onClose} className="min-h-11 font-hand text-lg text-ink-soft">
              Juste lui dire merci
            </button>
          )}
          <button type="button" onClick={onBook} className="ml-auto min-h-11 font-hand text-lg text-accent">
            Mes visiteurs ›
          </button>
        </div>
      </div>
    </Sheet>
  )
}

/** Carnet des visiteurs : ceux qu'on a rencontrés, et des silhouettes pour les autres. */
export function VisitorBook({ onClose, onVisit }: { onClose: () => void; onVisit?: (id: string) => void }) {
  const met = useVisitorsStore((s) => s.met)
  const enabled = useVisitorsStore((s) => s.enabled)
  const setEnabled = useVisitorsStore((s) => s.setEnabled)
  const count = VISITORS.filter((v) => met[v.id]).length
  const debug = isDebugMode()
  return (
    <Sheet title="Mes visiteurs" onClose={onClose} tall>
      <div className="space-y-4 pb-2">
        <p className="font-serif text-[1.0625rem] leading-snug text-ink-soft">
          Selon ce que tu écris, quelqu’un frappe parfois à ta porte. {count ? `${count} sur ${VISITORS.length} rencontrés.` : 'Personne n’est encore passé.'}
        </p>
        <ul className="grid grid-cols-2 gap-3">
          {VISITORS.map((v) => {
            const m = met[v.id]
            return (
              <li key={v.id} className="flex flex-col items-center rounded-2xl bg-parchment/70 p-2 text-center ring-1 ring-ink/10">
                <VisitorImage file={v.file} className={`aspect-square w-full ${m ? '' : 'opacity-[.18] brightness-0'}`} />
                {m ? (
                  <>
                    <span className="font-serif text-lg leading-tight text-ink">{v.name}</span>
                    <span className="font-hand text-base leading-tight text-accent">{v.feeling}</span>
                    <span className="font-hand text-[0.9375rem] leading-tight text-ink-soft">
                      {m.visits > 1 ? `${m.visits} visites` : '1 visite'}
                      {m.welcomed ? ' · à la Maison' : ''}
                    </span>
                    {onVisit && (
                      <button type="button" onClick={() => onVisit(v.id)} className="min-h-11 font-hand text-base text-ink underline">
                        le revoir
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <span className="font-serif text-lg leading-tight text-ink">???</span>
                    <span className="min-h-[2.4em] font-hand text-[0.9375rem] leading-tight text-ink-soft">{v.teaser}</span>
                  </>
                )}
              </li>
            )
          })}
          <li className="col-span-2 flex items-center gap-3 rounded-2xl bg-parchment/70 p-2 ring-1 ring-ink/10">
            <VisitorImage file={PIGEON.file} className="size-20 shrink-0" />
            <span className="text-left leading-tight">
              <span className="block font-serif text-lg text-ink">{PIGEON.name}, le pigeon voyageur</span>
              <span className="font-hand text-base text-ink-soft">le facteur du village : il t’apporte tes lettres au futur.</span>
            </span>
          </li>
        </ul>
        <label className="flex min-h-12 items-center justify-between gap-3">
          <span className="font-serif text-lg leading-tight text-ink">Les visiteurs peuvent frapper à ma porte</span>
          <input type="checkbox" role="switch" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} className="switch" />
        </label>
        <p className="font-hand text-base leading-snug text-ink-soft">Tes pages sont lues seulement sur ton téléphone, pour choisir qui passe. Rien n’est envoyé.</p>
        {debug && (
          <button
            type="button"
            onClick={() => {
              const v = pick(VISITORS)
              useVisitorsStore.getState().knock(v.id, localDay())
              onClose()
            }}
            className="min-h-11 w-full rounded-xl border border-dashed border-ink/30 font-mono text-sm text-ink-soft"
          >
            [debug] faire frapper un visiteur
          </button>
        )}
      </div>
    </Sheet>
  )
}

/** Tout le nécessaire des visites pour un écran : écoute, toc toc, visite, carnet. */
export function VisitorLayer({ book, setBook }: { book: boolean; setBook: (v: boolean) => void }) {
  const [visit, setVisit] = useState<string | null>(null)
  return (
    <>
      <VisitorWatcher />
      {!visit && !book && <KnockBanner onOpen={() => setVisit(useVisitorsStore.getState().pending?.id ?? null)} />}
      {visit && (
        <VisitorSheet
          id={visit}
          onClose={() => setVisit(null)}
          onBook={() => {
            setVisit(null)
            setBook(true)
          }}
        />
      )}
      {book && (
        <VisitorBook
          onClose={() => setBook(false)}
          onVisit={(id) => {
            setBook(false)
            setVisit(id)
          }}
        />
      )}
    </>
  )
}
