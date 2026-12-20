/*
 * Politique de confidentialité : une seule source pour l'app (PrivacyText) et la page publique
 * public/privacy.html (régénérée par `npm run privacy`, URL à donner à Google Play).
 * EDITOR : à remplacer par le nom de développeur Google Play une fois choisi.
 */
export const PRIVACY_UPDATED = '14 décembre 2026'
export const EDITOR = 'Sharyn (projet indépendant, publié à titre personnel)'
export const CONTACT = 'sharynjace98@gmail.com'

export interface PrivacySection {
  title: string
  /** paragraphes ; une ligne commençant par « • » devient un élément de liste */
  body: string[]
}

export const PRIVACY: PrivacySection[] = [
  {
    title: 'En bref',
    body: [
      'My Little Space est un carnet intime : tout ce que vous y écrivez, dessinez, photographiez ou décorez reste sur votre appareil. L’éditeur n’a accès à aucune de vos données.',
      '• Aucun compte, aucune publicité, aucun outil de statistiques, de mesure d’audience ou de suivi, aucun cookie.',
      '• Aucune donnée n’est vendue, louée ni partagée.',
      '• Deux fonctions facultatives font sortir une information de l’appareil, et seulement quand vous les utilisez : la météo de votre ville (service Open-Meteo) et les plis de Plume (lettres, recettes, jardin à deux), que vous envoyez vous-même avec l’application de messagerie de votre choix.',
    ],
  },
  {
    title: 'Qui est responsable de l’application',
    body: [
      `L’application est publiée par ${EDITOR}, qui est responsable du traitement au sens du RGPD. Contact : ${CONTACT}.`,
      'Comme l’application ne transmet aucune donnée à l’éditeur, celui-ci ne réalise aucun traitement de vos données personnelles au sens du Règlement général sur la protection des données (RGPD). Les données restent sous votre seul contrôle, sur votre appareil. Le seul cas où l’éditeur reçoit une donnée vous concernant est celui où vous lui écrivez (voir « Nous contacter »).',
    ],
  },
  {
    title: 'Ce qui est enregistré sur votre appareil',
    body: [
      'Pour fonctionner, l’application conserve dans son espace de stockage privé (une base de données locale et les préférences de l’application), sur votre téléphone uniquement :',
      '• vos carnets : recettes, fiches de lecture et citations, souvenirs et album, moodboard ;',
      '• vos photos choisies (copiées en version compressée), vos créations et brouillons de l’Atelier ;',
      '• vos rituels : météo de l’humeur et réponse à la question du jour, lettres à votre futur moi ;',
      '• le courrier de Plume (plis envoyés et reçus) et les jardins à deux ;',
      '• la décoration de la Maison, les objets débloqués, les visiteurs rencontrés, votre plante ;',
      '• le prénom ou surnom que vous indiquez, votre mascotte compagne et vos réglages (thème, sons, vibrations, jour et nuit) ;',
      '• si vous l’avez choisie, la ville de la météo et la dernière météo reçue.',
      'Ces données ne sont envoyées à aucun serveur. Elles sont protégées par l’isolement des applications d’Android : aucune autre application ne peut les lire. L’application ne les chiffre pas elle-même : un verrouillage de l’écran (code, empreinte) protège votre appareil si vous le perdez.',
      'Les textes de vos carnets sont analysés uniquement sur l’appareil, par exemple pour choisir quel petit visiteur frappe à la porte ou pour calculer le bilan du mois. Rien de ce traitement ne quitte l’appareil.',
    ],
  },
  {
    title: 'Météo de votre ville (facultatif)',
    body: [
      'Si vous choisissez une ville pour que le village suive la vraie météo, l’application interroge le service Open-Meteo, édité par OpenMeteo GmbH (Suisse) :',
      '• lors de la recherche, le nom de ville que vous tapez ;',
      '• ensuite, uniquement les coordonnées de la ville choisie (et non la position de votre téléphone), pour obtenir la météo, le lever et le coucher du soleil.',
      'Aucun identifiant, aucun prénom ni aucun contenu de vos carnets n’est envoyé. Comme pour toute connexion à Internet, Open-Meteo reçoit l’adresse IP de votre connexion. Selon ses conditions, ces journaux techniques servent à la maintenance et à la prévention des abus et sont effacés après 90 jours. Les échanges sont chiffrés (HTTPS). La Suisse bénéficie d’une décision d’adéquation de la Commission européenne.',
      'Ces requêtes ne sont faites que si vous l’avez demandé. Le bouton « Oublier ma ville » les arrête toutes. Les données météo sont fournies par Open-Meteo.com sous licence CC BY 4.0.',
    ],
  },
  {
    title: 'Plume : lettres, recettes et jardin à deux (facultatif)',
    body: [
      'Plume ne passe par aucun serveur de l’éditeur. Quand vous confiez un pli à Plume, l’application prépare un message texte et ouvre la feuille de partage de votre téléphone : c’est vous qui choisissez l’application qui l’envoie (WhatsApp, SMS, e-mail…) et le destinataire.',
      'Un pli contient : le texte de votre lettre, ou la recette (et sa petite photo si vous la joignez), un petit mot facultatif, le prénom que vous avez indiqué dans l’application, le prénom du destinataire tel que vous l’avez écrit, un identifiant aléatoire de l’application (qui ne permet pas de vous identifier), la date, et l’état de votre jardin à deux avec cette personne.',
      'Le code du pli est compressé, mais il n’est pas chiffré : toute personne qui reçoit ou voit le message peut le lire. Une fois envoyé, le message est soumis aux règles de l’application de messagerie utilisée. N’y mettez pas d’informations que vous ne confieriez pas à cette messagerie.',
      'Quand vous recevez un pli, il est vérifié puis rangé dans l’application, sur votre appareil uniquement.',
    ],
  },
  {
    title: 'Photos, fichiers et presse-papiers',
    body: [
      'Les photos sont choisies par vous dans le sélecteur de photos d’Android. L’application ne demande pas l’accès à votre galerie et ne voit que les photos que vous sélectionnez.',
      'Les fichiers que vous exportez (sauvegarde, créations, carte du mois) sont enregistrés ou partagés là où vous le décidez, via le système.',
      'Le presse-papiers n’est lu que lorsque vous touchez « Coller » pour recevoir un pli. Il n’est rempli que lorsque l’application copie un pli à votre demande.',
    ],
  },
  {
    title: 'Sauvegardes',
    body: [
      'Le fichier de sauvegarde que vous créez contient toutes vos données, en clair. Vous choisissez où le ranger (Drive, ordinateur…) : l’application ne l’envoie nulle part d’elle-même. Gardez-le en lieu sûr.',
      'Selon les réglages de votre appareil, la sauvegarde automatique d’Android peut copier les données de l’application dans votre compte Google. Ce service est géré par Google, selon ses propres règles, et peut être désactivé dans les réglages d’Android.',
    ],
  },
  {
    title: 'Permissions Android',
    body: [
      '• Accès à Internet : uniquement pour la météo de votre ville, si vous l’activez.',
      '• Vibrations : pour de petites vibrations de confirmation, désactivables dans « Mon carnet de bord ».',
      'L’application ne demande ni la localisation, ni les contacts, ni l’appareil photo, ni le micro, ni l’accès à vos fichiers ou à votre galerie.',
    ],
  },
  {
    title: 'Le mode « Je suis pas ok » et le bilan du mois',
    body: [
      'Le mode « Je suis pas ok » n’enregistre rien sur son utilisation, à part le son d’ambiance choisi. Les numéros d’aide (3114, Fil Santé Jeunes, 112) ouvrent l’application téléphone de votre appareil ; l’application ne sait pas si vous appelez. My Little Space n’est pas un dispositif médical et ne remplace pas un professionnel de santé.',
      'Le bilan du mois est calculé sur l’appareil. La carte à partager ne contient jamais le texte de vos carnets ; vous pouvez aussi en masquer les titres. Elle ne sort de l’appareil que si vous la partagez.',
    ],
  },
  {
    title: 'Enfants et adolescents',
    body: [
      'L’application ne collecte aucune donnée, y compris auprès des mineurs. Pour Plume, nous conseillons aux plus jeunes de n’envoyer des plis qu’à des personnes qu’ils connaissent, comme pour n’importe quel message.',
    ],
  },
  {
    title: 'Vos droits',
    body: [
      'Vos données étant uniquement sur votre appareil, vous exercez vous-même vos droits, à tout moment et sans délai :',
      '• accès et portabilité : tout est visible dans l’application, et la sauvegarde vous en remet une copie complète, dans un format ouvert (JSON) ;',
      '• rectification : modifiez n’importe quelle fiche ;',
      '• effacement : supprimez une fiche, utilisez « Effacer toutes mes données » dans « Mon carnet de bord », ou désinstallez l’application ;',
      '• opposition : n’activez pas la météo ou touchez « Oublier ma ville », et n’utilisez pas Plume.',
      'Pour les données traitées par Open-Meteo ou par une messagerie, adressez-vous à ces services. Vous pouvez aussi déposer une réclamation auprès de la CNIL (www.cnil.fr) ou de l’autorité de protection des données de votre pays.',
    ],
  },
  {
    title: 'Durée de conservation',
    body: [
      'Vos données restent sur votre appareil tant que vous gardez l’application, ou jusqu’à ce que vous les effaciez. Désinstaller l’application, ou effacer ses données dans les réglages d’Android, les supprime définitivement de l’appareil (pensez à créer une sauvegarde avant).',
    ],
  },
  {
    title: 'Sécurité',
    body: [
      'Sans serveur ni compte, il n’existe aucune base de données centrale qui pourrait fuiter. Les plis reçus sont vérifiés avant d’être ouverts (taille, format, contenu). Les échanges avec Open-Meteo sont chiffrés.',
    ],
  },
  {
    title: 'Modifications de cette politique',
    body: [
      'Si cette politique change, la nouvelle version est publiée ici et dans l’application, avec sa date de mise à jour. Aucun changement ne pourra introduire une collecte de données sans que vous en soyez clairement informé·e au préalable.',
    ],
  },
  {
    title: 'Nous contacter',
    body: [
      `Pour toute question sur cette politique ou sur l’application : ${CONTACT}.`,
      'Si vous nous écrivez, votre adresse e-mail et votre message servent uniquement à vous répondre. Ils sont supprimés une fois votre demande traitée, au plus tard 12 mois après le dernier échange.',
    ],
  },
]

/** Résumé anglais pour la page publique (Google Play est consulté partout). */
export const PRIVACY_EN = [
  'My Little Space is a private journal: everything you write, draw, photograph or decorate stays on your device. The developer has no access to your data. There is no account, no advertising, no analytics, no tracking and no cookies, and no data is ever sold or shared.',
  'Two optional features send information off the device, only when you use them: (1) local weather, which sends the city name you search for and then only that city’s coordinates to Open-Meteo (OpenMeteo GmbH, Switzerland; server logs including IP addresses are deleted after 90 days); (2) “Plume” letters, recipes and shared garden, which you send yourself through the messaging app of your choice. A Plume message contains its content, the first names you entered and a random app identifier; it is compressed but not encrypted.',
  'Photos are picked through the Android photo picker; the app has no gallery access. The clipboard is only read when you tap “Paste”. Backups are files you store wherever you choose. Android Auto Backup may copy app data to your Google account depending on your settings. Permissions: Internet (weather only) and vibration.',
  'You can view, export, edit and delete all of your data in the app at any time (“Erase all my data”, or uninstall). Contact: ' + CONTACT + '.',
]
