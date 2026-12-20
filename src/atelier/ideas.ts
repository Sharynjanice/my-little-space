/**
 * Petits textes prêts à poser (étiquettes, citations maison) et idées de création.
 * Tous écrits pour l'app (pas de citations protégées), ton doux, une touche Gen Z max par ligne.
 */

export const LABELS = [
  'aujourd’hui',
  'mood du jour',
  'petit bonheur',
  'à garder',
  'cosy',
  'vibes',
  'merci',
  'souvenir',
  'mon spot',
  'main character',
  'note à moi-même',
  'slow day',
  'on y croit',
  'ce mois-ci',
  'coup de cœur',
  'à refaire',
]

export const QUOTES = [
  'Les petites choses font les grandes journées.',
  'Aujourd’hui, j’ai le droit d’aller doucement.',
  'Un thé, une page, et le monde peut attendre.',
  'Collectionner les moments, pas les likes.',
  'Mon rythme, mes règles, ma tisane.',
  'Rien de spécial. Et c’était parfait.',
  'J’ai arrosé mes plantes et un peu mon âme.',
  'Il pleut dehors, il fait doux dedans.',
  'Le bonheur tient dans une tasse un peu ébréchée.',
  'Respire. Recommence. Garde le meilleur.',
  'Ici, tout pousse lentement. Moi aussi.',
  'Ce que j’aime, je le garde là.',
  'Journée validée : j’ai vu le ciel rose.',
  'Les rêves aussi ont besoin de brouillons.',
  'Petit pas, grand cœur.',
  'Pas besoin d’être productif pour être précieux.',
  'Une page blanche, c’est juste une fenêtre ouverte.',
  'On ne rate pas un dessin, on découvre un style.',
  'Ce soir, la lune et moi, on fait une pause.',
  'Mon carnet sait des choses que personne ne sait.',
]

/** Idées de création (bouton « une idée ? »). */
export const PROMPTS = [
  'Dessine ton goûter idéal, sans te retenir.',
  'Un collage de tout ce qui est bleu autour de toi.',
  'La météo de ton humeur aujourd’hui : soleil, nuage, orage ?',
  'Trois choses qui t’ont fait sourire cette semaine.',
  'Dessine ta fenêtre, telle que tu la vois maintenant.',
  'Une carte postale pour toi dans un an.',
  'Ta playlist du moment, version dessin.',
  'Le plat de ton enfance, en couleurs.',
  'Une page « je suis fier·e de moi parce que… ».',
  'Invente une plante qui n’existe pas.',
  'Le portrait de ta mascotte préférée, en mode chef-d’œuvre.',
  'Un moodboard de ta saison préférée.',
  'Dessine un endroit où tu te sens en sécurité.',
  'Une palette tirée de ta dernière photo.',
  'Ton bureau rêvé, avec tous les détails.',
  'Trois mots pour ta journée, en grand, en joli.',
  'Une page entière de petits cœurs, juste parce que.',
  'Le ciel de ce soir, en aquarelle.',
  'Une recette inventée, illustrée comme dans un vieux livre.',
  'La couverture du livre que tu aimerais lire.',
  'Un collage avec seulement des textures (tissu, bois, papier).',
  'Ton « petit bonheur » d’aujourd’hui, en un seul dessin.',
  'Une affiche pour un festival imaginaire.',
  'Le planning d’une journée parfaitement lente.',
]

export const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)]
