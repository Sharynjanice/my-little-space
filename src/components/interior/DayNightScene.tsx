import { WindowWeather } from '@/sky/mapfx/WindowWeather'
import { interiorFile } from '@/theme/assets'
import { useThemeAsset } from '@/theme/useThemeAsset'

interface Props {
  interiorKey: string
  isNight: boolean
  alt: string
}

/**
 * Les deux versions (jour + nuit) sont empilées et alignées au pixel ; on fait varier
 * uniquement l'opacité de la version nuit (transition 0,4 s du cahier des charges).
 * Aucun rechargement d'image au moment de la bascule → fondu parfaitement fluide.
 */
export function DayNightScene({ interiorKey, isNight, alt }: Props) {
  const asset = useThemeAsset()
  const cls = 'absolute inset-0 h-full w-full select-none object-cover'
  return (
    <>
      <img src={asset('interiors', interiorFile(interiorKey, false))} alt={isNight ? '' : alt} draggable={false} className={cls} />
      <img
        src={asset('interiors', interiorFile(interiorKey, true))}
        alt={isNight ? alt : ''}
        aria-hidden={!isNight}
        draggable={false}
        className={`${cls} transition-opacity duration-[400ms] ease-in-out ${isNight ? 'opacity-100' : 'opacity-0'}`}
      />
      <WindowWeather interiorKey={interiorKey} isNight={isNight} />
    </>
  )
}
