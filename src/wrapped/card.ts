import { drawPaper, DEFAULT_PAPER } from '@/atelier/papers'
import { getWeather, type WeatherId } from '@/rituals/data'
import { weatherSvg } from '@/rituals/WeatherIcon'
import { getThemeAsset } from '@/theme/getThemeAsset'
import { mascotFile } from '@/theme/assets'
import type { ThemeId } from '@/theme/types'
import { getVisitor } from '@/visitors/data'
import { ofMonth, type MonthStats } from './stats'

export const CARD_W = 1080
export const CARD_H = 1920

const load = (src: string) =>
  new Promise<HTMLImageElement | null>((res) => {
    const im = new Image()
    im.onload = () => res(im)
    im.onerror = () => res(null)
    im.src = src
  })
/** « #b5654a » + opacité → rgba (le canevas ne connaît pas toujours color-mix). */
function alpha(color: string, a: number) {
  const m = /^#?([0-9a-f]{6})$/i.exec(color.trim())
  if (!m) return `rgba(0,0,0,${a})`
  const n = parseInt(m[1], 16)
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`
}
const svgUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`

function wrap(c: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number, maxLines = 3) {
  const words = text.split(' ')
  let line = ''
  let n = 0
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i]
    if (c.measureText(test).width > maxW && line) {
      if (n === maxLines - 1) {
        c.fillText(`${line}…`, x, y + n * lh)
        return n + 1
      }
      c.fillText(line, x, y + n * lh)
      line = words[i]
      n++
    } else line = test
  }
  c.fillText(line, x, y + n * lh)
  return n + 1
}

/**
 * La carte « story » à partager (1080 × 1920) : la météo du mois, quelques chiffres,
 * le visiteur du mois et la mascotte. Jamais le texte du journal.
 */
export async function renderWrappedCard(s: MonthStats, opts: { theme: ThemeId; companion: string; showTitles: boolean }) {
  const cv = document.createElement('canvas')
  cv.width = CARD_W
  cv.height = CARD_H
  const c = cv.getContext('2d')!
  const css = getComputedStyle(document.documentElement)
  const v = (k: string, d: string) => css.getPropertyValue(k).trim() || d
  const ink = v('--mls-ink', '#4a3a2e')
  const soft = v('--mls-ink-soft', '#7a6a5c')
  const accent = v('--mls-accent', '#b5654a')
  const serif = v('--mls-font-serif', 'Georgia, serif')
  const hand = v('--mls-font-hand', 'cursive')
  await Promise.all([document.fonts.load(`600 80px ${serif}`), document.fonts.load(`40px ${hand}`)]).catch(() => undefined)

  drawPaper(c, DEFAULT_PAPER[opts.theme] ?? 'creme', CARD_W, CARD_H)
  // un voile doux en haut, à la couleur du thème
  const g = c.createLinearGradient(0, 0, 0, 700)
  g.addColorStop(0, alpha(accent, 0.22))
  g.addColorStop(1, alpha(accent, 0))
  c.fillStyle = g
  c.fillRect(0, 0, CARD_W, 700)

  c.textAlign = 'center'
  c.fillStyle = accent
  c.font = `42px ${hand}`
  c.fillText('My Little Space', CARD_W / 2, 130)
  c.fillStyle = ink
  c.font = `600 96px ${serif}`
  c.fillText('Mon mois', CARD_W / 2, 240)
  c.fillText(ofMonth(s.name), CARD_W / 2, 345)

  // ciel du mois
  const top = s.topWeather
  let y = 390
  if (top) {
    const icon = await load(svgUrl(weatherSvg(top)))
    if (icon) c.drawImage(icon, CARD_W / 2 - 85, y, 170, 170)
    c.fillStyle = soft
    c.font = `38px ${hand}`
    c.fillText('un mois plutôt', CARD_W / 2, y + 215)
    c.fillStyle = ink
    c.font = `600 68px ${serif}`
    c.fillText(getWeather(top)!.label.toLowerCase(), CARD_W / 2, y + 285)
    y += 330
  } else {
    c.fillStyle = soft
    c.font = `42px ${hand}`
    c.fillText('un mois tout en douceur', CARD_W / 2, y + 80)
    y += 140
  }

  // calendrier des météos
  const [yy, mm] = s.month.split('-').map(Number)
  const lead = (new Date(yy, mm - 1, 1).getDay() + 6) % 7
  const cell = 88
  const gx = (CARD_W - cell * 7) / 2
  const icons = new Map<WeatherId, HTMLImageElement | null>()
  for (const w of new Set(s.weatherByDay.filter(Boolean) as WeatherId[])) icons.set(w, await load(svgUrl(weatherSvg(w))))
  s.weatherByDay.forEach((w, i) => {
    const k = i + lead
    const cx = gx + (k % 7) * cell
    const cy = y + Math.floor(k / 7) * cell
    c.fillStyle = alpha(ink, w ? 0.07 : 0.04)
    c.beginPath()
    c.roundRect(cx + 5, cy + 5, cell - 10, cell - 10, 20)
    c.fill()
    const im = w ? icons.get(w) : null
    if (im) c.drawImage(im, cx + 12, cy + 12, cell - 24, cell - 24)
    else {
      c.fillStyle = alpha(ink, 0.35)
      c.font = `26px ${hand}`
      c.fillText(String(i + 1), cx + cell / 2, cy + cell / 2 + 9)
    }
  })
  y += 6 * cell + 40

  // trois chiffres
  const nums: [number, string][] = [
    [s.daysLogged, s.daysLogged > 1 ? 'jours notés' : 'jour noté'],
    [s.pages, s.pages > 1 ? 'pages écrites' : 'page écrite'],
    s.memories ? [s.memories, s.memories > 1 ? 'souvenirs' : 'souvenir'] : [s.watered, s.watered > 1 ? 'arrosages' : 'arrosage'],
  ]
  nums.forEach(([n, label], i) => {
    const cx = CARD_W / 2 + (i - 1) * 310
    c.fillStyle = accent
    c.font = `600 88px ${serif}`
    c.fillText(String(n), cx, y + 70)
    c.fillStyle = soft
    c.font = `34px ${hand}`
    c.fillText(label, cx, y + 120)
  })
  y += 175

  // visiteur du mois, recette et lecture (colonne de texte au milieu, mascotte à droite)
  const visitor = s.visitors[0] ? getVisitor(s.visitors[0].id) : undefined
  c.textAlign = 'left'
  let tx = 90
  let ty = y + 40
  if (visitor) {
    const im = await load(getThemeAsset(opts.theme, 'visitors', visitor.file))
    if (im) c.drawImage(im, 40, y - 10, 240, 240)
    tx = 290
    c.fillStyle = soft
    c.font = `32px ${hand}`
    c.fillText('visiteur du mois', tx, ty)
    c.fillStyle = ink
    c.font = `600 52px ${serif}`
    c.fillText(visitor.name, tx, ty + 58)
    c.fillStyle = soft
    c.font = `32px ${hand}`
    c.fillText(visitor.feeling, tx, ty + 102)
    ty += 170
  }
  if (opts.showTitles) {
    const maxW = CARD_W - tx - 300
    c.fillStyle = ink
    c.font = `36px ${serif}`
    if (s.topRecipe) ty += 46 * wrap(c, `Recette phare : ${s.topRecipe.title}`, tx, ty, maxW, 44, 2) + 8
    if (s.topReading) ty += 46 * wrap(c, `Lecture du mois : ${s.topReading.title}`, tx, ty, maxW, 44, 2)
  }

  // mascotte compagne, en bas à droite
  const mascot = await load(getThemeAsset(opts.theme, 'mascots', mascotFile(opts.companion, false)))
  if (mascot) c.drawImage(mascot, CARD_W - 310, CARD_H - 360, 290, 290)
  c.textAlign = 'center'
  c.fillStyle = soft
  c.font = `30px ${hand}`
  c.fillText('mes pages restent à moi ✿', CARD_W / 2, CARD_H - 50)
  return cv
}
