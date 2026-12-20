# Publier My Little Space sur Google Play

## 0. Prérequis sur ton ordinateur
- **Node.js 24+** (exigé par Capacitor 9) : https://nodejs.org
- **Android Studio** récent (2026.1.4+), qui installe le SDK Android et le JDK.
- Les plugins Capacitor compilent en Java 21 : `android/settings.gradle` contient le plugin `foojay-resolver-convention` (1.0.0), qui télécharge ce JDK tout seul au premier build si l'ordinateur ne l'a pas (connexion Internet nécessaire la première fois).
- Un **compte développeur Google Play** (25 $ une fois).

## 1. Construire et ouvrir le projet Android
```bash
npm install
npm run android        # build web → cap sync android → ouvre Android Studio
```
Dans Android Studio : brancher un téléphone (mode développeur + débogage USB) ou lancer un émulateur, puis ▶︎ Run.
Après chaque modification du code web : `npm run android:sync` (pas besoin de rouvrir Android Studio).

## 2. Ce qui est déjà prêt
| Élément | Réglage |
|---|---|
| Identifiant | `com.mylittlespace.app` — **à choisir définitivement avant la 1re publication** (`capacitor.config.ts` + `android/app/build.gradle` → `applicationId`) |
| SDK | minSdk 26 (Android 8), compile/target SDK 37 — au-dessus du minimum Google Play (API 36 depuis le 31 août 2026) |
| Permissions | **INTERNET uniquement**. Les photos passent par le sélecteur système Android (Photo Picker) : aucune permission galerie, donc pas de déclaration « photos et vidéos » à justifier. |
| Stockage | Réglages → SharedPreferences natives ; carnets/photos → IndexedDB (persistant). `allowBackup` actif : sauvegarde Google automatique de l'appareil. |
| Bouton retour | ferme feuille/menu/visionneuse → quitte le mode déco → écran précédent → carte → met l'app en arrière-plan |
| Barres système | edge-to-edge, icônes sombres sur parchemin, zones sûres respectées |
| Icône & splash | générés depuis `assets/` (`npm run icons` pour régénérer) |
| Export d'image | feuille de partage Android (Galerie, Drive, messagerie…) |

## 3. Version et signature
1. À chaque mise à jour, incrémenter dans `android/app/build.gradle` : `versionCode` (entier +1) et `versionName` (ex. "1.0.1").
2. Android Studio → **Build › Generate Signed App Bundle / APK › Android App Bundle**.
3. Créer une clé d'upload (`.jks`) — **la sauvegarder hors du projet avec son mot de passe** (jamais dans git).
4. Variante **release** → fichier `android/app/release/app-release.aab`.
5. Dans la Play Console, activer **Play App Signing** (par défaut) et téléverser le `.aab`.

## 4. Fiche Play Store à préparer
- Icône 512×512 (partir de `assets/icon-only.png`), bannière 1024×500, au moins 2 captures téléphone (portrait).
- Description courte (80 car.) et longue.
- **Sécurité des données** : le journal, les photos et les créations restent sur l'appareil (non collectés). Seule exception à déclarer prudemment : si la météo réelle est activée, le nom de ville tapé et les coordonnées de la ville sont envoyés à Open-Meteo pour obtenir la prévision. Déclarer « Position approximative » collectée, traitée de façon éphémère, non partagée, facultative (l'utilisateur choisit), pour « Fonctionnalités de l'appli ». Chiffrement en transit : oui (HTTPS). Suppression des données : oui (Réglages › Effacer toutes mes données). Lien de la politique : héberger `privacy.html`.
- **Politique de confidentialité** : une URL publique (une simple page suffit : « aucune donnée collectée, tout est stocké localement »).
- Classification du contenu (questionnaire), public cible, catégorie (ex. Style de vie).

## 5. Tests obligatoires pour un nouveau compte personnel
Les comptes personnels créés après le 13 novembre 2023 doivent faire un **test fermé avec au moins 12 testeurs inscrits pendant 14 jours d'affilée** avant de pouvoir demander l'accès à la production. Conseil : lancer ce test fermé dès que la version est stable.

Ordre conseillé : Test interne (toi) → Test fermé (12+ testeurs, 14 jours) → Production.

## 6. Avant d'envoyer : checklist rapide sur téléphone
- [ ] Première ouverture : splash → carte sans écran blanc
- [ ] Jour/nuit + mode auto, réglage conservé après fermeture complète de l'app
- [ ] Décoration de la Maison conservée après redémarrage
- [ ] Photo depuis la galerie dans chaque carnet
- [ ] Export d'un croquis via le partage
- [ ] Bouton retour Android à chaque écran
- [ ] Mode avion : tout fonctionne (aucune ressource en ligne)
