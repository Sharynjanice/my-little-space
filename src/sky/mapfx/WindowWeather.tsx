import type { CSSProperties } from 'react'
import { useSettingsStore } from '@/store/useSettingsStore'
import { resolveTheme } from '@/theme/themes'
import { getThemeAsset } from '@/theme/getThemeAsset'
import { interiorFile } from '@/theme/assets'
import { BIG_FLAKES, DROPS, WeatherEffects } from '@/rituals/WeatherLayer'
import { GLASS } from './rules'
import { useFx, useSceneWeather } from './useMapFx'

/**
 * La météo du dehors, vue à travers les vitres d'un intérieur : neige qui tombe, pluie, brume, soleil.
 * Les vitres sont repérées dans l'illustration de jour (même dessin la nuit), une fois par session.
 */
export function WindowWeather({ interiorKey, isNight }: { interiorKey: string; isNight: boolean }) {
  const theme = resolveTheme(useSettingsStore((s) => s.theme))
  const weather = useSceneWeather()
  const rule = GLASS[theme]?.[interiorKey]
  const src = getThemeAsset(theme, 'interiors', interiorFile(interiorKey, false))
  const fx = useFx(src, { kind: 'glass', glass: rule }, !!rule && !!weather)
  if (!weather || !fx.glass) return null
  const style = {
    '--wx-drops': DROPS,
    '--wx-flakes': BIG_FLAKES,
    maskImage: `url(${fx.glass})`,
    WebkitMaskImage: `url(${fx.glass})`,
  } as CSSProperties
  return (
    <div className="wx wx-glass" aria-hidden style={style} data-weather={weather}>
      <span className={`wx-glass-wash is-${weather}${isNight ? ' is-night' : ''}`} />
      <WeatherEffects weather={weather} isNight={isNight} />
    </div>
  )
}
