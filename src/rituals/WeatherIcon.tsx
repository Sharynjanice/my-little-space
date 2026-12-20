import type { WeatherId } from './data'

const SUN = '#f2b544'
const CLOUD = '#c9d3df'
const CLOUD_DARK = '#8f9bb0'
const DROP = '#6f9fcf'

const cloud = (x: number, y: number, s: number, fill: string) =>
  `<path transform="translate(${x} ${y}) scale(${s})" fill="${fill}" d="M8 30C2 30 0 23 5 20 3 13 11 9 16 12 18 5 29 4 32 11 38 9 44 14 41 20 47 22 45 30 39 30Z"/>`

const ICONS: Record<WeatherId, string> = {
  sun:
    `<circle cx="24" cy="24" r="9" fill="${SUN}"/>` +
    Array.from({ length: 8 }, (_, i) => `<rect x="22.5" y="4" width="3" height="7" rx="1.5" fill="${SUN}" transform="rotate(${i * 45} 24 24)"/>`).join(''),
  clearing: `<circle cx="30" cy="16" r="8" fill="${SUN}"/>` + cloud(2, 14, 0.85, CLOUD),
  cloudy: cloud(8, 4, 0.7, CLOUD_DARK) + cloud(0, 14, 0.95, CLOUD),
  mist: [12, 20, 28, 36].map((y, i) => `<rect x="${6 + (i % 2) * 4}" y="${y}" width="${32 - (i % 2) * 6}" height="3.4" rx="1.7" fill="${CLOUD_DARK}" opacity="${0.55 + i * 0.1}"/>`).join(''),
  rain: cloud(2, 2, 0.95, CLOUD_DARK) + [12, 22, 32].map((x) => `<path d="M${x} 36l-2.5 7" stroke="${DROP}" stroke-width="3" stroke-linecap="round"/>`).join(''),
  storm: cloud(2, 2, 0.95, '#6d7891') + `<path d="M25 30l-6 9h6l-3 7 9-11h-6l3-5Z" fill="${SUN}"/>`,
  snow: cloud(2, 2, 0.95, CLOUD) + [12, 22, 32].map((x, i) => `<circle cx="${x}" cy="${39 + (i % 2) * 3}" r="2.4" fill="#9fb6cf"/>`).join(''),
  rainbow: ['#e57f7f', '#f2b544', '#8ccf7e', '#6fb6e2'].map((c, i) => `<path d="M${6 + i * 4} 34a${18 - i * 4} ${18 - i * 4} 0 0 1 ${36 - i * 8} 0" fill="none" stroke="${c}" stroke-width="3.6"/>`).join('') + cloud(-2, 24, 0.5, '#fff') + cloud(26, 24, 0.5, '#fff'),
}

/** Petite icône météo dessinée (pas d'emoji : même rendu sur tous les téléphones). */
export function WeatherIcon({ id, className = 'size-8' }: { id: WeatherId; className?: string }) {
  return <svg viewBox="0 0 48 48" aria-hidden className={className} dangerouslySetInnerHTML={{ __html: ICONS[id] }} />
}

/** Le même dessin en SVG autonome (pour le dessiner sur un canevas). */
export const weatherSvg = (id: WeatherId) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="96" height="96">${ICONS[id]}</svg>`
