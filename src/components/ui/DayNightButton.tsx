import { useEffect, useRef, useState } from 'react'
import { IconButton } from './IconButton'
import { toast } from './Toast'
import { useIsNight } from '@/hooks/useIsNight'
import { useSettingsStore, type DayNightMode } from '@/store/useSettingsStore'
import { useBackHandler } from '@/platform/backButton'
import { haptic } from '@/lib/haptics'
import { playSfx } from '@/lib/audio'
import { useSkyStore } from '@/sky/store'

const OPTIONS: { mode: DayNightMode; label: string; hint: string }[] = [
  { mode: 'auto', label: 'Automatique', hint: 'suit l’heure (nuit 19 h – 7 h)' },
  { mode: 'day', label: 'Toujours jour', hint: '' },
  { mode: 'night', label: 'Toujours nuit', hint: '' },
]

/**
 * ui-icon-day-night :
 *  - toucher court → bascule jour/nuit (choix manuel, mémorisé)
 *  - appui long (0,5 s) → menu Automatique / Toujours jour / Toujours nuit
 */
export function DayNightButton() {
  const isNight = useIsNight()
  const mode = useSettingsStore((s) => s.dayNightMode)
  const setMode = useSettingsStore((s) => s.setDayNightMode)
  const followsSun = useSkyStore((s) => s.followSun && !!s.city)
  const [menuOpen, setMenuOpen] = useState(false)
  useBackHandler(menuOpen, () => setMenuOpen(false))
  const timer = useRef<number | undefined>(undefined)
  const longPressed = useRef(false)

  const startPress = () => {
    longPressed.current = false
    timer.current = window.setTimeout(() => {
      longPressed.current = true
      haptic.select()
      setMenuOpen(true)
    }, 500)
  }
  const cancelPress = () => window.clearTimeout(timer.current)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const onClick = () => {
    if (longPressed.current) return // l'appui long a déjà ouvert le menu
    const wasAuto = mode === 'auto'
    playSfx('tick')
    // bascule à partir de ce qui est affiché (le vrai soleil peut différer de 19 h – 7 h)
    setMode(isNight ? 'day' : 'night')
    toast(`${isNight ? 'Bonjour ☀︎' : 'Bonne nuit ☾'}${wasAuto ? ' · appui long pour le mode auto' : ''}`)
  }

  return (
    <div className="relative">
      <IconButton
        icon="dayNight"
        label={isNight ? 'Passer en jour' : 'Passer en nuit'}
        onClick={onClick}
        onPointerDown={startPress}
        onPointerUp={cancelPress}
        onPointerLeave={cancelPress}
        onContextMenu={(e) => {
          e.preventDefault()
          setMenuOpen(true)
        }}
      />
      {mode === 'auto' && (
        <span aria-hidden className="pointer-events-none absolute bottom-0 right-0 grid size-4 place-items-center rounded-full bg-leaf font-hand text-xs leading-none text-paper shadow-cozy">
          A
        </span>
      )}
      {menuOpen && (
        <>
          <button type="button" aria-label="Fermer le menu" className="fixed inset-0 z-[400] cursor-default" onClick={() => setMenuOpen(false)} />
          <div role="menu" data-keep-chrome className="paper-card absolute right-0 top-12 z-[401] w-60 p-1.5">
            {OPTIONS.map((o) => (
              <button
                key={o.mode}
                type="button"
                role="menuitemradio"
                aria-checked={mode === o.mode}
                onClick={() => {
                  setMode(o.mode)
                  setMenuOpen(false)
                }}
                className={`flex min-h-12 w-full flex-col justify-center rounded-[10px] px-3 text-left transition-colors ${mode === o.mode ? 'bg-accent/15' : 'active:bg-ink/5'}`}
              >
                <span className="font-serif text-lg leading-tight text-ink">
                  {mode === o.mode ? '✓ ' : ''}
                  {o.label}
                </span>
                {(o.mode === 'auto' && followsSun ? 'suit le vrai soleil de ta ville' : o.hint) && (
                  <span className="font-hand text-base leading-tight text-ink-soft">{o.mode === 'auto' && followsSun ? 'suit le vrai soleil de ta ville' : o.hint}</span>
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
