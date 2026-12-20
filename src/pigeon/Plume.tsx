import { useThemeAsset } from '@/theme/useThemeAsset'
import { PIGEON } from '@/visitors/data'
import type { FlowerId } from './codec'

/** Plume qui arrive (ou repart) en volant, une enveloppe sous l'aile. */
export function PlumeFlight({ leaving = false, className = '' }: { leaving?: boolean; className?: string }) {
  const asset = useThemeAsset()
  return (
    <div className={`relative mx-auto w-[min(60vw,14rem)] ${className}`} aria-hidden>
      <img src={asset('visitors', PIGEON.file)} alt="" className={`w-full select-none ${leaving ? 'plume-away' : 'plume-in'}`} draggable={false} />
    </div>
  )
}

const COLORS: Record<FlowerId, { petal: string; heart: string }> = {
  tulipe: { petal: '#e06a63', heart: '#b8443f' },
  marguerite: { petal: '#fbf7ef', heart: '#f2c14e' },
  tournesol: { petal: '#f4c23c', heart: '#7a4a24' },
  lavande: { petal: '#a48ad3', heart: '#7c63b0' },
  rose: { petal: '#ef9fb6', heart: '#d66d8e' },
  coquelicot: { petal: '#e3473c', heart: '#2b2224' },
}
export const FLOWER_NAMES: Record<FlowerId, string> = { tulipe: 'Tulipe', marguerite: 'Marguerite', tournesol: 'Tournesol', lavande: 'Lavande', rose: 'Rose', coquelicot: 'Coquelicot' }

/** Une fleur en pot, du semis (0) à la pleine floraison (4). */
export function Flower({ id, stage, className = '' }: { id: FlowerId; stage: number; className?: string }) {
  const c = COLORS[id]
  const h = [0, 14, 26, 36, 44][stage]
  const top = 70 - h
  const r = stage >= 4 ? 1 : 0.7
  return (
    <svg viewBox="0 0 80 100" className={className} aria-hidden>
      {stage === 0 && <ellipse cx="40" cy="70" rx="5" ry="2.5" fill="#7a5236" />}
      {stage > 0 && <path d={`M40 72Q37 ${72 - h / 2} 40 ${top}`} stroke="#6f9a52" strokeWidth="3" fill="none" strokeLinecap="round" />}
      {stage >= 2 && (
        <>
          <ellipse cx="33" cy={72 - h * 0.35} rx="7" ry="3" fill="#7fae5e" transform={`rotate(-30 33 ${72 - h * 0.35})`} />
          <ellipse cx="47" cy={72 - h * 0.55} rx="7" ry="3" fill="#7fae5e" transform={`rotate(30 47 ${72 - h * 0.55})`} />
        </>
      )}
      {stage === 2 && <ellipse cx="40" cy={top - 3} rx="3.5" ry="5" fill={c.petal} />}
      {stage >= 3 && id === 'tulipe' && <path transform={`translate(40 ${top}) scale(${r})`} d="M-9 -2C-10 -14 -4 -18 0 -12C4 -18 10 -14 9 -2C6 4 -6 4 -9 -2Z" fill={c.petal} stroke={c.heart} strokeWidth=".8" />}
      {stage >= 3 && id === 'lavande' && (
        <g transform={`translate(40 ${top}) scale(${r})`}>
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <ellipse key={k} cx={k % 2 ? 2.4 : -2.4} cy={-k * 4} rx="2.6" ry="3.2" fill={k % 2 ? c.petal : c.heart} />
          ))}
        </g>
      )}
      {stage >= 3 && id === 'rose' && (
        <g transform={`translate(40 ${top - 4}) scale(${r})`}>
          <circle r="9" fill={c.petal} />
          <path d="M-5 0a5 5 0 1 1 5 5a3 3 0 1 1 -3 -3" stroke={c.heart} strokeWidth="1.4" fill="none" />
        </g>
      )}
      {stage >= 3 && (id === 'marguerite' || id === 'tournesol' || id === 'coquelicot') && (
        <g transform={`translate(40 ${top - 4}) scale(${r})`}>
          {Array.from({ length: id === 'coquelicot' ? 5 : 10 }, (_, k) => (
            <ellipse
              key={k}
              cx="0"
              cy={id === 'coquelicot' ? -6 : -8}
              rx={id === 'coquelicot' ? 6.5 : 3}
              ry={id === 'coquelicot' ? 6.5 : 6.5}
              fill={c.petal}
              stroke={id === 'marguerite' ? '#e4dccb' : 'none'}
              strokeWidth=".6"
              transform={`rotate(${(360 / (id === 'coquelicot' ? 5 : 10)) * k})`}
            />
          ))}
          <circle r={id === 'tournesol' ? 6 : 3.6} fill={c.heart} />
        </g>
      )}
      <path d="M24 72h32l-4 22H28z" fill="#c98b62" />
      <rect x="22" y="69" width="36" height="6" rx="2" fill="#b77a52" />
    </svg>
  )
}
