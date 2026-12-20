import { db } from '@/db/db'
import { appStorage } from '@/store/storage'
import { saveFile } from './image'

/**
 * Sauvegarde complète en UN fichier JSON (.mls.json) :
 *  - réglages, disposition de la Maison, objets débloqués (stores persistés)
 *  - toutes les fiches des carnets + photos + croquis (IndexedDB, Blob → base64)
 * Format versionné pour pouvoir le relire dans les futures versions de l'app.
 */
const FORMAT = 'my-little-space-backup'
const FORMAT_VERSION = 1
const STORE_KEYS = ['mls:settings', 'mls:room', 'mls:progress', 'mls:profile', 'mls:garden', 'mls:sky', 'mls:visitors', 'mls:pigeon']
const TABLES = ['recipes', 'readings', 'memories', 'board', 'drafts', 'creations', 'days', 'letters', 'mail'] as const

type Packed = { __blob: string; type: string }

const blobToBase64 = (b: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader()
    r.onload = () => res(String(r.result).split(',')[1] ?? '')
    r.onerror = rej
    r.readAsDataURL(b)
  })
const base64ToBlob = (b64: string, type: string) => {
  const bin = atob(b64)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new Blob([bytes], { type })
}

/** Remplace récursivement les Blob par { __blob, type } (et l'inverse). */
async function pack(v: unknown): Promise<unknown> {
  if (v instanceof Blob) return { __blob: await blobToBase64(v), type: v.type } satisfies Packed
  if (Array.isArray(v)) return Promise.all(v.map(pack))
  if (v && typeof v === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, x] of Object.entries(v)) out[k] = await pack(x)
    return out
  }
  return v
}
function unpack(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(unpack)
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>
    if (typeof o.__blob === 'string' && typeof o.type === 'string') return base64ToBlob(o.__blob, o.type)
    return Object.fromEntries(Object.entries(o).map(([k, x]) => [k, unpack(x)]))
  }
  return v
}

export async function exportBackup() {
  const stores: Record<string, string | null> = {}
  for (const k of STORE_KEYS) {
    const v = await appStorage!.getItem(k)
    stores[k] = v === null || v === undefined ? null : JSON.stringify(v)
  }
  const tables: Record<string, unknown> = {}
  for (const t of TABLES) tables[t] = await pack(await db.table(t).toArray())
  const file = { format: FORMAT, version: FORMAT_VERSION, exportedAt: new Date().toISOString(), stores, tables }
  const blob = new Blob([JSON.stringify(file)], { type: 'application/json' })
  const d = new Date()
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  await saveFile(blob, `my-little-space-sauvegarde-${day}.mls.json`)
  return blob.size
}

export interface BackupSummary {
  exportedAt: string
  counts: Record<string, number>
  raw: { stores: Record<string, string | null>; tables: Record<string, unknown[]> }
}

/** Lit et vérifie un fichier de sauvegarde, sans rien modifier. */
export async function readBackup(file: Blob): Promise<BackupSummary> {
  let data: { format?: string; version?: number; exportedAt?: string; stores?: Record<string, string | null>; tables?: Record<string, unknown[]> }
  try {
    data = JSON.parse(await file.text())
  } catch {
    throw new Error('Ce fichier n’est pas une sauvegarde My Little Space.')
  }
  if (data.format !== FORMAT || !data.tables || !data.stores) throw new Error('Ce fichier n’est pas une sauvegarde My Little Space.')
  if ((data.version ?? 0) > FORMAT_VERSION) throw new Error('Cette sauvegarde vient d’une version plus récente de l’app : mets l’app à jour.')
  const counts = Object.fromEntries(TABLES.map((t) => [t, Array.isArray(data.tables![t]) ? data.tables![t].length : 0]))
  return { exportedAt: data.exportedAt ?? '', counts, raw: { stores: data.stores, tables: data.tables } }
}

/** Remplace TOUTES les données par celles de la sauvegarde, puis recharge l'app. */
export async function restoreBackup(b: BackupSummary) {
  await db.transaction('rw', TABLES.map((t) => db.table(t)), async () => {
    for (const t of TABLES) {
      await db.table(t).clear()
      const rows = b.raw.tables[t]
      if (Array.isArray(rows) && rows.length) await db.table(t).bulkPut(unpack(rows) as object[])
    }
  })
  for (const k of STORE_KEYS) {
    const v = b.raw.stores[k]
    if (v) await appStorage!.setItem(k, JSON.parse(v))
    else await appStorage!.removeItem(k)
  }
  window.location.hash = '#/'
  window.location.reload()
}

/** Droit à l'effacement : vide toutes les données de l'app sur cet appareil, puis recharge. */
export async function eraseEverything() {
  await db.transaction('rw', TABLES.map((t) => db.table(t)), async () => {
    for (const t of TABLES) await db.table(t).clear()
  })
  for (const k of STORE_KEYS) await appStorage!.removeItem(k)
  for (const k of Object.keys(localStorage)) if (k.startsWith('mls:')) localStorage.removeItem(k)
  window.location.hash = '#/'
  window.location.reload()
}
