// Pla taphian: the woven palm-leaf carp that hangs in Thai homes. One fish is one fact about Ana.
import type { CSSProperties, ReactNode } from 'react'

export type FactName = 'chest' | 'waist' | 'shoulders' | 'sleeve' | 'birthday' | 'PIN' | 'name' | 'address'
/** Each fact has its own weave, so a viewer can follow one fish through a scene. Never jade or red: those mean a proof and a leak. */
const weave: Record<FactName, [string, string]> = {
  chest: ['#ffb21a', '#e08a00'], waist: ['#ffc94d', '#e0641a'], shoulders: ['#ffb21a', '#ff6b9a'], sleeve: ['#ffd98a', '#e08a00'],
  birthday: ['#ff9f43', '#c7326a'], PIN: ['#ffc02e', '#1a2168'], name: ['#ffd06b', '#8592ee'], address: ['#ffbf47', '#2433a8'],
}

/** Drawn to face right in a 120 by 64 box. `label` prints the value on the body. */
export function Fish({ fact = 'chest', size = 120, label, flip, ghost, className, style }: {
  fact?: FactName; size?: number; label?: string; flip?: boolean; ghost?: boolean; className?: string; style?: CSSProperties
}) {
  const [a, b] = weave[fact]
  const cells: ReactNode[] = []
  // The body is a diamond of small diamonds, woven in two colours.
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const x = 70 + (i - j) * 10.5, y = 32 + (i + j - 3) * 7.6
    cells.push(<path key={`${i}${j}`} d={`M${x} ${y - 7.2} L${x + 10} ${y} L${x} ${y + 7.2} L${x - 10} ${y} Z`} fill={(i + j) % 2 ? a : b} />)
  }
  return (
    <svg className={className} style={{ transform: flip ? 'scaleX(-1)' : undefined, overflow: 'visible', ...style }} width={size} height={size * 64 / 120} viewBox="0 0 120 64" aria-hidden="true">
      <g opacity={ghost ? 0.28 : 1}>
        <g className="fish-tail" style={{ transformOrigin: '30px 32px' }}>
          <path d="M30 32 L8 12 L16 32 L8 52 Z" fill={b} />
          <path d="M34 32 L19 20 L23 32 L19 44 Z" fill={a} />
        </g>
        <path d="M66 5 L78 -4 L84 7 Z" fill={b} /><path d="M62 60 L74 68 L80 58 Z" fill={b} />
        <path d="M27 32 L70 1.5 L113 32 L70 62.5 Z" fill={a} />
        {cells}
        <path d="M95 19.2 L113 32 L95 44.8 L89 32 Z" fill={a} />
        <circle cx="99" cy="29.5" r="3.4" fill="#0d1440" /><circle cx="100" cy="28.6" r="1" fill="#fff" />
      </g>
      {label && <text x="68" y="33" transform={flip ? 'scale(-1 1) translate(-136 0)' : undefined} textAnchor="middle" dominantBaseline="middle" style={{ font: `700 ${label.length > 7 ? 11 : 15}px var(--display)`, paintOrder: 'stroke', stroke: '#fff7e2', strokeWidth: 5, strokeLinejoin: 'round' }} fill="#0d1440">{label}</text>}
    </svg>
  )
}
