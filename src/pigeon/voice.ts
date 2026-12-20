import type { ThemeId } from '@/theme/types'

/**
 * La voix de Plume, propre à chaque monde.
 * vintage : la vieille poste, les missives et la cire ; sakura : le vent, les pétales, la douceur ;
 * minéral : le calme, la pierre, peu de mots.
 */
type Kind = 'letter' | 'recipe' | 'garden'

export interface PlumeVoice {
  /** Titre après l'envoi */
  flown: (to: string) => string
  /** Pli prêt mais à copier à la main */
  ready: string
  /** Les trois étapes du voyage du pli */
  steps: { me: string; road: string; friend: (to: string) => string }
  /** Ce qui se passera à l'arrivée */
  arrival: Record<Kind, (to: string) => string>
  /** Courte explication pour recevoir */
  receiveIntro: string
  /** Explication du jardin à deux */
  gardenIntro: string
}

const them = (to: string) => to || 'ton ami·e'

export const PLUME_VOICE: Record<ThemeId, PlumeVoice> = {
  vintage: {
    flown: (to) => `Plume a pris son envol${to ? ` vers ${to}` : ''}, la missive sous l’aile !`,
    ready: 'Le pli est cacheté. Il ne manque plus qu’un facteur !',
    steps: {
      me: 'Ta missive est cachetée : c’est un message avec un petit code secret.',
      road: 'Tu le confies à ta messagerie (WhatsApp, SMS, mail…), comme on glissait jadis une lettre dans la boîte.',
      friend: (to) => `${them(to)} copie le message, puis l’ouvre dans sa Bibliothèque › Lettres › « Recevoir un pli ».`,
    },
    arrival: {
      letter: (to) => `Ta lettre attendra ${them(to)} bien au chaud, comme au bureau de poste.`,
      recipe: (to) => `La recette se rangera toute seule dans le carnet de ${them(to)}, avec sa photo.`,
      garden: (to) => `Les pots fleuriront aussi chez ${them(to)}. Quand on te répondra par un pli, tu verras ses fleurs pousser.`,
    },
    receiveIntro: 'Quelqu’un t’a écrit ? Copie tout son message (le code compris), colle-le ici, et Plume déposera le pli sur ton bureau.',
    gardenIntro: 'Un petit jardin à deux : chacun·e plante et arrose chez soi, puis Plume porte les nouvelles par un simple message. À chaque pli échangé, les deux jardins se rejoignent.',
  },
  sakura: {
    flown: (to) => `Plume s’envole dans le vent des cerisiers${to ? `, vers ${to}` : ''} ✿`,
    ready: 'Ton pli est plié comme un pétale. Il attend juste de s’envoler.',
    steps: {
      me: 'Ton pli est prêt : un message tout doux avec un petit code à l’intérieur.',
      road: 'Tu l’envoies par ta messagerie (WhatsApp, SMS, mail…), le vent fait le reste.',
      friend: (to) => `${them(to)} copie le message et le colle dans sa Bibliothèque › Lettres › « Recevoir un pli ».`,
    },
    arrival: {
      letter: (to) => `Ta lettre se posera chez ${them(to)} comme un pétale sur l’eau.`,
      recipe: (to) => `La recette fleurira directement dans le carnet de ${them(to)}.`,
      garden: (to) => `Vos fleurs pousseront aussi chez ${them(to)}. Quand un pli te reviendra, tu verras les siennes éclore.`,
    },
    receiveIntro: 'Un pli est arrivé dans ta messagerie ? Copie tout le message, colle-le ici, et laisse Plume l’ouvrir pour toi.',
    gardenIntro: 'Un jardin à deux, comme un hanami à distance : vous plantez et arrosez chacun·e de votre côté, et chaque pli échangé fait fleurir les deux jardins.',
  },
  mineral: {
    flown: (to) => `Plume est parti${to ? ` vers ${to}` : ''}. Sans bruit.`,
    ready: 'Le pli est prêt. Il attend un chemin.',
    steps: {
      me: 'Ton pli devient un message, avec un code à l’intérieur.',
      road: 'Tu l’envoies par ta messagerie : WhatsApp, SMS, mail.',
      friend: (to) => `${them(to)} copie le message, puis l’ouvre dans Bibliothèque › Lettres › « Recevoir un pli ».`,
    },
    arrival: {
      letter: (to) => `La lettre attendra ${them(to)}, posée comme une pierre au bord du chemin.`,
      recipe: (to) => `La recette rejoindra le carnet de ${them(to)}.`,
      garden: (to) => `Les pots pousseront aussi chez ${them(to)}. Un pli en retour, et tu verras ses fleurs.`,
    },
    receiveIntro: 'Un message de Plume ? Copie-le en entier, colle-le ici. Le pli s’ouvrira.',
    gardenIntro: 'Un jardin partagé. Chacun·e arrose chez soi. Un pli échangé, et les deux jardins se rejoignent.',
  },
}
