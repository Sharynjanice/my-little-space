import { useState } from 'react'
import { useModal } from '@/a11y/useModal'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, stamp, type Letter } from '@/db/db'
import { toast } from '@/components/ui/Toast'
import { isDebugMode } from '@/hooks/useDebugMode'
import { playSfx } from '@/lib/audio'
import { haptic } from '@/lib/haptics'
import { emitMascotEvent } from '@/lib/mascotEvents'
import { useBackHandler } from '@/platform/backButton'
import { useProfileStore } from '@/store/useProfileStore'
import { addDays, addMonths, daysBetween, fullDate, getWeather, localDay } from './data'
import { WeatherIcon } from './WeatherIcon'

const DELAYS: { label: string; at: (t: string) => string }[] = [
  { label: 'dans 1 mois', at: (t) => addMonths(t, 1) },
  { label: 'dans 3 mois', at: (t) => addMonths(t, 3) },
  { label: 'dans 6 mois', at: (t) => addMonths(t, 6) },
  { label: 'dans 1 an', at: (t) => addMonths(t, 12) },
]

const until = (today: string, at: string) => {
  const n = daysBetween(today, at)
  if (n <= 0) return 'aujourd’hui'
  if (n === 1) return 'demain'
  if (n < 60) return `dans ${n} jours`
  const m = Math.round(n / 30.4)
  return m < 18 ? `dans ${m} mois` : `dans ${Math.round(n / 365)} ans`
}

/** Lettres à son futur soi : on écrit, on scelle, on oublie… et elle revient à la date choisie. */
export function Letters({ embedded = false }: { embedded?: boolean }) {
  const today = localDay()
  const letters = useLiveQuery(() => db.letters.orderBy('openAt').toArray(), [])
  const [writing, setWriting] = useState(false)
  const [reading, setReading] = useState<Letter | null>(null)
  const due = letters?.filter((l) => l.openAt <= today && !l.openedAt) ?? []
  const sealed = letters?.filter((l) => l.openAt > today) ?? []
  const opened = (letters?.filter((l) => l.openedAt) ?? []).reverse()

  if (writing) return <LetterEditor onDone={() => setWriting(false)} />
  const head = (t: string) => (embedded ? `À moi · ${t}` : t)

  const sections = (
    <>
        {due.length > 0 && (
          <section>
            <h3 className="mb-2 font-hand text-xl text-accent">{head('à ouvrir ✿')}</h3>
            <ul className="space-y-3">
              {due.map((l) => (
                <li key={l.id}>
                  <Envelope letter={l} ready onClick={() => setReading(l)} caption={`écrite le ${fullDate(l.createdAt ? localDay(new Date(l.createdAt)) : today)}`} />
                </li>
              ))}
            </ul>
          </section>
        )}
        {sealed.length > 0 && (
          <section>
            <h3 className="mb-2 font-hand text-xl text-accent">{head('en chemin')}</h3>
            <ul className="space-y-3">
              {sealed.map((l) => (
                <li key={l.id}>
                  <SealedLetter letter={l} today={today} />
                </li>
              ))}
            </ul>
          </section>
        )}
        {opened.length > 0 && (
          <section>
            <h3 className="mb-2 font-hand text-xl text-accent">{head('déjà lues')}</h3>
            <ul className="space-y-2">
              {opened.map((l) => (
                <li key={l.id}>
                  <button type="button" onClick={() => setReading(l)} className="flex min-h-12 w-full items-center gap-3 rounded-2xl bg-parchment/70 px-3 py-2 text-left ring-1 ring-ink/10">
                    <span className="font-serif text-xl text-accent">✉</span>
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="block truncate font-serif text-lg text-ink">{l.body.split('\n').find((s) => s.trim()) ?? 'Lettre'}</span>
                      <span className="font-hand text-base text-ink-soft">écrite le {fullDate(localDay(new Date(l.createdAt)))}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      {reading && <LetterReader letter={reading} onClose={() => setReading(null)} />}
    </>
  )
  if (embedded) return sections

  return (
    <div className="h-full overflow-y-auto px-4 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-3">
      <div className="mx-auto max-w-xl space-y-5">
        <button type="button" onClick={() => setWriting(true)} className="min-h-12 w-full rounded-full bg-accent font-serif text-lg text-paper shadow-cozy active:scale-95">
          Écrire à mon futur moi
        </button>
        {letters && !letters.length && (
          <p className="pt-4 text-center font-hand text-xl leading-snug text-ink-soft">
            Une lettre que tu ne pourras lire que plus tard. Un petit cadeau pour toi, dans quelques mois.
          </p>
        )}
        {sections}
      </div>
    </div>
  )
}

function Envelope({ letter, ready, onClick, caption }: { letter: Letter; ready?: boolean; onClick?: () => void; caption: string }) {
  void letter
  return (
    <button type="button" onClick={onClick} disabled={!onClick} className={`envelope relative block aspect-[16/9] w-full overflow-hidden rounded-xl text-left shadow-cozy ${ready ? 'envelope-ready' : ''}`}>
      <span aria-hidden className="envelope-flap" />
      <span aria-hidden className="wax-seal">✿</span>
      <span className="absolute inset-x-0 bottom-3 text-center font-hand text-lg text-ink">{caption}</span>
      {ready && <span className="absolute inset-x-0 top-3 text-center font-serif text-lg text-ink">Une lettre de toi · touche pour ouvrir</span>}
    </button>
  )
}

function SealedLetter({ letter, today }: { letter: Letter; today: string }) {
  const [confirm, setConfirm] = useState(false)
  return (
    <div>
      <Envelope letter={letter} caption={`s’ouvrira le ${fullDate(letter.openAt)} · ${until(today, letter.openAt)}`} />
      <div className="mt-1 flex justify-end">
        {confirm ? (
          <span className="flex items-center gap-2 font-hand text-base text-ink">
            la déchirer sans la lire ?
            <button type="button" onClick={() => db.letters.delete(letter.id)} className="min-h-11 rounded-full bg-accent px-3 text-paper">oui</button>
            <button type="button" onClick={() => setConfirm(false)} className="min-h-11 rounded-full bg-parchment px-3">non</button>
          </span>
        ) : (
          <button type="button" onClick={() => setConfirm(true)} className="min-h-11 px-2 font-hand text-base text-ink-soft underline decoration-dotted">
            déchirer
          </button>
        )}
      </div>
    </div>
  )
}

export function LetterEditor({ onDone }: { onDone: () => void }) {
  const today = localDay()
  const name = useProfileStore((s) => s.name)
  const [body, setBody] = useState(`Cher·e ${name || 'moi'} du futur,\n\n`)
  const [at, setAt] = useState(addMonths(today, 3))
  const [sealing, setSealing] = useState(false)
  const debug = isDebugMode()
  useBackHandler(true, onDone)
  const custom = !DELAYS.some((d) => d.at(today) === at)

  const seal = async () => {
    const weather = (await db.days.get(today))?.weather
    await db.letters.add({ ...stamp(), body: body.trim(), openAt: at, weather })
    setSealing(true)
    playSfx('chime')
    haptic.success()
    emitMascotEvent('letterSealed')
    window.setTimeout(() => {
      toast(`Lettre scellée. Rendez-vous le ${fullDate(at)} ✿`)
      onDone()
    }, 1300)
  }

  if (sealing)
    return (
      <div className="grid h-full place-items-center px-8">
        <div className="seal-anim w-full max-w-xs">
          <div className="envelope relative aspect-[16/9] w-full overflow-hidden rounded-xl shadow-cozy">
            <span aria-hidden className="envelope-flap" />
            <span aria-hidden className="wax-seal wax-seal-drop">✿</span>
          </div>
          <p className="mt-4 text-center font-hand text-xl text-ink">Scellée. On n’y touche plus !</p>
        </div>
      </div>
    )

  return (
    <div className="h-full overflow-y-auto px-4 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-3">
      <div className="mx-auto max-w-xl space-y-4">
        <article className="page-card px-4 py-5">
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={12}
            autoFocus
            className="letter-lines w-full resize-none bg-transparent font-hand text-[1.375rem] leading-[2rem] text-ink outline-none select-text"
            placeholder="Raconte-toi : ce que tu vis, ce que tu espères, ce que tu veux te rappeler…"
          />
        </article>
        <section>
          <p className="mb-1 font-hand text-xl text-accent">Elle s’ouvrira…</p>
          <div className="flex flex-wrap gap-1.5">
            {DELAYS.map((d) => (
              <button key={d.label} type="button" aria-pressed={at === d.at(today)} onClick={() => setAt(d.at(today))} className={`min-h-11 rounded-full px-3.5 font-hand text-lg text-ink ring-1 ${at === d.at(today) ? 'bg-accent/20 ring-accent' : 'bg-parchment/70 ring-ink/10'}`}>
                {d.label}
              </button>
            ))}
            {debug && (
              <button type="button" onClick={() => setAt(today)} className="min-h-11 rounded-full bg-parchment/70 px-3.5 font-hand text-lg text-ink ring-1 ring-ink/10">
                aujourd’hui (test)
              </button>
            )}
            <label className={`flex min-h-11 items-center gap-2 rounded-full px-3 ring-1 ${custom ? 'bg-accent/20 ring-accent' : 'bg-parchment/70 ring-ink/10'}`}>
              <span className="font-hand text-lg text-ink">le</span>
              <input type="date" min={addDays(today, 1)} value={at} onChange={(e) => e.target.value && setAt(e.target.value)} className="bg-transparent font-hand text-lg text-ink outline-none" />
            </label>
          </div>
          <p className="mt-1 font-hand text-base text-ink-soft">soit le {fullDate(at)}. Promis, même toi tu ne pourras pas l’ouvrir avant.</p>
        </section>
        <div className="flex gap-2">
          <button type="button" onClick={onDone} className="min-h-12 rounded-full bg-paper px-5 font-serif text-lg text-ink ring-1 ring-ink/15">
            Annuler
          </button>
          <button type="button" disabled={body.trim().length < 3} onClick={seal} className="min-h-12 flex-1 rounded-full bg-accent font-serif text-lg text-paper shadow-cozy active:scale-95 disabled:opacity-40">
            Sceller la lettre
          </button>
        </div>
      </div>
    </div>
  )
}

function LetterReader({ letter, onClose }: { letter: Letter; onClose: () => void }) {
  const modal = useModal('Lettre de mon passé')
  useBackHandler(true, onClose)
  const [open, setOpen] = useState(!!letter.openedAt)
  const w = getWeather(letter.weather)
  const reveal = async () => {
    setOpen(true)
    playSfx('page')
    haptic.success()
    if (!letter.openedAt) {
      await db.letters.update(letter.id, { openedAt: Date.now() })
      emitMascotEvent('letterOpened')
    }
  }
  return (
    <div {...modal} className="fixed inset-0 z-[600] flex flex-col bg-ink/60 outline-none backdrop-blur-[2px]" data-keep-chrome>
      <button type="button" aria-hidden tabIndex={-1} className="absolute inset-0" onClick={onClose} />
      <div className="relative m-auto w-[min(92vw,30rem)]">
        {!open ? (
          <div className="space-y-4">
            <div className="envelope envelope-ready relative aspect-[16/9] w-full overflow-hidden rounded-xl shadow-cozy">
              <span aria-hidden className="envelope-flap" />
              <span aria-hidden className="wax-seal">✿</span>
            </div>
            <button type="button" onClick={reveal} className="mx-auto block min-h-12 rounded-full bg-accent px-6 font-serif text-lg text-paper shadow-cozy">
              Briser le sceau
            </button>
          </div>
        ) : (
          <article className="letter-unfold page-card max-h-[80dvh] overflow-y-auto px-5 py-6">
            <p className="mb-3 flex items-center gap-2 font-hand text-lg text-ink-soft">
              {w && <WeatherIcon id={w.id} className="size-7" />}
              écrite le {fullDate(localDay(new Date(letter.createdAt)))}{w ? ` · ton ciel ce jour-là : ${w.label.toLowerCase()}` : ''}
            </p>
            <p className="letter-lines whitespace-pre-wrap font-hand text-[1.375rem] leading-[2rem] text-ink">{letter.body}</p>
            <button type="button" onClick={onClose} className="mt-5 min-h-11 w-full rounded-full bg-paper font-serif text-lg text-ink ring-1 ring-ink/15">
              Refermer
            </button>
          </article>
        )}
      </div>
    </div>
  )
}
