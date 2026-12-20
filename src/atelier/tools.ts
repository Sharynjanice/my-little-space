import { useEffect, useState } from 'react'
import { BRUSHES, type BrushId } from './brushes'

/** Réglages d'outils retenus entre deux visites (pinceau, couleur, tailles, palettes perso). */
export interface Tools {
  brush: BrushId
  color: string
  sizes: Partial<Record<BrushId, number>>
  alphas: Partial<Record<BrushId, number>>
  palette: string
  /** couleurs ajoutées à la main + palettes tirées des photos */
  mine: string[]
  recent: string[]
}

const KEY = 'mls:atelier-tools'

function load(): Tools {
  try {
    const t = JSON.parse(localStorage.getItem(KEY) ?? '')
    if (t && t.brush) return { mine: [], recent: [], sizes: {}, alphas: {}, palette: 'theme', ...t }
  } catch {
    /* premier lancement */
  }
  return { brush: 'pencil', color: '', sizes: {}, alphas: {}, palette: 'theme', mine: [], recent: [] }
}

export function useTools() {
  const [tools, setTools] = useState<Tools>(load)
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(tools))
  }, [tools])
  const brush = BRUSHES.find((b) => b.id === tools.brush) ?? BRUSHES[0]
  return {
    tools,
    brush,
    size: tools.sizes[brush.id] ?? brush.size,
    alpha: tools.alphas[brush.id] ?? brush.alpha,
    set: (p: Partial<Tools>) => setTools((t) => ({ ...t, ...p })),
    setSize: (v: number) => setTools((t) => ({ ...t, sizes: { ...t.sizes, [t.brush]: v } })),
    setAlpha: (v: number) => setTools((t) => ({ ...t, alphas: { ...t.alphas, [t.brush]: v } })),
    useColor: (c: string) => setTools((t) => ({ ...t, color: c, recent: [c, ...t.recent.filter((x) => x !== c)].slice(0, 8) })),
    addMine: (cs: string[]) => setTools((t) => ({ ...t, mine: [...cs, ...t.mine.filter((x) => !cs.includes(x))].slice(0, 24), palette: 'mine' })),
  }
}

export type ToolsApi = ReturnType<typeof useTools>

/** Couleur d'une variable CSS du thème (ambiance comprise). */
export const cssColor = (name: string, fallback: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback
