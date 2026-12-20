import { useEffect, useState } from 'react'
import { Sheet, Chip } from '@/atelier/ui'
import { WeatherIcon } from '@/rituals/WeatherIcon'
import { haptic } from '@/lib/haptics'
import { playSfx } from '@/lib/audio'
import { useSkyStore } from './store'
import { useSky } from './useSky'
import { cityLabel, EFFECT_OF, searchCities, SKY_LABELS, type City } from './weather'
import { daysIntoSeason, produceMonth, SEASON_NAMES } from './astro'
import { MoonDisk } from './SkyEffects'
import { MONTH_NAMES, PRODUCE } from './produce'

const hm = (t: number) => new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

function CitySearch({ onPick }: { onPick: (c: City) => void }) {
  const [q, setQ] = useState('')
  const [results, setResults] = useState<City[] | null>(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    if (q.trim().length < 2) {
      setResults(null)
      return
    }
    let alive = true
    const t = window.setTimeout(() => {
      searchCities(q)
        .then((r) => alive && (setResults(r), setError(false)))
        .catch(() => alive && setError(true))
    }, 400)
    return () => {
      alive = false
      window.clearTimeout(t)
    }
  }, [q])
  return (
    <div>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Ta ville (ex. Lyon, Montréal…)"
        aria-label="Chercher ta ville"
        className="min-h-12 w-full rounded-2xl bg-parchment/80 px-4 font-serif text-lg text-ink ring-1 ring-ink/10 outline-none focus:ring-accent"
      />
      {error && <p className="mt-2 font-hand text-lg text-ink-soft">Pas de réseau pour l’instant. Réessaie un peu plus tard.</p>}
      {results && !results.length && !error && <p className="mt-2 font-hand text-lg text-ink-soft">Aucune ville trouvée. Essaie une autre orthographe ?</p>}
      {!!results?.length && (
        <ul className="mt-2 space-y-1">
          {results.map((c) => (
            <li key={`${c.lat},${c.lon}`}>
              <button type="button" onClick={() => onPick(c)} className="flex min-h-12 w-full items-center rounded-xl px-3 text-left font-serif text-lg leading-tight text-ink active:bg-ink/5">
                {cityLabel(c)}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex min-h-12 items-center justify-between gap-3">
      <span className="font-serif text-lg leading-tight text-ink">{label}</span>
      {children}
    </label>
  )
}

/** Le ciel de ma ville : météo réelle, saison, lune, produits du mois et réglages. */
export function SkySheet({ onClose }: { onClose: () => void }) {
  const store = useSkyStore()
  const sky = useSky()
  const [editing, setEditing] = useState(!store.city)
  const w = sky.weather
  const month = produceMonth(new Date(), store.city?.lat ?? 45)
  const p = PRODUCE[month]
  const sun = w?.sun.find((d) => d.set > Date.now()) ?? w?.sun[0]
  const h3 = 'mb-2 font-hand text-xl text-accent'

  return (
    <Sheet title="Le ciel de ma ville" onClose={onClose} tall>
      <div className="space-y-5 pb-2">
        <section>
          {editing || !store.city ? (
            <>
              <p className="mb-2 font-serif text-[1.0625rem] leading-snug text-ink-soft">Choisis ta ville : le village prendra sa météo, sa saison et ses levers de soleil.</p>
              <CitySearch
                onPick={(c) => {
                  store.setCity(c)
                  setEditing(false)
                  playSfx('chime')
                  haptic.success()
                }}
              />
              {store.city && (
                <button type="button" onClick={() => setEditing(false)} className="mt-2 min-h-11 font-hand text-lg text-ink-soft underline">
                  garder {store.city.name}
                </button>
              )}
            </>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <p className="min-w-0 font-serif text-xl leading-tight text-ink">{cityLabel(store.city)}</p>
              <button type="button" onClick={() => setEditing(true)} className="min-h-11 shrink-0 rounded-full px-3 font-hand text-lg text-accent ring-1 ring-accent/40">
                changer
              </button>
            </div>
          )}
        </section>

        {store.city && !editing && (
          <section className="flex items-center gap-4 rounded-2xl bg-parchment/70 p-3">
            {w ? (
              <>
                <WeatherIcon id={EFFECT_OF[w.kind]} className="size-14 shrink-0" />
                <div className="min-w-0 leading-tight">
                  <p className="font-serif text-2xl text-ink">
                    {w.temp}° · {SKY_LABELS[w.kind]}
                  </p>
                  <p className="font-hand text-lg text-ink-soft">
                    vent {w.wind} km/h{sun ? ` · soleil ${hm(sun.rise)} – ${hm(sun.set)}` : ''}
                  </p>
                  <p className="font-hand text-base text-ink-soft">mis à jour à {hm(w.fetchedAt)}</p>
                </div>
              </>
            ) : (
              <p className="font-hand text-lg text-ink-soft">
                {store.loading ? 'Je regarde le ciel…' : store.error ? 'Pas de réseau : le village garde son ciel habituel en attendant.' : 'La météo arrive…'}
              </p>
            )}
          </section>
        )}

        <section className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-parchment/70 p-3">
            <p className={h3}>Saison</p>
            <p className="font-serif text-xl text-ink">{SEASON_NAMES[sky.season]}</p>
            <p className="font-hand text-base text-ink-soft">depuis {daysIntoSeason() + 1} jour{daysIntoSeason() ? 's' : ''}</p>
          </div>
          <div className="flex items-center gap-2 rounded-2xl bg-ink/80 p-3">
            <MoonDisk phase={sky.moon.phase} size={44} />
            <div className="min-w-0 leading-tight">
              <p className="font-serif text-[1.0625rem] text-paper">{sky.moon.name}</p>
              <p className="font-hand text-base text-paper/75">
                {sky.moon.illumination > 0.97 ? 'ce soir !' : `pleine lune dans ${Math.max(1, Math.round(sky.moon.toFull))} j`}
              </p>
            </div>
          </div>
        </section>

        <section>
          <p className={h3}>De saison en {MONTH_NAMES[month]}</p>
          <p className="font-serif text-[1.0625rem] leading-snug text-ink">
            <b className="font-semibold">Fruits</b> : {p.fruits.join(', ')}
          </p>
          <p className="font-serif text-[1.0625rem] leading-snug text-ink">
            <b className="font-semibold">Légumes</b> : {p.legumes.join(', ')}
          </p>
        </section>

        <section>
          <p className={h3}>Le ciel du village</p>
          <div className="mb-2 flex flex-wrap gap-2">
            <Chip active={store.source === 'real'} onClick={() => store.set({ source: 'real' })}>
              la vraie météo
            </Chip>
            <Chip active={store.source === 'mood'} onClick={() => store.set({ source: 'mood' })}>
              la météo de mon humeur
            </Chip>
          </div>
          <Row label="Jour et nuit suivent le vrai soleil">
            <input type="checkbox" role="switch" checked={store.followSun} onChange={(e) => store.set({ followSun: e.target.checked })} className="switch" />
          </Row>
          <Row label="Petits signes de saison">
            <input type="checkbox" role="switch" checked={store.seasonFx} onChange={(e) => store.set({ seasonFx: e.target.checked })} className="switch" />
          </Row>
        </section>

        <p className="font-hand text-base leading-snug text-ink-soft">
          Pour la météo, seules les coordonnées de la ville choisie sont envoyées au service gratuit Open-Meteo. Pas de GPS, pas de compte.
          {store.city && (
            <>
              {' '}
              <button type="button" onClick={() => store.setCity(null)} className="underline">
                Oublier ma ville
              </button>
            </>
          )}
        </p>
      </div>
    </Sheet>
  )
}
