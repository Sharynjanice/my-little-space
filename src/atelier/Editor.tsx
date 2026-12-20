import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { db } from '@/db/db'
import { toast } from '@/components/ui/Toast'
import { playSfx } from '@/lib/audio'
import { haptic } from '@/lib/haptics'
import { useSettingsStore } from '@/store/useSettingsStore'
import { drawSegment, type StrokePoint } from './brushes'
import { FORMATS, isObject, newLayerId, type Creation, type Layer, type ObjectLayer, type PaintLayer, type TextLayer } from './model'
import { drawPaper } from './papers'
import { canvasBlob, extractPalette, objectBounds, renderCreation } from './render'
import { ObjectView } from './ObjectView'
import { exportCreation, paintLayer, photoLayer, stickerLayer, textLayer, deleteCreation, duplicateCreation, setCurrentId } from './actions'
import { cssColor, useTools } from './tools'
import { ToolButton } from './ui'
import { DrawPanel, ObjectPanel } from './panels'
import { LayersSheet, MenuSheet, PaperSheet, PhotoSheet, SendSheet, StickerSheet, TextSheet } from './sheets'
import { PROMPTS, pick } from './ideas'

type History = { t: 'paint'; id: string; x: number; y: number; data: ImageData } | { t: 'doc'; layers: Layer[]; paper: string }

type Gesture =
  | { kind: 'stroke' }
  | { kind: 'drag'; id: string; sx: number; sy: number; ox: number; oy: number; moved: boolean; snap: boolean }
  | { kind: 'handle'; id: string; v0: number; a0: number; s0: number; r0: number }
  | { kind: 'pinchObj'; id: string; d0: number; a0: number; s0: number; r0: number; mx: number; my: number; ox: number; oy: number }
  | { kind: 'pinchView'; d0: number; z0: number; mx: number; my: number; px: number; py: number }
  | { kind: 'pan'; sx: number; sy: number; px: number; py: number }
  | { kind: 'locked' }

type SheetId = 'photo' | 'sticker' | 'text' | 'layers' | 'paper' | 'menu' | 'send' | null

const MAX_HISTORY = 30
const MAX_LAYERS = 24

const rotPoint = (x: number, y: number, deg: number) => {
  const a = (deg * Math.PI) / 180
  return { x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a) }
}

/**
 * Toile de l'Atelier : calques de dessin + objets (photos, stickers, textes).
 *  - Dessiner : pinceaux sur le calque actif (un nouveau calque est créé au-dessus des objets si besoin)
 *  - Déplacer : toucher un objet, le glisser ; poignée ou deux doigts = tourner / agrandir
 *  - Deux doigts en mode dessin = zoomer / se déplacer dans la feuille
 */
export function Editor({ id, onLeave, onNew }: { id: string; onLeave: () => void; onNew: () => void }) {
  const [doc, setDocState] = useState<Creation | null>(null)
  const docRef = useRef<Creation | null>(null)
  const canvases = useRef(new Map<string, HTMLCanvasElement>())
  const blobs = useRef(new Map<string, Blob>())
  const dirty = useRef(new Set<string>())
  const undoStack = useRef<History[]>([])
  const redoStack = useRef<History[]>([])
  const [, setHistTick] = useState(0)
  const [mode, setMode] = useState<'draw' | 'move'>('draw')
  const [selected, setSelected] = useState<string | null>(null)
  /** calque de dessin choisi dans « Calques » (sinon : le plus haut) */
  const [pinned, setPinned] = useState<string | null>(null)
  const [sheet, setSheet] = useState<SheetId>(null)
  const [editText, setEditText] = useState<TextLayer | null>(null)
  const [idea, setIdea] = useState<string | null>(null)
  const [view, setView] = useState({ z: 1, px: 0, py: 0 })
  const [area, setArea] = useState({ w: 0, h: 0 })
  const areaRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const paperRef = useRef<HTMLCanvasElement>(null)
  const tools = useTools()
  const theme = useSettingsStore((s) => s.theme)
  const [ink, accent] = useMemo(() => [cssColor('--mls-ink', '#4a3424'), cssColor('--mls-accent', '#b5654a')], [theme])
  const color = tools.tools.color || ink

  const setDoc = useCallback((d: Creation) => {
    docRef.current = d
    setDocState(d)
  }, [])

  /* ---------------------------------------------------------------- chargement */
  useEffect(() => {
    let alive = true
    void (async () => {
      const c = await db.creations.get(id)
      if (!alive) return
      if (!c) return onLeave()
      const { w, h } = FORMATS[c.format]
      for (const l of c.layers) {
        if (l.kind !== 'paint') continue
        const cv = document.createElement('canvas')
        cv.width = w
        cv.height = h
        if (l.image) {
          const bmp = await createImageBitmap(l.image)
          cv.getContext('2d')!.drawImage(bmp, 0, 0, w, h)
          bmp.close()
        }
        canvases.current.set(l.id, cv)
      }
      if (alive) setDoc(c)
    })()
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  /* ---------------------------------------------------------------- sauvegarde auto */
  const saveTimer = useRef(0)
  const saving = useRef<Promise<void> | null>(null)
  const save = useCallback(async () => {
    window.clearTimeout(saveTimer.current)
    const d = docRef.current
    if (!d) return
    for (const lid of [...dirty.current]) {
      const cv = canvases.current.get(lid)
      dirty.current.delete(lid)
      if (cv) blobs.current.set(lid, await canvasBlob(cv, 'image/webp', 0.92))
    }
    const layers = d.layers.map((l) => (l.kind === 'paint' ? { ...l, image: blobs.current.get(l.id) ?? l.image } : l))
    const next = { ...d, layers, updatedAt: Date.now() }
    const thumb = await canvasBlob(await renderCreation(next, 480, (l) => canvases.current.get(l.id), accent), 'image/webp', 0.85)
    await db.creations.put({ ...next, thumb })
  }, [accent])
  const scheduleSave = useCallback(() => {
    window.clearTimeout(saveTimer.current)
    saveTimer.current = window.setTimeout(() => {
      saving.current = save()
    }, 1200)
  }, [save])
  const flush = useCallback(async () => {
    await saving.current
    saving.current = save()
    await saving.current
  }, [save])
  useEffect(() => {
    const onHide = () => void flush()
    window.addEventListener('pagehide', onHide)
    document.addEventListener('visibilitychange', onHide)
    return () => {
      window.removeEventListener('pagehide', onHide)
      document.removeEventListener('visibilitychange', onHide)
      if (docRef.current) void flush()
    }
  }, [flush])

  /* ---------------------------------------------------------------- historique */
  const bump = () => setHistTick((n) => n + 1)
  const pushHistory = (h: History) => {
    undoStack.current.push(h)
    if (undoStack.current.length > MAX_HISTORY) undoStack.current.shift()
    redoStack.current = []
    bump()
  }
  const snapDoc = (): History => ({ t: 'doc', layers: docRef.current!.layers, paper: docRef.current!.paper })
  /** Modification du document avec point d'annulation. */
  const change = (fn: (d: Creation) => Partial<Creation>) => {
    const d = docRef.current
    if (!d) return
    pushHistory(snapDoc())
    setDoc({ ...d, ...fn(d) })
    scheduleSave()
  }
  /** Modification sans nouveau point d'annulation (geste en cours). */
  const live = (fn: (d: Creation) => Partial<Creation>) => {
    const d = docRef.current
    if (!d) return
    setDoc({ ...d, ...fn(d) })
  }
  const patchLayer = (lid: string, p: Partial<Layer>) => (d: Creation) => ({ layers: d.layers.map((l) => (l.id === lid ? ({ ...l, ...p } as Layer) : l)) })

  const applyHistory = (h: History, into: History[]) => {
    const d = docRef.current!
    if (h.t === 'paint') {
      const cv = canvases.current.get(h.id)
      if (!cv) return
      const c = cv.getContext('2d')!
      into.push({ ...h, data: c.getImageData(h.x, h.y, h.data.width, h.data.height) })
      c.putImageData(h.data, h.x, h.y)
      dirty.current.add(h.id)
    } else {
      into.push(snapDoc())
      setDoc({ ...d, layers: h.layers, paper: h.paper })
      if (selected && !h.layers.some((l) => l.id === selected)) setSelected(null)
    }
    bump()
    scheduleSave()
  }
  const undo = () => {
    const h = undoStack.current.pop()
    if (h) applyHistory(h, redoStack.current)
  }
  const redo = () => {
    const h = redoStack.current.pop()
    if (h) applyHistory(h, undoStack.current)
  }

  /* ---------------------------------------------------------------- géométrie de la vue */
  useLayoutEffect(() => {
    const el = areaRef.current
    if (!el) return
    const ro = new ResizeObserver(() => setArea({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    setArea({ w: el.clientWidth, h: el.clientHeight })
    return () => ro.disconnect()
  }, [doc === null])

  const fmt = doc ? FORMATS[doc.format] : FORMATS.portrait
  const k0 = area.w && area.h ? Math.min(area.w / fmt.w, area.h / fmt.h) * 0.96 : 0
  const k = k0 * view.z
  const ox = (area.w - fmt.w * k) / 2 + view.px
  const oy = (area.h - fmt.h * k) / 2 + view.py

  useEffect(() => {
    const cv = paperRef.current
    if (!cv || !doc) return
    // fond à résolution réduite : c'est un motif, pas besoin de 2 000 px
    const r = Math.min(1, 900 / Math.max(fmt.w, fmt.h)) * Math.max(1, Math.min(2, window.devicePixelRatio || 1))
    cv.width = Math.round(fmt.w * r)
    cv.height = Math.round(fmt.h * r)
    drawPaper(cv.getContext('2d')!, doc.paper, cv.width, cv.height, fmt.w)
  }, [doc?.paper, doc?.format, k > 0])

  const toDoc = (clientX: number, clientY: number) => {
    const r = stageRef.current!.getBoundingClientRect()
    return { x: ((clientX - r.left) / r.width) * fmt.w, y: ((clientY - r.top) / r.height) * fmt.h }
  }

  const hitObject = (x: number, y: number): ObjectLayer | null => {
    const layers = docRef.current?.layers ?? []
    const pad = 14 / (k || 1)
    for (let i = layers.length - 1; i >= 0; i--) {
      const l = layers[i]
      if (!isObject(l) || l.hidden) continue
      const p = rotPoint(x - l.x, y - l.y, -l.rot)
      const b = objectBounds(l)
      if (Math.abs(p.x) <= b.w / 2 + pad && Math.abs(p.y) <= b.h / 2 + pad) return l
    }
    return null
  }

  const selectedLayer = doc?.layers.find((l) => l.id === selected) as ObjectLayer | undefined
  const handlePos = (l: ObjectLayer) => {
    const b = objectBounds(l)
    const p = rotPoint(b.w / 2, b.h / 2, l.rot)
    return { x: l.x + p.x, y: l.y + p.y }
  }

  /* ---------------------------------------------------------------- dessin */
  const strokeCanvas = useMemo(() => document.createElement('canvas'), [])
  const before = useMemo(() => document.createElement('canvas'), [])
  const stroke = useRef<{ layerId: string; pts: StrokePoint[]; minX: number; minY: number; maxX: number; maxY: number } | null>(null)
  const [strokeOn, setStrokeOn] = useState<string | null>(null)

  /** Calque où dessiner : celui choisi, sinon le plus haut s'il est au sommet, sinon un nouveau. */
  const paintTarget = (): string => {
    const d = docRef.current!
    if (pinned && d.layers.some((l) => l.id === pinned && l.kind === 'paint')) return pinned
    const top = d.layers[d.layers.length - 1]
    if (top?.kind === 'paint' && !top.hidden) return top.id
    const n = d.layers.filter((l) => l.kind === 'paint').length + 1
    const l = paintLayer(`Dessin ${n}`)
    const cv = document.createElement('canvas')
    cv.width = fmt.w
    cv.height = fmt.h
    canvases.current.set(l.id, cv)
    change((dd) => ({ layers: [...dd.layers, l] }))
    return l.id
  }

  const focusTimer = useRef(0)
  const startStroke = (x: number, y: number, p: number, t: number) => {
    const lid = paintTarget()
    const cv = canvases.current.get(lid)!
    before.width = fmt.w
    before.height = fmt.h
    const bc = before.getContext('2d')!
    bc.clearRect(0, 0, fmt.w, fmt.h)
    bc.drawImage(cv, 0, 0)
    strokeCanvas.width = fmt.w
    strokeCanvas.height = fmt.h
    const b = tools.brush
    strokeCanvas.style.opacity = String(tools.alpha)
    strokeCanvas.style.mixBlendMode = b.blend === 'multiply' ? 'multiply' : 'normal'
    strokeCanvas.style.filter = b.blur ? `blur(${tools.size * b.blur}px)` : 'none'
    stroke.current = { layerId: lid, pts: [], minX: x, minY: y, maxX: x, maxY: y }
    setStrokeOn(lid)
    window.clearTimeout(focusTimer.current)
    document.body.classList.add('is-drawing')
    addPoint(x, y, p, t)
  }
  const addPoint = (x: number, y: number, p: number, t: number) => {
    const s = stroke.current
    if (!s) return
    s.pts.push({ x, y, p: p || 0.5, t })
    const b = tools.brush
    const eraser = b.id === 'eraser'
    const c = eraser ? canvases.current.get(s.layerId)!.getContext('2d')! : strokeCanvas.getContext('2d')!
    c.save()
    if (eraser) c.globalCompositeOperation = 'destination-out'
    const w = drawSegment(c, b, eraser ? '#000' : color, tools.size, s.pts)
    c.restore()
    s.minX = Math.min(s.minX, x - w)
    s.minY = Math.min(s.minY, y - w)
    s.maxX = Math.max(s.maxX, x + w)
    s.maxY = Math.max(s.maxY, y + w)
  }
  const endStroke = (cancel = false) => {
    const s = stroke.current
    stroke.current = null
    focusTimer.current = window.setTimeout(() => document.body.classList.remove('is-drawing'), 1200)
    if (!s) return
    const cv = canvases.current.get(s.layerId)!
    const c = cv.getContext('2d')!
    const b = tools.brush
    if (cancel) {
      if (b.id === 'eraser') {
        c.clearRect(0, 0, fmt.w, fmt.h)
        c.drawImage(before, 0, 0)
      }
    } else {
      if (b.id !== 'eraser') {
        c.save()
        c.globalAlpha = tools.alpha
        if (b.blend) c.globalCompositeOperation = b.blend
        if (b.blur) c.filter = `blur(${tools.size * b.blur}px)`
        c.drawImage(strokeCanvas, 0, 0)
        c.restore()
      }
      const m = Math.ceil(tools.size * (b.blur ? 1 + b.blur * 4 : 0.6)) + 4
      const x = Math.max(0, Math.floor(s.minX - m))
      const y = Math.max(0, Math.floor(s.minY - m))
      const w = Math.min(fmt.w, Math.ceil(s.maxX + m)) - x
      const h = Math.min(fmt.h, Math.ceil(s.maxY + m)) - y
      if (w > 0 && h > 0) pushHistory({ t: 'paint', id: s.layerId, x, y, data: before.getContext('2d')!.getImageData(x, y, w, h) })
      dirty.current.add(s.layerId)
      scheduleSave()
    }
    strokeCanvas.getContext('2d')!.clearRect(0, 0, fmt.w, fmt.h)
    setStrokeOn(null)
  }

  /* ---------------------------------------------------------------- gestes */
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const gesture = useRef<Gesture | null>(null)
  const lastTap = useRef<{ id: string; t: number } | null>(null)

  const twoFinger = () => {
    const [a, b] = [...pointers.current.values()]
    return { d: Math.hypot(b.x - a.x, b.y - a.y), a: Math.atan2(b.y - a.y, b.x - a.x), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }
  }

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!docRef.current || e.button > 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const g = gesture.current

    if (pointers.current.size === 2) {
      if (g?.kind === 'stroke') endStroke(true)
      const f = twoFinger()
      const sel = selectedLayer
      if (mode === 'move' && sel) {
        if (g?.kind !== 'pinchObj') pushHistory(snapDoc())
        const m = toDoc(f.mx, f.my)
        gesture.current = { kind: 'pinchObj', id: sel.id, d0: f.d, a0: f.a, s0: sel.scale, r0: sel.rot, mx: m.x, my: m.y, ox: sel.x, oy: sel.y }
      } else gesture.current = { kind: 'pinchView', d0: f.d, z0: view.z, mx: f.mx, my: f.my, px: view.px, py: view.py }
      return
    }
    if (pointers.current.size > 2) return
    const p = toDoc(e.clientX, e.clientY)

    if (mode === 'draw') {
      gesture.current = { kind: 'stroke' }
      startStroke(p.x, p.y, e.pressure, e.timeStamp)
      return
    }
    // mode déplacer
    const sel = selectedLayer
    if (sel) {
      const hp = handlePos(sel)
      if (Math.hypot(p.x - hp.x, p.y - hp.y) < 30 / k) {
        pushHistory(snapDoc())
        const v = { x: p.x - sel.x, y: p.y - sel.y }
        gesture.current = { kind: 'handle', id: sel.id, v0: Math.hypot(v.x, v.y), a0: Math.atan2(v.y, v.x), s0: sel.scale, r0: sel.rot }
        return
      }
    }
    const hit = hitObject(p.x, p.y)
    if (hit) {
      setSelected(hit.id)
      gesture.current = { kind: 'drag', id: hit.id, sx: p.x, sy: p.y, ox: hit.x, oy: hit.y, moved: false, snap: false }
      return
    }
    setSelected(null)
    gesture.current = view.z > 1 ? { kind: 'pan', sx: e.clientX, sy: e.clientY, px: view.px, py: view.py } : null
  }

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId)) return
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const g = gesture.current
    if (!g) return
    if (g.kind === 'stroke') {
      const evs = e.nativeEvent.getCoalescedEvents?.() ?? []
      for (const ev of evs.length ? evs : [e.nativeEvent]) {
        const p = toDoc(ev.clientX, ev.clientY)
        addPoint(p.x, p.y, ev.pressure, ev.timeStamp)
      }
      return
    }
    if (g.kind === 'drag') {
      const p = toDoc(e.clientX, e.clientY)
      const dx = p.x - g.sx
      const dy = p.y - g.sy
      if (!g.moved && Math.hypot(dx, dy) < 6 / k) return
      if (!g.snap) {
        pushHistory(snapDoc())
        g.snap = true
      }
      g.moved = true
      live(patchLayer(g.id, { x: g.ox + dx, y: g.oy + dy }))
      return
    }
    if (g.kind === 'handle') {
      const l = docRef.current!.layers.find((x) => x.id === g.id) as ObjectLayer
      const p = toDoc(e.clientX, e.clientY)
      const v = { x: p.x - l.x, y: p.y - l.y }
      const s = Math.min(8, Math.max(0.08, (g.s0 * Math.hypot(v.x, v.y)) / Math.max(1, g.v0)))
      const r = g.r0 + ((Math.atan2(v.y, v.x) - g.a0) * 180) / Math.PI
      live(patchLayer(g.id, { scale: s, rot: snapAngle(r) }))
      return
    }
    if (g.kind === 'pinchObj' && pointers.current.size >= 2) {
      const f = twoFinger()
      const m = toDoc(f.mx, f.my)
      const s = Math.min(8, Math.max(0.08, (g.s0 * f.d) / Math.max(1, g.d0)))
      live(patchLayer(g.id, { scale: s, rot: snapAngle(g.r0 + ((f.a - g.a0) * 180) / Math.PI), x: g.ox + m.x - g.mx, y: g.oy + m.y - g.my }))
      return
    }
    if (g.kind === 'pinchView' && pointers.current.size >= 2) {
      const f = twoFinger()
      const z = Math.min(5, Math.max(1, (g.z0 * f.d) / Math.max(1, g.d0)))
      setView({ z, px: g.px + (f.mx - g.mx), py: g.py + (f.my - g.my) })
      return
    }
    if (g.kind === 'pan') setView((v) => ({ ...v, px: g.px + e.clientX - g.sx, py: g.py + e.clientY - g.sy }))
  }

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.delete(e.pointerId)) return
    const g = gesture.current
    if (g?.kind === 'stroke') endStroke(e.type === 'pointercancel')
    if (g?.kind === 'drag' && !g.moved) {
      // double toucher sur un texte = le modifier
      const l = docRef.current!.layers.find((x) => x.id === g.id)
      const now = performance.now()
      if (l?.kind === 'text' && lastTap.current?.id === l.id && now - lastTap.current.t < 380) {
        setEditText(l)
        setSheet('text')
      }
      lastTap.current = { id: g.id, t: now }
    }
    if (g && g.kind !== 'stroke' && g.kind !== 'pan' && g.kind !== 'pinchView') scheduleSave()
    if (view.z <= 1.02 && g?.kind === 'pinchView') setView({ z: 1, px: 0, py: 0 })
    // après un geste à deux doigts, on attend que tous les doigts soient levés
    gesture.current = pointers.current.size ? { kind: 'locked' } : null
  }

  /* ---------------------------------------------------------------- objets */
  const center = () => ({ x: fmt.w / 2 + (Math.random() - 0.5) * fmt.w * 0.12, y: fmt.h / 2 + (Math.random() - 0.5) * fmt.h * 0.1 })
  const addObjects = (objs: ObjectLayer[]) => {
    if (!objs.length) return
    const d = docRef.current!
    if (d.layers.length + objs.length > MAX_LAYERS) {
      toast(`${MAX_LAYERS} calques maximum : fusionne ou supprime-en un ✿`)
      return
    }
    change((dd) => ({ layers: [...dd.layers, ...objs] }))
    setSelected(objs[objs.length - 1].id)
    setPinned(null)
    setMode('move')
    playSfx('pop')
    haptic.tap()
  }

  const addPhotos = async (images: Blob[]) => {
    const objs: ObjectLayer[] = []
    for (const [i, img] of images.entries()) {
      const c = center()
      objs.push(await photoLayer(img, c.x + i * 40, c.y + i * 40, fmt.w * 0.5, { rot: (Math.random() - 0.5) * 6 }))
    }
    addObjects(objs)
  }

  const updateSelected = (p: Partial<ObjectLayer>) => selected && change(patchLayer(selected, p as Partial<Layer>))
  const layerAction = (lid: string, action: 'up' | 'down' | 'top' | 'bottom' | 'duplicate' | 'delete') => {
    change((d) => {
      const i = d.layers.findIndex((l) => l.id === lid)
      if (i < 0) return {}
      const list = [...d.layers]
      const [l] = list.splice(i, 1)
      if (action === 'delete') return { layers: list }
      if (action === 'duplicate') {
        const copy = { ...l, id: newLayerId(), name: `${l.name} (copie)` } as Layer
        if (isObject(copy)) {
          copy.x += 30
          copy.y += 30
        } else {
          const src = canvases.current.get(l.id)
          const cv = document.createElement('canvas')
          cv.width = fmt.w
          cv.height = fmt.h
          if (src) cv.getContext('2d')!.drawImage(src, 0, 0)
          canvases.current.set(copy.id, cv)
          dirty.current.add(copy.id)
        }
        list.splice(i, 0, l, copy)
        if (isObject(copy)) setSelected(copy.id)
        return { layers: list }
      }
      const to = action === 'up' ? Math.min(list.length, i + 1) : action === 'down' ? Math.max(0, i - 1) : action === 'top' ? list.length : 0
      list.splice(to, 0, l)
      return { layers: list }
    })
    if (action === 'delete' && selected === lid) setSelected(null)
    if (action === 'delete' && pinned === lid) setPinned(null)
  }

  /** Fusionne un calque de dessin dans celui du dessous (s'il est aussi un dessin). */
  const mergeDown = (lid: string) => {
    const d = docRef.current!
    const i = d.layers.findIndex((l) => l.id === lid)
    const below = d.layers[i - 1]
    const top = d.layers[i] as PaintLayer
    if (!below || below.kind !== 'paint' || top.kind !== 'paint') return
    const dst = canvases.current.get(below.id)!
    const src = canvases.current.get(top.id)!
    const c = dst.getContext('2d')!
    pushHistory({ t: 'paint', id: below.id, x: 0, y: 0, data: c.getImageData(0, 0, fmt.w, fmt.h) })
    c.save()
    c.globalAlpha = top.hidden ? 0 : top.opacity
    c.drawImage(src, 0, 0)
    c.restore()
    dirty.current.add(below.id)
    change((dd) => ({ layers: dd.layers.filter((l) => l.id !== lid) }))
    if (pinned === lid) setPinned(below.id)
  }

  /* ---------------------------------------------------------------- menu */
  const doExport = async () => {
    await flush()
    const d = await db.creations.get(id)
    if (d) await exportCreation(d, accent)
    playSfx('chime')
    haptic.success()
  }
  const current = async () => {
    await flush()
    return (await db.creations.get(id))!
  }

  if (!doc) return <div className="grid h-full place-items-center font-hand text-xl text-ink-soft">un instant…</div>

  const paintCount = doc.layers.filter((l) => l.kind === 'paint').length
  const undoN = undoStack.current.length
  const redoN = redoStack.current.length

  return (
    <div className="flex h-full min-w-0 flex-col overflow-hidden">
      <div
        ref={areaRef}
        className="relative min-h-0 flex-1 touch-none overflow-hidden"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onContextMenu={(e) => e.preventDefault()}
        style={{ cursor: mode === 'draw' ? 'crosshair' : 'default' }}
      >
        {k > 0 && (
          <div
            ref={stageRef}
            data-stage
            role="img"
            aria-label={`Ma création : ${doc.layers.length} élément${doc.layers.length > 1 ? 's' : ''}`}
            className="absolute overflow-hidden rounded-[6px] shadow-cozy ring-1 ring-ink/10"
            style={{ left: ox, top: oy, width: fmt.w, height: fmt.h, transform: `scale(${k})`, transformOrigin: '0 0' }}
          >
            <canvas ref={paperRef} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
            {doc.layers.map((l) =>
              l.kind === 'paint' ? (
                <PaintSlot key={l.id} layer={l} canvas={canvases.current.get(l.id)} stroke={strokeOn === l.id ? strokeCanvas : undefined} />
              ) : (
                <ObjectView key={l.id} layer={l} accent={accent} />
              ),
            )}
            {mode === 'move' && selectedLayer && !selectedLayer.hidden && <SelectionBox layer={selectedLayer} k={k} />}
          </div>
        )}

        {/* annuler / refaire / zoom : discrets, en haut de la toile */}
        <div className="notebook-chrome pointer-events-none absolute inset-x-2 top-1 flex justify-between" onPointerDown={(e) => e.stopPropagation()}>
          <div className="pointer-events-auto flex gap-1">
            <ToolButton glyph="↶" label="Annuler" onClick={undo} disabled={!undoN} />
            <ToolButton glyph="↷" label="Refaire" onClick={redo} disabled={!redoN} />
          </div>
          <div className="pointer-events-auto flex gap-1">
            {/* zoom sans pincer (accessibilité) */}
            <ToolButton glyph="−" label="Dézoomer" onClick={() => setView((v) => ({ ...v, z: Math.max(1, +(v.z / 1.25).toFixed(2)) }))} disabled={view.z <= 1.01} />
            <ToolButton glyph="+" label="Zoomer" onClick={() => setView((v) => ({ ...v, z: Math.min(4, +(v.z * 1.25).toFixed(2)) }))} disabled={view.z >= 3.99} />
            {view.z > 1.02 && <ToolButton glyph="⤢" label="Recadrer" onClick={() => setView({ z: 1, px: 0, py: 0 })} />}
            <ToolButton glyph="✦" label="Une idée ?" onClick={() => setIdea(pick(PROMPTS))} />
          </div>
        </div>
        {idea && (
          <div className="absolute inset-x-6 top-16 z-10 flex items-start gap-2 rounded-2xl bg-paper/95 p-3 shadow-cozy ring-1 ring-ink/10" onPointerDown={(e) => e.stopPropagation()}>
            <p className="flex-1 font-hand text-lg leading-snug text-ink">{idea}</p>
            <button type="button" className="min-h-11 shrink-0 rounded-full px-2 font-hand text-base text-accent" onClick={() => setIdea(pick(PROMPTS.filter((p) => p !== idea)))}>
              une autre
            </button>
            <button type="button" aria-label="Fermer l’idée" className="grid size-11 shrink-0 place-items-center font-serif text-xl text-ink-soft" onClick={() => setIdea(null)}>
              ×
            </button>
          </div>
        )}
      </div>

      {/* panneau contextuel + barre d'outils */}
      <div className="notebook-chrome min-w-0 shrink-0 overflow-x-hidden px-2 pb-[calc(env(safe-area-inset-bottom)+0.4rem)] pt-1">
        <div className="flex min-h-[9.25rem] flex-col justify-end">
        {mode === 'draw' ? (
          <DrawPanel api={tools} color={color} ink={ink} doc={doc} />
        ) : selectedLayer ? (
          <ObjectPanel
            layer={selectedLayer}
            onChange={updateSelected}
            onAction={(a) => layerAction(selectedLayer.id, a)}
            onEditText={() => {
              if (selectedLayer.kind === 'text') {
                setEditText(selectedLayer)
                setSheet('text')
              }
            }}
            onPalette={async () => {
              if (selectedLayer.kind !== 'photo') return
              const cols = await extractPalette(selectedLayer.image)
              tools.addMine(cols)
              toast('Palette de la photo ajoutée à « Ma palette » ✿')
              setMode('draw')
            }}
          />
        ) : (
          <p className="px-2 py-2 text-center font-hand text-base leading-snug text-ink-soft">Touche un élément pour le déplacer. Poignée ou deux doigts : tourner, agrandir.</p>
        )}
        </div>
        <div className="mt-1 flex items-end justify-between gap-0.5 overflow-x-auto">
          <ToolButton glyph="✎" label="Dessiner" active={mode === 'draw'} onClick={() => setMode('draw')} />
          <ToolButton glyph="✥" label="Déplacer" active={mode === 'move'} onClick={() => setMode('move')} />
          <ToolButton glyph="▣" label="Photo" onClick={() => setSheet('photo')} />
          <ToolButton glyph="❀" label="Sticker" onClick={() => setSheet('sticker')} />
          <ToolButton glyph="Aa" label="Texte" onClick={() => { setEditText(null); setSheet('text') }} />
          <ToolButton glyph="☰" label="Calques" onClick={() => setSheet('layers')} />
          <ToolButton glyph="⋯" label="Plus" onClick={() => setSheet('menu')} />
        </div>
      </div>

      {sheet === 'photo' && <PhotoSheet onClose={() => setSheet(null)} onPick={(imgs) => { setSheet(null); void addPhotos(imgs) }} />}
      {sheet === 'sticker' && (
        <StickerSheet
          color={color}
          onClose={() => setSheet(null)}
          onPick={(sticker, col) => {
            setSheet(null)
            const c = center()
            addObjects([stickerLayer(sticker, col, c.x, c.y, { scale: sticker.startsWith('sprite:') ? 1.6 : 1, rot: (Math.random() - 0.5) * 16 })])
          }}
        />
      )}
      {sheet === 'text' && (
        <TextSheet
          initial={editText}
          ink={color}
          onClose={() => setSheet(null)}
          onDone={(p) => {
            setSheet(null)
            if (editText) change(patchLayer(editText.id, p))
            else {
              const c = center()
              addObjects([textLayer(p.text ?? '', c.x, c.y, p)])
            }
          }}
        />
      )}
      {sheet === 'layers' && (
        <LayersSheet
          layers={doc.layers}
          canvases={canvases.current}
          selected={selected}
          target={pinned ?? (doc.layers[doc.layers.length - 1]?.kind === 'paint' ? doc.layers[doc.layers.length - 1].id : null)}
          canAddPaint={paintCount < 8 && doc.layers.length < MAX_LAYERS}
          onClose={() => setSheet(null)}
          onPick={(l) => {
            if (l.kind === 'paint') {
              setPinned(l.id)
              setMode('draw')
            } else {
              setSelected(l.id)
              setMode('move')
            }
            setSheet(null)
          }}
          onPatch={(lid, p) => change(patchLayer(lid, p))}
          onAction={layerAction}
          onMerge={mergeDown}
          onAddPaint={() => {
            const l = paintLayer(`Dessin ${paintCount + 1}`)
            const cv = document.createElement('canvas')
            cv.width = fmt.w
            cv.height = fmt.h
            canvases.current.set(l.id, cv)
            change((d) => ({ layers: [...d.layers, l] }))
            setPinned(l.id)
            setMode('draw')
          }}
        />
      )}
      {sheet === 'paper' && <PaperSheet paper={doc.paper} format={doc.format} onClose={() => setSheet(null)} onPick={(paper) => change(() => ({ paper }))} />}
      {sheet === 'send' && <SendSheet getCreation={current} accent={accent} onClose={() => setSheet(null)} />}
      {sheet === 'menu' && (
        <MenuSheet
          title={doc.title}
          onClose={() => setSheet(null)}
          onRename={(title) => {
            live(() => ({ title }))
            scheduleSave()
          }}
          onPaper={() => setSheet('paper')}
          onExport={() => {
            setSheet(null)
            void doExport()
          }}
          onSend={() => setSheet('send')}
          onNew={async () => {
            setSheet(null)
            await flush()
            onNew()
          }}
          onDuplicate={async () => {
            setSheet(null)
            await flush()
            const nid = await duplicateCreation(id)
            if (nid) {
              setCurrentId(nid)
              toast('Copie créée : tu travailles sur la copie ✿')
              onLeave()
            }
          }}
          onDelete={async () => {
            setSheet(null)
            window.clearTimeout(saveTimer.current)
            docRef.current = null
            await deleteCreation(id)
            toast('Création supprimée')
            onLeave()
          }}
        />
      )}
    </div>
  )
}

const snapAngle = (r: number) => {
  const n = Math.round(r / 90) * 90
  return Math.abs(r - n) < 4 ? n : r
}

/** Emplacement d'un calque de dessin : on y accroche son canvas (et le trait en cours). */
function PaintSlot({ layer, canvas, stroke }: { layer: PaintLayer; canvas?: HTMLCanvasElement; stroke?: HTMLCanvasElement }) {
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = host.current
    if (!el || !canvas) return
    for (const cv of [canvas, stroke]) {
      if (!cv) continue
      cv.className = 'pointer-events-none absolute inset-0 h-full w-full'
      el.appendChild(cv)
    }
    return () => {
      for (const cv of [canvas, stroke]) if (cv?.parentElement === el) el.removeChild(cv)
    }
  }, [canvas, stroke])
  return <div ref={host} className="pointer-events-none absolute inset-0" style={{ opacity: layer.opacity, display: layer.hidden ? 'none' : undefined }} />
}

function SelectionBox({ layer: l, k }: { layer: ObjectLayer; k: number }) {
  const b = objectBounds(l)
  const s = 1 / k
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute"
      style={{ left: l.x - b.w / 2, top: l.y - b.h / 2, width: b.w, height: b.h, transform: `rotate(${l.rot}deg)`, outline: `${2 * s}px dashed var(--mls-accent)`, outlineOffset: 6 * s }}
    >
      <span
        className="absolute rounded-full bg-accent shadow-cozy"
        style={{ width: 22 * s, height: 22 * s, right: -11 * s - 6 * s, bottom: -11 * s - 6 * s, border: `${3 * s}px solid var(--mls-paper)` }}
      />
    </div>
  )
}
