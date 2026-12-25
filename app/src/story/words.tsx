// Lines of text that stand on the water. They rise out of it, and their reflection goes the other way.
import { display } from './cast.ts'
import { mix } from './paint.ts'
import type { Kit, View } from './stage.ts'
import { on } from './time.ts'
import { Piece } from './world.ts'

/** `wide` for a wide screen and `tall` for a phone, so that every line break is chosen. */
export function Say({ wide, tall, isTall, className = '', as: Tag = 'p' }: { wide: string[]; tall?: string[]; isTall: boolean; className?: string; as?: 'p' | 'h1' | 'h2' }) {
  const rows = isTall && tall ? tall : wide
  return <Tag className={`w-say ${className}`}><span className="w-in">{rows.map((r, i) => <span className="w-row" key={i}>{r}{i < rows.length - 1 ? ' ' : ''}</span>)}</span></Tag>
}
/** Moves a line out of the water (from below its lower edge) or down into it (from above). `x` is 0 hidden, 1 in place. */
export const lift = (el: Element | null | undefined, x: number, down = false) => {
  const inner = el?.firstElementChild as HTMLElement | null
  if (!inner) return
  const y = ((1 - x) * (down ? -104 : 104)).toFixed(2)
  if (inner.dataset.y === y) return
  inner.dataset.y = y; inner.style.transform = `translate3d(0, ${y}%, 0)`; inner.style.visibility = x < 0.004 ? 'hidden' : 'visible'
}
/** Fades something in. `hold` keeps it in reach of the keyboard while it cannot be seen. */
export const show = (el: HTMLElement | null | undefined, x: number, shift = 14, hold = false) => {
  if (!el) return
  const key = x.toFixed(3)
  if (el.dataset.x === key) return
  el.dataset.x = key; el.style.opacity = key
  if (!hold) el.style.visibility = x < 0.01 ? 'hidden' : 'visible'
  if (shift) el.style.transform = `translate3d(0, ${((1 - x) * shift).toFixed(2)}px, 0)`
}

/** Draws the lines of `el` into the mirror, exactly under the words on the page. */
export function mirrorWords(k: Kit, v: View, el: HTMLElement, line: number, colour = mix('agent', 'paper', 0.3)): Piece {
  const rows = [...el.querySelectorAll<HTMLElement>('.w-row')]
  const cs = getComputedStyle(rows[0]), fs = parseFloat(cs.fontSize), lh = rows[0].offsetHeight, ls = parseFloat(cs.letterSpacing) || 0
  const tex = k.w.pen(el.offsetWidth / v.U, el.offsetHeight / v.U, (c) => {
    c.font = display(fs / v.U); c.fillStyle = colour; c.textBaseline = 'alphabetic'
    if ('letterSpacing' in c) (c as unknown as { letterSpacing: string }).letterSpacing = `${ls / v.U}px`
    const m = c.measureText('Hg'), a = m.fontBoundingBoxAscent, d = m.fontBoundingBoxDescent
    rows.forEach((r) => c.fillText(r.textContent!.trimEnd(), r.offsetLeft / v.U, (r.offsetTop + lh / 2) / v.U + (a - d) / 2))
  })
  return new Piece({ tex, par: 0, seen: 'mirror', z: 60, ax: 0, ay: 0, x: (el.offsetLeft - v.W / 2) / v.U, y: (line * v.H - el.offsetTop - el.offsetHeight) / v.U })
}

export interface Beat { in: number; out: number }
/** 0 hidden, 1 in place, for a line that comes at `in` and leaves at `out`. */
export const beat = (t: number, b: Beat, dur = 0.95) => on(t, b.in, dur) * (1 - on(t, b.out, 0.6))
