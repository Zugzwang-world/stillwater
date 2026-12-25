// Drawings that the comparison scenes share: the shop's awning, a fish that was caught, a scale that
// came off (a hint), the agent, its bowl, and a hook.
import type { CSSProperties, ReactNode } from 'react'
import { Person } from '../layers/art.tsx'
import { Fish } from '../look/Fish.tsx'
import { Waterline } from '../look/Ripple.tsx'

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

/** Her agent: the site's one figure, in bougainvillea pink. Feet at y = 0, about 250 high, facing right. */
export const AgentShape = () => <g transform="scale(1.5)"><Person ai phone={false} /></g>

/** The jetty she stands on. The deck is at y = 0, and the water 22 lower. */
export const Jetty = ({ width }: { width: number }) => (
  <g fill="var(--ink)"><rect x="-1400" width={1400 + width} height="10" />{[-0.3, 0.14, 0.52, 0.94].map((x) => <rect key={x} x={width * x - 5} y="8" width="10" height="17" />)}</g>
)

/** Doi Suthep and the hills, one flat colour on another, standing on the waterline. */
export const Hills = () => (
  <svg className="hills" viewBox="0 0 1440 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <path d="M0 210 L150 150 L260 176 L420 84 L500 112 L640 22 L742 96 L800 78 L960 176 L1110 128 L1250 186 L1440 118 V300 H0 Z" />
    <path d="M0 262 L190 214 L360 250 L560 196 L760 246 L930 214 L1120 258 L1290 222 L1440 250 V300 H0 Z" />
  </svg>
)

/** The water in a scene: three depths, each with a slow edge, and the bright line on top. */
export const Sea = () => (
  <div className="sea" aria-hidden="true">
    <svg viewBox="0 0 1440 300" preserveAspectRatio="none">
      <rect width="1440" height="300" fill="var(--water)" />
      <path d="M0 128 C240 112 420 146 720 130 S1200 108 1440 132 V300 H0 Z" fill="var(--water-2)" />
      <path d="M0 226 C300 244 520 208 800 224 S1240 246 1440 218 V300 H0 Z" fill="var(--deep)" />
    </svg>
    <Waterline color="var(--paper)" />
  </div>
)

/** Between two scenes: the deep of the one above hangs into the sky of the next, about 60 pixels. */
export const Swell = ({ turn }: { turn?: boolean }) => (
  <svg className="swell" data-turn={turn || undefined} viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 0 H1440 V30 C1290 6 1150 14 980 38 S640 62 440 40 S150 16 0 40 Z" fill="var(--water)" />
    <path d="M0 0 H1440 V18 C1270 2 1120 8 960 26 S620 46 430 26 S140 6 0 28 Z" fill="var(--deep)" />
  </svg>
)

/** The bowl her facts swim in when an ordinary agent carries them: the water behind the fish, and the glass before it. */
export const BowlBack = () => <path d="M172 164 A76 76 0 1 0 314 164 Z" fill="var(--water)" />
export const BowlFront = () => (
  <>
    <path d="M172 164 A76 76 0 1 0 314 164 Z" fill="var(--water)" opacity=".26" />
    <path d="M191 134 A78 78 0 1 0 295 134 Z" className="glass" />
    <ellipse cx="243" cy="134" rx="52" ry="8" className="rim" />
    <path d="M182 178 A64 64 0 0 0 198 228" className="gleam" />
  </>
)

/** The bowl with one fact in it. `up` and `turn` say how far a line has pulled the fish. */
export const Bowl = ({ up = 0, turn = 0, line, label }: { up?: number; turn?: number; line?: boolean; label?: string }) => (
  <>
    <BowlBack />
    <g className="pull" style={{ transform: `translateY(${-up}px)` }}>
      {line && <line x1="282" x2="282" y1="-900" y2="190" className="line" />}
      <g className="turn" style={{ transform: `rotate(${turn}deg)`, transformOrigin: '282px 190px' }}>
        <svg x="172" y="158" width="118" height="62.9" overflow="visible"><Fish fact="chest" size={118} label={label} /></svg>
      </g>
    </g>
    <BowlFront />
  </>
)

/** One linen shirt, 40 by 40. */
export const ShirtShape = () => <path d="M13 4 L17 7 H23 L27 4 L38 10 L34 18 L30 16 V37 H10 V16 L6 18 L2 10 Z" />

/** Splits a number of tries into marks: exact numbers first, then hints, then nothing. */
export const marksOf = (value: number, hint: number, tries: number): ('value' | 'hint' | 'nothing')[] =>
  Array.from({ length: tries }, (_, i) => (i < value ? 'value' : i < value + hint ? 'hint' : 'nothing'))
