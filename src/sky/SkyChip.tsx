import { WeatherIcon } from '@/rituals/WeatherIcon'
import { useSky } from './useSky'
import { EFFECT_OF, SKY_LABELS } from './weather'
import { MoonDisk } from './SkyEffects'
import { SEASON_NAMES } from './astro'

/** Petite pastille du ciel sur la carte : météo et température, ou la lune la nuit. */
export function SkyChip({ isNight, onClick }: { isNight: boolean; onClick: () => void }) {
  const sky = useSky()
  const w = sky.weather
  const clearNight = isNight && (!w || w.kind === 'clear' || w.kind === 'partly')
  const label = w
    ? `Le ciel : ${SKY_LABELS[w.kind]}, ${w.temp} degrés`
    : `Le ciel : ${SEASON_NAMES[sky.season].toLowerCase()}, ${sky.moon.name.toLowerCase()}. Choisir ma ville`
  return (
    <button type="button" onClick={onClick} aria-label={label} className="paper-card flex h-10 min-w-11 items-center gap-1 px-2 active:scale-95">
      {clearNight ? (
        <span className="grid size-7 place-items-center rounded-full bg-ink/75">
          <MoonDisk phase={sky.moon.phase} size={24} />
        </span>
      ) : w ? <WeatherIcon id={EFFECT_OF[w.kind]} className="size-7" /> : <WeatherIcon id="clearing" className="size-7" />}
      {w && <span className="font-serif text-[1.0625rem] leading-none text-ink">{w.temp}°</span>}
    </button>
  )
}
