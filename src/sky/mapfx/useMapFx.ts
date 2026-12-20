import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db/db'
import { localDay, type WeatherId } from '@/rituals/data'
import { useSettingsStore } from '@/store/useSettingsStore'
import { useSky } from '@/sky/useSky'
import { EFFECT_OF } from '@/sky/weather'
import type { FxRequest, FxResult } from './worker'

/** La météo montrée sur la carte : la vraie si elle est suivie, sinon celle de l'humeur du jour. */
export function useSceneWeather(): WeatherId | undefined {
  const moodOn = useSettingsStore((s) => s.moodOnMap !== false)
  const mood = useLiveQuery(async () => (await db.days.get(localDay()))?.weather, [])
  const sky = useSky()
  const real = sky.source === 'real' ? sky.weather : null
  return real ? EFFECT_OF[real.kind] : moodOn ? (mood as WeatherId | undefined) : undefined
}

/** Ce que la météo fait au paysage. */
export function groundOf(w: WeatherId | undefined): 'snow' | 'wet' | null {
  if (w === 'snow') return 'snow'
  if (w === 'rain' || w === 'storm') return 'wet'
  return null
}

export interface FxUrls {
  water?: string
  snow?: string
  caps?: string
  glass?: string
}

let worker: Worker | null | undefined
let seq = 0
const waiting = new Map<number, (r: FxResult) => void>()
const cache = new Map<string, Promise<FxUrls>>()

function getWorker() {
  if (worker !== undefined) return worker
  try {
    if (typeof OffscreenCanvas === 'undefined') throw new Error('no OffscreenCanvas')
    worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (e: MessageEvent<FxResult>) => {
      waiting.get(e.data.id)?.(e.data)
      waiting.delete(e.data.id)
    }
  } catch {
    worker = null
  }
  return worker
}

/** Masques d'une image (calculés une fois par session, en arrière-plan). */
export function loadFx(src: string, req: Omit<FxRequest, 'id' | 'url'>): Promise<FxUrls> {
  const key = `${req.kind}|${src}`
  let p = cache.get(key)
  if (!p) {
    p = new Promise<FxUrls>((resolve) => {
      const w = getWorker()
      if (!w) return resolve({})
      const id = ++seq
      waiting.set(id, (r) => {
        const url = (b?: Blob) => (b ? URL.createObjectURL(b) : undefined)
        resolve(r.error ? {} : { water: url(r.water), snow: url(r.snow), caps: url(r.caps), glass: url(r.glass) })
      })
      w.postMessage({ ...req, id, url: new URL(src, location.href).href } satisfies FxRequest)
    })
    cache.set(key, p)
  }
  return p
}

export function useFx(src: string | undefined, req: Omit<FxRequest, 'id' | 'url'>, enabled = true) {
  const [fx, setFx] = useState<FxUrls>({})
  const water = JSON.stringify(req.water ?? null)
  useEffect(() => {
    if (!src || !enabled) return
    let live = true
    setFx({})
    // laisse d'abord la carte s'afficher
    const t = window.setTimeout(() => void loadFx(src, req).then((r) => live && setFx(r)), 400)
    return () => {
      live = false
      window.clearTimeout(t)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, enabled, req.kind, water])
  return src && enabled ? fx : {}
}
