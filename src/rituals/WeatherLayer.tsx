import type { WeatherId } from './data'
import { useSky } from '@/sky/useSky'
import { useSceneWeather } from '@/sky/mapfx/useMapFx'
import { SeasonEffects, MoonInSky } from '@/sky/SkyEffects'

const svg = (body: string, w: number, h: number) => `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'>${body}</svg>`)}")`

/** Tuiles de gouttes et de flocons (placées « au hasard » mais fixes). */
export const DROPS = svg(
  [
    [12, 20], [58, 140], [96, 64], [140, 170], [30, 96], [120, 10], [76, 186], [160, 110], [44, 52], [104, 128],
  ]
    .map(([x, y]) => `<line x1='${x}' y1='${y}' x2='${x - 3}' y2='${y + 16}' stroke='rgba(215,228,245,0.85)' stroke-width='1.6' stroke-linecap='round'/>`)
    .join(''),
  180,
  200,
)
export const FLAKES = svg(
  [
    [20, 30, 3], [80, 90, 2], [150, 40, 2.6], [40, 150, 2.2], [120, 170, 3.2], [180, 120, 2], [100, 20, 1.8], [60, 110, 2.6],
  ]
    .map(([x, y, r]) => `<circle cx='${x}' cy='${y}' r='${r}' fill='rgba(255,255,255,0.9)'/>`)
    .join(''),
  200,
  200,
)

/** Flocons plus gros, cernés de gris, pour les vitres (ciel pâle derrière) */
export const BIG_FLAKES = svg(
  [
    [14, 18, 4.2], [62, 64, 3], [30, 82, 3.6], [84, 30, 2.6], [50, 8, 2.4], [92, 88, 3.8],
  ]
    .map(([x, y, r]) => `<circle cx='${x}' cy='${y}' r='${r}' fill='white' stroke='rgba(110,122,150,0.55)' stroke-width='0.8'/>`)
    .join(''),
  100,
  100,
)

/** Les effets d'un ciel (pluie, neige, nuages…), partagés par la vraie météo et celle de l'humeur. */
export function WeatherEffects({ weather, isNight, light }: { weather: WeatherId; isNight: boolean; light?: boolean }) {
  const cloud = (top: string, delay: string, scale = 1) => <span className="wx-cloud" style={{ top, animationDelay: delay, scale: String(scale) }} />
  return (
    <>
      {weather === 'sun' && !isNight && (
        <>
          <span className="wx-sun" />
          <span className="wx-rays" />
        </>
      )}
      {weather === 'clearing' && (
        <>
          {!isNight && <span className="wx-sun" style={{ opacity: 0.6 }} />}
          {cloud('6%', '-20s')}
        </>
      )}
      {weather === 'rainbow' && (
        <>
          {!isNight && <span className="wx-sun" style={{ opacity: 0.5 }} />}
          <span className="wx-rainbow" />
        </>
      )}
      {weather === 'cloudy' && (
        <>
          <span className="wx-tint-grey" />
          {cloud('4%', '-10s', 1.2)}
          {cloud('18%', '-45s')}
          {cloud('34%', '-28s', 0.8)}
        </>
      )}
      {weather === 'mist' && (
        <>
          <span className="wx-tint-grey" style={{ opacity: 0.6 }} />
          <span className="wx-fog" />
          {cloud('50%', '-15s', 1.6)}
        </>
      )}
      {weather === 'snow' && (
        <>
          <span className="wx-tint-snow" />
          <span className="wx-snow" />
          <span className="wx-snow2" />
        </>
      )}
      {(weather === 'rain' || weather === 'storm') && (
        <>
          <span className={weather === 'storm' ? 'wx-tint-storm' : 'wx-tint-grey'} style={light ? { opacity: 0.6 } : undefined} />
          {!light && <span className="wx-rain" />}
          <span className="wx-rain2" />
          {weather === 'storm' && <span className="wx-flash" />}
        </>
      )}
    </>
  )
}

/** Ciels où l'on voit encore la lune la nuit. */
const MOON_VISIBLE: WeatherId[] = ['sun', 'clearing', 'rainbow']

/**
 * Le ciel du village : la vraie météo de ta ville (si choisie), sinon la météo de ton humeur.
 * Par-dessus : la saison (pétales, lucioles, feuilles, givre) et la lune, la nuit.
 */
export function WeatherLayer({ isNight }: { isNight: boolean }) {
  const sky = useSky()
  const real = sky.source === 'real' ? sky.weather : null
  const weather = useSceneWeather()
  const vars = { '--wx-drops': DROPS, '--wx-flakes': FLAKES } as React.CSSProperties
  const showMoon = isNight && (!weather || MOON_VISIBLE.includes(weather))
  const wet = weather === 'rain' || weather === 'storm' || weather === 'snow'
  return (
    <div className="wx" aria-hidden style={vars} data-weather={weather ?? 'none'} data-sky={real ? 'real' : 'mood'} data-season={sky.season}>
      {sky.seasonFx && <SeasonEffects season={sky.season} isNight={isNight} calm={wet} />}
      {showMoon && <MoonInSky phase={sky.moon.phase} />}
      {weather && <WeatherEffects weather={weather} isNight={isNight} light={real?.kind === 'drizzle'} />}
    </div>
  )
}
