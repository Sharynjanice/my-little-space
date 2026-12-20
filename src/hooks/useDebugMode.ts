/** Mode réglage : ajoutez ?debug=1 à l'URL (ou #/?debug=1) pour afficher les zones tactiles. */
export const isDebugMode = () =>
  /[?&]debug=1\b/.test(window.location.search + window.location.hash)
