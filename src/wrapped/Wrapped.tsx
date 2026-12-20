import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { getWeather, localDay } from '@/rituals/data'
import { WeatherIcon } from '@/rituals/WeatherIcon'
import { useThemeAsset } from '@/theme/useThemeAsset'
import { mascotFile } from '@/theme/assets'
import { useSettingsStore } from '@/store/useSettingsStore'
import { useProfileStore } from '@/store/useProfileStore'
import { useBackHandler } from '@/platform/backButton'
import { useBlobUrl } from '@/hooks/useBlobUrl'
import { saveImage } from '@/lib/image'
import { haptic } from '@/lib/haptics'
import { playSfx } from '@/lib/audio'
import { toast } from '@/components/ui/Toast'
import { getVisitor } from '@/visitors/data'
import { markWrappedSeen, openWrapped, useWrappedStore, wrappedSeen } from './store'
import { monthStats, ofMonth, prevMonth, type MonthStats } from './stats'
import { renderWrappedCard } from './card'

const SLIDE_MS = 7000

const OUTRO: Record<string, string[]> = {
  cat: ['Pas mal, ce mois. Je l’aurais fait en dormant, mais pas mal.', 'Joli mois. Je valide, à ma façon : sans bouger.'],
  bear: ['Je suis fier de chaque petite page. Vraiment.', 'Quel joli mois on a eu, toi et moi.'],
  ghost: ['Un mois de plus dans nos souvenirs… c’est beau, et un peu émouvant.', 'Tes pages brillent, même dans le noir.'],
  mushroom: ['ON A FAIT TOUT ÇA ?! On recommence le mois prochain ?', 'Champion du mois ! Enfin, toi. Moi j’ai surtout poussé.'],
}

function Big({ n, label }: { n: number; label: string }) {
  return (
    <div className="flex flex-col items-center">
      <span className="font-serif text-5xl font-semibold leading-none text-accent">{n}</span>
      <span className="font-hand text-lg leading-tight text-ink-soft">{label}</span>
    </div>
  )
}
const pl = (n: number, one: string, many: string) => (n > 1 ? many : one)

function BlobImg({ blob, className }: { blob?: Blob; className: string }) {
  const url = useBlobUrl(blob)
  return url ? <img src={url} alt="" className={className} /> : null
}

/** Story du mois : plusieurs écrans, puis la carte à partager. */
export function WrappedStory() {
  const month = useWrappedStore((s) => s.month)
  const close = useWrappedStore((s) => s.close)
  if (!month) return null
  return <Story month={month} onClose={close} />
}

function Story({ month, onClose }: { month: string; onClose: () => void }) {
  useBackHandler(true, onClose)
  const stats = useLiveQuery(() => monthStats(month), [month])
  const theme = useSettingsStore((s) => s.theme)
  const companion = useProfileStore((s) => s.companion)
  const asset = useThemeAsset()
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  const [showTitles, setShowTitles] = useState(true)
  const [card, setCard] = useState<{ url: string; blob: Blob } | null>(null)
  const down = useRef(0)

  useEffect(() => markWrappedSeen(month), [month])

  const slides = useMemo(() => (stats ? buildSlides(stats, asset, companion) : []), [stats, asset, companion])
  const last = slides.length // l'écran de partage vient après
  const total = slides.length + 1

  // avance toute seule, sauf sur l'écran de partage ou quand on garde le doigt posé
  useEffect(() => {
    if (!stats || paused || i >= last) return
    const t = window.setTimeout(() => setI((x) => Math.min(x + 1, last)), SLIDE_MS)
    return () => window.clearTimeout(t)
  }, [i, paused, last, stats])

  // la carte se dessine pour l'écran final
  useEffect(() => {
    if (!stats || i < last) return
    let alive = true
    let url = ''
    renderWrappedCard(stats, { theme, companion, showTitles }).then(
      (cv) =>
        new Promise<void>((res) =>
          cv.toBlob((blob) => {
            if (alive && blob) {
              url = URL.createObjectURL(blob)
              setCard({ url, blob })
            }
            res()
          }, 'image/png'),
        ),
    )
    return () => {
      alive = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [stats, i, last, theme, companion, showTitles])

  const go = (d: number) => {
    setI((x) => Math.max(0, Math.min(last, x + d)))
    playSfx('page')
  }

  return (
    <div className="calm-enter fixed inset-0 z-[950] flex flex-col bg-paper" role="dialog" aria-modal aria-label={`Mon mois ${stats ? ofMonth(stats.name) : ''}`} data-keep-chrome>
      {/* barres de progression */}
      <div className="flex gap-1 px-3 pt-[calc(env(safe-area-inset-top)+0.6rem)]">
        {Array.from({ length: total }, (_, k) => (
          <span key={k} className="h-1 flex-1 overflow-hidden rounded-full bg-ink/15">
            <span
              key={k === i ? `run${i}` : k}
              className={`block h-full bg-accent ${k === i && i < last ? 'wrapped-bar' : ''}`}
              style={{
                width: k < i || (k === i && i === last) ? '100%' : k === i ? undefined : '0%',
                animationDuration: `${SLIDE_MS}ms`,
                animationPlayState: paused ? 'paused' : 'running',
              }}
            />
          </span>
        ))}
      </div>
      <div className="flex items-center justify-between px-3 pt-1">
        <span className="font-hand text-lg text-accent">Mon mois {stats ? ofMonth(stats.name) : ''}</span>
        <span className="flex">
          {i < last && (
            <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? 'Reprendre la story' : 'Mettre la story en pause'} aria-pressed={paused} className="grid size-11 place-items-center font-serif text-xl text-ink">
              {paused ? '▶' : '❚❚'}
            </button>
          )}
          <button type="button" onClick={onClose} aria-label="Fermer" className="grid size-11 place-items-center font-serif text-2xl text-ink">
            ✕
          </button>
        </span>
      </div>

      {!stats ? (
        <p className="m-auto font-hand text-xl text-ink-soft">Je rassemble ton mois…</p>
      ) : i < last ? (
        <div
          className="relative flex-1 select-none"
          onPointerDown={() => {
            down.current = Date.now()
            setPaused(true)
          }}
          onPointerUp={(e) => {
            setPaused(false)
            if (Date.now() - down.current > 400) return // appui long = pause seulement
            const r = e.currentTarget.getBoundingClientRect()
            go(e.clientX - r.left < r.width / 3 ? -1 : 1)
          }}
          onPointerCancel={() => setPaused(false)}
        >
          <div key={i} className="wrapped-slide absolute inset-0 flex flex-col items-center justify-center gap-5 px-7 text-center">
            {slides[i]}
          </div>
          <span className="sr-only">Touche à droite pour avancer, à gauche pour revenir.</span>
        </div>
      ) : (
        <div className="wrapped-slide flex min-h-0 flex-1 flex-col items-center gap-3 px-6 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-2">
          <p className="text-center font-serif text-xl leading-snug text-ink">{OUTRO[companion] ? OUTRO[companion][new Date().getDate() % 2] : 'Joli mois.'}</p>
          <div className="flex min-h-0 flex-1 items-center justify-center">
            {card ? (
              <img src={card.url} alt="Ma carte du mois" className="max-h-full w-auto rounded-2xl shadow-cozy ring-1 ring-ink/10" style={{ aspectRatio: '9 / 16' }} />
            ) : (
              <p className="font-hand text-lg text-ink-soft">Je dessine ta carte…</p>
            )}
          </div>
          {(stats.topRecipe || stats.topReading) && (
            <label className="flex min-h-11 items-center gap-2 font-hand text-lg text-ink-soft">
              <input type="checkbox" role="switch" checked={showTitles} onChange={(e) => setShowTitles(e.target.checked)} className="switch" />
              montrer le titre de ma recette et de ma lecture
            </label>
          )}
          <p className="text-center font-hand text-base leading-snug text-ink-soft">Seulement des chiffres et ta météo : le texte de ton journal reste privé.</p>
          <div className="flex w-full gap-2">
            <button type="button" onClick={() => setI(0)} className="min-h-12 flex-1 rounded-full font-serif text-lg text-ink ring-1 ring-ink/15">
              Revoir
            </button>
            <button
              type="button"
              disabled={!card}
              onClick={async () => {
                if (!card) return
                await saveImage(card.blob, `mon-mois-${month}.png`)
                haptic.success()
                toast('Ta carte est prête à partager ✿')
              }}
              className="min-h-12 flex-[2] rounded-full bg-accent font-serif text-lg text-paper shadow-cozy active:scale-95 disabled:opacity-50"
            >
              Partager ma carte
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function buildSlides(s: MonthStats, asset: ReturnType<typeof useThemeAsset>, companion: string): ReactNode[] {
  const slides: ReactNode[] = []
  const mascot = asset('mascots', mascotFile(companion, false))

  slides.push(
    <>
      <p className="font-hand text-2xl text-accent">{s.year}</p>
      <h2 className="font-serif text-5xl font-semibold leading-tight text-ink">Ton mois {ofMonth(s.name)}</h2>
      <img src={mascot} alt="" className="wrapped-pop w-48" />
      <p className="font-hand text-xl text-ink-soft">On regarde ça ensemble ? Touche pour avancer.</p>
    </>,
  )

  const top = s.topWeather ? getWeather(s.topWeather) : undefined
  slides.push(
    top ? (
      <>
        <p className="font-hand text-xl text-ink-soft">Ton ciel intérieur, ce mois-ci</p>
        <WeatherIcon id={top.id} className="wrapped-pop size-40" />
        <h2 className="font-serif text-4xl font-semibold leading-tight text-ink">Plutôt {top.label.toLowerCase()}</h2>
        <p className="font-hand text-xl text-ink-soft">{top.mood}</p>
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: (new Date(s.year, Number(s.month.slice(5)) - 1, 1).getDay() + 6) % 7 }, (_, k) => (
            <span key={`x${k}`} />
          ))}
          {s.weatherByDay.map((w, k) => (
            <span key={k} className="grid size-9 place-items-center rounded-lg bg-parchment/70">
              {w ? <WeatherIcon id={w} className="size-7" /> : <span className="font-hand text-xs text-ink-soft">{k + 1}</span>}
            </span>
          ))}
        </div>
      </>
    ) : (
      <>
        <WeatherIcon id="clearing" className="size-32 opacity-70" />
        <h2 className="font-serif text-3xl leading-snug text-ink">Pas de météo notée ce mois-ci.</h2>
        <p className="font-hand text-xl text-ink-soft">Et c’est très bien aussi. Le mois prochain, peut-être.</p>
      </>
    ),
  )

  const counts: [number, string][] = [
    [s.daysLogged, pl(s.daysLogged, 'jour noté', 'jours notés')],
    [s.answers, pl(s.answers, 'question du jour', 'questions du jour')],
    [s.recipes, pl(s.recipes, 'recette', 'recettes')],
    [s.readings, pl(s.readings, 'lecture', 'lectures')],
    [s.memories, pl(s.memories, 'souvenir', 'souvenirs')],
    [s.creations, pl(s.creations, 'création', 'créations')],
    [s.letters, pl(s.letters, 'lettre au futur', 'lettres au futur')],
  ]
  const shown = counts.filter(([n]) => n > 0)
  slides.push(
    <>
      <p className="font-hand text-xl text-ink-soft">Tes pages du mois</p>
      {shown.length ? (
        <div className="grid grid-cols-2 gap-x-8 gap-y-6">
          {shown.map(([n, label]) => (
            <Big key={label} n={n} label={label} />
          ))}
        </div>
      ) : (
        <h2 className="font-serif text-3xl leading-snug text-ink">Un mois à feuilleter doucement, sans rien écrire. Ça compte aussi.</h2>
      )}
      {s.streak > 1 && <p className="font-hand text-xl text-accent">Ta plus longue série : {s.streak} jours d’affilée</p>}
    </>,
  )

  if (s.topRecipe)
    slides.push(
      <>
        <p className="font-hand text-xl text-ink-soft">La recette phare</p>
        <BlobImg blob={s.topRecipe.photo} className="wrapped-pop aspect-square w-56 rounded-2xl object-cover shadow-cozy" />
        <h2 className="font-serif text-4xl font-semibold leading-tight text-ink">{s.topRecipe.title}</h2>
        {s.recipes > 1 && <p className="font-hand text-xl text-ink-soft">parmi {s.recipes} recettes</p>}
      </>,
    )

  if (s.topReading)
    slides.push(
      <>
        <p className="font-hand text-xl text-ink-soft">La lecture du mois</p>
        <BlobImg blob={s.topReading.cover} className="wrapped-pop h-64 w-auto rounded-lg object-cover shadow-cozy" />
        <h2 className="font-serif text-4xl font-semibold leading-tight text-ink">{s.topReading.title}</h2>
        {s.topReading.author && <p className="font-hand text-xl text-ink-soft">{s.topReading.author}</p>}
        {s.topReading.rating > 0 && <p className="font-serif text-3xl text-accent">{'★'.repeat(s.topReading.rating)}{'☆'.repeat(5 - s.topReading.rating)}</p>}
      </>,
    )

  const v = s.visitors[0] ? getVisitor(s.visitors[0].id) : undefined
  if (v)
    slides.push(
      <>
        <p className="font-hand text-xl text-ink-soft">Ton visiteur du mois</p>
        <img src={asset('visitors', v.file)} alt="" className="wrapped-pop w-56" />
        <h2 className="font-serif text-4xl font-semibold leading-tight text-ink">
          {v.name}, {v.species}
        </h2>
        <p className="font-hand text-xl text-ink-soft">
          {v.feeling} · {s.visitors[0].n > 1 ? `${s.visitors[0].n} visites` : 'une visite'}
        </p>
        {s.visitors.length > 1 && (
          <div className="flex gap-1">
            {s.visitors.slice(1, 5).map((x) => {
              const o = getVisitor(x.id)
              return o ? <img key={x.id} src={asset('visitors', o.file)} alt={o.name} className="size-14" /> : null
            })}
          </div>
        )}
      </>,
    )

  if (s.watered > 0)
    slides.push(
      <>
        <p className="font-hand text-xl text-ink-soft">À la serre</p>
        <span aria-hidden className="wrapped-pop font-serif text-8xl text-leaf">❦</span>
        <h2 className="font-serif text-4xl font-semibold leading-tight text-ink">
          {s.watered} {pl(s.watered, 'arrosage', 'arrosages')}
        </h2>
        <p className="font-hand text-xl text-ink-soft">Ta plante a senti chaque goutte.</p>
      </>,
    )
  return slides
}

/** Sur la carte, la première semaine du mois : « ton mois de novembre est prêt ». */
export function WrappedBanner() {
  const today = localDay()
  const prev = prevMonth()
  const [seen, setSeen] = useState(() => wrappedSeen())
  const has = useLiveQuery(async () => {
    const st = await monthStats(prev)
    return st.pages + st.daysLogged
  }, [prev])
  if (Number(today.slice(8)) > 7 || seen >= prev || !has) return null
  const name = new Date(Number(prev.slice(0, 4)), Number(prev.slice(5)) - 1, 1).toLocaleDateString('fr-FR', { month: 'long' })
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[calc(env(safe-area-inset-top)+7.25rem)] z-[310] flex justify-center">
      <button
        type="button"
        data-keep-chrome
        onClick={() => {
          setSeen(prev)
          openWrapped(prev)
        }}
        className="bubble-in pointer-events-auto flex min-h-11 items-center gap-2 rounded-full bg-paper/95 px-4 font-hand text-lg text-ink shadow-cozy ring-1 ring-accent/40"
      >
        <span className="text-accent">✦</span> Ton mois {ofMonth(name)} en story
      </button>
    </div>
  )
}
