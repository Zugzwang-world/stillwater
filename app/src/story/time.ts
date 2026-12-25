// Time for the scenes. Each scene is a plain function of its own seconds, so any moment can be drawn again.
const bez = (() => { // cubic-bezier(.2, .7, .2, 1), the one ease of the site
  const n = 128, table = new Float32Array(n + 1)
  const f = (a: number, b: number, s: number) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3
  for (let i = 0; i <= n; i++) {
    const x = i / n
    let lo = 0, hi = 1
    for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (f(0.2, 0.2, m) < x) lo = m; else hi = m }
    table[i] = f(0.7, 1, (lo + hi) / 2)
  }
  return table
})()
export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))
export const ease = (x: number) => { const v = clamp(x) * 128, i = Math.floor(v); return i >= 128 ? 1 : bez[i] + (bez[i + 1] - bez[i]) * (v - i) }
/** Slow at both ends, for the camera and for things that travel. */
export const glide = (x: number) => { const t = clamp(x); return t * t * t * (t * (t * 6 - 15) + 10) }
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
/** A throw from `a` to `b`, `up` high in the middle. */
export const arc = (a: [number, number], b: [number, number], q: number, up: number): [number, number] => [lerp(a[0], b[0], q), lerp(a[1], b[1], q) + 4 * up * q * (1 - q)]
/** From 0 to 1, starting at `from` seconds and taking `dur` seconds. */
export const on = (t: number, from: number, dur = 0.8) => ease((t - from) / dur)
export const go = (t: number, from: number, dur = 1) => glide((t - from) / dur)
export const wave = (t: number, every: number, shift = 0) => Math.sin((t / every + shift) * Math.PI * 2)
