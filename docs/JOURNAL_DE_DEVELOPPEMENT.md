# My Little Space — Étape 1

Carte du village, 5 bâtiments cliquables, système de thèmes et squelette de navigation.

## Lancer
```bash
npm install
npm run dev          # http://localhost:5173 (et l'IP locale pour tester sur téléphone)
```
Les images optimisées sont déjà dans `public/themes/vintage/`.
Pour les régénérer depuis les fichiers HD : dézipper le pack dans `assets-src/vintage/` puis `npm run assets`.

## Régler les positions
- Ouvrir `http://localhost:5173/#/?debug=1` : les zones tactiles s'affichent en rose et chaque toucher affiche ses coordonnées `x% / y%`.
- Modifier `map` (centre + largeur) et `hitbox` dans `src/data/buildings.ts`.

## Scripts
- `npm run build` : vérification TypeScript + build de production dans `dist/`
- `npm run assets` : optimisation des assets (PNG/JPEG HD → WebP)

Voir `ARCHITECTURE.md` pour l'architecture complète et le plan des étapes.

## Étape 2 — Intérieurs + Jour/Nuit
- Fondu jour/nuit 0,4 s : les deux images sont empilées, seule l'opacité de la nuit change.
- Bouton jour/nuit : toucher = bascule manuelle mémorisée ; appui long = menu Automatique / Toujours jour / Toujours nuit (pastille « A » en mode auto, nuit de 19 h à 7 h).
- Hotspots des carnets (halo qui pulse + bulle) : coordonnées `notebook.hotspot` dans `src/data/buildings.ts`, visibles en rose avec `?debug=1`.
- À l'ouverture sur téléphone, l'intérieur est centré sur son objet principal (`interiorFocusX`).

## Étape 3 — Maison modulable + Mascottes
- `src/data/items.ts` : catalogue (8 objets + 4 mascottes), taille, point d'ancrage, position de pose et règle de déblocage. Ajouter un objet = une ligne.
- Déblocage V1 : 4 objets + chat + ourson dès le départ ; visiter Boulangerie → service à thé, Librairie → machine à écrire, Serre → globe + champignon, Atelier → gramophone ; visiter un bâtiment la nuit → fantôme. `?debug=1` affiche « tout débloquer » dans le coffre.
- Mode décoration (bouton Décorer) : poser depuis le coffre, glisser pour déplacer, pivoter ±20°, taille ×0,6 à ×1,5, ranger. Sauvegarde automatique (`mls:room`, `mls:progress`).
- Mascottes : respiration + balancement ancrés aux pattes, clignement de jour (150 ms toutes les 4-5 s), sommeil la nuit, rebond + cœur au toucher (« z » la nuit).

## Étape 4 — Les 4 carnets
- Stockage : IndexedDB via Dexie (`src/db/db.ts`), tables `recipes`, `readings`, `memories`, `board`. Sauvegarde automatique pendant la saisie (`useAutosave`, 400 ms).
- Photos : compressées avant stockage (`src/lib/image.ts` : 1600 px max, WebP 0,8 → ~300 Ko au lieu de plusieurs Mo).
- Fiches pleine largeur, défilement vertical libre, balayage gauche/droite entre les fiches (+ flèches et compteur).
- Boulangerie : titre, photo, temps, ingrédients, étapes. Librairie : titre, auteur·ice, couverture, 1–5 étoiles, citations, avis. Serre : polaroids multiples, date, lieu, légende. Atelier : dessin Canvas (8 couleurs, 3 tailles, gomme, annuler, effacer, épingler, exporter PNG) + moodboard (photos, notes, croquis, visionneuse).
- Bouton « Carnets » de la carte : accès direct aux 4 carnets avec leur nombre de fiches.

## Étape 5 — Android / Google Play
Voir **PUBLICATION.md** (Node 24+, Android Studio, `npm run android`, signature, fiche Play, test fermé obligatoire).

## Étape 6 — Fiabilité
- **Sauvegarde** (toucher le titre « My Little Space » sur la carte → Mon carnet de bord) : un fichier `.mls.json` avec tout (carnets, photos, dessins, Maison, réglages) ; restauration avec aperçu et confirmation. Code : `src/lib/backup.ts`.
- **Brouillon de dessin** enregistré automatiquement ; un croquis épinglé peut être retouché depuis la visionneuse du moodboard.
- **Écran anti-plantage** (`ErrorBoundary`) : jamais d'écran blanc, données intactes.
- **Sommaire + recherche** (sans accents) dans Recettes, Lecture et Scrapbook.
- **Politique de confidentialité** : dans l'app (carnet de bord) et en page publique `public/privacy.html` (→ `dist/privacy.html`) — compléter l'e-mail de contact avant publication.

## Étape 7 — Mascottes bavardes, intro, sons
- **Intro** (`src/components/onboarding/`) : la mascotte compagne présente l'app, propose l'ambiance sonore, demande le prénom et souhaite la bienvenue. « passer » à tout moment. Après une mise à jour avec des données existantes : seulement le prénom. Rejouable depuis le carnet de bord.
- **Profil** (`src/store/useProfileStore.ts`, clé `mls:profile`, inclus dans la sauvegarde) : prénom, mascotte compagne.
- **Dialogues** (`src/data/dialogues/`) : ~90 répliques classées par thème → mascotte → éveillée/endormie → cosy/drôle/info, avec `{name}`. Repli sur vintage si un thème n'a pas encore ses phrases ; `registerLines()` pour ajouter des répliques venues d'un JSON ou d'une génération. Tirage sans répétition.
- **Mascotte compagne** en bas à gauche de la carte et des bâtiments (dans la Maison, ce sont les mascottes posées qui parlent).
- **Vibrations** (`src/lib/haptics.ts`, plugin @capacitor/haptics) et **sons** (`src/lib/audio.ts`) : bruitages et ambiance jour/nuit 100 % synthétisés (aucun fichier, aucune licence), ambiance coupée par défaut, pause en arrière-plan. Réglages dans le carnet de bord.

## Thème Sakura (V2)

- Images : `assets-src/sakura/` (pack « Sakura design.zip ») → `npm run assets -- sakura`.
  Les noms livrés sont renommés automatiquement (table `RENAMES` de `scripts/optimize-assets.mjs`) :
  `building-studio` → `building-atelier`, `mascot-cat-awake` → `mascot-cat`, `decor-pillows` → `decor-cushions`, etc.
- Les scènes Sakura sont en paysage 4:3 (2336×1752) au lieu de portrait 3:4 : la mise en page de chaque thème
  (taille des scènes, bâtiments sur la carte, carnets dans les intérieurs, échelle et emplacements des objets)
  est dans `src/theme/layouts.ts`. `?debug=1` affiche les zones pour les ajuster.
- Objets propres à un thème : champ `themes` dans `src/data/items.ts` (Service à thé = vintage ; Lanterne et Nichoir = sakura).
  Un objet débloqué reste acquis, il apparaît quand on revient dans son thème.
- La Maison garde une déco par thème (`byTheme` dans `mls:room`) ; la première visite d'un thème reprend les mêmes objets, replacés.
- Répliques : `src/data/dialogues/sakura.ts`. Choix du thème : Mon carnet de bord → Thème.

## Thème Îlot minéral (V3) + typo et noms par thème

- Images : `assets-src/mineral/` (pack « Îlot minéral.zip ») → `npm run assets -- mineral` (renommage automatique via `RENAMES`).
  Carte 4:3, intérieurs carrés (`interiorScene` dans `src/theme/layouts.ts`). Le pack n'a ni mascottes ni icônes :
  le thème les emprunte à vintage (`borrow` dans `src/theme/themes.ts`).
- 14 objets propres au thème (fontaine, lampe en papier, paravent…) dans `src/data/items.ts` (`themes: ['mineral']`),
  et `starter` (objets posés d'office à la première visite de la Maison).
- Typo : chaque thème définit `--mls-font-serif` / `--mls-font-hand` dans `src/index.css`
  (vintage EB Garamond + Courier Prime, sakura Cormorant Garamond + Dancing Script, minéral Jost + Quicksand),
  avec `font-size-adjust` pour garder des tailles équivalentes.
- Noms des 5 lieux par thème : `PLACE_NAMES` dans `src/data/buildings.ts`.

## Étape B : interface discrète

- `ScreenFrame` : les barres s'effacent après 4,5 s sans toucher (6 s sur la carte) et reviennent au moindre geste
  (`useIdleChrome`). Restent affichées en mode décoration, feuille ouverte, ou menu marqué `data-keep-chrome`.
- Une seule action par lieu (le carnet ; « Décorer » dans la Maison). La carte n'est plus un bouton permanent :
  retour ←, ou toucher le nom du lieu (`PlaceCard`) pour aller directement dans un autre lieu ou voir la carte.
- Mode concentration dans les carnets : en écrivant (champ actif) ou en dessinant, les boutons du carnet s'effacent (CSS `.notebook-chrome`).
- Mascotte compagne : sur la carte (accueil) avec un bonjour par session ; dans les lieux, petite visite occasionnelle
  (≈ 1 fois sur 2, pas plus d'une toutes les 90 s), elle glisse du bord, dit un mot et repart. Réglage « Petites visites ».

## Étape C : mascottes (personnalités et répliques)

- `src/data/dialogues/core.ts` : banque de personnalité commune aux 3 thèmes (chat calme et observateur, ourson cocon,
  fantôme rêveur et espiègle, champignon curieux et enthousiaste). Les fichiers de thème n'ajoutent que l'ambiance.
  ≈ 65 à 85 répliques par mascotte selon le thème.
- Une réplique peut être liée à un lieu (`places`), un moment (`moments` : matin, après-midi, soir, nuit) ou une action (`events`).
  `pickLine(mascot, theme, asleep, name, { place, event })` favorise le contexte et la personnalité propre.
- Actions : `emitMascotEvent()` (`src/lib/mascotEvents.ts`) pour hello, unlock, newEntry, photo, creation, itemPlaced, themeChanged.
  La mascotte compagne (ou une mascotte de la Maison) réagit, au plus une fois toutes les 20 s ; coupé avec « Petites visites ».

## Étape D : ambiances (presets de style)
- Retirées à l'allègement (décembre 2026) : seuls les 3 mondes restent. Leurs couleurs servent encore de palette « Mon thème » dans l'Atelier (`atelier/panels.tsx`).
- « Décorer la Maison » : `useRoomStore.applyDecor` (objets débloqués du thème seulement) avec sauvegarde, « Revenir à ma déco » : `restoreDecor`.

## Étape E : Atelier créatif complet
- `src/atelier/` : toile à calques (`Editor.tsx`), modèle (`model.ts`), rendu identique écran/export (`render.ts`), pinceaux et palettes (`brushes.ts`), papiers dessinés en code (`papers.ts`), tampons SVG recolorables (`stamps.ts`), idées et citations (`ideas.ts`), galerie et modèles (`Gallery.tsx`, `actions.ts`), feuilles (`sheets.tsx`).
- 8 outils (crayon, plume, pinceau sensible à la pression, feutre, aquarelle, craie, bombe, gomme), taille et opacité, palettes du thème / perso / tirées d'une photo.
- Calques : dessin (pixels) + objets (photo avec cadres, sticker, texte) ; ordre, visibilité, opacité, dupliquer, fusionner ; annuler / refaire (30 pas, zones modifiées seulement).
- Gestes : un doigt dessine ou déplace, poignée ou deux doigts pour tourner / agrandir, deux doigts en mode dessin pour zoomer.
- Formats page / carré / story / carte postale ; 10 papiers ; modèles collage express, scrapbook, carte postale, moodboard (palette extraite des photos).
- Envois : accrocher dans la Maison (`creation:<id>` dans la pièce, `components/room/CreationFrame.tsx`), moodboard, souvenirs, couverture de lecture, photo de recette ; export PNG / partage Android.
- Dexie v3 : table `creations` (incluse dans la sauvegarde). L'ancien brouillon de dessin est converti en création au premier passage.

## Étape F : rituels (Mon jour, météo de l'humeur, lettres au futur)
- `src/rituals/` : bouton « Mon jour » sur la carte (`TodayButton.tsx`), feuille du jour (`TodaySheet.tsx`) avec météo intérieure (8 ciels), question du jour (60 questions, nom par thème : billet / pétale / pierre du jour) et « Mon ciel du mois ».
- La météo du jour se voit sur la carte (`WeatherLayer.tsx`, animations CSS, coupées si « réduire les animations ») ; réglage « Ma météo sur la carte ».
- Lettres à son futur soi (`Letters.tsx`, onglet « Lettres » de la Bibliothèque, avec le courrier de Plume) : scellées jusqu'à une date (1/3/6/12 mois ou date choisie), étiquette sur la carte quand une lettre arrive, ouverture avec sceau à briser. `?debug=1` ajoute « aujourd'hui (test) ».
- Dexie v4 : tables `days` (id = date locale) et `letters`, incluses dans la sauvegarde. Nouvelles réactions des mascottes : moodBright / moodGrey / moodStorm, dailyAnswered, letterSealed, letterOpened.

## Étape G : déco vivante, boulangerie et serre
- Déco vivante (`components/room/LivingItem.tsx`, kind `living` dans `data/items.ts`) : pile de livres, présentoir à douceurs, bocal à étoiles, plante qui pousse, boîte à lettres du temps, guirlande lumineuse. Dessinées en SVG aux couleurs du thème, elles changent avec ce qui est écrit (`lib/writing.ts`), et se débloquent avec l'écriture (règle `writing`, vérifiée par `WritingWatcher`).
- Boulangerie : « Pause thé » (`places/Tea.tsx`), minuteur doux avec tasse qui infuse ; compte à rebours visible partout, clochette à la fin.
- Serre : « Ma plante » (`places/Garden.tsx`, store `mls:garden`), qui grandit à chaque jour d'arrosage et ne fane jamais (le bouton « Un souvenir » a été retiré : doublon de l'album).
- Nouvelles réactions des mascottes : teaReady, watered.

## Étape H : saisons et météo réelles (`src/sky/`)

- **Ma ville** : pastille du ciel sur la carte → « Le ciel de ma ville ». Recherche de ville via Open-Meteo Geocoding (gratuit, sans clé). Seules les coordonnées arrondies de la ville sont envoyées, jamais le GPS. Store `mls:sky` (ville, dernière météo, préférences), rafraîchi toutes les 30 min, météo masquée après 3 h sans mise à jour (hors ligne : le village garde son ciel habituel).
- **Le ciel du village** suit la vraie météo (codes WMO → ciel dégagé, nuages, brouillard, bruine, pluie, neige, orage), réutilise les effets CSS de la météo de l'humeur (`rituals/WeatherLayer.tsx`). Choix « vraie météo / météo de mon humeur ».
- **Saisons** (`sky/astro.ts`, hémisphère sud inversé) : pétales au printemps, poussières dorées le jour et lucioles la nuit en été, feuilles en automne, givre en hiver. Désactivable.
- **Lune** calculée sur l'appareil (phase, nom, prochaine pleine lune), dessinée dans le ciel la nuit quand il est dégagé.
- **Jour / nuit** : en mode auto, suit le vrai lever et coucher du soleil de la ville (20 min de crépuscule).
- **Serre** : fleurs de la plante aux couleurs de la saison (le bouton « De saison » a été retiré : doublon du bandeau de saison des recettes).
- **Recettes** : bandeau « de saison » (produits du mois + idée de recette à écrire), badge « ❀ de saison » dans le sommaire.
- **Mascottes** : une remarque par jour sur le ciel (soleil, pluie, neige, pleine lune, nouvelle saison).
- Licence Open-Meteo : API gratuite pour usage non commercial. Si l'app devient payante ou avec pub, prévoir l'offre commerciale (ou un autre service).

## Étape I : les visiteurs des émotions (`src/visitors/`)

- 7 visiteurs (images Gemini, fonds retirés, dans `public/themes/vintage/visitors/`, empruntés par les autres thèmes) + Plume le pigeon voyageur (facteur des lettres au futur, réservé à l'étape L) :
  Pépin la mésange (joie), Miel l'ourson (gratitude), Noisette le hérisson (fatigue), Grisette la souris (tristesse), Cannelle le renardeau (inquiétude), Barnabé le blaireau (trop-plein), Mirabelle la lapine (nostalgie).
- **Qui passe ?** `guessEmotion` lit, sur l'appareil seulement, les pages du jour (Mon jour : météo, billet, note ; souvenirs, lectures, lettres, recettes) avec un petit lexique français (négations « pas / plus » ignorées) et la météo de l'humeur. Au plus une visite par jour (`mls:visitors`).
- **Toc toc** sur la carte et dans la Maison (bruitage synthétisé) → la visite : un mot, une petite attention facultative (jamais de reproche, pas de vocabulaire de thérapie), « L'accueillir à la Maison » l'installe dans la pièce (objet `visitor-<id>`, onglet Habitants du coffre). Toucher un visiteur installé : il parle.
- **Mes visiteurs** (bouton dans la Maison) : collection, silhouettes et indices pour ceux qu'on n'a pas rencontrés, réglage pour couper les visites. `?debug=1` : bouton pour faire frapper un visiteur.
- Ajouter un visiteur : une image `visitor-<id>.png` dans `assets-src/vintage/`, `npm run assets vintage`, une entrée dans `VISITORS` (data.ts) et dans `ITEMS`.

## Étape J : le mode « je suis pas ok » (`src/calm/`)

- Bouton « Pas ok » (♡) dans le dock de la carte, et lien « Pas envie d'écrire ? » dans Mon jour quand la météo du jour n'est pas lumineuse.
- Plein écran sombre et chaud : une lumière qui respire (4 s d'inspiration, 6 s d'expiration, désactivable), l'ours du thème qui arrive et s'assoit, une phrase douce toutes les 22 s (`lines.ts` : pas d'argot, pas de conseil, pas de reproche), « Un câlin » (rebond, cœur, vibration).
- Sons synthétisés (`startCalmSound` dans `lib/audio.ts`) : pluie, feu, vagues, note douce ou silence. Ils jouent même si les bruitages sont coupés (choix volontaire) et coupent l'ambiance du village pendant le moment.
- « Parler à quelqu'un » : 3114 (prévention du suicide, 24 h/24), Fil Santé Jeunes 0 800 235 236, 112. L'ours le rappelle une seule fois, après 4 minutes.
- Rien n'est écrit ni enregistré (seuls le son choisi et la respiration sont gardés, `mls:calm`). Aucun visiteur ne frappe pendant ce moment. Retour Android = revenir au village.

## Étape K : le Wrapped du mois (`src/wrapped/`)

- `monthStats(AAAA-MM)` : seulement des comptes et des titres (jours notés, météo de chaque jour, plus longue série, questions du jour, recettes, lectures, souvenirs, créations, lettres, arrosages, visiteurs). Le texte du journal n'est jamais lu pour la carte. Les visiteurs ont maintenant un petit journal (`log` dans `mls:visitors`).
- Story plein écran : intro avec la mascotte compagne, ciel du mois, pages, recette phare, lecture du mois, visiteur du mois, serre, puis l'écran de partage. Avance seule toutes les 7 s, toucher à droite / à gauche, appui long = pause, retour Android = fermer.
- Carte 1080 × 1920 dessinée sur canevas (`card.ts`) avec le papier, les couleurs et les polices du thème. Interrupteur pour masquer les titres de recette et de lecture. « Partager ma carte » : téléchargement sur le web, feuille de partage Android.
- Accès : « Mon mois … en story » sous le calendrier de Mon jour (n'importe quel mois), et bannière sur la carte la première semaine du mois pour le mois précédent (une fois, `mls:wrapped-seen`).

## Étape L : Plume, le pigeon voyageur (`src/pigeon/`)

Sans serveur ni compte : un « pli » est un petit paquet JSON compressé (deflate-raw) et encodé en base64url, préfixé `MLS1.` et terminé par un point (`codec.ts`). Plume le glisse dans un message envoyé par la feuille de partage du téléphone (WhatsApp, SMS, mail…) ; sur ordinateur sans partage, le message est copié.

- **Courrier** (Bibliothèque, 3e onglet, `?courrier=1`) : écrire une lettre (ouvrable tout de suite, demain, dans une semaine ou à une date), recevoir un pli (coller le message entier), lettres scellées, liste reçu / envoyé. Table Dexie v5 `mail`.
- **Recette** : bouton « Envoyer à quelqu’un par Plume » sur une fiche du carnet de recettes ; la recette arrive directement dans le carnet de l’autre personne (petite photo 360 px facultative).
- **Jardin à deux** (serre, `?jardin=1`) : 6 pots, 6 fleurs, chacun·e arrose une fois par jour chez soi ; le jardin voyage avec chaque pli et se fusionne (plantation la plus récente gagne, arrosages additionnés). Store `mls:pigeon` (mon identifiant, ami·es, jardins).
- Lecture prudente : taille limitée, champs validés, photo acceptée seulement en data-URL image ; on ne peut pas ouvrir son propre pli.
- Pas de lien direct qui ouvre l’appli : il faudrait un nom de domaine (App Links). On colle le message dans « Recevoir un pli ».

## Allègement (avant la V1)

- Images refaites plus légères (`scripts/optimize-assets.mjs`) : scènes 1800 px qualité 66, carte 2048 px, bâtiments 768 px, objets / mascottes / visiteurs 640 px. Différence invisible sur téléphone.
- Polices : sous-ensemble latin en woff2 seulement (`src/fonts.css`), 10 fichiers au lieu de 84.
- Écrans de démarrage et icônes Android convertis en WebP.
- Retirés : les 15 ambiances, les boutons « Un souvenir » et « De saison » de la serre, l'onglet séparé « Au futur » (fusionné dans « Lettres »), du code mort.

## Carte vivante (`src/sky/mapfx/`)

Aucune image en plus : les masques sont calculés à partir des illustrations, dans un worker (`worker.ts`, ~4 ko), une fois par session.
- `masks.ts` : eau (couleur, ou tracé de la rivière pour la carte vintage, dans `rules.ts`), dessus des choses (cimes, toits, pierres, cerisiers), herbe.
- `MapFx.tsx` : l'eau coule toujours (rides animées en CSS, masquées sur l'eau) ; neige → herbe blanchie + neige sur les arbres et les toits des bâtiments ; pluie → paysage assombri, toits et pierres qui luisent, eau plus vive.
- La météo suit la même source que les effets du ciel (`useSceneWeather`).

## Confidentialité et accessibilité

- **Politique de confidentialité** : la source unique est `src/data/privacy.ts` (affichée dans Réglages › À propos). `npm run privacy` régénère `public/privacy.html` (la page publique à donner à Google Play). `EDITOR` est à remplacer par le nom de développeur Google Play une fois choisi.
- **Effacer toutes mes données** : Réglages › À propos (double confirmation), `eraseEverything()` dans `src/lib/backup.ts`.
- **Accessibilité (WCAG 2.2 AA)** : Réglages › « Confort & accessibilité » (taille du texte auto via la taille système Android avec `@capacitor/text-zoom`, ou 100 à 150 %; réduire les animations; boutons toujours visibles; texte plus contrasté). Code dans `src/a11y/` (`useApplyA11y`, `useModal` pour les fenêtres : piège du focus, Échap, retour du focus). Couleurs de texte contrastées par thème (`--mls-leaf-ink`, accents). Alternatives aux gestes : flèches pour déplacer un objet de la maison, boutons zoom dans l'Atelier, pause du bilan du mois.
- Vérification : axe-core (`devDependencies`) sur toutes les pages et les 3 thèmes, 0 violation. À faire sur téléphone : un passage avec TalkBack.
