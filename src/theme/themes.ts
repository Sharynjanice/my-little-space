import type { ThemeDefinition, ThemeId } from './types'

/**
 * Registre des thèmes. Pour ajouter un thème :
 *  1. déposer les fichiers bruts dans assets-src/<theme>/ (mêmes noms que vintage, ou une règle RENAMES)
 *     et sa mise en page dans theme/layouts.ts si la carte / les intérieurs diffèrent
 *  2. `npm run assets -- sakura`
 *  3. passer son status à 'available' et définir ses couleurs dans index.css ([data-theme="sakura"])
 * Aucune modification du code métier n'est nécessaire.
 */
export const THEMES: Record<ThemeId, ThemeDefinition> = {
  vintage: { id: 'vintage', label: 'Vintage aquarelle', status: 'available', statusBarColor: '#f3ead8', systemBarsStyle: 'LIGHT' },
  sakura: { id: 'sakura', label: 'Sakura', status: 'available', statusBarColor: '#fdf0f2', systemBarsStyle: 'LIGHT', borrow: { visitors: 'vintage' } },
  mineral: { id: 'mineral', label: 'Îlot minéral', status: 'available', statusBarColor: '#f4efe6', systemBarsStyle: 'LIGHT', borrow: { mascots: 'vintage', ui: 'vintage', visitors: 'vintage' } },
}

export const DEFAULT_THEME: ThemeId = 'vintage'

/** Renvoie un thème utilisable : retombe sur vintage si le thème demandé n'est pas encore livré. */
export function resolveTheme(theme: ThemeId): ThemeId {
  return THEMES[theme]?.status === 'available' ? theme : DEFAULT_THEME
}
