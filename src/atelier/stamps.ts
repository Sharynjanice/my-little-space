/**
 * Tampons vectoriels (SVG 100×100) dessinés en code, recolorables.
 * `C` = couleur choisie. Rendus en data-URL : même image à l'écran et à l'export.
 */

type Draw = () => string

const pt = (cx: number, cy: number, r: number, a: number) => [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const
const f = (n: number) => +n.toFixed(2)

function starPath(cx: number, cy: number, n: number, r1: number, r2: number, rot = -Math.PI / 2) {
  const pts: string[] = []
  for (let i = 0; i < n * 2; i++) {
    const [x, y] = pt(cx, cy, i % 2 ? r2 : r1, rot + (i * Math.PI) / n)
    pts.push(`${f(x)} ${f(y)}`)
  }
  return `M${pts.join('L')}Z`
}

function around(n: number, fn: (deg: number) => string) {
  return Array.from({ length: n }, (_, i) => fn((360 / n) * i)).join('')
}

function scallopRect(x: number, y: number, w: number, h: number, r: number) {
  let d = `M${x} ${y}`
  const nx = Math.round(w / (r * 2))
  const ny = Math.round(h / (r * 2))
  const sx = w / nx
  const sy = h / ny
  for (let i = 0; i < nx; i++) d += `a${sx / 2} ${r} 0 0 1 ${sx} 0`
  for (let i = 0; i < ny; i++) d += `a${r} ${sy / 2} 0 0 1 0 ${sy}`
  for (let i = 0; i < nx; i++) d += `a${sx / 2} ${r} 0 0 1 ${-sx} 0`
  for (let i = 0; i < ny; i++) d += `a${r} ${sy / 2} 0 0 1 0 ${-sy}`
  return d + 'Z'
}

const S = (w = 6) => `fill="none" stroke="C" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`

export const STAMPS: { id: string; label: string; draw: Draw }[] = [
  { id: 'heart', label: 'Cœur', draw: () => `<path fill="C" d="M50 88C20 66 5 47 13 28 21 11 42 13 50 30 58 13 79 11 87 28 95 47 80 66 50 88Z"/>` },
  { id: 'heart-line', label: 'Cœur tracé', draw: () => `<path ${S(5)} d="M50 84C23 64 10 47 17 31 24 16 42 18 50 33 58 18 76 16 83 31 90 47 77 64 50 84Z"/>` },
  { id: 'star', label: 'Étoile', draw: () => `<path fill="C" stroke="C" stroke-width="5" stroke-linejoin="round" d="${starPath(50, 53, 5, 42, 18)}"/>` },
  { id: 'sparkle', label: 'Scintille', draw: () => `<path fill="C" d="M50 4Q55 45 96 50 55 55 50 96 45 55 4 50 45 45 50 4Z"/>` },
  {
    id: 'sparkles',
    label: 'Étincelles',
    draw: () =>
      `<path fill="C" d="M40 14Q44 46 72 50 44 54 40 86 36 54 8 50 36 46 40 14Z"/><path fill="C" d="M78 8Q80 22 92 24 80 26 78 40 76 26 64 24 76 22 78 8Z"/><circle fill="C" cx="80" cy="78" r="6"/>`,
  },
  {
    id: 'flower',
    label: 'Fleur',
    draw: () => around(5, (d) => `<ellipse fill="C" cx="50" cy="27" rx="15" ry="22" transform="rotate(${d} 50 50)"/>`) + `<circle fill="#fff" fill-opacity=".75" cx="50" cy="50" r="12"/>`,
  },
  {
    id: 'daisy',
    label: 'Marguerite',
    draw: () => around(14, (d) => `<ellipse fill="C" fill-opacity=".85" cx="50" cy="22" rx="6.5" ry="20" transform="rotate(${d} 50 50)"/>`) + `<circle fill="C" cx="50" cy="50" r="13"/><circle fill="#fff" fill-opacity=".35" cx="46" cy="46" r="5"/>`,
  },
  {
    id: 'blossom',
    label: 'Fleur de cerisier',
    draw: () => around(5, (d) => `<path fill="C" d="M50 50C36 40 32 18 44 8L50 15 56 8C68 18 64 40 50 50Z" transform="rotate(${d} 50 50)"/>`) + `<circle fill="#fff" fill-opacity=".6" cx="50" cy="50" r="6"/>`,
  },
  { id: 'petal', label: 'Pétale', draw: () => `<path fill="C" d="M50 92C22 74 14 40 30 16 38 26 44 26 50 12 56 26 62 26 70 16 86 40 78 74 50 92Z"/>` },
  {
    id: 'leaf',
    label: 'Feuille',
    draw: () => `<path fill="C" d="M50 94C18 72 16 30 50 6 84 30 82 72 50 94Z"/><path fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="3" stroke-linecap="round" d="M50 88V20M50 44 36 32M50 60 64 48M50 74 38 64"/>`,
  },
  {
    id: 'branch',
    label: 'Brindille',
    draw: () =>
      `<path ${S(4)} d="M14 90C34 66 52 44 86 10"/>` +
      [
        [30, 70, -60],
        [42, 56, 30],
        [52, 44, -60],
        [64, 32, 30],
        [74, 22, -60],
      ]
        .map(([x, y, r]) => `<ellipse fill="C" cx="${x}" cy="${y}" rx="6" ry="13" transform="rotate(${r} ${x} ${y}) translate(0 -10)"/>`)
        .join(''),
  },
  { id: 'moon', label: 'Lune', draw: () => `<path fill="C" d="M60 8A43 43 0 1 0 92 66 35 35 0 1 1 60 8Z"/>` },
  {
    id: 'sun',
    label: 'Soleil',
    draw: () => `<circle fill="C" cx="50" cy="50" r="22"/>` + around(12, (d) => `<rect fill="C" x="47" y="6" width="6" height="15" rx="3" transform="rotate(${d} 50 50)"/>`),
  },
  { id: 'cloud', label: 'Nuage', draw: () => `<path fill="C" d="M24 76C10 76 6 60 16 54 12 40 28 32 38 38 42 22 64 20 70 36 84 32 94 46 88 58 96 66 90 78 78 76Z"/>` },
  {
    id: 'rainbow',
    label: 'Arc-en-ciel',
    draw: () => `<path ${S(9)} d="M12 76A38 38 0 0 1 88 76"/><path ${S(9)} stroke-opacity=".65" d="M25 76A25 25 0 0 1 75 76"/><path ${S(9)} stroke-opacity=".35" d="M38 76A12 12 0 0 1 62 76"/>`,
  },
  {
    id: 'butterfly',
    label: 'Papillon',
    draw: () =>
      `<ellipse fill="C" cx="30" cy="36" rx="20" ry="24" transform="rotate(-25 30 36)"/><ellipse fill="C" cx="70" cy="36" rx="20" ry="24" transform="rotate(25 70 36)"/><ellipse fill="C" fill-opacity=".7" cx="34" cy="68" rx="13" ry="16" transform="rotate(25 34 68)"/><ellipse fill="C" fill-opacity=".7" cx="66" cy="68" rx="13" ry="16" transform="rotate(-25 66 68)"/><rect fill="C" x="46.5" y="30" width="7" height="50" rx="3.5"/><path ${S(3)} d="M48 30 40 14M52 30 60 14"/>`,
  },
  {
    id: 'mushroom',
    label: 'Champignon',
    draw: () => `<path fill="C" d="M8 54C8 26 28 10 50 10S92 26 92 54Z"/><path fill="C" fill-opacity=".55" d="M38 54H62L66 88C66 92 34 92 34 88Z"/><circle fill="#fff" fill-opacity=".8" cx="32" cy="34" r="7"/><circle fill="#fff" fill-opacity=".8" cx="62" cy="26" r="5"/><circle fill="#fff" fill-opacity=".8" cx="72" cy="44" r="6"/>`,
  },
  {
    id: 'cat',
    label: 'Chaton',
    draw: () => `<path fill="C" fill-rule="evenodd" d="M14 18 32 34A36 33 0 0 1 68 34L86 18 84 50A36 33 0 1 1 16 50ZM36 56A5 6 0 1 0 36.1 56ZM64 56A5 6 0 1 0 64.1 56Z"/>`,
  },
  {
    id: 'paw',
    label: 'Patte',
    draw: () => `<path fill="C" d="M50 52C34 52 22 66 26 78 30 90 44 84 50 84S70 90 74 78C78 66 66 52 50 52Z"/><ellipse fill="C" cx="22" cy="44" rx="9" ry="12"/><ellipse fill="C" cx="38" cy="26" rx="9" ry="12"/><ellipse fill="C" cx="62" cy="26" rx="9" ry="12"/><ellipse fill="C" cx="78" cy="44" rx="9" ry="12"/>`,
  },
  {
    id: 'bow',
    label: 'Nœud',
    draw: () => `<path fill="C" d="M50 46 14 24C6 22 4 30 6 46S10 70 16 68L50 52ZM50 46 86 24C94 22 96 30 94 46S90 70 84 68L50 52Z"/><path fill="C" fill-opacity=".75" d="M44 52 30 92 40 86 46 94 52 56ZM56 52 70 92 60 86 54 94 48 56Z"/><circle fill="C" cx="50" cy="49" r="9"/>`,
  },
  {
    id: 'cup',
    label: 'Tasse',
    draw: () => `<path fill="C" d="M18 44H72V58C72 74 60 84 45 84S18 74 18 58Z"/><path ${S(6)} d="M72 50C86 48 88 66 72 68"/><rect fill="C" fill-opacity=".6" x="8" y="86" width="74" height="6" rx="3"/><path ${S(4)} stroke-opacity=".7" d="M34 36C28 28 40 24 34 14M50 36C44 28 56 24 50 14"/>`,
  },
  { id: 'envelope', label: 'Lettre', draw: () => `<rect ${S(5)} x="10" y="24" width="80" height="54" rx="5"/><path ${S(5)} d="M12 28 50 56 88 28"/>` },
  { id: 'note', label: 'Note de musique', draw: () => `<path fill="C" d="M38 16 84 8V66A12 10 0 1 1 76 57V26L46 31V76A12 10 0 1 1 38 67Z"/>` },
  { id: 'arrow', label: 'Flèche', draw: () => `<path ${S(5)} d="M12 74C24 40 50 82 56 54 60 34 40 34 46 50 52 66 78 58 86 28"/><path ${S(5)} d="M74 32 86 26 90 40"/>` },
  { id: 'bubble', label: 'Bulle', draw: () => `<path ${S(5)} d="M50 14C26 14 8 28 8 46S26 76 48 78L36 92 62 76C80 72 92 60 92 46 92 28 74 14 50 14Z"/>` },
  { id: 'circle', label: 'Entourer', draw: () => `<path ${S(4)} d="M60 16C30 10 6 26 8 50S40 88 64 82 96 52 84 30C76 18 56 12 40 18"/>` },
  { id: 'scribble', label: 'Souligner', draw: () => `<path ${S(5)} d="M6 56C16 44 22 64 32 52S46 44 54 56 70 62 78 50 90 46 94 54"/>` },
  { id: 'frame', label: 'Cadre festonné', draw: () => `<path ${S(3.5)} d="${scallopRect(10, 10, 80, 80, 4)}"/>` },
  {
    id: 'tape',
    label: 'Washi tape',
    draw: () =>
      `<path fill="C" fill-opacity=".6" d="M4 38 8 42 4 46 8 50 4 54 8 58 4 62H96L92 58 96 54 92 50 96 46 92 42 96 38Z"/><path fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="3" d="${Array.from({ length: 9 }, (_, i) => `M${12 + i * 10} 38l-6 24`).join('')}"/>`,
  },
  { id: 'label', label: 'Étiquette', draw: () => `<path ${S(4)} d="M16 30H74L90 50 74 70H16Z"/><circle fill="C" cx="76" cy="50" r="4"/>` },
  { id: 'banner', label: 'Banderole', draw: () => `<path fill="C" d="M18 32H82V64H18Z"/><path fill="C" fill-opacity=".65" d="M18 40H4L12 54 4 70H26V64H18ZM82 40H96L88 54 96 70H74V64H82Z"/>` },
  {
    id: 'gem',
    label: 'Pierre précieuse',
    draw: () => `<path fill="C" d="M28 14H72L92 38 50 90 8 38Z"/><path fill="#fff" fill-opacity=".35" d="M28 14 38 38H62L72 14ZM8 38H38L50 90Z"/>`,
  },
  { id: 'pebble', label: 'Galet', draw: () => `<path fill="C" d="M20 62C10 44 22 22 46 18S88 26 90 48 76 84 50 84 28 76 20 62Z"/><path fill="#fff" fill-opacity=".3" d="M34 34C42 26 58 26 64 30 52 30 42 34 34 40Z"/>` },
  { id: 'wave', label: 'Vague', draw: () => `<path ${S(5)} d="M6 44C18 32 28 56 40 44S62 32 74 44 88 56 94 44"/><path ${S(5)} stroke-opacity=".55" d="M6 62C18 50 28 74 40 62S62 50 74 62 88 74 94 62"/>` },
  { id: 'planet', label: 'Planète', draw: () => `<circle fill="C" cx="50" cy="50" r="24"/><ellipse fill="none" stroke="C" stroke-opacity=".7" stroke-width="5" cx="50" cy="52" rx="44" ry="12" transform="rotate(-18 50 52)"/>` },
]

export const getStamp = (id: string) => STAMPS.find((s) => s.id === id)

export function stampSvg(id: string, color: string) {
  const s = getStamp(id)
  const body = s ? s.draw().replace(/"C"/g, `"${color}"`) : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="400" height="400">${body}</svg>`
}

export const stampUrl = (id: string, color: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(stampSvg(id, color))}`
