import { useEffect, useState } from 'react'
import { App } from '@capacitor/app'
import { isNative } from '@/platform/native'
import { A11Y_DEFAULT, useSettingsStore } from '@/store/useSettingsStore'

const SLOW_KEY = 'mls:perf-slow'

/* ── Pause : app en arrière-plan → plus aucune animation ne tourne ── */
const setPaused = (p: boolean) => {
  if (p) document.documentElement.dataset.paused = ''
  else delete document.documentElement.dataset.paused
}
document.addEventListener('visibilitychange', () => setPaused(document.visibilityState === 'hidden'))
if (isNative) void App.addListener('appStateChange', ({ isActive }) => setPaused(!isActive))

/* ── Fenêtres ouvertes : le décor derrière s'arrête de bouger ── */
let modals = 0
export function modalOpened() {
  modals++
  document.documentElement.dataset.modal = ''
  return () => {
    modals = Math.max(0, modals - 1)
    if (!modals) delete document.documentElement.dataset.modal
  }
}

/** Images par seconde mesurées pendant ~1,5 s */
function measureFps(): Promise<number> {
  return new Promise((resolve) => {
    let frames = 0
    const t0 = performance.now()
    const tick = (t: number) => {
      frames++
      if (t - t0 < 1500) requestAnimationFrame(tick)
      else resolve((frames * 1000) / (t - t0))
    }
    requestAnimationFrame(tick)
  })
}

/**
 * Mode du décor : 'full' ou 'lite'. En auto, on passe en léger seulement si l'image saccade vraiment (mesure discrète toutes les 20 s) ; le choix est retenu pour les fois suivantes.
 */
export function useApplyPerf() {
  const pref = useSettingsStore((s) => (s.a11y ?? A11Y_DEFAULT).perf ?? 'auto')
  const [slow, setSlow] = useState(() => localStorage.getItem(SLOW_KEY) === '1')
  const lite = pref === 'lite' || (pref === 'auto' && slow)

  useEffect(() => {
    document.documentElement.dataset.perf = lite ? 'lite' : 'full'
  }, [lite])

  useEffect(() => {
    if (pref !== 'auto' || slow) return
    let strikes = 0
    let live = true
    const check = async () => {
      if (document.visibilityState !== 'visible' || document.documentElement.dataset.modal !== undefined) return
      const fps = await measureFps()
      if (!live) return
      strikes = fps < 42 ? strikes + 1 : 0
      if (strikes >= 2) {
        localStorage.setItem(SLOW_KEY, '1')
        setSlow(true)
      }
    }
    const first = window.setTimeout(check, 6000)
    const id = window.setInterval(check, 20000)
    return () => {
      live = false
      window.clearTimeout(first)
      window.clearInterval(id)
    }
  }, [pref, slow])
}

/** Remet la détection à zéro (quand on choisit à la main « Complet » puis « Auto ») */
export const resetPerfDetection = () => localStorage.removeItem(SLOW_KEY)
