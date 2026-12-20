import { PIGEON } from '@/visitors/data'
import { VisitorImage } from '@/visitors/Visit'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router'
import { db } from '@/db/db'
import { getWeather, localDay } from './data'
import { WeatherIcon } from './WeatherIcon'

/** Bouton « Mon jour » du dock : affiche la météo choisie, et un point si une lettre est arrivée. */
export function TodayButton({ onClick }: { onClick: () => void }) {
  const today = localDay()
  const day = useLiveQuery(() => db.days.get(today), [today])
  const due = useLiveQuery(() => db.letters.where('openAt').belowOrEqual(today).filter((l) => !l.openedAt).count(), [today])
  const w = getWeather(day?.weather)
  return (
    <button type="button" aria-label="Mon jour : météo, question du jour, lettres" title="Mon jour" onClick={onClick} className="group relative flex min-h-11 min-w-11 flex-col items-center justify-center gap-0.5 select-none">
      <span className="grid size-10 place-items-center rounded-full bg-parchment/85 shadow-cozy ring-1 ring-ink/15 transition-transform group-active:scale-90">
        {w ? <WeatherIcon id={w.id} className="size-8" /> : <span className="font-serif text-xl text-ink">☼</span>}
      </span>
      <span className="font-hand text-[0.8125rem] leading-none text-ink drop-shadow-[0_1px_0_rgba(255,250,240,.9)]">Mon jour</span>
      {!!due && <span aria-hidden className="absolute right-0.5 top-0 size-3 rounded-full bg-accent ring-2 ring-paper" />}
    </button>
  )
}

/** Petite étiquette sur la carte quand une lettre au futur est arrivée. */
export function LetterBanner() {
  const navigate = useNavigate()
  const today = localDay()
  const due = useLiveQuery(() => db.letters.where('openAt').belowOrEqual(today).filter((l) => !l.openedAt).count(), [today])
  if (!due) return null
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[calc(env(safe-area-inset-top)+4rem)] z-[310] flex justify-center">
      <button
        type="button"
        data-keep-chrome
        onClick={() => navigate('/b/bookshop/carnet?lettres=1')}
        className="bubble-in pointer-events-auto flex min-h-11 items-center gap-2 rounded-full bg-paper/95 px-4 font-hand text-lg text-ink shadow-cozy ring-1 ring-accent/40"
      >
        <VisitorImage file={PIGEON.file} className="-my-2 size-10" /> {due > 1 ? `${due} lettres de toi t’attendent` : 'Une lettre de toi t’attend'}
      </button>
    </div>
  )
}
