/*
 * Météo réelle via Open-Meteo : pas de compte, pas de clé, pas de pub.
 * On n'envoie que les coordonnées de la ville choisie (jamais la position GPS du téléphone).
 */
import type { WeatherId } from '@/rituals/data'

export interface City {
  name: string
  region?: string
  country?: string
  lat: number
  lon: number
}

export type SkyKind = 'clear' | 'partly' | 'cloudy' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'storm'

export interface RealWeather {
  kind: SkyKind
  code: number
  temp: number
  wind: number
  /** levers et couchers (ms), aujourd'hui et demain */
  sun: { rise: number; set: number }[]
  fetchedAt: number
}

export const SKY_LABELS: Record<SkyKind, string> = {
  clear: 'Ciel dégagé',
  partly: 'Quelques nuages',
  cloudy: 'Ciel couvert',
  fog: 'Brouillard',
  drizzle: 'Bruine',
  rain: 'Pluie',
  snow: 'Neige',
  storm: 'Orage',
}

/** Codes météo de l'OMM (WMO) → nos ciels. */
export function kindOf(code: number): SkyKind {
  if (code <= 1) return 'clear'
  if (code === 2) return 'partly'
  if (code === 3) return 'cloudy'
  if (code === 45 || code === 48) return 'fog'
  if (code >= 51 && code <= 57) return 'drizzle'
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'rain'
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow'
  if (code >= 95) return 'storm'
  return 'cloudy'
}

/** Nos ciels → les effets déjà dessinés pour la météo de l'humeur. */
export const EFFECT_OF: Record<SkyKind, WeatherId> = {
  clear: 'sun',
  partly: 'clearing',
  cloudy: 'cloudy',
  fog: 'mist',
  drizzle: 'rain',
  rain: 'rain',
  snow: 'snow',
  storm: 'storm',
}

const TIMEOUT = 10_000
async function getJson(url: string) {
  const ctrl = new AbortController()
  const t = window.setTimeout(() => ctrl.abort(), TIMEOUT)
  try {
    const res = await fetch(url, { signal: ctrl.signal })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } finally {
    window.clearTimeout(t)
  }
}

export async function searchCities(q: string): Promise<City[]> {
  const name = q.trim()
  if (name.length < 2) return []
  const data = await getJson(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=6&language=fr&format=json`)
  return ((data?.results ?? []) as { name: string; admin1?: string; country?: string; latitude: number; longitude: number }[]).map((r) => ({
    name: r.name,
    region: r.admin1,
    country: r.country,
    lat: Math.round(r.latitude * 100) / 100,
    lon: Math.round(r.longitude * 100) / 100,
  }))
}

export async function fetchWeather(c: City): Promise<RealWeather> {
  const d = await getJson(
    `https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&current=temperature_2m,weather_code,wind_speed_10m&daily=sunrise,sunset&timeformat=unixtime&timezone=auto&forecast_days=2`,
  )
  const code = Number(d?.current?.weather_code ?? 3)
  const rises: number[] = d?.daily?.sunrise ?? []
  const sets: number[] = d?.daily?.sunset ?? []
  return {
    kind: kindOf(code),
    code,
    temp: Math.round(Number(d?.current?.temperature_2m ?? 0)),
    wind: Math.round(Number(d?.current?.wind_speed_10m ?? 0)),
    sun: rises.map((r, i) => ({ rise: r * 1000, set: (sets[i] ?? r + 43200) * 1000 })),
    fetchedAt: Date.now(),
  }
}

export const cityLabel = (c: City) => [c.name, c.region && c.region !== c.name ? c.region : '', c.country].filter(Boolean).join(', ')
