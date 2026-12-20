import Dexie, { type EntityTable } from 'dexie'
import type { Creation } from '@/atelier/model'

/**
 * Base locale IndexedDB (Dexie) : contenus des carnets, photos et dessins (Blob).
 * Les petits réglages restent dans le store persisté (src/store/storage.ts).
 * Toute évolution de schéma = nouveau db.version(n) → migration sans perte.
 */
interface Base {
  id: string
  createdAt: number
  updatedAt: number
}

export interface Recipe extends Base {
  title: string
  photo?: Blob
  prepTime: string
  ingredients: string[]
  steps: string[]
}

export interface Reading extends Base {
  title: string
  author: string
  cover?: Blob
  rating: number // 0 = pas encore noté, 1..5
  quotes: string[]
  notes: string
}

export interface Memory extends Base {
  photos: Blob[]
  date: string // AAAA-MM-JJ
  place: string
  caption: string
}

export interface BoardCard extends Base {
  type: 'photo' | 'note' | 'sketch'
  image?: Blob
  text: string
  /** légère inclinaison « épinglée à la main », en degrés */
  tilt: number
}

/** Brouillon du dessin en cours (une seule ligne, id 'studio'). */
export interface Draft {
  id: string
  image: Blob
  /** carte du moodboard en cours de retouche, sinon nouveau croquis */
  cardId?: string
  updatedAt: number
}

/** Une journée : météo de l'humeur + question du jour (id = AAAA-MM-JJ, heure locale). */
export interface Day {
  id: string
  weather?: string
  note?: string
  /** décalage choisi avec « une autre question » */
  qOffset?: number
  answer?: string
  updatedAt: number
}

/** Lettre à son futur soi : scellée jusqu'à openAt (AAAA-MM-JJ). */
export interface Letter extends Base {
  openAt: string
  body: string
  /** météo de l'humeur le jour de l'écriture */
  weather?: string
  openedAt?: number
}

/** Courrier de Plume : plis reçus et envoyés (lettres, recettes, nouvelles du jardin). */
export interface Mail {
  /** identifiant du pli (le même chez l'expéditeur et le destinataire) */
  id: string
  dir: 'in' | 'out'
  kind: 'letter' | 'recipe' | 'garden'
  friendId?: string
  friendName: string
  /** date d'écriture du pli */
  at: number
  receivedAt: number
  body?: string
  title?: string
  openAt?: string
  openedAt?: number
  recipeId?: string
}

class MlsDatabase extends Dexie {
  mail!: EntityTable<Mail, 'id'>
  days!: EntityTable<Day, 'id'>
  letters!: EntityTable<Letter, 'id'>
  creations!: EntityTable<Creation, 'id'>
  drafts!: EntityTable<Draft, 'id'>
  recipes!: EntityTable<Recipe, 'id'>
  readings!: EntityTable<Reading, 'id'>
  memories!: EntityTable<Memory, 'id'>
  board!: EntityTable<BoardCard, 'id'>

  constructor() {
    super('my-little-space')
    this.version(1).stores({
      recipes: 'id, createdAt',
      readings: 'id, createdAt',
      memories: 'id, createdAt, date',
      board: 'id, createdAt, type',
    })
    this.version(2).stores({ drafts: 'id' }) // étape 6 : brouillon de dessin
    this.version(3).stores({ creations: 'id, updatedAt' }) // étape E : créations de l'Atelier (calques)
    this.version(4).stores({ days: 'id', letters: 'id, openAt' }) // étape F : rituels (humeur, question du jour, lettres)
    this.version(5).stores({ mail: 'id, dir, at' }) // étape L : courrier de Plume
  }
}

export const db = new MlsDatabase()

export const newId = () => (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`) as string
export const stamp = () => {
  const now = Date.now()
  return { id: newId(), createdAt: now, updatedAt: now }
}
export const today = () => new Date().toISOString().slice(0, 10)
