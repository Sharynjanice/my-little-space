import type { AssetCategory, ThemeId } from './types'
import { THEMES, resolveTheme } from './themes'

/**
 * Extension réellement servie. Les fichiers sources (.png / .jpeg) sont convertis en .webp
 * par `npm run assets` ; le code garde les noms d'origine du cahier des charges.
 */
const SERVED_EXT = '.webp'

/**
 * Chargeur de thème dynamique — SEUL point d'entrée pour une URL d'image.
 * getThemeAsset('vintage', 'buildings', 'building-cottage.png')
 *   → './themes/vintage/buildings/building-cottage.webp'
 */
export function getThemeAsset(theme: ThemeId, category: AssetCategory, filename: string): string {
  const own = resolveTheme(theme)
  const t = THEMES[own].borrow?.[category] ?? own
  const served = filename.replace(/\.(png|jpe?g|webp)$/i, SERVED_EXT)
  return `${import.meta.env.BASE_URL}themes/${t}/${category}/${served}`
}
