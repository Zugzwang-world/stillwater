// The camera over the picture. A place in the world and its room are drawn from the same art, so
// when the camera arrives they lie on top of each other and nothing seems to open.
export interface Cam { x: number; y: number; k: number } // screen = world * k + (x, y)
export const HOME: Cam = { x: 0, y: 0, k: 1 }

/** How far a dive goes in. A room drawn that large lies exactly on the world; for a smaller one the
 *  camera goes deeper than the room, so that every dive is a dive. */
export const deep = (own: number) => (own >= 2.3 ? own : 2.45)

const smooth = (t: number, push: number) => { // the site's ease, softened at the start because the whole view moves
  const s = t * t * (3 - 2 * t)
  return 1 - Math.pow(1 - s, push)
}

/** The path between two views that feels steady: it backs out a little on a long way (van Wijk and Nuij). */
export function path(a: Cam, b: Cam, w: number, h: number, push = 1.7): (t: number) => Cam {
  const view = (c: Cam) => ({ cx: (w / 2 - c.x) / c.k, cy: (h / 2 - c.y) / c.k, s: w / c.k })
  const p = view(a), q = view(b)
  const rho = 1.15, rho2 = rho * rho
  const dx = q.cx - p.cx, dy = q.cy - p.cy, d = Math.hypot(dx, dy)
  const back = (cx: number, cy: number, s: number): Cam => { const k = w / s; return { k, x: w / 2 - cx * k, y: h / 2 - cy * k } }
  if (d < 1) return (t) => { const f = smooth(t, push); return back(p.cx + dx * f, p.cy + dy * f, p.s * Math.pow(q.s / p.s, f)) }
  const b0 = (q.s ** 2 - p.s ** 2 + rho2 * rho2 * d * d) / (2 * p.s * rho2 * d)
  const b1 = (q.s ** 2 - p.s ** 2 - rho2 * rho2 * d * d) / (2 * q.s * rho2 * d)
  const r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0), r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1)
  const S = (r1 - r0) / rho
  return (t) => {
    const s = smooth(t, push) * S
    const u = (p.s / (rho2 * d)) * (Math.cosh(r0) * Math.tanh(rho * s + r0) - Math.sinh(r0))
    return t >= 1 ? b : back(p.cx + u * dx, p.cy + u * dy, (p.s * Math.cosh(r0)) / Math.cosh(rho * s + r0))
  }
}

export const css = (c: Cam) => `translate(${c.x.toFixed(2)}px, ${c.y.toFixed(2)}px) scale(${c.k.toFixed(5)})`
/** A room arrives at the speed of the world behind it. Where a room that belongs to view `at` is drawn while the camera is at `now`. */
export const roomCss = (now: Cam, at: Cam) => css({ k: now.k / at.k, x: now.x - (at.x * now.k) / at.k, y: now.y - (at.y * now.k) / at.k })

/** A camera with weight: it follows what it looks at and never jumps. Positions are the picture's own. */
export interface Eye { x: number; y: number; z: number; vx: number; vy: number; vz: number } // z: how close, as a logarithm
const pull = (now: number, speed: number, goal: number, soft: number, dt: number): [number, number] => {
  const o = 2 / soft, e = Math.exp(-o * dt), off = now - goal, turn = (speed + o * off) * dt
  return [goal + (off + turn) * e, (speed - o * turn) * e]
}
export function follow(eye: Eye, goal: { x: number; y: number; k: number }, soft: number, dt: number) {
  ;[eye.x, eye.vx] = pull(eye.x, eye.vx, goal.x, soft, dt)
  ;[eye.y, eye.vy] = pull(eye.y, eye.vy, goal.y, soft, dt)
  ;[eye.z, eye.vz] = pull(eye.z, eye.vz, Math.log(goal.k), soft * 1.5, dt)
}
