import { useEffect, useRef, type KeyboardEvent } from 'react'
import { modalOpened } from './perf'

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])'

/**
 * Fenêtre par-dessus l'écran, accessible : annoncée comme dialogue, le focus y entre à l'ouverture,
 * Tab tourne à l'intérieur, et le focus revient où il était à la fermeture.
 * (Échap et le bouton retour Android ferment via useBackHandler.)
 */
export function useModal(label: string) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    const el = ref.current
    // laisse un autoFocus éventuel faire son travail
    if (el && !el.contains(document.activeElement)) el.focus({ preventScroll: true })
    const closed = modalOpened()
    return () => {
      closed()
      if (before?.isConnected) before.focus({ preventScroll: true })
    }
  }, [])
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Tab' || !ref.current) return
    const items = [...ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((n) => n.offsetParent !== null && n.getAttribute('aria-hidden') !== 'true')
    if (!items.length) return
    const first = items[0]
    const last = items[items.length - 1]
    if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }
  return { ref, role: 'dialog', 'aria-modal': true, 'aria-label': label, tabIndex: -1, onKeyDown } as const
}
