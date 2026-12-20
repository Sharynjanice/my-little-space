import { Directory, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { isNative } from '@/platform/native'

/**
 * Compresse une photo de la galerie AVANT stockage pour ne pas saturer la mémoire du
 * téléphone : redimensionnée à 1600 px max, encodée en WebP 0,8 (repli JPEG).
 * Une photo de 4–8 Mo passe ainsi à ~150–400 Ko.
 */
export async function compressImage(file: Blob, maxSize = 1600, quality = 0.8): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions)
  const ratio = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height))
  const w = Math.round(bitmap.width * ratio)
  const h = Math.round(bitmap.height * ratio)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, w, h)
  bitmap.close()
  const encode = (type: string) => new Promise<Blob | null>((res) => canvas.toBlob(res, type, quality))
  const webp = await encode('image/webp')
  if (webp && webp.type === 'image/webp') return webp
  return (await encode('image/jpeg'))!
}

/**
 * Enregistre / partage une image :
 *  - navigateur : téléchargement classique ;
 *  - Android : fichier temporaire + feuille de partage système (Galerie, Drive, messagerie…),
 *    sans aucune permission de stockage.
 */
export async function saveImage(blob: Blob, filename: string) {
  return saveFile(blob, filename)
}

/** Enregistre n'importe quel fichier (image, sauvegarde) : téléchargement web ou partage Android. */
export async function saveFile(blob: Blob, filename: string) {
  if (!isNative) return downloadBlob(blob, filename)
  const data = await blobToBase64(blob)
  const { uri } = await Filesystem.writeFile({ path: filename, data, directory: Directory.Cache })
  await Share.share({ title: filename, files: [uri] })
}

function blobToBase64(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result).split(',')[1])
    r.onerror = reject
    r.readAsDataURL(blob)
  })
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 2000)
}
