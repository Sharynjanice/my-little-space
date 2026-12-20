import { useEffect, useState } from 'react'
import { Sheet } from '@/atelier/ui'
import { toast } from '@/components/ui/Toast'
import { playSfx } from '@/lib/audio'
import { haptic } from '@/lib/haptics'
import { emitMascotEvent } from '@/lib/mascotEvents'
import { TEAS, useTeaStore } from './stores'

const fmt = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

function useNow(active: boolean) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!active) return
    const t = window.setInterval(() => setNow(Date.now()), 500)
    return () => window.clearInterval(t)
  }, [active])
  return now
}

function Cup({ color, progress, steaming }: { color: string; progress: number; steaming: boolean }) {
  // la tasse se remplit de couleur au fil de l'infusion
  const level = 64 - progress * 22
  return (
    <svg viewBox="0 0 120 120" className="mx-auto h-44 w-44" aria-hidden>
      {steaming &&
        [44, 60, 76].map((x, i) => (
          <path key={x} className="tea-steam" style={{ animationDelay: `${i * 0.7}s` }} d={`M${x} 40c-6-8 6-12 0-22`} fill="none" stroke="var(--mls-ink)" strokeOpacity=".3" strokeWidth="3" strokeLinecap="round" />
        ))}
      <ellipse cx="60" cy="104" rx="46" ry="7" fill="var(--mls-ink)" opacity=".1" />
      <path d="M92 60c18-2 18 26-2 26" fill="none" stroke="#e9dcc6" strokeWidth="7" />
      <path d="M22 44h76v22c0 22-16 36-38 36S22 88 22 66z" fill="#fbf6ea" stroke="var(--mls-ink)" strokeOpacity=".2" strokeWidth="1.5" />
      <clipPath id="cup-in">
        <path d="M25 47h70v19c0 20-15 33-35 33S25 86 25 66z" />
      </clipPath>
      <rect x="20" y={level} width="80" height="60" fill={color} clipPath="url(#cup-in)" style={{ transition: 'y 1s linear, fill 1s' }} />
      <ellipse cx="60" cy="46" rx="36" ry="5" fill="none" stroke="var(--mls-ink)" strokeOpacity=".15" />
      <path d="M30 56c0 14 4 22 10 28" stroke="#fff" strokeOpacity=".5" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  )
}

/** Pause thé : un minuteur doux, la tasse infuse, une clochette à la fin. */
export function TeaSheet({ onClose }: { onClose: () => void }) {
  const { endsAt, total, tea, start, stop } = useTeaStore()
  const now = useNow(!!endsAt)
  const [pick, setPick] = useState(TEAS[0].id)
  const t = TEAS.find((x) => x.id === (endsAt ? tea : pick)) ?? TEAS[0]
  const left = endsAt ? endsAt - now : 0
  const progress = endsAt ? 1 - left / total : 0
  return (
    <Sheet title="Pause thé" onClose={onClose} tall>
      <Cup color={t.color} progress={progress} steaming={!!endsAt} />
      {endsAt ? (
        <div className="space-y-3 pb-2 text-center">
          <p className="font-serif text-5xl tabular-nums text-ink">{fmt(left)}</p>
          <p className="font-hand text-lg text-ink-soft">{t.label} en train d’infuser. Rien d’autre à faire.</p>
          <p className="font-hand text-base text-ink-soft">Tu peux te promener dans le village, je te préviens.</p>
          <button type="button" onClick={stop} className="min-h-12 rounded-full bg-paper px-6 font-serif text-lg text-ink ring-1 ring-ink/15">
            Arrêter
          </button>
        </div>
      ) : (
        <div className="space-y-3 pb-2">
          <div className="flex flex-wrap justify-center gap-1.5">
            {TEAS.map((x) => (
              <button key={x.id} type="button" aria-pressed={pick === x.id} onClick={() => setPick(x.id)} className={`flex min-h-11 items-center gap-2 rounded-full px-3.5 font-hand text-lg text-ink ring-1 ${pick === x.id ? 'bg-accent/20 ring-accent' : 'bg-parchment/70 ring-ink/10'}`}>
                <span className="size-3.5 rounded-full" style={{ background: x.color }} />
                {x.label} · {x.minutes} min
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              start(t.minutes, t.id)
              playSfx('pop')
              haptic.tap()
            }}
            className="min-h-12 w-full rounded-full bg-accent font-serif text-lg text-paper shadow-cozy active:scale-95"
          >
            Lancer l’infusion
          </button>
        </div>
      )}
    </Sheet>
  )
}

/** Petit compte à rebours visible partout pendant l'infusion ; clochette à la fin. */
export function TeaTimerPill({ onOpen }: { onOpen?: () => void }) {
  const { endsAt, stop } = useTeaStore()
  const now = useNow(!!endsAt)
  const left = endsAt ? endsAt - now : 0
  useEffect(() => {
    if (endsAt && left <= 0) {
      stop()
      playSfx('chime')
      haptic.success()
      toast('Ton thé est prêt ✿ Prends-le pendant qu’il est chaud.')
      emitMascotEvent('teaReady')
    }
  }, [endsAt, left, stop])
  if (!endsAt || left <= 0) return null
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Thé en train d’infuser, encore ${fmt(left)}`}
      className="fixed bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] right-3 z-[450] flex min-h-11 items-center gap-1.5 rounded-full bg-paper/95 px-3 font-hand text-lg tabular-nums text-ink shadow-cozy ring-1 ring-ink/10"
    >
      <span aria-hidden>☕︎</span>
      {fmt(left)}
    </button>
  )
}
