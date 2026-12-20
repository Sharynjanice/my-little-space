import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { App } from '@capacitor/app'
import { isNative } from './native'

/**
 * Bouton retour Android, du plus « local » au plus global :
 *  1. ferme ce qui est ouvert par-dessus (feuille, menu, visionneuse, mode déco…) ;
 *  2. sinon revient à l'écran précédent ;
 *  3. sur la carte, met l'app en arrière-plan (l'état est conservé).
 */
const stack: { id: number; fn: () => void }[] = []
let nextId = 0

/** Enregistre une action « retour » tant que `active` est vrai (dernier enregistré = prioritaire). */
export function useBackHandler(active: boolean, fn: () => void) {
  const ref = useRef(fn)
  ref.current = fn
  useEffect(() => {
    if (!active) return
    const id = ++nextId
    stack.push({ id, fn: () => ref.current() })
    return () => {
      const i = stack.findIndex((h) => h.id === id)
      if (i >= 0) stack.splice(i, 1)
    }
  }, [active])
}

/** À monter une fois, à l'intérieur du routeur. */
export function AndroidBackButton() {
  const navigate = useNavigate()
  const location = useLocation()
  const path = useRef(location.pathname)
  path.current = location.pathname

  // Titre de la page (annoncé par les lecteurs d'écran à chaque changement d'écran)
  useEffect(() => {
    const m = location.pathname.match(/^\/b\/([^/]+)(\/carnet)?/)
    const NAMES: Record<string, string> = { cottage: 'La Maison', bakery: 'Le salon de thé', bookshop: 'La bibliothèque', greenhouse: 'La serre', atelier: 'L’atelier' }
    const place = m ? (NAMES[m[1]] ?? m[1]) : 'La carte du village'
    document.title = `${m?.[2] ? `${place} · carnet` : place} · My Little Space`
  }, [location.pathname])

  // Échap (clavier, manette) ferme aussi ce qui est ouvert par-dessus
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      const top = stack[stack.length - 1]
      if (top) {
        e.preventDefault()
        top.fn()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (!isNative) return
    const sub = App.addListener('backButton', () => {
      const top = stack[stack.length - 1]
      if (top) return top.fn()
      if (path.current === '/') return void App.minimizeApp()
      if (path.current.endsWith('/carnet')) return navigate(-1)
      navigate('/', { replace: true })
    })
    return () => void sub.then((s) => s.remove())
  }, [navigate])
  return null
}
