// A seal is one hash. Here its bits choose the weave, so two different seals never look alike.
import type { CSSProperties } from 'react'

const tones = ['var(--on-water)', 'var(--on-water-soft)', 'var(--sky-hour)', 'color-mix(in oklab, var(--on-water-soft) 50%, var(--water))']
/** A woven diamond, `r` units from its middle to a tip, drawn around 0,0 inside an svg. A change runs through it from the tip `from`. */
export function Weave({ value, r = 100, n = 6, from = 'top', style, className }: { value: bigint; from?: 'top' | 'left' | 'foot'; r?: number; n?: number; style?: CSSProperties; className?: string }) {
  const step = r / n, apart = Math.floor(252 / (n * n))
  return (
    <g className={`weave ${className ?? ''}`} style={style}>
      <path d={`M0 ${-r * 1.06} L${r * 1.06} 0 L0 ${r * 1.06} L${-r * 1.06} 0 Z`} fill="var(--ink)" />
      {Array.from({ length: n * n }, (_, c) => {
        const i = c % n, j = Math.floor(c / n)
        const x = (i - j) * step, y = (i + j - n + 1) * step
        const bits = Number((value >> BigInt(c * apart)) & 3n)
        const s = step * 0.95
        return <path key={c} className="cell" d={`M0 ${-s} L${s} 0 L0 ${s} L${-s} 0 Z`} fill={tones[bits]}
          style={{ translate: `${x}px ${y}px`, transitionDelay: `${(from === 'left' ? i - j + n - 1 : from === 'foot' ? 2 * n - 2 - i - j : i + j) * 28}ms`, rotate: `${bits * 90}deg` }} />
      })}
    </g>
  )
}
