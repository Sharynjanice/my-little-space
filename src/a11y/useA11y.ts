import { useEffect, useState } from 'react'
import { TextZoom } from '@capacitor/text-zoom'
import { isNative } from '@/platform/native'
import { useApplyPerf } from './perf'
import { A11Y_DEFAULT, useSettingsStore } from '@/store/useSettingsStore'

const motionQuery = () => window.matchMedia?.('(prefers-reduced-motion: reduce)')

/** Animations réduites : le réglage de l'app, ou à défaut celui du téléphone. */
export function useReducedMotion() {
  const pref = useSettingsStore((s) => (s.a11y ?? A11Y_DEFAULT).reduceMotion)
  const [system, setSystem] = useState(() => !!motionQuery()?.matches)
  useEffect(() => {
    const q = motionQuery()
    if (!q) return
    const on = () => setSystem(q.matches)
    q.addEventListener('change', on)
    return () => q.removeEventListener('change', on)
  }, [])
  return pref === 'auto' ? system : pref
}

/** Taille du texte réglée dans Android (Paramètres › Affichage › Taille de la police). */
async function systemTextScale() {
  if (!isNative) return 1
  try {
    return (await TextZoom.getPreferred()).value || 1
  } catch {
    return 1
  }
}

/**
 * Applique le confort de lecture à toute l'app : taille du texte (les tailles sont en rem),
 * animations réduites, textes secondaires plus contrastés.
 */
export function useApplyA11y() {
  useApplyPerf()
  const a = useSettingsStore((s) => s.a11y ?? A11Y_DEFAULT)
  const reduce = useReducedMotion()
  useEffect(() => {
    const root = document.documentElement
    root.dataset.motion = reduce ? 'reduce' : 'full'
    root.dataset.contrast = a.strongContrast ? 'more' : 'normal'
  }, [reduce, a.strongContrast])
  useEffect(() => {
    let live = true
    const apply = (k: number) => live && (document.documentElement.style.fontSize = `${Math.round(Math.min(2, Math.max(0.85, k)) * 100)}%`)
    if (a.textScale === 'auto') void systemTextScale().then(apply)
    else apply(a.textScale)
    // la taille du texte du téléphone peut changer pendant que l'app est ouverte
    const onShow = () => a.textScale === 'auto' && document.visibilityState === 'visible' && void systemTextScale().then(apply)
    document.addEventListener('visibilitychange', onShow)
    return () => {
      live = false
      document.removeEventListener('visibilitychange', onShow)
    }
  }, [a.textScale])
}
