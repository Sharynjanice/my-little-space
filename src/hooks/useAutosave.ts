import { useEffect, useRef, useState } from 'react'
import type { Table } from 'dexie'

/**
 * Brouillon local d'une fiche + sauvegarde automatique (anti-rebond 400 ms).
 * La saisie reste instantanée ; l'écriture IndexedDB se fait en arrière-plan,
 * et elle est forcée si l'on quitte la page.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function useAutosave<T extends { id: string; updatedAt: number }>(entry: T, table: Table<any, string>) {
  const [draft, setDraft] = useState(entry)
  const pending = useRef<T | null>(null)
  const timer = useRef<number | undefined>(undefined)

  const flush = () => {
    window.clearTimeout(timer.current)
    if (pending.current) {
      void table.put(pending.current)
      pending.current = null
    }
  }

  useEffect(() => flush, []) // sauvegarde au démontage
  useEffect(() => {
    window.addEventListener('pagehide', flush)
    return () => window.removeEventListener('pagehide', flush)
  }, [])

  const patch = (p: Partial<T>) => {
    setDraft((d) => {
      const next = { ...d, ...p, updatedAt: Date.now() }
      pending.current = next
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(flush, 400)
      return next
    })
  }

  return [draft, patch] as const
}
