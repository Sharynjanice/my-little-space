import { openCalm } from '@/calm/store'
import { useModal } from '@/a11y/useModal'
import { openWrapped } from '@/wrapped/store'
import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router'
import { db, type Day } from '@/db/db'
import { IconButton } from '@/components/ui/IconButton'
import { playSfx } from '@/lib/audio'
import { haptic } from '@/lib/haptics'
import { emitMascotEvent } from '@/lib/mascotEvents'
import { useBackHandler } from '@/platform/backButton'
import { useSettingsStore } from '@/store/useSettingsStore'
import { resolveTheme } from '@/theme/themes'
import { DAILY_NAME, QUESTIONS, WEATHERS, fullDate, getWeather, localDay, longDate, parseDay, questionIndex, type WeatherId } from './data'
import { useDay } from './useDay'
import { WeatherIcon } from './WeatherIcon'

const inputCls = 'w-full rounded-xl border border-ink/15 bg-paper/80 px-3 py-2.5 font-serif text-[1.1875rem] text-ink placeholder:text-ink-soft/60 outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 select-text'

/** « Mon jour » : météo de l'humeur, question du jour, ciel du mois, lettres. */
export function TodaySheet({ onClose }: { onClose: () => void }) {
  useBackHandler(true, onClose)
  const today = localDay()
  const [day, patch] = useDay(today)
  const theme = resolveTheme(useSettingsStore((s) => s.theme))
  const navigate = useNavigate()
  const q = QUESTIONS[questionIndex(today, day?.qOffset ?? 0)]
  const weather = getWeather(day?.weather)
  const letters = useLiveQuery(() => db.letters.toArray(), [])
  const due = letters?.filter((l) => !l.openedAt && l.openAt <= today).length ?? 0
  const travelling = letters?.filter((l) => l.openAt > today).length ?? 0
  const [answered, setAnswered] = useState(false)

  const pickWeather = (id: WeatherId) => {
    const w = getWeather(id)!
    patch({ weather: day?.weather === id ? undefined : id }, true)
    if (day?.weather !== id) {
      playSfx('chime')
      haptic.tap()
      emitMascotEvent(w.tone === 'bright' ? 'moodBright' : w.tone === 'grey' ? 'moodGrey' : 'moodStorm')
    }
  }

  const modal = useModal('Mon jour')
  return (
    <div {...modal} className="fixed inset-0 z-[500] flex flex-col justify-end outline-none" data-keep-chrome>
      <button type="button" aria-hidden tabIndex={-1} className="absolute inset-0 bg-ink/25" onClick={onClose} />
      <section className="sheet-enter relative flex max-h-[90dvh] flex-col rounded-t-3xl bg-paper px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-3 shadow-cozy">
        <div className="mx-auto mb-2 h-1.5 w-12 shrink-0 rounded-full bg-ink/15" />
        <header className="mb-1 flex shrink-0 items-center justify-between">
          <h2 className="font-serif text-2xl font-semibold first-letter:uppercase text-ink">{longDate(today)}</h2>
          <IconButton icon="close" label="Fermer" onClick={onClose} />
        </header>
        <div className="min-h-0 space-y-6 overflow-y-auto overscroll-contain pb-2">
          {/* météo de l'humeur */}
          <section>
            <h3 className="mb-1 font-hand text-xl text-accent">Ma météo intérieure</h3>
            <div role="radiogroup" aria-label="Ma météo intérieure" className="grid grid-cols-4 gap-1.5">
              {WEATHERS.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  role="radio"
                  aria-checked={day?.weather === w.id}
                  onClick={() => pickWeather(w.id)}
                  className={`flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-2xl p-1 ring-1 transition-transform active:scale-95 ${day?.weather === w.id ? 'bg-accent/15 ring-accent' : 'bg-parchment/60 ring-ink/10'}`}
                >
                  <WeatherIcon id={w.id} className="size-9" />
                  <span className="font-hand text-sm leading-none text-ink">{w.label}</span>
                </button>
              ))}
            </div>
            {weather && (
              <div className="mt-2 space-y-2">
                <p className="text-center font-hand text-lg text-ink-soft">{weather.mood}</p>
                <input value={day?.note ?? ''} onChange={(e) => patch({ note: e.target.value })} placeholder="Un mot sur ta journée (si tu veux)" className={inputCls} />
                {weather.tone !== 'bright' && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose()
                      openCalm()
                    }}
                    className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-3 font-hand text-lg text-accent ring-1 ring-accent/30 active:scale-[.98]"
                  >
                    Pas envie d’écrire ? Viens juste te poser avec l’ours
                  </button>
                )}
              </div>
            )}
          </section>

          {/* question du jour */}
          <section className="rounded-2xl bg-parchment/70 p-3 ring-1 ring-ink/10">
            <h3 className="font-hand text-xl text-accent">{DAILY_NAME[theme]}</h3>
            <p className="mb-2 font-serif text-xl leading-snug text-ink">{q}</p>
            <textarea
              value={day?.answer ?? ''}
              onChange={(e) => patch({ answer: e.target.value })}
              onBlur={() => {
                if (day?.answer?.trim() && !answered) {
                  setAnswered(true)
                  emitMascotEvent('dailyAnswered')
                }
              }}
              rows={3}
              placeholder="Quelques mots suffisent."
              className={`${inputCls} resize-none leading-relaxed`}
            />
            {!day?.answer && (
              <button type="button" onClick={() => patch({ qOffset: (day?.qOffset ?? 0) + 1 })} className="mt-1 min-h-11 font-hand text-lg text-accent underline decoration-dotted">
                une autre question
              </button>
            )}
          </section>

          <MonthSky today={today} />

          {/* lettres */}
          <section>
            <h3 className="mb-1 font-hand text-xl text-accent">Lettres à mon futur moi</h3>
            <button
              type="button"
              onClick={() => navigate('/b/bookshop/carnet?lettres=1')}
              className="flex min-h-14 w-full items-center gap-3 rounded-2xl bg-parchment/70 p-2.5 text-left ring-1 ring-ink/10 active:scale-[0.98]"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-paper font-serif text-xl text-accent shadow-cozy">✉</span>
              <span className="flex-1 leading-tight">
                <span className="block font-serif text-lg text-ink">{due ? `${due > 1 ? `${due} lettres t’attendent` : 'Une lettre t’attend'} ✿` : 'Écrire une lettre'}</span>
                <span className="font-hand text-base text-ink-soft">{travelling ? `${travelling} en chemin vers toi` : 'scellée jusqu’à la date que tu choisis'}</span>
              </span>
              <span className="pr-1 font-serif text-2xl text-ink-soft">›</span>
            </button>
          </section>
        </div>
      </section>
    </div>
  )
}

const WEEK = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

/** Le ciel du mois : une météo par jour, et ce qu'on a écrit ce jour-là. */
function MonthSky({ today }: { today: string }) {
  const [month, setMonth] = useState(() => today.slice(0, 7))
  const [open, setOpen] = useState<string | null>(null)
  const days = useLiveQuery(() => db.days.where('id').startsWith(month).toArray(), [month])
  const byId = useMemo(() => new Map((days ?? []).map((d) => [d.id, d] as [string, Day])), [days])
  const first = parseDay(`${month}-01`)
  const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  const lead = (first.getDay() + 6) % 7
  const shift = (n: number) => {
    const d = new Date(first.getFullYear(), first.getMonth() + n, 1)
    setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
    setOpen(null)
  }
  const label = first.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
  const sel = open ? byId.get(open) : undefined
  const counts = WEATHERS.map((w) => [w, (days ?? []).filter((d) => d.weather === w.id).length] as const).filter(([, n]) => n > 0)

  return (
    <section>
      <div className="mb-1 flex items-center justify-between">
        <h3 className="font-hand text-xl text-accent">Mon ciel de {label.split(' ')[0]}</h3>
        <div className="flex">
          <button type="button" aria-label="Mois précédent" onClick={() => shift(-1)} className="grid size-11 place-items-center font-serif text-2xl text-ink">‹</button>
          <button type="button" aria-label="Mois suivant" disabled={month >= today.slice(0, 7)} onClick={() => shift(1)} className="grid size-11 place-items-center font-serif text-2xl text-ink disabled:opacity-25">›</button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEK.map((d, i) => (
          <span key={i} className="font-hand text-sm text-ink-soft">{d}</span>
        ))}
        {Array.from({ length: lead }, (_, i) => <span key={`x${i}`} />)}
        {Array.from({ length: count }, (_, i) => {
          const id = `${month}-${String(i + 1).padStart(2, '0')}`
          const d = byId.get(id)
          const w = getWeather(d?.weather)
          const future = id > today
          return (
            <button
              key={id}
              type="button"
              disabled={future || !d}
              aria-label={`${i + 1}${w ? ` : ${w.label}` : ''}`}
              onClick={() => setOpen(open === id ? null : id)}
              className={`relative grid aspect-square place-items-center rounded-xl ${id === today ? 'ring-2 ring-accent' : ''} ${open === id ? 'bg-accent/15' : 'bg-parchment/50'} ${future ? 'opacity-30' : ''}`}
            >
              {w ? <WeatherIcon id={w.id} className="size-[78%]" /> : <span className="font-hand text-sm text-ink-soft">{i + 1}</span>}
              {d?.answer && <span className="absolute bottom-0.5 right-1 size-1.5 rounded-full bg-accent" />}
            </button>
          )
        })}
      </div>
      {counts.length > 0 && !sel && (
        <p className="mt-2 text-center font-hand text-base text-ink-soft">
          {counts.map(([w, n]) => `${n} ${w.label.toLowerCase()}`).join(' · ')}
        </p>
      )}
      <button
        type="button"
        onClick={() => openWrapped(month)}
        className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent/10 px-3 font-serif text-lg text-ink ring-1 ring-accent/30 active:scale-[.98]"
      >
        <span className="text-accent">✦</span> Mon mois {label.split(' ')[0].match(/^[aeiouyh]/i) ? 'd’' : 'de '}
        {label.split(' ')[0]} en story
      </button>
      {sel && open && (
        <div className="mt-2 rounded-2xl bg-parchment/70 p-3 ring-1 ring-ink/10">
          <p className="font-hand text-lg text-accent first-letter:uppercase">{fullDate(open)}</p>
          {getWeather(sel.weather) && <p className="font-serif text-lg text-ink">{getWeather(sel.weather)!.label} · {getWeather(sel.weather)!.mood}</p>}
          {sel.note && <p className="font-serif text-lg italic text-ink">« {sel.note} »</p>}
          {sel.answer && (
            <>
              <p className="mt-1 font-hand text-base text-ink-soft">{QUESTIONS[questionIndex(open, sel.qOffset ?? 0)]}</p>
              <p className="whitespace-pre-wrap font-serif text-lg text-ink">{sel.answer}</p>
            </>
          )}
        </div>
      )}
    </section>
  )
}
