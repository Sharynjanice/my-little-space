# My Little Space — Architecture technique

## Stack
| Rôle | Choix | Pourquoi |
|---|---|---|
| UI | React 19 + TypeScript (strict) | composants typés, écosystème mûr |
| Build | Vite 8 (`base: './'`) | build rapide, chemins relatifs compatibles WebView |
| Style | Tailwind CSS 4 + variables CSS par thème | couleurs/typos changent avec `data-theme`, aucun code couleur dans les composants |
| Navigation | React Router 8 (`HashRouter`) | fiable dans Capacitor, pas de réécriture d'URL |
| État | Zustand 5 (+ middleware `persist`) | léger, sans boilerplate, persistance clé/valeur intégrée |
| Petits réglages | `persist` → localStorage (web) / `@capacitor/preferences` (Android) | adaptateur unique : `src/store/storage.ts` |
| Données lourdes (étape 4) | IndexedDB via Dexie | fiches des carnets, photos compressées (Blob), dessins Canvas |
| Animations | CSS keyframes (pas de dépendance ajoutée) | respiration/balancement/rebond des mascottes, glisser-déposer |
| Mobile | Capacitor 9 Android : `app` (bouton retour), `preferences`, `filesystem` + `share` (export), `splash-screen`, SystemBars (inclus dans core). Galerie via le Photo Picker système (aucune permission). | `npm run android` — voir PUBLICATION.md |

## Arborescence
```
my-little-space/
├── assets-src/<theme>/          fichiers HD bruts tels que livrés (non versionnés)
├── public/themes/<theme>/       sortie optimisée WebP (versionnée, servie par l'app)
│   ├── map/ buildings/ interiors/ mascots/ furniture/ decor/ ui/
├── scripts/optimize-assets.mjs  assets-src → public/themes (−92 % : 112 Mo → 8,4 Mo)
├── src/
│   ├── main.tsx · App.tsx · index.css
│   ├── theme/                   ← SYSTÈME DE THÈMES
│   │   ├── types.ts             ThemeId, AssetCategory
│   │   ├── themes.ts            registre vintage / sakura / mineral + repli
│   │   ├── assets.ts            manifeste des noms de fichiers + interiorFile(), mascotFile()
│   │   ├── getThemeAsset.ts     getThemeAsset(theme, category, filename) — seul point d'URL
│   │   ├── useThemeAsset.ts     hook lié au thème courant
│   │   └── ThemeProvider.tsx    applique data-theme + couleur de barre système
│   ├── data/buildings.ts        5 bâtiments : positions %, hitbox, clé d'intérieur
│   ├── store/
│   │   ├── storage.ts           adaptateur de persistance (localStorage → Preferences)
│   │   └── useSettingsStore.ts  thème, mode jour/nuit (auto | day | night)
│   │   (étape 3) useRoomStore.ts      disposition du cottage, objets débloqués
│   │   (étape 3) useMascotStore.ts    mascottes actives
│   │   (étape 4) db.ts + repos/       Dexie : recipes, readings, scrapbook, studio
│   ├── hooks/                   useIsNight, usePreloadImages, useDebugMode
│   ├── components/
│   │   ├── ui/                  IconButton (≥48 px), Toast
│   │   ├── layout/ScreenFrame   gabarit plein écran + zones sûres Android
│   │   ├── map/                 SceneViewport (panoramique 3:4), WorldMap, BuildingHotspot
│   │   (étape 2) interior/      DayNightScene (fondu), Hotspot pulsant
│   │   (étape 3) room/ mascots/ Inventaire, objets déplaçables, Mascot animée
│   │   (étape 4) notebook/      NotebookPager (swipe), éditeurs, Canvas, compression photo
│   └── screens/                 BootGate, MapScreen, InteriorScreen
│       (étape 4) RecipeBook, ReadingJournal, Scrapbook, Studio
├── capacitor.config.ts · assets/ (sources icône + splash)
├── android/                     projet Android Studio (généré par Capacitor, versionné)
└── src/platform/                native.ts (isNative), backButton.ts (pile de retours Android)
```

## Système de thèmes
- **Images** : `getThemeAsset('vintage', 'buildings', 'building-cottage.png')` → `./themes/vintage/buildings/building-cottage.webp`. Les composants utilisent les noms du cahier des charges (`.png`/`.jpeg`) ; l'extension servie (`.webp`) est gérée à un seul endroit.
- **Couleurs** : chaque thème redéfinit `--mls-parchment`, `--mls-ink`, `--mls-accent`… dans `index.css`, exposées en classes Tailwind (`bg-parchment`, `text-ink`…).
- **Coordonnées** : positions des bâtiments et hotspots en % de l'image 1752×2336, partagées par tous les thèmes.
- **Ajouter sakura** : déposer les fichiers dans `assets-src/sakura/`, `npm run assets -- sakura`, passer `status: 'available'` dans `themes.ts`. Un thème pas encore livré retombe sur vintage.

## Navigation (étape 2 : /b/:id/carnet ajouté)
```
/              Carte du village
/b/:id         Intérieur (cottage | bakery | bookshop | greenhouse | atelier)
/b/:id/carnet  carnet du bâtiment (squelette ; fiches + balayage à l’étape 4)
```
Bouton « retour » de l'app = retour carte ; bouton retour Android branché à l'étape 5.

## Persistance (règle)
- Réglages + disposition de la pièce + déblocages → store Zustand persisté (quelques Ko).
- Fiches, photos, dessins → IndexedDB (photos redimensionnées ~1600 px, JPEG/WebP 0,8 avant stockage).
- Clés versionnées (`version` dans `persist`) pour migrer sans perte, et une couche `repos/` qui permettra d'ajouter plus tard un cloud/auth sans toucher aux écrans.
