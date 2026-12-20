/// <reference lib="webworker" />
/*
 * Calcule, hors du fil principal, les masques d'une illustration (eau, neige, dessus des choses)
 * et les renvoie en petites images PNG (blanc + transparence), utilisées comme calques ou masques CSS.
 */
import { capMask, glassMask, greenMask, waterMask, type GlassRule, type WaterRule } from './masks'

export interface FxRequest {
  id: number
  url: string
  kind: 'map' | 'sprite' | 'glass'
  water?: WaterRule
  glass?: GlassRule
  canopy?: [number, number]
}
export interface FxResult {
  id: number
  water?: Blob
  snow?: Blob
  caps?: Blob
  glass?: Blob
  error?: string
}

async function toBlob(mask: Float32Array, w: number, h: number, scale = 1) {
  const c = new OffscreenCanvas(w, h)
  const ctx = c.getContext('2d')!
  const img = ctx.createImageData(w, h)
  for (let i = 0; i < w * h; i++) {
    img.data[i * 4] = 255
    img.data[i * 4 + 1] = 255
    img.data[i * 4 + 2] = 255
    img.data[i * 4 + 3] = Math.min(255, Math.round(mask[i] * 255 * scale))
  }
  ctx.putImageData(img, 0, 0)
  return c.convertToBlob({ type: 'image/png' })
}

self.onmessage = async (e: MessageEvent<FxRequest>) => {
  const { id, url, kind } = e.data
  try {
    const bmp = await createImageBitmap(await (await fetch(url)).blob())
    const max = kind === 'map' ? 1024 : kind === 'glass' ? 600 : 384
    const k = Math.min(1, max / bmp.width)
    const w = Math.round(bmp.width * k)
    const h = Math.round(bmp.height * k)
    const c = new OffscreenCanvas(w, h)
    const ctx = c.getContext('2d', { willReadFrequently: true })!
    ctx.drawImage(bmp, 0, 0, w, h)
    const px = { data: ctx.getImageData(0, 0, w, h).data, width: w, height: h }
    const res: FxResult = { id }
    if (kind === 'map') {
      const water = waterMask(px, e.data.water!)
      const caps = capMask(px, { thickness: Math.round(w / 110), skip: water, canopyHue: e.data.canopy })
      const green = greenMask(px)
      const snow = new Float32Array(w * h)
      for (let i = 0; i < snow.length; i++) snow[i] = Math.max(caps[i], green[i] * 0.55 * (1 - water[i]))
      ;[res.water, res.snow, res.caps] = await Promise.all([toBlob(water, w, h), toBlob(snow, w, h), toBlob(caps, w, h)])
    } else if (kind === 'glass') {
      res.glass = await toBlob(glassMask(px, e.data.glass!), w, h)
    } else {
      const caps = capMask(px, { thickness: Math.round(w / 16), alphaOnly: true, seed: w % 7 })
      res.caps = await toBlob(caps, w, h)
    }
    ;(self as unknown as Worker).postMessage(res)
  } catch (err) {
    ;(self as unknown as Worker).postMessage({ id, error: String(err) } satisfies FxResult)
  }
}
