/*
 * Le pli de Plume : un petit paquet (lettre, recette, nouvelles du jardin) compressé et
 * transformé en texte, à envoyer par n'importe quelle messagerie. Aucun serveur.
 * Format : « MLS1. » + JSON compressé (deflate) en base64url.
 */

export const PLI_PREFIX = 'MLS1.'
export const FLOWERS = ['tulipe', 'marguerite', 'tournesol', 'lavande', 'rose', 'coquelicot'] as const
export type FlowerId = (typeof FLOWERS)[number]

export interface Spot {
  flower: FlowerId
  by: string
  byName: string
  at: number
  /** jours d'arrosage (AAAA-MM-JJ) par personne */
  water: Record<string, string[]>
}
export interface SharedGarden {
  id: string
  /** l'autre jardinier·e (absent tant qu'on n'a rien reçu de sa part) */
  friendId?: string
  friendName: string
  createdAt: number
  spots: (Spot | null)[]
}

interface PliBase {
  v: 1
  id: string
  at: number
  from: { id: string; name: string }
  /** prénom tel que l'expéditeur l'a écrit */
  to?: string
  /** le jardin partagé voyage avec chaque pli */
  garden?: SharedGarden
}
export type Pli =
  | (PliBase & { kind: 'letter'; body: string; openAt?: string })
  | (PliBase & { kind: 'recipe'; title: string; prepTime: string; ingredients: string[]; steps: string[]; photo?: string; note?: string })
  | (PliBase & { kind: 'garden'; note?: string })

const b64url = (bytes: Uint8Array) => {
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
const unb64url = (s: string) => {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4))
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}
async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream) {
  const res = new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(stream))
  return new Uint8Array(await res.arrayBuffer())
}

export async function encodePli(p: Pli): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(p))
  // le point final dit où le code s'arrête, même si la messagerie colle du texte derrière
  return PLI_PREFIX + b64url(await pipe(json, new CompressionStream('deflate-raw'))) + '.'
}

/* ------------------------------------------------------------------ lecture prudente */

const MAX_CODE = 400_000
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '')
const strs = (v: unknown, n: number, max: number) => (Array.isArray(v) ? v.slice(0, n).map((x) => str(x, max)) : [])
const day = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined)

function cleanGarden(g: unknown): SharedGarden | undefined {
  if (!g || typeof g !== 'object') return undefined
  const o = g as Record<string, unknown>
  const id = str(o.id, 60)
  if (!id || !Array.isArray(o.spots)) return undefined
  const spots = (o.spots as unknown[]).slice(0, 6).map((sp) => {
    if (!sp || typeof sp !== 'object') return null
    const x = sp as Record<string, unknown>
    if (!FLOWERS.includes(x.flower as FlowerId)) return null
    const water: Record<string, string[]> = {}
    if (x.water && typeof x.water === 'object')
      for (const [k, v] of Object.entries(x.water as Record<string, unknown>).slice(0, 4)) water[k.slice(0, 60)] = (Array.isArray(v) ? v : []).map(day).filter(Boolean).slice(-400) as string[]
    return { flower: x.flower as FlowerId, by: str(x.by, 60), byName: str(x.byName, 40), at: Number(x.at) || 0, water }
  })
  while (spots.length < 6) spots.push(null)
  return { id, friendId: str(o.friendId, 60) || undefined, friendName: str(o.friendName, 40), createdAt: Number(o.createdAt) || Date.now(), spots }
}

/** Trouve un pli dans n'importe quel texte collé (le message entier convient) et le vérifie. */
export async function decodePli(text: string): Promise<Pli> {
  const m = /MLS1\.([A-Za-z0-9_-]+)\.?/.exec(text.replace(/\s+/g, ''))
  if (!m) throw new Error('nopli')
  if (m[1].length > MAX_CODE) throw new Error('toobig')
  let raw: Record<string, unknown>
  try {
    raw = JSON.parse(new TextDecoder().decode(await pipe(unb64url(m[1]), new DecompressionStream('deflate-raw'))))
  } catch {
    throw new Error('broken')
  }
  const from = (raw.from ?? {}) as Record<string, unknown>
  const base = {
    v: 1 as const,
    id: str(raw.id, 60),
    at: Number(raw.at) || Date.now(),
    from: { id: str(from.id, 60), name: str(from.name, 40) || 'Quelqu’un' },
    to: str(raw.to, 40) || undefined,
    garden: cleanGarden(raw.garden),
  }
  if (!base.id || !base.from.id) throw new Error('broken')
  if (raw.kind === 'letter') return { ...base, kind: 'letter', body: str(raw.body, 20_000), openAt: day(raw.openAt) }
  if (raw.kind === 'recipe') {
    const photo = typeof raw.photo === 'string' && /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(raw.photo) && raw.photo.length < 300_000 ? raw.photo : undefined
    return {
      ...base,
      kind: 'recipe',
      title: str(raw.title, 120),
      prepTime: str(raw.prepTime, 80),
      ingredients: strs(raw.ingredients, 60, 200),
      steps: strs(raw.steps, 60, 2000),
      photo,
      note: str(raw.note, 500) || undefined,
    }
  }
  if (raw.kind === 'garden') return { ...base, kind: 'garden', note: str(raw.note, 500) || undefined }
  throw new Error('broken')
}

export const KIND_LABEL = { letter: 'une lettre', recipe: 'une recette', garden: 'des nouvelles du jardin' } as const

/** Le message à envoyer : quelques mots pour la personne, puis le code. */
export const pliMessage = (p: Pli, code: string) =>
  `🕊️ Plume t’apporte ${KIND_LABEL[p.kind]} de ${p.from.name} !\n` +
  `Pour l’ouvrir :\n1. Copie tout ce message (le code compris).\n2. Dans My Little Space : Bibliothèque › Lettres › « Recevoir un pli ».\n3. Touche « Coller », puis « Ouvrir le pli ».\n\n${code}`
