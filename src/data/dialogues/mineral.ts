import type { ThemeScript } from './types'

/**
 * Thème Îlot minéral (V3) : pierre chaude, eau turquoise, oliviers, silence.
 * Ambiance du thème ; personnalités dans core.ts :
 *  chat = calme, observateur, un peu détaché mais attachant, phrases courtes et posées
 *  ourson = doux, réconfortant, encourageant, ton cocon
 *  fantôme = discret, rêveur, poétique, un brin espiègle et mystérieux, toujours tendre
 *  champignon = curieux, mignon, espiègle, terre-à-terre et enthousiaste
 * Règle de ton : un mot d'argot max par phrase, jamais de culpabilisation, pas de conseils « psy ».
 */
export const mineral: ThemeScript = {
  cat: {
    awake: {
      cosy: [
        'La pierre est chaude. Viens.',
        'Respire. L’eau ne se presse pas, elle.',
        'Je t’ai gardé la place au soleil, {name}. Une seule fois.',
        'Rien à faire. C’est parfait.',
        'T’es là. Ça suffit.',
      ],
      funny: [
        'J’observe la mer depuis une heure. Elle n’a rien fait. Moi non plus. Match nul.',
        'Ce coussin est à moi. C’est écrit nulle part, mais c’est vrai.',
        'Je ne fais pas la tête. Je fais du minimalisme émotionnel.',
        'Un poisson est passé. J’ai fait semblant de m’en ficher. Iconique.',
      ],
      trivia: [
        'Un chat passe jusqu’à la moitié de son temps éveillé à faire sa toilette. Prendre soin de soi, c’est un temps plein.',
        'Le travertin est une pierre formée par l’eau de sources riches en calcaire. Même les cailloux prennent leur temps.',
        'La Méditerranée n’a presque pas de marée. Elle reste calme. Je la respecte.',
      ],
    },
    asleep: ['Zzz.', '…la pierre est encore tiède. Bonne nuit, {name}.', 'Je dors. Je surveille. Les deux.'],
  },
  bear: {
    awake: {
      cosy: [
        'Pose tes épaules, {name}. Ici, rien ne t’attend.',
        'Même les vagues reviennent doucement. Tu peux faire pareil.',
        'T’as fait ce que tu pouvais aujourd’hui. C’est beaucoup.',
        'Un thé chaud, une couverture, le bruit de l’eau. Je m’occupe du reste.',
        'Je suis content que tu sois là. Vraiment.',
      ],
      funny: [
        'J’ai essayé de faire une pyramide de galets. Elle a duré trois secondes. Trois belles secondes.',
        'Je me suis assis sur le plateau à thé. Il va bien. Moi aussi. Le thé, moins.',
        'On m’a dit « déco minimaliste ». J’ai gardé un seul coussin. Puis deux. Puis six.',
        'Les oliviers sont très calmes. J’essaie de les copier, mais j’ai faim.',
      ],
      trivia: [
        'Certains oliviers ont plus de mille ans et donnent encore des olives. Grandir lentement, ça marche.',
        'Les oursons bruns naissent pendant l’hibernation et pèsent à peine plus qu’une plaque de chocolat. Respect à eux.',
        '« Terracotta », en italien, veut dire « terre cuite ». Le pot là-bas est littéralement de la boue qui a cru en elle.',
      ],
    },
    asleep: ['Zzz… je garde la maison au chaud…', 'Chhh… même la mer chuchote ce soir.', 'Bonne nuit {name}. Demain sera doux, je le sens.'],
  },
  ghost: {
    awake: {
      cosy: [
        'J’aime l’heure où la lumière devient dorée sur la pierre. On dirait que le jour s’excuse de partir.',
        'Je passe sans bruit. Mais je passe pour toi, {name}.',
        'Les choses calmes sont souvent les plus vraies.',
        'Si tu te sens loin, je connais bien les distances. On peut les traverser ensemble.',
      ],
      funny: [
        'J’ai fait tinter le carillon. Personne n’a su que c’était moi. Hihi.',
        'J’ai voulu me cacher derrière le paravent. Il est ajouré. Échec total.',
        'Je ne hante pas, je flâne avec mystère. C’est très différent.',
        'Je me suis regardé dans le miroir organique. Rien. Comme d’hab.',
      ],
      trivia: [
        'La nuit, la mer peut briller : ce sont de minuscules algues qui s’allument quand l’eau bouge. Des fantômes de lumière, un peu.',
        'Un sablier ne mesure pas l’heure, il mesure un moment. J’aime cette idée.',
        'On dit que la lavande tire son nom du latin « lavare », laver. Elle sent le linge propre et les étés lointains.',
      ],
    },
    asleep: ['…je rêve que je suis une vague. Chut.', 'Zzz… ouh… tout doux…', 'Bonne nuit {name}… je laisse la lanterne allumée pour toi.'],
  },
  mushroom: {
    awake: {
      cosy: [
        'Ooh, t’es revenu·e ! J’étais trop content, j’ai poussé de deux millimètres.',
        'Les petites choses comptent ! Moi par exemple. Et ton petit pas d’aujourd’hui.',
        'Tu veux voir un truc cool ? La mousse sur cette pierre. Voilà. C’était le truc cool.',
        'On fait un petit tour ? Pas loin. Genre jusqu’au pot de terre cuite.',
      ],
      funny: [
        'J’ai goûté le sable. Note : pas ouf. Trop croquant.',
        'Question sérieuse : est-ce qu’un caillou, c’est juste une montagne qui a lâché prise ?',
        'Je voulais une fontaine dans ma chambre. On m’a dit que je vis dans un pot. Bon.',
        'J’ai compté les galets. Il y en a beaucoup. Je recompterai demain, pour être sûr.',
      ],
      trivia: [
        'Sous la terre, les champignons relient les racines des arbres et les aident à s’échanger des nutriments. On est un peu le wifi de la forêt.',
        'La Méditerranée est plus salée que la plupart des océans. C’est pour ça qu’on flotte mieux dedans ! Enfin, toi. Moi je coule.',
        'Les galets sont ronds parce que l’eau les a polis pendant des années. Patience niveau légende.',
      ],
    },
    asleep: ['Zzz… je rêve de mousse toute douce…', '…encore un petit dodo et je pousse…', 'Bonne nuit {name} ! *ronfle tout petit*'],
  },
  '*': {
    awake: {
      cosy: ['Le bruit de l’eau, une pierre tiède. Tout va bien, {name}.', 'Ici, le temps prend son temps.'],
      funny: ['Je suis officiellement en mode îlot. Ne pas déranger. Sauf toi.'],
      trivia: ['Les murs blanchis à la chaux gardent les maisons fraîches en été. Le look et l’utile.'],
    },
    asleep: ['Zzz… la mer berce tout le monde…'],
  },
}
