// What the rooms share: the air and the water behind them, and a few small controls.
import { useEffect, useRef, type ReactNode } from 'react'
import { facts } from '../../facts.ts'

const wavy = (w: number, y: number, a = 3, l = 90) => { let d = `M-40 ${y}`; for (let x = -40, i = 0; x < w + 80; x += l, i++) d += ` q${l / 2} ${i % 2 ? a : -a} ${l} 0`; return d }
/** Celadon air above the waterline and indigo water below it, as in the picture. */
export function Back({ w, h, line }: { w: number; h: number; line: number }) {
  return (
    <>
      <rect width={w} height={h} fill="var(--mist)" />
      <path d={`M0 ${line} V${line * 0.62} L${w * 0.16} ${line * 0.44} L${w * 0.3} ${line * 0.66} L${w * 0.47} ${line * 0.38} L${w * 0.66} ${line * 0.7} L${w * 0.82} ${line * 0.5} L${w} ${line * 0.68} V${line} Z`} fill="var(--mist-2)" />
      <path d={`${wavy(w, line, 0)} V${h + 10} H-40 Z`} fill="var(--water)" />
      <path d={`${wavy(w, line + (h - line) * 0.46, 9, 240)} V${h + 10} H-40 Z`} fill="var(--water-2)" />
      <path d={`${wavy(w, line + (h - line) * 0.8, 9, 300)} V${h + 10} H-40 Z`} fill="var(--deep)" />
    </>
  )
}
export const Line = ({ w, y }: { w: number; y: number }) => <path className="topline" d={wavy(w, y)} fill="none" stroke="var(--on-water)" strokeWidth="3" />

/** Rings on the surface. Change `play` to start them again. */
export function Rings({ x, y, r = 90, play = 0, color = 'var(--proof)', n = 3 }: { x: number; y: number; r?: number; play?: number | string; color?: string; n?: number }) {
  return <g key={play} transform={`translate(${x} ${y})`}>{Array.from({ length: n }, (_, i) => <ellipse key={i} className="r-ring" style={{ animationDelay: `${i * 0.22}s` }} rx={r} ry={r * 0.17} fill="none" stroke={color} strokeWidth={5 - i} />)}</g>
}

export const cm = (n: number, v: number) => facts[n].show(v).replace(/\.0 /, ' ')
export const between = (n: number, low: number, high: number) => `${cm(n, low).replace(' cm', '')} to ${cm(n, high)}`

/** One choice out of a few, as plain words on the water. */
export function Pick<T extends string>({ label, value, options, onPick, className = '' }: { label: string; value: T | null; options: [T, ReactNode][]; onPick(v: T): void; className?: string }) {
  return (
    <div className={`r-pick ${className}`} role="radiogroup" aria-label={label}>
      {options.map(([v, words]) => <button key={v} type="button" role="radio" aria-checked={v === value} onClick={() => onPick(v)}>{words}</button>)}
    </div>
  )
}

/** Runs once each time the room becomes the one on screen. */
export function useArrival(on: boolean, act: () => void | (() => void)) {
  const fn = useRef(act); fn.current = act
  useEffect(() => (on ? fn.current() : undefined), [on])
}
