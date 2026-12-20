import { useRef, useState } from 'react'
import { useSettingsStore } from '@/store/useSettingsStore'
import { resolveTheme } from '@/theme/themes'
import type { ThemeId } from '@/theme/types'
import { BRUSHES, PALETTES } from './brushes'
import type { Creation, ObjectLayer, PhotoFrame } from './model'
import type { ToolsApi } from './tools'
import { Slider, ToolButton } from './ui'

/** Couleurs du thème courant, foncées d'abord : la première pastille doit se voir sur le papier. */
const THEME_COLORS: Record<ThemeId, string[]> = {
  vintage: ['#4a3424', '#4a3a30', '#3a3f47', '#3d4433', '#9e4429', '#4f6580', '#8a5f43', '#5a7a3e', '#7d7a5a', '#b5654a', '#7c8f5a', '#7d8b7a', '#efe2cc', '#ece3d3'],
  sakura: ['#3f4a3a', '#5e4450', '#6a5560', '#58773f', '#a84f6b', '#b55c47', '#9a6a83', '#c06683', '#8fb784', '#9cb88c', '#a9c2a0', '#f6e9ec', '#fbefe6', '#f1f4ea'],
  mineral: ['#2e2d2b', '#2f3d3f', '#3f3a34', '#5f5952', '#27707a', '#a04f2c', '#b0603f', '#9a9468', '#8a9a7b', '#9a9a8a', '#8aa39a', '#ece7de', '#f5e9dd', '#f4efe6'],
}

export function useThemePalette() {
  return THEME_COLORS[resolveTheme(useSettingsStore((s) => s.theme))]
}

export function usePalettes(api: ToolsApi) {
  const themeColors = useThemePalette()
  const list = [
    { id: 'theme', label: 'Mon thème', colors: themeColors },
    ...(api.tools.mine.length ? [{ id: 'mine', label: 'Ma palette', colors: api.tools.mine }] : []),
    ...(api.tools.recent.length ? [{ id: 'recent', label: 'Récentes', colors: api.tools.recent }] : []),
    ...PALETTES,
  ]
  return { list, current: list.find((p) => p.id === api.tools.palette) ?? list[0] }
}

/** Rangée de couleurs + choix de palette + couleur libre. */
export function ColorRow({ api, color, onPick }: { api: ToolsApi; color: string; onPick: (c: string) => void }) {
  const { list, current } = usePalettes(api)
  const [open, setOpen] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  return (
    <div>
      {open && (
        <div className="mb-1 flex gap-1.5 overflow-x-auto pb-1">
          {list.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={p.id === current.id}
              onClick={() => {
                api.set({ palette: p.id })
                setOpen(false)
              }}
              className={`flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3 ring-1 ${p.id === current.id ? 'bg-accent/20 ring-accent' : 'bg-parchment/70 ring-ink/10'}`}
            >
              <span className="flex -space-x-1">
                {p.colors.slice(0, 4).map((c) => (
                  <span key={c} className="size-4 rounded-full ring-1 ring-paper" style={{ background: c }} />
                ))}
              </span>
              <span className="font-hand text-base text-ink">{p.label}</span>
            </button>
          ))}
        </div>
      )}
      <div className="flex items-center gap-0.5 overflow-x-auto">
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex min-h-11 shrink-0 items-center rounded-full bg-parchment/80 px-2.5 font-hand text-base text-ink ring-1 ring-ink/10">
          {current.label} {open ? '▴' : '▾'}
        </button>
        {current.colors.map((c) => (
          <button key={c} type="button" aria-label={`Couleur ${c}`} aria-pressed={color === c} onClick={() => onPick(c)} className="grid size-10 shrink-0 place-items-center rounded-full">
            <span className={`block size-7 rounded-full ring-2 transition-transform ${color === c ? 'scale-110 ring-ink' : 'ring-ink/10'}`} style={{ background: c }} />
          </button>
        ))}
        <button type="button" aria-label="Couleur libre" onClick={() => input.current?.click()} className="relative grid size-10 shrink-0 place-items-center rounded-full">
          <span className="grid size-7 place-items-center rounded-full font-serif text-base text-ink ring-2 ring-ink/15" style={{ background: 'conic-gradient(#e26d6d,#e2c26d,#8ccf7e,#6dc2e2,#9b8be2,#e26dc0,#e26d6d)' }}>
            +
          </span>
          <input
            ref={input}
            type="color"
            value={/^#[0-9a-f]{6}$/i.test(color) ? color : '#4a3424'}
            onChange={(e) => onPick(e.target.value)}
            onBlur={(e) => api.addMine([e.target.value])}
            className="pointer-events-none absolute inset-0 opacity-0"
            tabIndex={-1}
          />
        </button>
      </div>
    </div>
  )
}

/** Panneau « Dessiner » : pinceaux, couleurs, taille, opacité. */
export function DrawPanel({ api, color, doc }: { api: ToolsApi; color: string; ink: string; doc: Creation }) {
  const eraser = api.brush.id === 'eraser'
  void doc
  return (
    <div className="space-y-0.5">
      <div className="flex gap-0.5 overflow-x-auto pb-0.5">
        {BRUSHES.map((b) => (
          <ToolButton key={b.id} glyph={b.glyph} label={b.label} active={api.brush.id === b.id} onClick={() => api.set({ brush: b.id })} />
        ))}
      </div>
      {!eraser && <ColorRow api={api} color={color} onPick={api.useColor} />}
      <div className="flex min-w-0 gap-3">
        <Slider label="Taille" value={api.size} min={2} max={120} onChange={api.setSize} />
        {!eraser && <Slider label="Opacité" value={Math.round(api.alpha * 100)} min={5} max={100} onChange={(v) => api.setAlpha(v / 100)} format={(v) => `${v}%`} />}
      </div>
    </div>
  )
}

const FRAMES: { id: PhotoFrame; label: string }[] = [
  { id: 'none', label: 'Sans cadre' },
  { id: 'polaroid', label: 'Polaroïd' },
  { id: 'tape', label: 'Scotchée' },
  { id: 'shadow', label: 'Ombre' },
  { id: 'round', label: 'Ronde' },
]

/** Panneau « objet sélectionné ». */
export function ObjectPanel({
  layer: l,
  onChange,
  onAction,
  onEditText,
  onPalette,
}: {
  layer: ObjectLayer
  onChange: (p: Partial<ObjectLayer>) => void
  onAction: (a: 'up' | 'down' | 'duplicate' | 'delete') => void
  onEditText: () => void
  onPalette: () => void
}) {
  const palette = useThemePalette()
  return (
    <div className="space-y-0.5">
      {l.kind === 'photo' && (
        <div className="flex gap-1 overflow-x-auto pb-0.5">
          {FRAMES.map((f) => (
            <button key={f.id} type="button" aria-pressed={l.frame === f.id} onClick={() => onChange({ frame: f.id })} className={`min-h-11 shrink-0 rounded-full px-3 font-hand text-base text-ink ring-1 ${l.frame === f.id ? 'bg-accent/20 ring-accent' : 'bg-parchment/70 ring-ink/10'}`}>
              {f.label}
            </button>
          ))}
        </div>
      )}
      {(l.kind === 'sticker' && l.sticker.startsWith('stamp:')) || l.kind === 'text' ? (
        <div className="flex items-center gap-0.5 overflow-x-auto">
          {palette.map((c) => (
            <button key={c} type="button" aria-label={`Couleur ${c}`} aria-pressed={l.color === c} onClick={() => onChange({ color: c })} className="grid size-10 shrink-0 place-items-center rounded-full">
              <span className={`block size-7 rounded-full ring-2 ${l.color === c ? 'ring-ink' : 'ring-ink/10'}`} style={{ background: c }} />
            </button>
          ))}
        </div>
      ) : null}
      <Slider label="Opacité" value={Math.round(l.opacity * 100)} min={10} max={100} onChange={(v) => onChange({ opacity: v / 100 })} format={(v) => `${v}%`} />
      <div className="flex gap-0.5 overflow-x-auto">
        {l.kind === 'text' && <ToolButton glyph="✎" label="Modifier" onClick={onEditText} />}
        {l.kind === 'photo' && <ToolButton glyph="◑" label="Palette" onClick={onPalette} />}
        <ToolButton glyph="⇡" label="Devant" onClick={() => onAction('up')} />
        <ToolButton glyph="⇣" label="Derrière" onClick={() => onAction('down')} />
        <ToolButton glyph="⇋" label="Miroir" onClick={() => onChange({ flip: !l.flip })} />
        <ToolButton glyph="⟲" label="Droit" onClick={() => onChange({ rot: 0 })} />
        <ToolButton glyph="⧉" label="Copier" onClick={() => onAction('duplicate')} />
        <ToolButton glyph="✕" label="Retirer" onClick={() => onAction('delete')} />
      </div>
    </div>
  )
}
