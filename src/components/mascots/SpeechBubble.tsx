import { useEffect } from 'react'

interface Props {
  text: string
  onDone: () => void
  /** côté de la pointe : la bulle s'étend vers la droite (left), la gauche (right) ou des deux côtés */
  align?: 'left' | 'center' | 'right'
  className?: string
}

/** Bulle de dialogue cosy ; disparaît seule (≈ 4 s, plus si la phrase est longue) ou au toucher. */
export function SpeechBubble({ text, onDone, align = 'center', className = '' }: Props) {
  useEffect(() => {
    const t = window.setTimeout(onDone, Math.max(3500, text.length * 65))
    return () => window.clearTimeout(t)
  }, [text, onDone])

  const pos = align === 'left' ? 'left-0' : align === 'right' ? 'right-0' : 'left-1/2 -translate-x-1/2'
  const tail = align === 'left' ? 'left-6' : align === 'right' ? 'right-6' : 'left-1/2 -translate-x-1/2'
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        onDone()
      }}
      aria-live="polite"
      className={`bubble-in pointer-events-auto absolute bottom-full z-[50] mb-2 w-max max-w-[min(72vw,280px)] rounded-2xl border border-ink/15 bg-paper px-3.5 py-2.5 text-left font-hand text-[1.1875rem] leading-snug text-ink shadow-cozy ${pos} ${className}`}
    >
      {text}
      <span aria-hidden className={`absolute -bottom-[7px] size-3.5 rotate-45 border-b border-r border-ink/15 bg-paper ${tail}`} />
    </button>
  )
}
