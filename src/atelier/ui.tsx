import type { ReactNode } from 'react'
import { useModal } from '@/a11y/useModal'
import { IconButton } from '@/components/ui/IconButton'
import { useBackHandler } from '@/platform/backButton'

/** Feuille du bas de l'Atelier (par-dessus la toile). */
export function Sheet({ title, onClose, children, tall }: { title: string; onClose: () => void; children: ReactNode; tall?: boolean }) {
  useBackHandler(true, onClose)
  const modal = useModal(title)
  return (
    <div {...modal} className="fixed inset-0 z-[600] flex flex-col justify-end outline-none" data-keep-chrome>
      <button type="button" aria-hidden tabIndex={-1} className="absolute inset-0 bg-ink/25" onClick={onClose} />
      <section className={`sheet-enter relative flex flex-col rounded-t-3xl bg-paper px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-3 shadow-cozy ${tall ? 'max-h-[88dvh]' : 'max-h-[75dvh]'}`}>
        <div className="mx-auto mb-2 h-1.5 w-12 shrink-0 rounded-full bg-ink/15" />
        <header className="mb-2 flex shrink-0 items-center justify-between">
          <h2 className="font-serif text-2xl font-semibold text-ink">{title}</h2>
          <IconButton icon="close" label="Fermer" onClick={onClose} />
        </header>
        <div className="min-h-0 overflow-y-auto overscroll-contain">{children}</div>
      </section>
    </div>
  )
}

export function Chip({ active, onClick, children, className = '', style, label }: { active?: boolean; onClick: () => void; children: ReactNode; className?: string; style?: React.CSSProperties; label?: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={label}
      onClick={onClick}
      style={style}
      className={`min-h-11 shrink-0 rounded-full px-3.5 text-ink ring-1 transition-colors active:scale-95 ${active ? 'bg-accent/20 ring-accent' : 'bg-parchment/70 ring-ink/10'} ${className}`}
    >
      {children}
    </button>
  )
}

export function Slider({ label, value, min, max, step = 1, onChange, format }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; format?: (v: number) => string }) {
  return (
    <label className="flex min-h-11 min-w-0 flex-1 items-center gap-1.5">
      <span className="shrink-0 font-hand text-base text-ink-soft">{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} className="atelier-range min-w-0 flex-1" aria-label={label} />
      <span className="w-9 shrink-0 text-right font-hand text-base text-ink">{format ? format(value) : value}</span>
    </label>
  )
}

/** Bouton d'outil compact (pastille + libellé). */
export function ToolButton({ glyph, label, active, onClick, disabled }: { glyph: ReactNode; label: string; active?: boolean; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className="group flex min-h-11 min-w-12 shrink-0 flex-col items-center justify-center gap-0.5 select-none disabled:opacity-35"
    >
      <span className={`grid size-10 place-items-center rounded-full font-serif text-lg leading-none shadow-cozy ring-1 transition-transform group-active:scale-90 ${active ? 'bg-accent text-paper ring-accent' : 'bg-parchment/90 text-ink ring-ink/15'}`}>{glyph}</span>
      <span className="font-hand text-[0.8125rem] leading-none text-ink">{label}</span>
    </button>
  )
}
