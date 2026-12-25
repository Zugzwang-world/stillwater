import type { CSSProperties } from 'react'
import './ripple.css'

/** Rings on the water: a proof touched the surface. Change `play` (such as a counter) to start them again. */
export function Ripple({ play = 0, size = 260, color = 'var(--proof)', loop, style }: { play?: number | string; size?: number; color?: string; loop?: boolean; style?: CSSProperties }) {
  return (
    <span className="ripple" data-loop={loop || undefined} style={{ width: size, height: size * 0.3, color, ...style }} key={play} aria-hidden="true">
      <i /><i /><i />
    </span>
  )
}

/** The line between what others see and what is hers. */
export function Waterline({ color = 'currentColor', style }: { color?: string; style?: CSSProperties }) {
  return (
    <svg className="waterline" style={{ color, ...style }} viewBox="0 0 1200 12" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 6 C100 2 200 10 300 6 S500 2 600 6 S800 10 900 6 S1100 2 1200 6 S1400 10 1500 6 S1700 2 1800 6 S2000 10 2100 6 S2300 2 2400 6" fill="none" stroke="currentColor" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
