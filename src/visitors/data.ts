/* Les visiteurs des émotions : qui passe, pourquoi, et ce qu'il apporte. */
import type { WeatherId } from '@/rituals/data'

export type Emotion = 'joie' | 'gratitude' | 'fatigue' | 'tristesse' | 'inquietude' | 'tropPlein' | 'nostalgie'

export interface Visitor {
  id: string
  emotion: Emotion
  name: string
  /** « le hérisson », « la mésange »… */
  species: string
  /** accord : il / elle */
  she?: boolean
  file: string
  /** libellé de l'émotion pour la collection */
  feeling: string
  /** pourquoi il passe (sans jamais nommer un diagnostic) */
  because: string
  /** ce qu'il dit en entrant */
  lines: string[]
  /** une petite attention à s'offrir, facultative */
  gestures: string[]
  /** indice flou tant qu'on ne l'a pas rencontré */
  teaser: string
}

export const VISITORS: Visitor[] = [
  {
    id: 'bluetit', emotion: 'joie', name: 'Pépin', species: 'la mésange', she: true, file: 'visitor-bluetit.png', feeling: 'la joie',
    because: 'Elle a entendu rire tes pages jusque dans les arbres.',
    lines: ['Je passais par là et ça sentait la bonne humeur ! Je peux chanter un peu ?', 'Il y a un truc qui pétille chez toi aujourd’hui. Raconte-moi tout !', 'Une bonne journée, ça se fête. Même toute petite.'],
    gestures: ['Note trois détails de ce moment pour pouvoir y revenir.', 'Envoie un petit message à quelqu’un pour partager la nouvelle.', 'Mets la chanson qui va avec ta journée.'],
    teaser: 'Quelqu’un qui chante quand ça va bien…',
  },
  {
    id: 'bear', emotion: 'gratitude', name: 'Miel', species: 'l’ourson', file: 'visitor-bear.png', feeling: 'la gratitude',
    because: 'Il a senti un peu de « merci » entre tes lignes.',
    lines: ['J’ai apporté du thé et des marguerites. Pour fêter les jolies choses.', 'Les petits bonheurs, je les ramasse comme des fleurs. Tu en as trouvé un, on dirait.', 'Merci de m’ouvrir. C’est toujours doux, ici.'],
    gestures: ['Écris le nom d’une personne qui t’a fait du bien cette semaine.', 'Garde une photo de ce moment dans l’album.', 'Prépare-toi une boisson chaude et savoure-la sans écran.'],
    teaser: 'Quelqu’un qui arrive avec un panier de fleurs…',
  },
  {
    id: 'hedgehog', emotion: 'fatigue', name: 'Noisette', species: 'le hérisson', file: 'visitor-hedgehog.png', feeling: 'la fatigue',
    because: 'Il a vu que tes pages bâillaient un peu.',
    lines: ['Je viens avec mon coussin. On n’est pas obligés de parler.', 'Toi aussi tu as les yeux qui piquent ? On fait une pause ensemble.', 'Aujourd’hui, le minimum, c’est déjà beaucoup.'],
    gestures: ['Un verre d’eau, puis cinq minutes allongé·e, sans rien faire.', 'Et si ce soir on éteignait la lumière un peu plus tôt ?', 'Une seule chose sur la liste aujourd’hui. Le reste attendra.'],
    teaser: 'Quelqu’un qui ne se déplace jamais sans son coussin…',
  },
  {
    id: 'mouse', emotion: 'tristesse', name: 'Grisette', species: 'la souris', she: true, file: 'visitor-mouse.png', feeling: 'la tristesse',
    because: 'Elle a vu de la pluie dans tes pages, et elle est venue sans faire de bruit.',
    lines: ['J’ai mon châle et un mouchoir. Je peux rester un moment, si tu veux.', 'C’est OK d’avoir le cœur gris. Je m’assois juste à côté.', 'Pas besoin d’expliquer. Je suis là, c’est tout.'],
    gestures: ['Enroule-toi dans un plaid et laisse passer la vague.', 'Écris ce qui pèse, même en vrac. Personne ne le lira.', 'Pense à quelqu’un à qui tu pourrais en parler, quand tu seras prêt·e.'],
    teaser: 'Quelqu’un de discret, avec un châle à carreaux…',
  },
  {
    id: 'fox', emotion: 'inquietude', name: 'Cannelle', species: 'le renardeau', file: 'visitor-fox.png', feeling: 'l’inquiétude',
    because: 'Il a senti un petit nuage de « et si… » au-dessus de tes pages.',
    lines: ['J’ai pris mon parapluie, au cas où. Je prends toujours mon parapluie.', 'Moi aussi, j’imagine plein de scénarios. On regarde ensemble ce qui est vraiment là ?', 'Tu n’as pas à tout prévoir aujourd’hui.'],
    gestures: ['Respire lentement : quatre secondes pour inspirer, six pour souffler.', 'Écris ce qui t’inquiète, puis ce que tu peux faire, même petit.', 'Pose une main sur ton cœur et nomme trois choses que tu vois.'],
    teaser: 'Quelqu’un qui n’oublie jamais son parapluie…',
  },
  {
    id: 'badger', emotion: 'tropPlein', name: 'Barnabé', species: 'le blaireau', file: 'visitor-badger.png', feeling: 'le trop-plein',
    because: 'Il a vu que tes pages débordaient un peu de tout.',
    lines: ['Je serre mon carnet très fort, comme ça rien ne s’envole. Tu veux qu’on range un peu ta tête ?', 'Beaucoup de choses en même temps, hein. On en pose une sur la table ?', 'On n’est pas des machines. Même les blaireaux ont des pauses.'],
    gestures: ['Fais la liste de tout, puis entoure seulement la plus urgente.', 'Dix minutes de marche, même autour du pâté de maisons.', 'Range un tout petit coin : ça calme parfois le reste.'],
    teaser: 'Quelqu’un qui serre très fort son carnet…',
  },
  {
    id: 'rabbit', emotion: 'nostalgie', name: 'Mirabelle', species: 'la lapine', she: true, file: 'visitor-rabbit.png', feeling: 'la nostalgie',
    because: 'Elle a trouvé un souvenir qui traînait dans tes pages.',
    lines: ['Je rêvassais à avant… et je me suis dit que toi aussi, peut-être.', 'Les souvenirs, c’est comme des graines. Ils repoussent quand on y pense.', 'On feuillette un peu le passé ensemble ? Doucement.'],
    gestures: ['Ouvre l’album et choisis un souvenir à regarder longtemps.', 'Écris une lettre à toi d’il y a quelques années.', 'Retrouve une odeur ou une musique de cette époque.'],
    teaser: 'Quelqu’un qui rêvasse, le menton dans la patte…',
  },
]

/** Le pigeon voyageur : pas une émotion, le facteur du village (lettres au futur, puis l'étape L). */
export const PIGEON = { name: 'Plume', file: 'visitor-pigeon.png' }

export const getVisitor = (id: string) => VISITORS.find((v) => v.id === id)
export const visitorFor = (e: Emotion) => VISITORS.find((v) => v.emotion === e)!

/* ------------------------------------------------------------------ lecture des pages */

const STEMS: Record<Emotion, string[]> = {
  joie: ['heureu', 'content', 'joie', 'joyeu', 'genial', 'super', 'trop bien', 'rire', 'rigol', 'sourire', 'souri ', 'kiff', 'youpi', 'reussi', 'fier', 'fiere', 'chouette', 'ravi', 'enfin', 'top', 'parfait', 'incroyable', 'excite', 'hate'],
  gratitude: ['merci', 'reconnaissan', 'gratitude', 'chance', 'gentil', 'cadeau', 'soutien', 'aide', 'ami', 'amie', 'famille', 'je t\'aime', 'aime', 'calin', 'beau moment', 'touche', 'doux', 'douce'],
  fatigue: ['fatigu', 'epuis', 'creve', 'crevee', 'sommeil', 'dodo', 'nuit blanche', 'insomni', 'lessive', 'flemme', 'ko ', 'pas dormi', 'mal dormi', 'endormi', 'vide ', 'a plat', 'au bout'],
  tristesse: ['triste', 'pleur', 'larme', 'seul', 'seule', 'solitude', 'manque', 'chagrin', 'deprim', 'cafard', 'decu', 'decept', 'malheur', 'gros coeur', 'coeur lourd', 'mal au coeur', 'rupture', 'perdu', 'deuil'],
  inquietude: ['peur', 'angoiss', 'inquiet', 'anxi', 'crainte', 'panique', 'examen', 'exam', 'entretien', 'resultat', 'attente', 'et si', 'stresse de', 'apprehend', 'redout', 'nerveu', 'medecin'],
  tropPlein: ['stress', 'deborde', 'trop de', 'charge', 'boulot', 'deadline', 'rush', 'partiel', 'enerv', 'colere', 'agace', 'marre', 'ras le bol', 'saoul', 'soule', 'pression', 'surmen', 'pas le temps', 'tout faire', 'craque'],
  nostalgie: ['souvenir', 'nostalg', 'enfance', 'autrefois', 'ancien', 'rappelle', 'il y a', 'jadis', 'regrette', 'vieux', 'vieille', 'mamie', 'papi', 'grand-mere', 'grand-pere', 'quand j\'etais', 'a l\'epoque', 'nostalgique'],
}

const WEATHER_HINT: Partial<Record<WeatherId, [Emotion, number][]>> = {
  sun: [['joie', 3]],
  rainbow: [['gratitude', 3], ['joie', 1]],
  clearing: [['joie', 2]],
  cloudy: [['nostalgie', 2]],
  mist: [['fatigue', 3]],
  snow: [['fatigue', 2], ['nostalgie', 1]],
  rain: [['tristesse', 3]],
  storm: [['tropPlein', 3], ['inquietude', 1]],
}

export const norm = (s: string) =>
  ` ${s}`.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’‘]/g, "'").replace(/\s+/g, ' ')

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const PATTERNS = Object.fromEntries(
  (Object.keys(STEMS) as Emotion[]).map((e) => [e, STEMS[e].map((w) => new RegExp(`[^a-z]${escape(w)}`, 'g'))]),
) as Record<Emotion, RegExp[]>

export interface TodayWriting {
  weather?: WeatherId
  texts: string[]
  /** une page de l'album écrite aujourd'hui */
  memory?: boolean
  /** une recette écrite aujourd'hui */
  recipe?: boolean
}

/** Lit (sur l'appareil, rien ne sort) ce qui a été écrit aujourd'hui et devine qui pourrait passer. */
export function guessEmotion(w: TodayWriting): { emotion: Emotion; score: number } | null {
  const score = Object.fromEntries((Object.keys(STEMS) as Emotion[]).map((e) => [e, 0])) as Record<Emotion, number>
  const hay = norm(w.texts.join(' \n '))
  for (const e of Object.keys(PATTERNS) as Emotion[]) for (const re of PATTERNS[e]) score[e] += (hay.match(re)?.length ?? 0) * 2
  // « pas content », « pas fatigué »… : une négation juste avant inverse le sens, on ne compte pas
  const negated = hay.match(/ (pas|plus|jamais) (trop )?([a-z]+)/g) ?? []
  for (const n of negated) for (const e of Object.keys(PATTERNS) as Emotion[]) if (PATTERNS[e].some((re) => new RegExp(re.source).test(` ${n.split(' ').pop()}`))) score[e] -= 2
  for (const [e, n] of WEATHER_HINT[w.weather as WeatherId] ?? []) score[e] += n
  if (w.memory) score.nostalgie += 1
  if (w.recipe) score.gratitude += 1
  const best = (Object.entries(score) as [Emotion, number][]).sort((a, b) => b[1] - a[1])[0]
  return best[1] > 0 ? { emotion: best[0], score: best[1] } : null
}
