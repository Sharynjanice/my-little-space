import { useMemo } from 'react'
import { getBuildings } from '@/data/buildings'
import { useSettingsStore } from '@/store/useSettingsStore'
import { LAYOUTS } from '@/theme/layouts'
import { resolveTheme } from '@/theme/themes'

/** Mise en page du thème courant (taille des scènes, échelle des objets…). */
export function useThemeLayout() {
  const theme = resolveTheme(useSettingsStore((s) => s.theme))
  return LAYOUTS[theme]
}

/** Bâtiments placés selon le thème courant. */
export function useBuildings() {
  const theme = useSettingsStore((s) => s.theme)
  return useMemo(() => getBuildings(theme), [theme])
}

/** Un bâtiment placé selon le thème courant. */
export function useBuilding(id: string | undefined) {
  return useBuildings().find((b) => b.id === id)
}
