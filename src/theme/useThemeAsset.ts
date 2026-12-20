import { useCallback } from 'react'
import { useSettingsStore } from '@/store/useSettingsStore'
import { getThemeAsset } from './getThemeAsset'
import type { AssetCategory } from './types'

/** Hook pratique : lie getThemeAsset au thème courant du store. */
export function useThemeAsset() {
  const theme = useSettingsStore((s) => s.theme)
  return useCallback(
    (category: AssetCategory, filename: string) => getThemeAsset(theme, category, filename),
    [theme],
  )
}
