/* Produits de saison (calendrier France métropolitaine), par mois 0-11. */

export interface MonthProduce {
  fruits: string[]
  legumes: string[]
  fleurs: string[]
  /** ce qu'on peut semer ou planter (pour la serre) */
  semis: string[]
}

export const PRODUCE: MonthProduce[] = [
  /* janvier */ { fruits: ['clémentine', 'kiwi', 'orange', 'pamplemousse', 'poire', 'pomme', 'citron'], legumes: ['betterave', 'carotte', 'céleri', 'chou', 'endive', 'mâche', 'poireau', 'potiron', 'topinambour', 'panais'], fleurs: ['hellébore', 'jacinthe', 'mimosa'], semis: ['ail', 'oignon en godet', 'radis sous abri'] },
  /* février */ { fruits: ['citron', 'kiwi', 'orange', 'pamplemousse', 'poire', 'pomme'], legumes: ['betterave', 'carotte', 'chou', 'endive', 'mâche', 'poireau', 'panais', 'salsifis'], fleurs: ['mimosa', 'perce-neige', 'primevère'], semis: ['tomate au chaud', 'poivron au chaud', 'petits pois'] },
  /* mars */ { fruits: ['citron', 'kiwi', 'pomme', 'poire'], legumes: ['blette', 'carotte', 'chou', 'endive', 'épinard', 'poireau', 'radis', 'navet'], fleurs: ['jonquille', 'tulipe', 'muscari'], semis: ['laitue', 'radis', 'carotte', 'basilic au chaud'] },
  /* avril */ { fruits: ['pomme', 'rhubarbe'], legumes: ['asperge', 'blette', 'épinard', 'petits pois', 'radis', 'navet', 'laitue'], fleurs: ['lilas', 'tulipe', 'cerisier en fleurs'], semis: ['courgette', 'haricot', 'capucine'] },
  /* mai */ { fruits: ['fraise', 'rhubarbe', 'cerise'], legumes: ['asperge', 'artichaut', 'fève', 'petits pois', 'radis', 'laitue', 'concombre'], fleurs: ['muguet', 'pivoine', 'rose'], semis: ['tomate en pleine terre', 'courge', 'tournesol'] },
  /* juin */ { fruits: ['abricot', 'cerise', 'fraise', 'framboise', 'melon'], legumes: ['courgette', 'concombre', 'fève', 'haricot vert', 'petits pois', 'tomate'], fleurs: ['rose', 'lavande', 'coquelicot'], semis: ['carotte d’automne', 'betterave', 'persil'] },
  /* juillet */ { fruits: ['abricot', 'cassis', 'framboise', 'melon', 'pastèque', 'pêche', 'myrtille'], legumes: ['aubergine', 'courgette', 'haricot vert', 'poivron', 'tomate', 'maïs'], fleurs: ['tournesol', 'lavande', 'hortensia'], semis: ['navet', 'mâche', 'chou d’hiver'] },
  /* août */ { fruits: ['figue', 'melon', 'mirabelle', 'mûre', 'pêche', 'prune', 'raisin'], legumes: ['aubergine', 'courgette', 'poivron', 'tomate', 'maïs', 'concombre'], fleurs: ['dahlia', 'tournesol', 'zinnia'], semis: ['épinard', 'mâche', 'radis noir'] },
  /* septembre */ { fruits: ['figue', 'mûre', 'pomme', 'poire', 'prune', 'raisin', 'quetsche'], legumes: ['aubergine', 'courge', 'haricot', 'poivron', 'tomate', 'champignon'], fleurs: ['dahlia', 'aster', 'cosmos'], semis: ['bulbes de printemps', 'ail', 'épinard'] },
  /* octobre */ { fruits: ['châtaigne', 'coing', 'noix', 'pomme', 'poire', 'raisin'], legumes: ['butternut', 'champignon', 'chou', 'courge', 'potiron', 'patate douce', 'poireau'], fleurs: ['chrysanthème', 'bruyère', 'aster'], semis: ['tulipes', 'jonquilles', 'fèves'] },
  /* novembre */ { fruits: ['châtaigne', 'clémentine', 'coing', 'kaki', 'kiwi', 'pomme', 'poire'], legumes: ['betterave', 'céleri', 'chou', 'endive', 'mâche', 'poireau', 'potiron', 'topinambour'], fleurs: ['chrysanthème', 'cyclamen', 'bruyère'], semis: ['arbres fruitiers', 'ail', 'bulbes'] },
  /* décembre */ { fruits: ['clémentine', 'kiwi', 'mandarine', 'orange', 'pomme', 'poire', 'litchi'], legumes: ['betterave', 'carotte', 'céleri', 'chou', 'endive', 'mâche', 'panais', 'potiron'], fleurs: ['amaryllis', 'houx', 'poinsettia'], semis: ['jacinthes en vase', 'graines germées', 'aromatiques au rebord'] },
]

export const MONTH_NAMES = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']

/** Une idée de recette par saison (pour donner envie, sans obligation). */
export const RECIPE_IDEAS: Record<'spring' | 'summer' | 'autumn' | 'winter', string[]> = {
  spring: ['Une tarte fine aux asperges', 'Des radis beurre-sel sur du pain frais', 'Un crumble rhubarbe et fraise', 'Une soupe de petits pois à la menthe'],
  summer: ['Une salade tomate, pêche et basilic', 'Des brochettes de courgettes grillées', 'Un sorbet melon maison', 'Une tarte aux abricots'],
  autumn: ['Un velouté de potiron et châtaignes', 'Une tarte tatin aux pommes', 'Des champignons poêlés à l’ail', 'Un gâteau moelleux aux poires'],
  winter: ['Un chocolat chaud épicé', 'Une soupe poireaux et pommes de terre', 'Des clémentines confites', 'Un gratin de panais au comté'],
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/’/g, "'")

/** Ingrédients de saison trouvés dans un texte (liste d'ingrédients d'une recette). */
export function seasonalMatches(texts: string[], month: number): string[] {
  const p = PRODUCE[month]
  const hay = norm(texts.join(' '))
  const found = [...p.fruits, ...p.legumes].filter((w) => {
    const n = norm(w)
    // singulier ou pluriel, mot entier
    return new RegExp(`(^|[^a-z])${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}s?([^a-z]|$)`).test(hay)
  })
  return [...new Set(found)]
}
