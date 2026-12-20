# My Little Space

Application mobile de journal intime « cozy » pour Android : ton journal est un petit village, chaque maison est un carnet, et ton humeur du jour devient la météo du village.

<p align="center">
  <img src="public/themes/vintage/map/map-world.webp" alt="Carte du village, thème vintage" width="260">
  <img src="public/themes/sakura/map/map-world.webp" alt="Carte du village, thème sakura" width="260">
  <img src="public/themes/mineral/map/map-world.webp" alt="Carte du village, thème îlot minéral" width="260">
</p>

> Statut : V1 en préparation pour Google Play (test fermé). Projet personnel, développé avec un agent IA de développement (Claude Code) que j'ai piloté étape par étape.

## Fonctionnalités

- **Le village** : carte illustrée avec 5 lieux (Maison, Boulangerie, Librairie, Serre, Atelier), jour/nuit automatique selon le vrai lever et coucher du soleil.
- **4 carnets** : recettes, lectures, souvenirs (scrapbook) et atelier, avec photos compressées, recherche et sauvegarde automatique.
- **Mon jour** : 8 météos intérieures, une question du jour, un calendrier de petits ciels ; la météo choisie s'affiche sur la carte.
- **Visiteurs des émotions** : 7 petits animaux qui frappent à la porte selon ce que tu as écrit (analyse faite sur l'appareil, rien n'est envoyé).
- **Mode « je suis pas ok »** : écran calme avec respiration guidée, sons apaisants et numéros d'aide.
- **Atelier créatif** : toile à calques, 8 pinceaux, papiers, tampons, stickers, export PNG.
- **Plume, le pigeon voyageur** : lettres, recettes et « jardin à deux » échangés **sans compte ni serveur** (le contenu voyage compressé dans un simple message).
- **Wrapped du mois** : story récapitulative et carte à partager.
- **3 univers** (vintage, sakura, îlot minéral) avec leurs illustrations, polices et répliques de mascottes.
- **Vrai ciel** : météo réelle de sa ville (Open-Meteo, sans clé), saisons, phases de la lune.
- **Confidentialité et accessibilité** : données uniquement sur l'appareil, sauvegarde/restauration en fichier, effacement complet ; réglages de confort, vérification axe-core (WCAG 2.2 AA) sur toutes les pages.

## Stack technique

| Rôle | Choix |
|---|---|
| Interface | React 19, TypeScript (strict), Tailwind CSS 4 |
| Build | Vite 8 |
| Navigation | React Router 8 (HashRouter) |
| État | Zustand 5 avec persistance |
| Données | IndexedDB via Dexie 4 (carnets, photos, créations) |
| Mobile | Capacitor 9 (Android) : préférences, fichiers, partage, vibrations, écran de démarrage, zoom du texte |
| Rendu | Canvas 2D (atelier, carte du mois), Web Worker pour les effets de la carte, sons synthétisés en Web Audio |
| Qualité | axe-core pour l'accessibilité, écran anti-plantage (ErrorBoundary) |

## Lancer le projet

Prérequis : Node.js 24 ou plus.

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # vérification TypeScript + build de production
npm run android      # build, synchronisation Capacitor et ouverture d'Android Studio
```

Astuce : `http://localhost:5173/#/?debug=1` affiche les zones tactiles et des raccourcis de test.

## Structure

```
src/
├── screens/      écrans (carte, lieux, carnets)
├── components/   carte, intérieurs, mascottes, carnets, réglages, intro
├── places/       boulangerie (pause thé), serre (ma plante)
├── rituals/      Mon jour, météo de l'humeur, lettres au futur
├── visitors/     visiteurs des émotions
├── calm/         mode « je suis pas ok »
├── atelier/      éditeur créatif à calques
├── pigeon/       Plume : échanges sans serveur
├── wrapped/      récap du mois
├── sky/          vraie météo, saisons, lune, carte vivante
├── theme/        système de thèmes et d'assets
├── db/ store/    Dexie et stores Zustand
└── lib/ a11y/    sauvegarde, sons, vibrations, accessibilité
```

## Documentation

- [Architecture technique](docs/ARCHITECTURE.md)
- [Publication sur Google Play](docs/PUBLICATION.md)
- [Journal de développement, étape par étape](docs/JOURNAL_DE_DEVELOPPEMENT.md)

## Crédits

Illustrations générées par IA (fonds retirés), puis optimisées en WebP (`scripts/optimize-assets.mjs`). Polices Google Fonts via Fontsource. Météo : [Open-Meteo](https://open-meteo.com) (usage non commercial).

## Autrice

Sharyn Djiodop Foka, étudiante en Bachelor Concepteur Développeur d'Applications Numériques (Igensia Tech Toulouse). [LinkedIn](https://www.linkedin.com/in/sharyn-foka/)

Tous droits réservés. Le code est publié pour présentation ; merci de me contacter avant toute réutilisation.
