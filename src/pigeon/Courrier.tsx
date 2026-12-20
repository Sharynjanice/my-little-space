import { useState } from 'react'
import { useModal } from '@/a11y/useModal'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router'
import { db, type Mail } from '@/db/db'
import { Sheet } from '@/atelier/ui'
import { toast } from '@/components/ui/Toast'
import { playSfx } from '@/lib/audio'
import { haptic } from '@/lib/haptics'
import { useBackHandler } from '@/platform/backButton'
import { addDays, fullDate, localDay } from '@/rituals/data'
import { copyText, gardenWith, makePli, readClipboard, receivePli, RECEIVE_ERRORS, sendPli, type Sent, type Received } from './post'
import { usePigeonStore } from './store'
import { PlumeFlight } from './Plume'
import { LetterEditor, Letters } from '@/rituals/Letters'
import { Share } from '@capacitor/share'
import { isNative } from '@/platform/native'
import { useSettingsStore } from '@/store/useSettingsStore'
import { PLUME_VOICE } from './voice'

const inputCls = 'w-full rounded-xl border border-ink/15 bg-paper/80 px-3 py-2.5 font-serif text-[1.1875rem] text-ink outline-none select-text focus:border-accent'
const dateOf = (t: number) => fullDate(localDay(new Date(t)))

/** Choisir à qui écrire : un·e ami·e déjà connu·e, ou un prénom tout neuf. */
export function ToField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const friends = Object.values(usePigeonStore((s) => s.friends)).sort((a, b) => b.lastAt - a.lastAt)
  return (
    <label className="block">
      <span className="mb-1 block font-hand text-lg text-accent">Pour</span>
      <input value={value} onChange={(e) => onChange(e.target.value.slice(0, 40))} placeholder="Son prénom" className={inputCls} />
      {friends.length > 0 && (
        <span className="mt-1.5 flex flex-wrap gap-1.5">
          {friends.slice(0, 6).map((f) => (
            <button key={f.id} type="button" onClick={() => onChange(f.name)} className={`min-h-10 rounded-full px-3 font-hand text-base ring-1 ${value === f.name ? 'bg-accent/15 ring-accent' : 'ring-ink/15'}`}>
              {f.name}
            </button>
          ))}
        </span>
      )}
    </label>
  )
}

/** Après l'envoi : Plume s'envole, et on montre où va le pli (avec la voix du monde). */
export function SentNote({ sent, to, kind, onDone }: { sent: Sent; to: string; kind: 'letter' | 'recipe' | 'garden'; onDone: () => void }) {
  const voice = PLUME_VOICE[useSettingsStore((s) => s.theme)]
  const resend = async () => {
    try {
      if (navigator.share && !isNative) await navigator.share({ text: sent.text })
      else if (isNative) await Share.share({ text: sent.text, dialogTitle: 'Confier le pli à Plume' })
      else throw new Error('noshare')
    } catch (e) {
      if (e instanceof Error && /cancel|abort/i.test(`${e.name} ${e.message}`)) return
      await copyText(sent.text).then(
        () => toast('Message copié : colle-le dans ta messagerie'),
        () => toast('Copie le message à la main, dans la case'),
      )
    }
  }
  const road =
    sent.how === 'copied'
      ? 'Le message est déjà copié : ouvre ta messagerie et colle-le dans la conversation.'
      : sent.how === 'manual'
        ? 'Copie tout le message ci-dessous et envoie-le avec l’appli de ton choix.'
        : voice.steps.road
  const stepCls = 'flex gap-3 text-left'
  const dot = 'grid size-8 shrink-0 place-items-center rounded-full font-serif text-base'
  return (
    <div className="space-y-4 py-3 text-center">
      <div className="h-20 overflow-visible">
        <PlumeFlight leaving className="!w-24" />
      </div>
      <p className="font-serif text-xl leading-snug text-ink">{sent.how === 'manual' ? voice.ready : voice.flown(to)}</p>
      <ol className="relative space-y-3 rounded-2xl bg-parchment/70 p-4 ring-1 ring-ink/10" aria-label="Le voyage du pli">
        <span aria-hidden className="absolute bottom-8 left-8 top-8 border-l-2 border-dashed border-accent/40" />
        <li className={stepCls}>
          <span className={`${dot} relative bg-accent text-paper`} aria-hidden>✓</span>
          <span className="font-serif text-[1rem] leading-snug text-ink">{voice.steps.me}</span>
        </li>
        <li className={stepCls}>
          <span className={`${dot} relative ${sent.how === 'shared' ? 'bg-accent text-paper' : 'bg-paper text-accent ring-2 ring-accent'}`} aria-hidden>
            {sent.how === 'shared' ? '✓' : '2'}
          </span>
          <span className="font-serif text-[1rem] leading-snug text-ink">{road}</span>
        </li>
        <li className={stepCls}>
          <span className={`${dot} relative bg-paper text-ink-soft ring-1 ring-ink/20`} aria-hidden>
            3
          </span>
          <span className="font-serif text-[1rem] leading-snug text-ink">{voice.steps.friend(to)}</span>
        </li>
      </ol>
      {sent.how === 'manual' && <textarea readOnly value={sent.text} rows={5} aria-label="Message à envoyer" onFocus={(e) => e.currentTarget.select()} className={`${inputCls} resize-none text-sm`} />}
      <p className="font-hand text-lg leading-snug text-ink-soft">{voice.arrival[kind](to)}</p>
      <p className="text-[0.875rem] leading-snug text-ink-soft">Pour ouvrir le pli, il faut aussi avoir My Little Space. Rien ne passe par un serveur : le message est le seul chemin.</p>
      <div className="flex gap-2">
        <button type="button" onClick={resend} className="min-h-12 flex-1 rounded-full font-serif text-lg text-ink ring-1 ring-ink/15 active:scale-95">
          Renvoyer
        </button>
        <button type="button" onClick={onDone} className="min-h-12 flex-[2] rounded-full bg-accent font-serif text-lg text-paper shadow-cozy active:scale-95">
          Très bien
        </button>
      </div>
    </div>
  )
}

const OPEN_AT = [
  { label: 'tout de suite', at: () => undefined },
  { label: 'demain', at: () => addDays(localDay(), 1) },
  { label: 'dans une semaine', at: () => addDays(localDay(), 7) },
]

/** Écrire une lettre à quelqu'un, et la confier à Plume. */
function LetterComposer({ onClose }: { onClose: () => void }) {
  const [to, setTo] = useState('')
  const [body, setBody] = useState('')
  const [openAt, setOpenAt] = useState<string | undefined>()
  const [date, setDate] = useState('')
  const [sent, setSent] = useState<Sent | null>(null)
  const [busy, setBusy] = useState(false)
  const garden = gardenWith(to)
  const send = async () => {
    setBusy(true)
    try {
      const res = await sendPli(
        makePli(
          {
            kind: 'letter',
            body: body.trim(),
            openAt: openAt ?? (date || undefined),
          },
          to,
          garden
        )
      )
      setSent(res)
      playSfx('chime')
      haptic.success()
    } catch {
      /* partage annulé : on garde la lettre telle quelle */
    } finally {
      setBusy(false)
    }
  }
  return (
    <Sheet title="Une lettre par Plume" onClose={onClose} tall>
      {sent ? (
        <SentNote sent={sent} to={to} kind="letter" onDone={onClose} />
      ) : (
        <div className="space-y-3 pb-2">
          <ToField value={to} onChange={setTo} />
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value.slice(0, 8000))}
            rows={8}
            placeholder="Chère…"
            className="letter-lines w-full resize-none rounded-xl bg-[#fffdf8] px-4 py-2 font-hand text-[1.3125rem] leading-[2rem] text-ink outline-none ring-1 ring-ink/10 select-text"
          />
          <div>
            <span className="mb-1 block font-hand text-lg text-accent">À ouvrir</span>
            <div className="flex flex-wrap gap-1.5">
              {OPEN_AT.map((o) => {
                const at = o.at()
                const on = !date && openAt === at
                return (
                  <button key={o.label} type="button" onClick={() => (setOpenAt(at), setDate(''))} className={`min-h-10 rounded-full px-3 font-hand text-base ring-1 ${on ? 'bg-accent/15 ring-accent' : 'ring-ink/15'}`}>
                    {o.label}
                  </button>
                )
              })}
              <input
                type="date"
                aria-label="Le jour de mon choix"
                min={addDays(localDay(), 1)}
                value={date}
                onChange={(e) => (setDate(e.target.value), setOpenAt(undefined))}
                className="min-h-10 rounded-full bg-paper px-3 font-hand text-base ring-1 ring-ink/15"
              />
            </div>
          </div>
          {garden && <p className="font-hand text-base text-leaf">❀ Les nouvelles de votre jardin à deux voyagent avec la lettre.</p>}
          <button type="button" disabled={!body.trim() || busy} onClick={send} className="min-h-12 w-full rounded-full bg-accent font-serif text-lg text-paper shadow-cozy active:scale-95 disabled:opacity-50">
            Confier à Plume
          </button>
          <p className="font-hand text-base leading-snug text-ink-soft">Plume ne passe par aucun serveur : il glisse ta lettre dans un message, que tu envoies avec l’appli de ton choix.</p>
        </div>
      )}
    </Sheet>
  )
}

/** Coller un message reçu : Plume se pose et dépose le pli. */
export function ReceiveSheet({ onClose, onOpenLetter }: { onClose: () => void; onOpenLetter: (m: Mail) => void }) {
  const navigate = useNavigate()
  const voice = PLUME_VOICE[useSettingsStore((s) => s.theme)]
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [got, setGot] = useState<Received | null>(null)
  const paste = async () => {
    try {
      setText(await readClipboard())
      setError('')
    } catch {
      setError('Je n’ai pas pu lire le presse-papiers : colle le message à la main, dans la case.')
    }
  }
  const open = async () => {
    try {
      const r = await receivePli(text)
      setGot(r)
      setError('')
      playSfx('chime')
      haptic.success()
    } catch (e) {
      setError(RECEIVE_ERRORS[(e as Error).message] ?? RECEIVE_ERRORS.broken)
    }
  }
  const p = got?.pli
  const sealed = got?.mail.openAt && got.mail.openAt > localDay()
  return (
    <Sheet title="Recevoir un pli" onClose={onClose} tall>
      {!got ? (
        <div className="space-y-3 pb-2">
          <p className="font-serif text-[1.0625rem] leading-snug text-ink-soft">{voice.receiveIntro}</p>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} placeholder="🕊️ Plume t’apporte…" aria-label="Message reçu" className={`${inputCls} resize-none text-base`} />
          {error && <p className="font-hand text-lg leading-snug text-accent">{error}</p>}
          <div className="flex gap-2">
            <button type="button" onClick={paste} className="min-h-12 flex-1 rounded-full font-serif text-lg text-ink ring-1 ring-ink/15">
              Coller
            </button>
            <button type="button" onClick={open} disabled={!text.trim()} className="min-h-12 flex-[2] rounded-full bg-accent font-serif text-lg text-paper shadow-cozy disabled:opacity-50">
              Ouvrir le pli
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3 pb-2 text-center">
          <PlumeFlight />
          <p className="font-serif text-xl leading-snug text-ink">
            {got.again ? 'Ce pli était déjà arrivé. ' : ''}
            {p!.kind === 'letter' && (sealed ? `Une lettre scellée de ${p!.from.name}. Elle s’ouvrira le ${fullDate(got.mail.openAt!)}.` : `Une lettre de ${p!.from.name} !`)}
            {p!.kind === 'recipe' && `${p!.from.name} t’envoie une recette : ${p!.title || 'sans nom'}.`}
            {p!.kind === 'garden' && `Des nouvelles de votre jardin, de la part de ${p!.from.name}.`}
          </p>
          {p!.kind !== 'letter' && got.mail.body && <p className="font-hand text-xl leading-snug text-ink-soft">« {got.mail.body} »</p>}
          {p!.garden && p!.kind !== 'garden' && <p className="font-hand text-base text-leaf">❀ Votre jardin à deux a été mis à jour.</p>}
          {p!.kind === 'letter' && !sealed && (
            <button type="button" onClick={() => onOpenLetter(got.mail)} className="min-h-12 w-full rounded-full bg-accent font-serif text-lg text-paper shadow-cozy">
              Ouvrir la lettre
            </button>
          )}
          {p!.kind === 'recipe' && (
            <button type="button" onClick={() => navigate('/b/bakery/carnet')} className="min-h-12 w-full rounded-full bg-accent font-serif text-lg text-paper shadow-cozy">
              La voir dans mon carnet de recettes
            </button>
          )}
          {(p!.kind === 'garden' || p!.garden) && (
            <button type="button" onClick={() => navigate('/b/greenhouse?jardin=1')} className="min-h-12 w-full rounded-full font-serif text-lg text-ink ring-1 ring-ink/15">
              Voir le jardin à deux
            </button>
          )}
          <button type="button" onClick={onClose} className="min-h-11 font-hand text-lg text-ink-soft">
            fermer
          </button>
        </div>
      )}
    </Sheet>
  )
}

/** Lire une lettre reçue (on brise le sceau la première fois). */
export function MailReader({ mail, onClose }: { mail: Mail; onClose: () => void }) {
  useBackHandler(true, onClose)
  const modal = useModal(mail.dir === 'in' ? `Lettre de ${mail.friendName}` : 'Ma lettre')
  const [open, setOpen] = useState(!!mail.openedAt || mail.dir === 'out')
  const reveal = async () => {
    setOpen(true)
    playSfx('page')
    haptic.success()
    if (!mail.openedAt) await db.mail.update(mail.id, { openedAt: Date.now() })
  }
  return (
    <div {...modal} className="fixed inset-0 z-[650] flex flex-col bg-ink/60 outline-none backdrop-blur-[2px]" data-keep-chrome>
      <button type="button" aria-hidden tabIndex={-1} className="absolute inset-0" onClick={onClose} />
      <div className="relative m-auto w-[min(92vw,30rem)]">
        {!open ? (
          <div className="space-y-4">
            <div className="envelope envelope-ready relative aspect-[16/9] w-full overflow-hidden rounded-xl shadow-cozy">
              <span aria-hidden className="envelope-flap" />
              <span aria-hidden className="wax-seal">
                ✿
              </span>
              <span className="absolute inset-x-0 bottom-3 text-center font-hand text-lg text-ink">de {mail.friendName}</span>
            </div>
            <button type="button" onClick={reveal} className="mx-auto block min-h-12 rounded-full bg-accent px-6 font-serif text-lg text-paper shadow-cozy">
              Briser le sceau
            </button>
          </div>
        ) : (
          <article className="letter-unfold page-card max-h-[80dvh] overflow-y-auto px-5 py-6">
            <p className="mb-3 font-hand text-lg text-ink-soft">
              {mail.dir === 'in' ? `de ${mail.friendName}` : `pour ${mail.friendName || 'quelqu’un'}`} · écrite le {dateOf(mail.at)}
            </p>
            <p className="letter-lines whitespace-pre-wrap font-hand text-[1.375rem] leading-[2rem] text-ink">{mail.body}</p>
            <button type="button" onClick={onClose} className="mt-5 min-h-11 w-full rounded-full bg-paper font-serif text-lg text-ink ring-1 ring-ink/15">
              Refermer
            </button>
          </article>
        )}
      </div>
    </div>
  )
}

const KIND_GLYPH = { letter: '✉', recipe: '☕︎', garden: '❀' }

/** Onglet « Courrier » de la Bibliothèque. */
export function Courrier() {
  const mail = useLiveQuery(() => db.mail.orderBy('at').reverse().toArray(), [])
  const [compose, setCompose] = useState(false)
  const [receive, setReceive] = useState(false)
  const [reading, setReading] = useState<Mail | null>(null)
  const [self, setSelf] = useState(false)
  const today = localDay()
  const inbox = mail?.filter((m) => m.dir === 'in') ?? []
  const sent = mail?.filter((m) => m.dir === 'out') ?? []
  const openMail = (m: Mail) => {
    if (m.kind === 'letter') {
      if (m.openAt && m.openAt > today) return toast(`Scellée jusqu’au ${fullDate(m.openAt)} ✿`)
      setReading(m)
    } else if (m.kind === 'recipe') toast(`Rangée dans ton carnet de recettes : ${m.title ?? ''}`)
    else toast('Les nouvelles sont dans le jardin à deux, à la serre')
  }
  if (self) return <LetterEditor onDone={() => setSelf(false)} />
  return (
    <div className="h-full overflow-y-auto px-4 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-3">
      <div className="mx-auto max-w-xl space-y-5">
        <div className="flex items-center gap-3">
          <PlumeFlight className="!mx-0 !w-24 shrink-0" />
          <p className="font-serif text-[1.0625rem] leading-snug text-ink-soft">Écris à quelqu’un (Plume porte ta lettre par un simple message), ou à toi-même, pour plus tard.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setCompose(true)} className="min-h-12 flex-1 rounded-full bg-accent font-serif text-lg text-paper shadow-cozy active:scale-95">
            Écrire à quelqu’un
          </button>
          <button type="button" onClick={() => setSelf(true)} className="min-h-12 flex-1 rounded-full bg-accent font-serif text-lg text-paper shadow-cozy active:scale-95">
            À mon futur moi
          </button>
        </div>
        <button type="button" onClick={() => setReceive(true)} className="min-h-12 w-full rounded-full font-serif text-lg text-ink ring-1 ring-ink/15 active:scale-95">
          🕊️ Recevoir un pli
        </button>
        <Letters embedded />
        <section>
          <h3 className="mb-2 font-hand text-xl text-accent">Reçu</h3>
          {inbox.length ? (
            <ul className="space-y-2">
              {inbox.map((m) => {
                const sealed = m.openAt && m.openAt > today
                const fresh = m.kind === 'letter' && !m.openedAt && !sealed
                return (
                  <li key={m.id}>
                    <button type="button" onClick={() => openMail(m)} className="flex min-h-14 w-full items-center gap-3 rounded-2xl bg-parchment/70 p-2.5 text-left ring-1 ring-ink/10 active:scale-[.98]">
                      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-paper font-serif text-xl text-accent shadow-cozy">{KIND_GLYPH[m.kind]}</span>
                      <span className="min-w-0 flex-1 leading-tight">
                        <span className="block truncate font-serif text-lg text-ink">{m.kind === 'letter' ? `Lettre de ${m.friendName}` : m.kind === 'recipe' ? `${m.title} · de ${m.friendName}` : `Jardin · de ${m.friendName}`}</span>
                        <span className="font-hand text-base text-ink-soft">{sealed ? `scellée jusqu’au ${fullDate(m.openAt!)}` : fresh ? 'pas encore ouverte ✿' : `reçue le ${dateOf(m.receivedAt)}`}</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="font-hand text-lg text-ink-soft">Rien pour l’instant. Quand quelqu’un t’enverra un pli, colle son message avec « Recevoir un pli ».</p>
          )}
        </section>
        {sent.length > 0 && (
          <section>
            <h3 className="mb-2 font-hand text-xl text-accent">Envoyé</h3>
            <ul className="space-y-1">
              {sent.map((m) => (
                <li key={m.id}>
                  <button type="button" onClick={() => m.kind === 'letter' && setReading(m)} className="flex min-h-11 w-full items-center gap-2 px-1 text-left">
                    <span className="font-serif text-accent">{KIND_GLYPH[m.kind]}</span>
                    <span className="min-w-0 flex-1 truncate font-serif text-[1.0625rem] text-ink">
                      {m.kind === 'recipe' ? m.title : m.kind === 'garden' ? 'Nouvelles du jardin' : 'Lettre'} {m.friendName ? `pour ${m.friendName}` : ''}
                    </span>
                    <span className="shrink-0 font-hand text-base text-ink-soft">{dateOf(m.at)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
        {compose && <LetterComposer onClose={() => setCompose(false)} />}
        {receive && (
          <ReceiveSheet
            onClose={() => setReceive(false)}
            onOpenLetter={(m) => {
              setReceive(false)
              setReading(m)
            }}
          />
        )}
        {reading && <MailReader mail={reading} onClose={() => setReading(null)} />}
      </div>
    </div>
  )
}
