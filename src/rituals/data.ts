import type { ThemeId } from '@/theme/types'

/* ------------------------------------------------------------------ dates (heure locale) */

/** AAAA-MM-JJ dans le fuseau du téléphone (pas en UTC : minuit doit être le vrai minuit). */
export function localDay(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export const parseDay = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const addDays = (s: string, n: number) => {
  const d = parseDay(s)
  d.setDate(d.getDate() + n)
  return localDay(d)
}
export const addMonths = (s: string, n: number) => {
  const d = parseDay(s)
  const day = d.getDate()
  d.setDate(1)
  d.setMonth(d.getMonth() + n)
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()))
  return localDay(d)
}
export const daysBetween = (a: string, b: string) => Math.round((parseDay(b).getTime() - parseDay(a).getTime()) / 86400000)
export const longDate = (s: string) => parseDay(s).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
export const fullDate = (s: string) => parseDay(s).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })

/* ------------------------------------------------------------------ météo de l'humeur */

export type WeatherId = 'sun' | 'clearing' | 'cloudy' | 'mist' | 'rain' | 'storm' | 'snow' | 'rainbow'

export interface Weather {
  id: WeatherId
  label: string
  /** ce que ça veut dire, en une phrase douce */
  mood: string
  /** tonalité pour les mascottes */
  tone: 'bright' | 'grey' | 'storm'
}

export const WEATHERS: Weather[] = [
  { id: 'sun', label: 'Soleil', mood: 'rayonnant, tout roule', tone: 'bright' },
  { id: 'rainbow', label: 'Arc-en-ciel', mood: 'ça va mieux après la pluie', tone: 'bright' },
  { id: 'clearing', label: 'Éclaircies', mood: 'un peu de tout, plutôt bien', tone: 'bright' },
  { id: 'cloudy', label: 'Nuageux', mood: 'un peu gris, rien de grave', tone: 'grey' },
  { id: 'mist', label: 'Brume', mood: 'dans le flou, au ralenti', tone: 'grey' },
  { id: 'snow', label: 'Neige', mood: 'besoin de cocon et de silence', tone: 'grey' },
  { id: 'rain', label: 'Pluie', mood: 'mélancolique, ça coule', tone: 'storm' },
  { id: 'storm', label: 'Orage', mood: 'à fleur de peau, ça gronde', tone: 'storm' },
]
export const getWeather = (id?: string) => WEATHERS.find((w) => w.id === id)

/* ------------------------------------------------------------------ question du jour */

/** Nom du rituel selon l'univers. */
export const DAILY_NAME: Record<ThemeId, string> = {
  vintage: 'Le billet du jour',
  sakura: 'Le pétale du jour',
  mineral: 'La pierre du jour',
}

/** Petites questions, légères, sans pression (pas de questions « psy »). */
export const QUESTIONS = [
  'Quel petit truc t’a fait sourire aujourd’hui ?',
  'Qu’est-ce que tu as mangé de meilleur cette semaine ?',
  'Une chanson qui tourne dans ta tête en ce moment ?',
  'Si ta journée était une couleur, ce serait laquelle ?',
  'Un endroit où tu aimerais être, là, tout de suite ?',
  'Qu’est-ce que tu as appris récemment, même un détail ?',
  'Quelle est la dernière chose qui t’a émerveillé·e ?',
  'Une odeur qui te rend heureux·se ?',
  'Qu’est-ce qui t’attend de chouette demain ?',
  'Un compliment que tu as reçu (ou que tu aurais aimé recevoir) ?',
  'Ton goûter idéal, là maintenant ?',
  'Un film ou une série que tu pourrais revoir mille fois ?',
  'La meilleure décision de ta semaine ?',
  'Un objet de ta chambre que tu aimes beaucoup, et pourquoi ?',
  'Qui aimerais-tu remercier aujourd’hui ?',
  'Trois mots pour décrire ton humeur ?',
  'Une petite victoire d’aujourd’hui, même minuscule ?',
  'Le dernier truc qui t’a fait rire pour de vrai ?',
  'Si tu pouvais apprendre un talent en une nuit, lequel ?',
  'Quel est ton coin préféré pour te poser ?',
  'Qu’est-ce que tu ferais d’une journée entièrement libre ?',
  'Une saison, un moment de la journée : ton combo préféré ?',
  'Un souvenir d’enfance qui te revient en ce moment ?',
  'Qu’est-ce qui te rend fier·e de toi ces temps-ci ?',
  'Le dernier livre, article ou vidéo qui t’a marqué·e ?',
  'Une habitude douce que tu aimerais garder ?',
  'Qu’est-ce que tu as envie de créer en ce moment ?',
  'Une personne qui t’inspire, et pour quoi ?',
  'Ton plat réconfortant numéro un ?',
  'Quel bruit t’apaise ?',
  'Un voyage dont tu rêves, même improbable ?',
  'Qu’est-ce que tu as vu de beau dehors récemment ?',
  'La tenue dans laquelle tu te sens le plus toi ?',
  'Une chose que tu fais mieux qu’il y a un an ?',
  'Qu’est-ce qui te donne de l’énergie, en ce moment ?',
  'Si ta semaine avait une bande-son, quel titre ?',
  'Une boisson chaude, une boisson fraîche : laquelle aujourd’hui ?',
  'Un mot que tu aimes juste pour sa sonorité ?',
  'Le meilleur conseil qu’on t’ait donné ?',
  'Un petit plaisir que tu t’offres trop rarement ?',
  'Une plante, un animal, un paysage qui te ressemble ?',
  'Qu’est-ce que tu as envie de dire à toi d’il y a 5 ans ?',
  'Ton activité « je perds la notion du temps » ?',
  'Quelque chose que tu attends avec impatience ?',
  'Une question que tu te poses en ce moment ?',
  'Le moment le plus calme de ta journée ?',
  'Un talent caché que personne ne connaît ?',
  'Qu’est-ce qui rendrait demain un tout petit peu meilleur ?',
  'Une couleur que tu aimerais porter plus souvent ?',
  'Le dernier message qui t’a fait plaisir ?',
  'Quelle est ta météo idéale pour un dimanche ?',
  'Un endroit de ta ville que tu adores ?',
  'Si tu écrivais un livre, de quoi il parlerait ?',
  'Qu’est-ce que tu collectionnes, même sans le faire exprès ?',
  'Un rituel du matin ou du soir que tu aimes ?',
  'La chose la plus gentille que tu aies faite récemment ?',
  'Un rêve (de nuit) dont tu te souviens ?',
  'Qu’est-ce qui te fait te sentir chez toi ?',
  'Une chose simple qui te rend heureux·se à coup sûr ?',
  'Si tu devais résumer ce mois en une image ?',
]

/** Question du jour : la même toute la journée, différente chaque jour. */
export function questionIndex(day: string, offset = 0) {
  const n = Math.floor(parseDay(day).getTime() / 86400000)
  return (((n * 7 + offset) % QUESTIONS.length) + QUESTIONS.length) % QUESTIONS.length
}
