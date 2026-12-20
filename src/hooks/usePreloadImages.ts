import { useEffect, useState } from 'react'

/** Précharge une liste d'images ; `ready` passe à true quand tout est décodé (ou en erreur). */
export function usePreloadImages(urls: string[]) {
  const key = urls.join('|')
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    setReady(false)
    Promise.all(
      key.split('|').filter(Boolean).map((src) => {
        const img = new Image()
        img.src = src
        return img.decode().catch(() => undefined)
      }),
    ).then(() => !cancelled && setReady(true))
    return () => {
      cancelled = true
    }
  }, [key])

  return ready
}
