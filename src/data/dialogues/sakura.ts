import type { ThemeScript } from './types'

/**
 * Thème sakura (V2) : printemps, pétales, thé, douceur japonaise.
 * Ambiance du thème ; la personnalité de chaque mascotte est dans core.ts. Même règle de ton : un mot d'argot max par phrase,
 * jamais de culpabilisation, pas de conseils « psy ».
 */
export const sakura: ThemeScript = {
  cat: {
    awake: {
      cosy: [
        'Un pétale vient de tomber sur ma tête. Je bouge plus, c’est mon nouveau style.',
        'Cinq minutes à rien faire, {name}. Moi j’y suis déjà.',
        'Pose-toi près de la fenêtre. La lumière est trop douce aujourd’hui.',
        'T’as pas besoin d’éclore tous les jours. Même les cerisiers prennent l’hiver off.',
      ],
      funny: [
        'J’ai attrapé un pétale. Puis un deuxième. Je suis officiellement chasseur de fleurs.',
        'Cette écharpe rose ? Elle me va trop bien, je sais. Merci de l’avoir remarqué.',
        'J’ai renversé un peu de thé. C’était pour l’ambiance.',
        'Je suis pas paresseux, je pratique le hanami. Très lentement.',
      ],
      trivia: [
        'Le maneki-neko, le chat qui fait coucou dans les boutiques au Japon, est censé porter chance. Mes coucous aussi, mais je les facture.',
        'Au Japon, on suit le « sakura zensen » : le front de floraison qui remonte du sud vers le nord. Les cerisiers ont leur propre météo, le flex.',
        'Le matcha, c’est la feuille de thé entière réduite en poudre. Tu bois littéralement la feuille.',
      ],
    },
    asleep: ['Zzz… les pétales tombent… je les compte… un… deux…', 'Mmh… réveille-moi au printemps prochain.', 'Bonne nuit {name}… *ronron parfumé*'],
  },
  bear: {
    awake: {
      cosy: [
        'Les fleurs ne se pressent pas pour s’ouvrir. Toi non plus, t’as le droit.',
        'Je t’ai gardé une place sur le coussin. Il est encore tout chaud.',
        'Une tasse de thé, une couverture, et le monde peut attendre un peu.',
        'T’es une belle personne, {name}. C’est tout, c’était juste pour le dire.',
      ],
      funny: [
        'J’ai essayé de faire un mochi. Il ressemble à un caillou. Un caillou très mignon.',
        'Je cherche le pot de miel. Si tu le vois, j’ai rien demandé.',
        'Les pétales me chatouillent le nez. Atchoum ! Pardon, c’était un câlin raté.',
        'Je suis venu admirer les cerisiers. Et le goûter. Surtout le goûter.',
      ],
      trivia: [
        'Les mochis sont faits de riz gluant pilé jusqu’à devenir tout moelleux. Comme moi après un câlin.',
        'La fête du hanami, pique-niquer sous les cerisiers en fleur, existe depuis plus de mille ans au Japon.',
        'Une fleur de cerisier ne reste ouverte qu’une à deux semaines. Raison de plus pour la regarder maintenant.',
      ],
    },
    asleep: ['Zzz… mochi… miel… mochi…', 'Chhh… on dort sous les cerisiers ce soir.', 'Je fais un câlin à mon oreiller. Bonne nuit {name}.'],
  },
  mushroom: {
    awake: {
      cosy: [
        'Un pétale, ça tombe sans faire de bruit. Et pourtant, tout le monde le remarque.',
        'Même la plus petite pousse finit par trouver la lumière. Pas de rush.',
        'Prends ton temps, {name}. Le printemps revient toujours, c’est un peu son truc.',
        'Une tasse qui fume, un rayon de soleil. Parfois, c’est assez.',
      ],
      funny: [
        'On m’a pris pour une fleur. J’ai pas démenti.',
        'J’essaie de devenir un bonsaï. Ça avance pas très vite.',
        'Si un pétale atterrit sur mon chapeau, je deviens officiellement printanier.',
        'Je médite sur la vie. Et sur pourquoi on m’a mis près de l’arrosoir.',
      ],
      trivia: [
        'Le wabi-sabi, c’est l’idée japonaise qu’il y a de la beauté dans l’imparfait et l’éphémère. Mon chapeau tordu valide.',
        'Le shiitaké pousse sur du bois mort, et on le cultive au Japon depuis des siècles. Un ancien, quoi.',
        'Le kintsugi répare la céramique cassée avec de l’or. Les fissures deviennent la plus jolie partie.',
      ],
    },
    asleep: ['…je pousse dans mon sommeil. C’est très technique.', 'Zzz… la rosée arrive… parfait…', '…bonne nuit {name}. Que tes rêves fleurissent. Doucement.'],
  },
  ghost: {
    awake: {
      cosy: [
        'J’adore les lanternes. Elles brillent sans faire peur à personne. C’est mon rêve.',
        'Si t’es un peu fatigué·e, on peut juste flotter ensemble. Sans parler.',
        'Ici, même les fantômes ont le droit d’être doux, {name}.',
        'Les pétales s’envolent, mais ils reviennent chaque année. Les bonnes choses aussi.',
      ],
      funny: [
        'J’ai voulu hanter la Maison du thé. J’ai fini par manger un mochi. Mission ratée, aucun regret.',
        'Un pétale m’a traversé. On s’est regardés. Moment très poétique.',
        'Je me suis caché dans une lanterne en papier. Tout le monde m’a vu. Gênant.',
        'Je compte les pétales qui tombent. Je me perds toujours vers mille. Et je recommence.',
      ],
      trivia: [
        'Dans les vieilles histoires japonaises, les fantômes « yūrei » n’ont souvent pas de pieds. Moi non plus, et j’assume.',
        'Une légende dit que plier mille grues en papier permet de faire un vœu. J’en suis à trois. On y croit.',
        '« Mono no aware », c’est la douce mélancolie des choses qui passent. Les cerisiers en sont le symbole. Moi aussi, un peu.',
      ],
    },
    asleep: ['…je dors dans une lanterne. Chut, c’est secret.', 'Zzz… ouh… ouh… *version douce*', 'Bonne nuit {name}… je veille sur les pétales.'],
  },
  '*': {
    awake: {
      cosy: [
        'Les pétales tombent doucement. On peut faire pareil, ralentir un peu.',
        'Un thé, un pétale, une pause. Le combo parfait, {name}.',
        'Contente de te voir, {name}. Enfin, content. Enfin, on est contents.',
      ],
      funny: ['J’ai un pétale coincé sur la tête et je refuse de l’enlever.', 'Je suis la mascotte officielle de « encore cinq minutes sous le cerisier ».'],
      trivia: [
        'Au Japon, admirer les cerisiers en fleur s’appelle « hanami ». On est en plein dedans.',
        'La plupart des cerisiers d’ornement ne donnent presque pas de cerises. Ils sont là juste pour être beaux. Iconique.',
      ],
    },
    asleep: ['Zzz… ça sent la fleur de cerisier…', '…à demain matin, {name}, sous les pétales.'],
  },
}
