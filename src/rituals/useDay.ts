import { useEffect, useRef, useState } from 'react'
import { db, type Day } from '@/db/db'

/** Journée en cours d'édition, sauvegardée automatiquement (anti-rebond 400 ms). */
export function useDay(id: string) {
  const [day, setDay] = useState<Day | null>(null)
  const pending = useRef<Day | null>(null)
  const timer = useRef(0)

  useEffect(() => {
    let alive = true
    void db.days.get(id).then((d) => alive && setDay(d ?? { id, updatedAt: 0 }))
    return () => {
      alive = false
    }
  }, [id])

  const flush = () => {
    window.clearTimeout(timer.current)
    if (pending.current) void db.days.put(pending.current)
    pending.current = null
  }
  useEffect(() => {
    window.addEventListener('pagehide', flush)
    return () => {
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [])

  const patch = (p: Partial<Day>, now = false) =>
    setDay((d) => {
      const next = { ...(d ?? { id }), ...p, updatedAt: Date.now() } as Day
      pending.current = next
      window.clearTimeout(timer.current)
      if (now) queueMicrotask(flush)
      else timer.current = window.setTimeout(flush, 400)
      return next
    })

  return [day, patch] as const
}
