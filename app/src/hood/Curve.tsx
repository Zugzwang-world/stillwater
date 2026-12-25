// The curve itself. On the chain its points are 381-bit numbers, which nobody can draw, so the picture
// shows the same equation over the real numbers and how two of its points are added.
import { useState } from 'react'
const X = (x: number) => 150 + x * 52, Y = (y: number) => 130 - y * 21
const up = (x: number) => Math.sqrt(Math.max(0, x ** 3 + 4)), root = -Math.cbrt(4)
const xs = Array.from({ length: 81 }, (_, i) => root + ((2.75 - root) * (i / 80) ** 2))
const half = (sign: number) => xs.map((x) => `${X(x).toFixed(1)} ${Y(sign * up(x)).toFixed(1)}`)
const line = `M${half(1).reverse().join('L')}L${half(-1).join('L')}`
export function Curve() {
  const [px, setPx] = useState(-1.1)
  const p = { x: px, y: up(px) }, q = { x: 1.2, y: up(1.2) }
  const m = (q.y - p.y) / (q.x - p.x), rx = m * m - p.x - q.x, ry = p.y + m * (rx - p.x)
  const inside = rx < 2.75
  return (
    <figure className="h-curve">
      <svg viewBox="0 0 300 260" role="img" aria-label="The curve y squared is x cubed plus 4, with P plus Q">
        <path d="M0 130H300M150 0V260" className="axis" /><path d={line} className="curve" />
        {inside && <><path d={`M${X(-2.6)} ${Y(p.y + m * (-2.6 - p.x))}L${X(2.8)} ${Y(p.y + m * (2.8 - p.x))}`} className="chord" /><path d={`M${X(rx)} ${Y(ry)}V${Y(-ry)}`} className="chord" /></>}
        {([['P', p], ['Q', q], ...(inside ? [['P + Q', { x: rx, y: -ry }]] : [])] as [string, { x: number; y: number }][]).map(([n, c]) => <g key={n} data-sum={n.length > 1 || undefined}><circle cx={X(c.x)} cy={Y(c.y)} r="5" /><text x={X(c.x) + 9} y={Y(c.y) - 7}>{n}</text></g>)}
      </svg>
      <label>Move P <input type="range" min={root + 0.02} max="0.3" step="0.01" value={px} onChange={(e) => setPx(Number(e.target.value))} /></label>
      <figcaption>y² = x³ + 4 and its addition, drawn over the real numbers.</figcaption>
    </figure>
  )
}
/** The prime under BLS12-381. */
export const P = 0x1a0111ea397fe69a4b1ba7b6434bacd764774b84f38512bf6730d2a0f6b0f6241eabfffeb153ffffb9feffffffffaaabn
/** Four words of 32 bytes, as the precompiles take a point: x in two, y in two. */
export const point = (w: string[]) => { const n = w.map(BigInt); return { x: (n[0] << 256n) | n[1], y: (n[2] << 256n) | n[3] } }
export const onCurve = ({ x, y }: { x: bigint; y: bigint }) => (y * y - x * x * x - 4n) % P === 0n
