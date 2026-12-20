import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { onMascotEvent } from '@/lib/mascotEvents'
import { checkWritingUnlocks, useWritingCounts, type WritingCounts } from '@/lib/writing'

/**
 * Déco vivante : dessinée en SVG aux couleurs du thème, elle change avec ce que tu écris.
 * (Les couleurs viennent des variables CSS du thème et de l'ambiance.)
 */
const ACC = 'var(--mls-accent)'
const LEAF = 'var(--mls-leaf)'
const INK = 'var(--mls-ink)'
const SPINES = ['#b5654a', '#7c8f5a', '#6f8fa8', '#d4a64a', '#9b8bb8', '#c06683', '#8a5a3b', '#3d5a6c']
const rnd = (i: number) => ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1

function BookStack({ n }: { n: number }) {
  const books = Math.max(1, Math.min(n, 10))
  return (
    <>
      {Array.from({ length: books }, (_, i) => {
        const w = 56 + rnd(i) * 22
        const h = 7
        const x = 50 - w / 2 + (rnd(i + 3) - 0.5) * 8
        const y = 95 - (i + 1) * h
        const c = SPINES[i % SPINES.length]
        return (
          <g key={i}>
            <rect x={x} y={y} width={w} height={h - 0.6} rx="1.4" fill={c} />
            <rect x={x + 2} y={y + 1.2} width={w - 4} height="1.2" fill="#fff" opacity=".35" />
            <rect x={x + w - 8} y={y} width="2.2" height={h - 0.6} fill="#000" opacity=".12" />
          </g>
        )
      })}
    </>
  )
}

function CakeStand({ n }: { n: number }) {
  const cakes = Math.max(1, Math.min(n, 7))
  const spots = [[50, 0], [38, 0], [62, 0], [44, -9], [56, -9], [32, 0], [68, 0]]
  return (
    <>
      <path d="M44 95h12l-2-14h-8z" fill="#e9dcc6" stroke={INK} strokeOpacity=".25" />
      <ellipse cx="50" cy="80" rx="30" ry="4.5" fill="#f4ead8" stroke={INK} strokeOpacity=".25" />
      {spots.slice(0, cakes).map(([x, dy], i) => (
        <g key={i} transform={`translate(${x} ${76 + dy})`}>
          <rect x="-6" y="-6" width="12" height="7" rx="3" fill={i % 2 ? '#f3c6cf' : '#e8c48f'} />
          <rect x="-6" y="-3" width="12" height="2" fill="#fffaf0" opacity=".8" />
          <circle cx="0" cy="-7" r="1.6" fill={ACC} />
        </g>
      ))}
      {cakes >= 4 && <path d="M20 80C20 52 80 52 80 80" fill="#fff" fillOpacity=".18" stroke="#fff" strokeOpacity=".7" strokeWidth="1.2" />}
    </>
  )
}

function StarJar({ n, night }: { n: number; night: boolean }) {
  const stars = Math.max(1, Math.min(n, 24))
  return (
    <>
      <rect x="26" y="34" width="48" height="61" rx="10" fill="#e8f0f4" fillOpacity=".35" stroke="#9fb6c4" strokeWidth="1.6" />
      {Array.from({ length: stars }, (_, i) => {
        const x = 33 + rnd(i) * 34
        const y = 90 - (i / 24) * 50 - rnd(i + 7) * 6
        const c = SPINES[i % SPINES.length]
        return (
          <path
            key={i}
            transform={`translate(${x} ${y}) rotate(${rnd(i + 1) * 70}) scale(.9)`}
            d="M0-4.5 1.3-1.4 4.5-1.2 2-.9 2.8 3.6 0 1.8-2.8 3.6-2-.9-4.5-1.2-1.3-1.4Z"
            fill={night ? '#ffe9a8' : c}
            style={night ? { filter: 'drop-shadow(0 0 2px #ffd970)' } : undefined}
          />
        )
      })}
      <rect x="30" y="27" width="40" height="8" rx="2" fill="#c8a27a" />
      <path d="M30 31h40" stroke={ACC} strokeWidth="2.5" />
      <path d="M62 31c6-6 10 0 4 3" fill="none" stroke={ACC} strokeWidth="1.6" />
      <rect x="31" y="40" width="5" height="40" rx="2.5" fill="#fff" opacity=".35" />
    </>
  )
}

function HousePlant({ n }: { n: number }) {
  const leaves = Math.max(2, Math.min(2 + Math.floor(n / 2), 14))
  const h = 22 + leaves * 3.5
  const flowers = n >= 20 ? Math.min(1 + Math.floor((n - 20) / 10), 4) : 0
  return (
    <>
      <path d={`M50 76Q47 ${76 - h / 2} 50 ${76 - h}`} fill="none" stroke={LEAF} strokeWidth="2.4" strokeLinecap="round" />
      {Array.from({ length: leaves }, (_, i) => {
        const t = (i + 1) / (leaves + 1)
        const y = 76 - h * t
        const side = i % 2 ? 1 : -1
        const len = 14 - t * 5
        return (
          <ellipse
            key={i}
            cx={50 + side * (len / 2 + 1)}
            cy={y}
            rx={len / 2 + 1}
            ry={3.4}
            fill={LEAF}
            opacity={0.75 + rnd(i) * 0.25}
            transform={`rotate(${side * -28} ${50 + side} ${y})`}
          />
        )
      })}
      {Array.from({ length: flowers }, (_, i) => {
        const y = 76 - h * (0.92 - i * 0.18)
        const x = 50 + (i % 2 ? 9 : -9) * (i ? 1 : 0)
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            {[0, 72, 144, 216, 288].map((a) => (
              <ellipse key={a} cx="0" cy="-3.2" rx="2.4" ry="3.4" fill={ACC} transform={`rotate(${a})`} />
            ))}
            <circle r="1.8" fill="#f6d77a" />
          </g>
        )
      })}
      <path d="M34 74h32l-4 21H38z" fill="#c98b62" />
      <rect x="32" y="72" width="36" height="6" rx="2" fill="#b77a52" />
    </>
  )
}

function LetterBox({ n }: { n: number }) {
  const letters = Math.max(1, Math.min(n, 6))
  return (
    <>
      {Array.from({ length: letters }, (_, i) => (
        <g key={i} transform={`translate(${30 + i * 6} ${60 - (i % 3) * 4}) rotate(${(rnd(i) - 0.5) * 16})`}>
          <rect width="26" height="17" rx="1.5" fill="#f6ead2" stroke={INK} strokeOpacity=".25" strokeWidth=".8" />
          <path d="M0 0l13 9 13-9" fill="none" stroke={INK} strokeOpacity=".3" strokeWidth=".8" />
          <circle cx="13" cy="9" r="2.6" fill={ACC} />
        </g>
      ))}
      <path d="M22 70h56v25H22z" fill="#a8774f" />
      <path d="M22 70h56v4H22z" fill="#8a5f3d" />
      <rect x="42" y="80" width="16" height="5" rx="2.5" fill="#d9b483" />
    </>
  )
}

function Garland({ n, night }: { n: number; night: boolean }) {
  const bulbs = Math.max(3, Math.min(Math.floor(n / 2) + 2, 16))
  const pts = Array.from({ length: bulbs }, (_, i) => {
    const t = (i + 0.5) / bulbs
    return { x: 4 + t * 92, y: 30 + Math.sin(t * Math.PI) * 26 }
  })
  const colors = ['#ffd970', '#ffb38a', '#f5a3b8', '#bfe3a0', '#a9d3f0']
  return (
    <>
      <path d="M2 28Q50 76 98 28" fill="none" stroke="#5b4a3a" strokeWidth="1" />
      {pts.map((p, i) => (
        <g key={i}>
          {night && <circle cx={p.x} cy={p.y + 4} r="6" fill={colors[i % colors.length]} opacity=".35" style={{ filter: 'blur(2px)' }} />}
          <rect x={p.x - 1.2} y={p.y - 1} width="2.4" height="2.4" fill="#5b4a3a" />
          <ellipse cx={p.x} cy={p.y + 4} rx="2.3" ry="3.4" fill={colors[i % colors.length]} opacity={night ? 1 : 0.85} />
        </g>
      ))}
    </>
  )
}

export function LivingDrawing({ kind, counts, night = false }: { kind: string; counts?: WritingCounts; night?: boolean }) {
  const c = counts ?? { readings: 1, recipes: 1, memories: 1, answers: 3, letters: 1, creations: 0, total: 6 }
  return (
    <svg viewBox="0 0 100 100" aria-hidden className="h-full w-full overflow-visible">
      {kind === 'book-stack' && <BookStack n={c.readings} />}
      {kind === 'cake-stand' && <CakeStand n={c.recipes} />}
      {kind === 'star-jar' && <StarJar n={c.answers} night={night} />}
      {kind === 'house-plant' && <HousePlant n={c.total} />}
      {kind === 'letter-box' && <LetterBox n={c.letters} />}
      {kind === 'garland' && <Garland n={c.total} night={night} />}
    </svg>
  )
}

/** Objet vivant posé dans la pièce : se redessine quand les carnets changent. */
export function LivingItem({ kind, night }: { kind: string; night: boolean }) {
  const counts = useWritingCounts()
  return <LivingDrawing kind={kind} counts={counts} night={night} />
}

/** À monter une fois dans le routeur : vérifie les déblocages d'écriture au bon moment. */
export function WritingWatcher() {
  const { pathname } = useLocation()
  useEffect(() => {
    const t = window.setTimeout(() => void checkWritingUnlocks(), 1500)
    return () => window.clearTimeout(t)
  }, [pathname])
  useEffect(
    () =>
      onMascotEvent((e) => {
        if (['newEntry', 'photo', 'creation', 'dailyAnswered', 'letterSealed'].includes(e)) window.setTimeout(() => void checkWritingUnlocks(), 2500)
      }),
    [],
  )
  return null
}
