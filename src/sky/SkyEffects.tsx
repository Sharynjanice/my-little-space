import type { Season } from './astro'
import { moonPath } from './astro'

const tile = (body: string, w: number, h: number) =>
  `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'>${body}</svg>`)}")`

const PETALS = tile(
  [
    [30, 40, 20], [150, 90, -30], [90, 170, 60], [200, 210, 10], [60, 250, -50], [230, 30, 80],
  ]
    .map(([x, y, a]) => `<ellipse cx='${x}' cy='${y}' rx='5' ry='3.2' fill='rgba(246,186,200,0.85)' transform='rotate(${a} ${x} ${y})'/>`)
    .join(''),
  260,
  280,
)
const leaf = (x: number, y: number, a: number, c: string) =>
  `<path transform='translate(${x} ${y}) rotate(${a})' d='M0 -8C6 -4 6 4 0 8C-6 4 -6 -4 0 -8Z' fill='${c}'/><path transform='translate(${x} ${y}) rotate(${a})' d='M0 -7V8' stroke='rgba(90,50,20,.35)' stroke-width='.8'/>`
const LEAVES = tile(
  [leaf(40, 50, 30, 'rgba(214,122,58,.85)'), leaf(190, 120, -40, 'rgba(190,80,50,.8)'), leaf(110, 230, 70, 'rgba(226,170,70,.85)'), leaf(250, 260, 10, 'rgba(170,100,50,.8)')].join(''),
  300,
  320,
)
const MOTES = tile(
  [
    [30, 60, 1.6], [140, 20, 1.2], [220, 140, 1.8], [80, 200, 1.4], [180, 260, 1.2],
  ]
    .map(([x, y, r]) => `<circle cx='${x}' cy='${y}' r='${r}' fill='rgba(255,236,170,.9)'/>`)
    .join(''),
  260,
  300,
)

/** Lucioles : positions fixes (en %), clignotement décalé. */
const FIREFLIES = [
  [12, 62], [24, 74], [38, 58], [52, 80], [66, 66], [78, 76], [88, 60], [30, 88], [60, 90], [46, 70],
]

/** Les petits signes de la saison, très discrets (désactivables dans le ciel). */
export function SeasonEffects({ season, isNight, calm }: { season: Season; isNight: boolean; calm?: boolean }) {
  if (season === 'winter') return <span className="sfx-frost" />
  if (calm) return null
  if (season === 'spring') return <span className="sfx-fall sfx-petals" style={{ '--sfx-tile': PETALS } as React.CSSProperties} />
  if (season === 'autumn') return <span className="sfx-fall sfx-leaves" style={{ '--sfx-tile': LEAVES } as React.CSSProperties} />
  // été : poussières dorées le jour, lucioles la nuit
  if (!isNight) return <span className="sfx-motes" style={{ '--sfx-tile': MOTES } as React.CSSProperties} />
  return (
    <span>
      {FIREFLIES.map(([x, y], i) => (
        <i key={i} className="sfx-firefly" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${(i * 1.37) % 5}s` }} />
      ))}
    </span>
  )
}

/** La lune, avec sa vraie phase. */
export function MoonDisk({ phase, size = 56, glow = false }: { phase: number; size?: number; glow?: boolean }) {
  return (
    <svg viewBox="-30 -30 60 60" width={size} height={size} aria-hidden className={glow ? 'sfx-moon-glow' : undefined}>
      <circle r="24" fill="rgba(210,214,230,0.22)" />
      <path d={moonPath(phase, 24)} fill="#f6efd6" />
      <g fill="rgba(160,150,120,0.22)">
        <circle cx="-8" cy="-6" r="4" />
        <circle cx="7" cy="8" r="3" />
        <circle cx="10" cy="-10" r="2" />
      </g>
    </svg>
  )
}

export function MoonInSky({ phase }: { phase: number }) {
  return (
    <span className="sfx-moon">
      <MoonDisk phase={phase} size={52} glow />
    </span>
  )
}
