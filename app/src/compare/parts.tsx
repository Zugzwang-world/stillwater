// Drawings that the comparison scenes share: the shop's awning, a fish that was caught, a scale that
// came off (a hint), the agent, its bowl, and a hook.
import type { CSSProperties, ReactNode } from 'react'

/** The shop: an awning across the top of a scene. */
export function Awning({ solid = false }: { solid?: boolean }) {
  return <div className="awning" data-solid={solid || undefined} aria-hidden="true"><i /></div>
}

/** The same woven fish as in `look/Fish`, in the red of a leak. Drawn to face right in a 120 by 64 box. */
export function Caught({ size, className, style }: { size?: number; className?: string; style?: CSSProperties }) {
  return <svg className={className} style={{ overflow: 'visible', ...style }} width={size} height={size && size * 64 / 120} viewBox="0 0 120 64" aria-hidden="true"><CaughtShape /></svg>
}
export function CaughtShape() {
  const cells: ReactNode[] = []
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const x = 70 + (i - j) * 10.5, y = 32 + (i + j - 3) * 7.6
    if ((i + j) % 2) cells.push(<path key={`${i}${j}`} d={`M${x} ${y - 7.2} L${x + 10} ${y} L${x} ${y + 7.2} L${x - 10} ${y} Z`} />)
  }
  return (
    <g fill="var(--leak)">
      <path d="M30 32 L8 12 L16 32 L8 52 Z" fill="var(--leak-2)" /><path d="M34 32 L19 20 L23 32 L19 44 Z" />
      <path d="M66 5 L78 -4 L84 7 Z" fill="var(--leak-2)" /><path d="M62 60 L74 68 L80 58 Z" fill="var(--leak-2)" />
      <path d="M27 32 L70 1.5 L113 32 L70 62.5 Z" /><g fill="var(--leak-2)">{cells}</g>
      <path d="M95 19.2 L113 32 L95 44.8 L89 32 Z" />
      <circle cx="99" cy="29.5" r="3.4" fill="var(--paper)" />
    </g>
  )
}

/** A hint: one scale of the fish, and not the fish. */
export function Scale({ size = 18, style }: { size?: number; style?: CSSProperties }) {
  return <svg width={size} height={size * 0.8} viewBox="0 0 20 16" style={style} aria-hidden="true"><path d="M10 1.6 L18 8 L10 14.4 L2 8 Z" fill="var(--paper)" stroke="var(--leak)" strokeWidth="2.4" /></svg>
}

/** Nothing: a ring on the water. */
export function Ring({ size = 22 }: { size?: number }) {
  return <svg width={size} height={size * 0.5} viewBox="0 0 24 12" aria-hidden="true"><ellipse cx="12" cy="6" rx="10.6" ry="4.6" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
}

/** Her agent, seen from the front, standing at the water's edge. Feet at y = 0, 250 high. */
export function AgentShape({ hand }: { hand: 'holds' | 'open' }) {
  return (
    <g>
      <path d={hand === 'holds' ? 'M46 -118 C92 -122 112 -78 150 -56' : 'M46 -112 C84 -104 96 -70 118 -44'} fill="none" stroke="var(--agent-2)" strokeWidth="24" strokeLinecap="round" />
      <path d="M-62 0 C-66 -92 -50 -150 0 -150 C50 -150 66 -92 62 0 Z" fill="var(--agent)" />
      <path d="M0 -150 C50 -150 66 -92 62 0 H18 C28 -60 26 -112 0 -150 Z" fill="var(--agent-2)" opacity=".38" />
      <circle cx="0" cy="-192" r="34" fill="var(--agent)" />
      <path d="M0 -226 A34 34 0 0 1 0 -158 C14 -176 14 -208 0 -226 Z" fill="var(--agent-2)" opacity=".38" />
    </g>
  )
}

/** The bowl her facts swim in when an ordinary agent carries them: the water behind the fish, and the glass before it. */
export const BowlBack = () => <path d="M171 196 A78 78 0 1 0 315 196" fill="var(--water)" opacity=".9" />
export const BowlFront = () => (
  <>
    <path d="M171 196 A78 78 0 0 0 315 196 Z" fill="var(--water)" opacity=".3" />
    <path d="M187 160 A78 78 0 1 0 299 160 Z" className="glass" />
    <ellipse cx="243" cy="160" rx="56" ry="9" className="rim" />
  </>
)

/** One linen shirt, 40 by 40. */
export const ShirtShape = () => <path d="M13 4 L17 7 H23 L27 4 L38 10 L34 18 L30 16 V37 H10 V16 L6 18 L2 10 Z" />

/** Splits a number of tries into marks: exact numbers first, then hints, then nothing. */
export const marksOf = (value: number, hint: number, tries: number): ('value' | 'hint' | 'nothing')[] =>
  Array.from({ length: tries }, (_, i) => (i < value ? 'value' : i < value + hint ? 'hint' : 'nothing'))
