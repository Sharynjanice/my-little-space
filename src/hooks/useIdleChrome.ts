import { useEffect, useState } from 'react'
import { A11Y_DEFAULT, useSettingsStore } from '@/store/useSettingsStore'

/**
 * Interface « qui s'efface » : les barres disparaissent après `delay` ms sans interaction
 * et reviennent au moindre toucher, défilement ou touche clavier.
 * Le toucher qui les fait revenir agit aussi normalement sur la scène.
 */
export function useIdleChrome(delay = 4000, wanted = true) {
  // réglage « boutons toujours visibles » (confort, lecteur d'écran)
  const keep = useSettingsStore((s) => (s.a11y ?? A11Y_DEFAULT).keepChrome)
  const enabled = wanted && !keep
  const [visible, setVisible] = useState(true)
  useEffect(() => {
    if (!enabled) {
      setVisible(true)
      return
    }
    // un menu ouvert (marqué data-keep-chrome) garde les barres affichées
    const hide = () => {
      if (document.querySelector('[data-keep-chrome]')) timer = window.setTimeout(hide, delay)
      else setVisible(false)
    }
    let timer = window.setTimeout(hide, delay)
    const wake = () => {
      setVisible(true)
      window.clearTimeout(timer)
      timer = window.setTimeout(hide, delay)
    }
    const opts = { capture: true, passive: true } as const
    window.addEventListener('pointerdown', wake, opts)
    window.addEventListener('keydown', wake, opts)
    window.addEventListener('wheel', wake, opts)
    window.addEventListener('scroll', wake, opts)
    // navigation au clavier ou au lecteur d'écran : le focus fait revenir les boutons
    window.addEventListener('focusin', wake, opts)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('pointerdown', wake, opts)
      window.removeEventListener('keydown', wake, opts)
      window.removeEventListener('wheel', wake, opts)
      window.removeEventListener('scroll', wake, opts)
      window.removeEventListener('focusin', wake, opts)
    }
  }, [delay, enabled])
  return visible
}
