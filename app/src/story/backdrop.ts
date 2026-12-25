// What lies behind every shot and moves slowly: Doi Suthep in the west, the new towers, the hills in the east.
import { hills, mountain, towers } from './art/city.ts'
import { blend, mix, rgb, type RGB } from './paint.ts'
import type { Kit, View } from './stage.ts'
import { clamp, lerp } from './time.ts'
import type { Piece, World } from './world.ts'

let suthep: Piece, again: Piece, east: Piece, town: Piece[], tints: { far: RGB; near: RGB; k: number }[]
export const backdrop = {
  build(k: Kit) {
    suthep = k.piece('mountain', () => mountain(), { x: 40, y: 0, z: -50, par: 0.1 }); again = k.piece('mountain', () => mountain(), { x: 1640, y: 0, z: -50, par: 0.1 }) // the last picture is the first one again
    east = k.piece('hills', () => hills(), { x: 1560, y: 0, z: -49, par: 0.1, sx: 1.1 })
    town = [7, 21, 7, 58, 21, 7].map((seed, i) => k.piece(`towers-${seed}`, () => towers(seed), { x: 300 + i * 1200, y: 2, z: -40, par: 0.3, ay: 0, sx: 0.94, sy: 0.94 }))
    k.w.add(suthep, again, east, ...town)
    const t = (far: string, near: string, k1: number) => ({ far: rgb(far), near: rgb(near), k: k1 })
    tints = [
      t(mix('water', 'sky-hour', 0.4), mix('water', 'sky-hour', 0.5), 0.12),
      t(mix('sky-night', 'sky-hour', 0.24), mix('sky-night', 'sky-hour', 0.16), 0.74),
      t(mix('sky-first', 'sky-hour', 0.3), mix('sky-first', 'sky-hour', 0.36), 0.78),
      t(mix(mix('agent', 'sky-hour', 0.52), 'paper', 0.3), mix(mix('agent', 'sky-hour', 0.6), 'paper', 0.26), 0.78),
      t(mix(mix(mix('sky-sun', 'agent', 0.5), 'sky-hour', 0.3), 'paper', 0.12), mix(mix(mix('sky-sun', 'agent', 0.5), 'sky-hour', 0.36), 'paper', 0.08), 0.8),
    ]
  },
  act(w: World, _v: View, light: number) {
    const i = Math.min(3, Math.floor(clamp(light, 0, 4))), q = clamp(light - i), a = tints[i], b = tints[i + 1], k = lerp(a.k, b.k, q)
    suthep.tint = again.tint = [...blend(a.far, b.far, q), k]; const late = w.cam.x > 12000; suthep.a = late ? 0 : 1; again.a = late ? 1 : 0
    for (const p of town) p.tint = [...blend(a.near, b.near, q), k]
    east.a = late ? 0 : clamp((light - 1.6) * 2); east.tint = [...blend(a.far, b.far, q), 0.6 * clamp(light - 2)]
  },
}
