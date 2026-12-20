import type { CapacitorConfig } from '@capacitor/cli'

/**
 * ⚠️ appId = identifiant définitif sur Google Play (impossible à changer après la
 * première publication). Remplace-le si tu as un nom de domaine, ex. 'fr.tondomaine.mylittlespace'.
 */
const config: CapacitorConfig = {
  appId: 'com.mylittlespace.app',
  appName: 'My Little Space',
  webDir: 'dist',
  android: {
    backgroundColor: '#f3ead8',
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: false, // masqué par l'app quand la carte est prête (BootGate)
      backgroundColor: '#f3ead8',
      showSpinner: false,
    },
    SystemBars: {
      insetsHandling: 'native', // env(safe-area-inset-*) fiables, y compris vieux WebView
      style: 'LIGHT', // icônes sombres sur fond parchemin (ajusté par thème au démarrage)
    },
  },
}

export default config
