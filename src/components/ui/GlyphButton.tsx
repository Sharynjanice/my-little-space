import type { ButtonHTMLAttributes } from 'react'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  glyph: string
  label: string
}

/** Bouton texte/symbole au style des IconButton (pour les actions sans icône dédiée). */
export function GlyphButton({ glyph, label, className = '', ...rest }: Props) {
  return (
    <button type="button" aria-label={label} title={label} className={`group flex min-h-11 min-w-11 flex-col items-center justify-center gap-0.5 select-none disabled:opacity-40 ${className}`} {...rest}>
      <span className="grid size-10 place-items-center rounded-full bg-parchment/85 font-serif text-xl leading-none text-ink shadow-cozy ring-1 ring-ink/15 transition-transform duration-150 group-hover:scale-105 group-active:scale-90">
        {glyph}
      </span>
      <span className="font-hand text-[0.8125rem] leading-none text-ink">{label}</span>
    </button>
  )
}
