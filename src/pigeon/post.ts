import { Share } from '@capacitor/share'
import { Clipboard } from '@capacitor/clipboard'
import { db, newId, stamp, type Mail } from '@/db/db'
import { isNative } from '@/platform/native'
import { compressImage } from '@/lib/image'
import { emitMascotEvent } from '@/lib/mascotEvents'
import { useProfileStore } from '@/store/useProfileStore'
import { decodePli, encodePli, pliMessage, type Pli, type SharedGarden } from './codec'
import { usePigeonStore } from './store'

type Draft =
  | { kind: 'letter'; body: string; openAt?: string }
  | { kind: 'recipe'; title: string; prepTime: string; ingredients: string[]; steps: string[]; photo?: string; note?: string }
  | { kind: 'garden'; note?: string }

/** Prépare un pli signé de mon nom, avec le jardin partagé s'il y en a un avec cette personne. */
export function makePli(d: Draft, to: string, garden?: SharedGarden): Pli {
  const me = usePigeonStore.getState().me
  const name = useProfileStore.getState().name?.trim() || 'Quelqu’un'
  return { v: 1, id: newId(), at: Date.now(), from: { id: me, name }, to: to.trim() || undefined, garden, ...d } as Pli
}

/** Le jardin que je partage avec cette personne (par son nom, ou son identifiant). */
export function gardenWith(name: string, friendId?: string) {
  const n = name.trim().toLowerCase()
  return usePigeonStore.getState().gardens.find((g) => (friendId && g.friendId === friendId) || (n && g.friendName.trim().toLowerCase() === n))
}

/** Petite photo pour voyager léger (la messagerie n'aime pas les longs messages). */
export async function tinyPhoto(blob?: Blob) {
  if (!blob) return undefined
  const small = await compressImage(blob, 360, 0.6)
  return new Promise<string>((res) => {
    const r = new FileReader()
    r.onload = () => res(String(r.result))
    r.readAsDataURL(small)
  })
}

/**
 * Confie le pli à Plume : la feuille de partage du téléphone s'ouvre (WhatsApp, SMS, mail…).
 * Sur ordinateur sans partage, le message est copié. Renvoie 'shared' | 'copied'.
 */
export type Sent = { how: 'shared' | 'copied' | 'manual'; text: string }

export async function sendPli(p: Pli): Promise<Sent> {
  const code = await encodePli(p)
  const text = pliMessage(p, code)
  let how: Sent['how'] = 'shared'
  try {
    if (isNative) await Share.share({ text, dialogTitle: 'Confier le pli à Plume' })
    else if (navigator.share) await navigator.share({ text })
    else throw new Error('noshare')
  } catch (e) {
    // partage annulé par la personne : on ne garde pas de trace
    if (e instanceof Error && /cancel|abort/i.test(`${e.name} ${e.message}`)) throw e
    how = await copyText(text).then(
      () => 'copied' as const,
      () => 'manual' as const,
    )
  }
  const mail: Mail = {
    id: p.id,
    dir: 'out',
    kind: p.kind,
    friendName: p.to ?? '',
    at: p.at,
    receivedAt: p.at,
    body: p.kind === 'letter' ? p.body : p.kind === 'garden' ? p.note : p.note,
    title: p.kind === 'recipe' ? p.title : undefined,
    openAt: p.kind === 'letter' ? p.openAt : undefined,
  }
  await db.mail.put(mail)
  return { how, text }
}

export async function copyText(text: string) {
  if (isNative) return Clipboard.write({ string: text })
  return navigator.clipboard.writeText(text)
}

export async function readClipboard(): Promise<string> {
  if (isNative) return (await Clipboard.read()).value ?? ''
  return navigator.clipboard.readText()
}

const dataUrlBlob = async (u?: string) => (u ? await (await fetch(u)).blob() : undefined)

export type Received = { pli: Pli; mail: Mail; again: boolean }

/** Ouvre un pli collé : vérifie, range dans le courrier, ajoute la recette, fusionne le jardin. */
export async function receivePli(text: string): Promise<Received> {
  const pli = await decodePli(text)
  const store = usePigeonStore.getState()
  if (pli.from.id === store.me) throw new Error('mine')
  const known = await db.mail.get(pli.id)
  store.meetFriend(pli.from.id, pli.from.name)
  if (pli.garden) store.mergeGarden(pli.garden, pli.from)
  if (known) return { pli, mail: known, again: true }
  let recipeId: string | undefined
  if (pli.kind === 'recipe') {
    const r = { ...stamp(), title: pli.title || 'Recette reçue', prepTime: pli.prepTime, ingredients: pli.ingredients.length ? pli.ingredients : [''], steps: pli.steps.length ? pli.steps : [''], photo: await dataUrlBlob(pli.photo).catch(() => undefined) }
    await db.recipes.add(r)
    recipeId = r.id
  }
  const mail: Mail = {
    id: pli.id,
    dir: 'in',
    kind: pli.kind,
    friendId: pli.from.id,
    friendName: pli.from.name,
    at: pli.at,
    receivedAt: Date.now(),
    body: pli.kind === 'letter' ? pli.body : pli.note,
    title: pli.kind === 'recipe' ? pli.title : undefined,
    openAt: pli.kind === 'letter' ? pli.openAt : undefined,
    recipeId,
  }
  await db.mail.put(mail)
  emitMascotEvent('pigeon')
  return { pli, mail, again: false }
}

export const RECEIVE_ERRORS: Record<string, string> = {
  nopli: 'Je ne trouve pas de pli dans ce texte. Copie bien tout le message, code compris.',
  toobig: 'Ce pli est bien trop lourd pour Plume.',
  broken: 'Ce pli a été abîmé en route. Demande à la personne de le renvoyer ?',
  mine: 'C’est un pli que tu as toi-même envoyé : il doit être ouvert par l’autre personne.',
}
