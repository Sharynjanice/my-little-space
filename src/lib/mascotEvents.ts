import type { MascotEvent } from '@/data/dialogues'

/**
 * Petit bus d'événements : l'app signale une action (« photo ajoutée »…) et une mascotte
 * présente peut y réagir d'une bulle. Personne n'écoute ? Rien ne se passe.
 */
type Listener = (e: MascotEvent) => void
const listeners = new Set<Listener>()

export function emitMascotEvent(e: MascotEvent) {
  listeners.forEach((l) => l(e))
}

export function onMascotEvent(l: Listener) {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}
