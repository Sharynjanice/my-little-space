import type { ThemeScript } from './types'

/**
 * Thème vintage : campagne à l'aquarelle, objets d'antan, théière et gramophone.
 * Ces répliques ajoutent l'ambiance ; la personnalité de chaque mascotte est dans core.ts.
 */
export const vintage: ThemeScript = {
  cat: {
    awake: {
      cosy: ['Le gramophone grésille. C’est le bruit du calme.', 'Il pleut dehors. Parfait pour ne rien faire.'],
      funny: ['J’ai dormi sur la machine à écrire. J’ai écrit « zzzzzzzzz ». Chef-d’œuvre.', 'Ce fauteuil a cent ans. Moi aussi, dans ma tête.'],
      trivia: ['Le thé est la boisson la plus bue au monde après l’eau. Team théière.'],
    },
    places: {
      bakery: ['Une recette de grand-mère, c’est sérieux. Je supervise.'],
      atelier: ['Ça sent la peinture à l’huile et le vieux papier. J’aime.'],
    },
    asleep: ['…le feu crépite. Bonne nuit.'],
  },
  bear: {
    awake: {
      cosy: ['Une tasse de thé, un plaid à carreaux, et c’est l’automne toute l’année.', 'Ton cottage sent bon le pain et la cire. On est bien.'],
      funny: ['Mon pull est un peu grand, mais c’est le style vintage, tu vois.', 'J’ai voulu remonter le gramophone. J’ai remonté le chat. Il n’a pas apprécié.'],
      trivia: ['Le miel ne se périme pas : on en a retrouvé de comestible dans des tombes égyptiennes. Le respect.'],
    },
    places: { bakery: ['Le croissant viendrait du « kipferl » viennois. Une viennoiserie, quoi.'] },
    asleep: ['Zzz… odeur de tarte aux pommes…'],
  },
  ghost: {
    awake: {
      cosy: ['Les vieux objets gardent un peu de ceux qui les ont aimés. Je le sens.', 'Le parquet craque. Ce n’est pas moi. Enfin… peut-être.'],
      funny: ['J’ai fait tourner le disque à l’envers. Il a dit « bouh ». Je te jure.', 'J’ai essayé un drap à fleurs. Trop de pression.'],
      trivia: ['Les premiers disques de gramophone tournaient à 78 tours par minute. Moi, je tourne en rond, c’est pareil.'],
    },
    places: { bookshop: ['Les vieilles pages sentent la vanille. C’est la lignine du papier qui vieillit. Joli, non ?'] },
    asleep: ['…la lampe à huile vacille… chut…'],
  },
  mushroom: {
    awake: {
      cosy: ['La mousse sur les vieilles pierres, c’est mon cousin éloigné !'],
      funny: ['J’ai voulu taper sur la machine à écrire. J’ai juste fait « champi ». C’est déjà ça.', 'Le globe tourne ! Je l’ai fait tourner ! Où est-ce que j’habite ? Partout !'],
      trivia: ['Le mot « pétrichor » a été inventé en 1964 par deux chercheurs australiens. Pour l’odeur de la pluie ! Trop bien.'],
    },
    places: { greenhouse: ['Le jardin d’hiver, c’est l’été en cachette !'] },
    asleep: ['Zzz… la pluie sur le toit… parfait…'],
  },
  '*': {
    awake: {
      cosy: ['Le feu crépite, le thé infuse. Tout va bien, {name}.'],
      funny: ['Je viens de me souvenir d’un truc gênant de 2019. Bref, ça va.'],
      trivia: [],
    },
  },
}
