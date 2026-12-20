import { useEffect, type ReactNode } from 'react'
import { useSettingsStore } from '@/store/useSettingsStore'
import { SystemBars, SystemBarsStyle } from '@capacitor/core'
import { isNative } from '@/platform/native'
import { THEMES, resolveTheme } from './themes'
import { useApplyA11y } from '@/a11y/useA11y'

/**
 * Applique le thème courant : attribut data-theme sur <html> (→ variables CSS de index.css)
 * et couleur de la barre système. Les couleurs Tailwind (bg-parchment, text-ink…) suivent.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = resolveTheme(useSettingsStore((s) => s.theme))
  useApplyA11y()
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEMES[theme].statusBarColor)
    if (isNative)
      void SystemBars.setStyle({ style: THEMES[theme].systemBarsStyle === 'DARK' ? SystemBarsStyle.Dark : SystemBarsStyle.Light })
  }, [theme])

  return <>{children}</>
}
