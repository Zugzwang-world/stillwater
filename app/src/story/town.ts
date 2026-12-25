// The town at the water: Doi Suthep behind it, the chedi, the temple, the trees and the wires.
// The story opens with this picture at the blue hour and ends with it at sunrise.
import { bulbs, chedi, landing, oldTown, oldWall, palm, quay, rainTree, songthaew, viharn, wires, yang } from './art/city.ts'
import type { Kit } from './stage.ts'
import { wave } from './time.ts'
import type { Piece } from './world.ts'

export const SHE = 340 // where she stands, right of the middle
export function town(k: Kit, x: number, stones: { name: string; top: string; face: string; joint: string; farJoint: string }) {
  const w = k.w, s = stones, at = (name: string, make: Parameters<Kit['piece']>[1], p: Partial<Piece>) => w.add(k.piece(name, make, { ...p, x: x + (p.x ?? 0) }))
  // The far side of the water, from left to right.
  const far = [
    at('rain-tree', () => rainTree(), { x: -742, y: 6, z: -32, sx: 1.15, sy: 1.1 }), at('yang', () => yang(), { x: -560, y: 6, z: -33 }), at('wall', () => oldWall(), { x: -420, y: 4, z: -30 }),
    at('palm', () => palm(), { x: -236, y: 6, z: -31, sx: 0.8, sy: 0.8 }), at('old-town', () => oldTown(), { x: -52, y: 6, z: -30, sx: 0.78, sy: 0.78 }),
    at('rain-tree', () => rainTree(), { x: 60, y: 6, z: -28, sx: 0.5, sy: 0.5 }), at('yang', () => yang(), { x: 452, y: 6, z: -31, sx: -0.8, sy: 0.8 }), at('palm', () => palm(), { x: 768, y: 6, z: -28 }),
    at('rain-tree', () => rainTree(), { x: 900, y: 6, z: -28, sx: 1.1, sy: 1.1 }), at('old-town', () => oldTown(), { x: 1190, y: 6, z: -30, sx: 0.8, sy: 0.8 }), at('yang', () => yang(), { x: 1420, y: 6, z: -31 }),
    at('wires', () => wires(), { x: -470, y: 6, z: -27, sx: 0.62, sy: 0.62 }),
  ]
  const holy = [at('chedi', () => chedi(), { x: 186, y: 6, z: -29, sx: 1.06, sy: 1.06 }), at('viharn', () => viharn(), { x: 590, y: 6, z: -29, sx: 1.02, sy: 1.02 })]
  at(`far-quay-${s.name}`, () => quay(1400, s.top, s.farJoint, s.face), { x: -240, y: 0, z: -26, sy: 0.5 }); at(`far-quay-${s.name}`, () => quay(1400, s.top, s.farJoint, s.face), { x: 1160, y: 0, z: -26, sy: 0.5 })
  at(`landing-${s.name}`, () => landing(s.top, s.face, s.joint), { x: 256, y: 0, z: 0, ax: 0 }); at(`quay-${s.name}`, () => quay(1400, s.top, s.face, s.joint), { x: 950, y: 14, z: -1, ax: 0 })
  const truck = at('songthaew', () => songthaew(), { x: 700, y: 11, z: -29.5, sx: 0.6, sy: 0.6 })
  const lamps = ([0, 1, 2] as const).map((i) => at(`bulbs-${i}`, () => bulbs(560, 4, i), { x: 700, y: 214, z: -26, ay: 1, sx: 1.1 }))
  const live = (now: number, lit = 1, traffic = true) => {
    truck.a = traffic ? 1 : 0
    const way = (now * 40 + 1100) % 1500, back = way > 750 // it turns around behind the chedi, and stays away from her while the story begins
    truck.x = x + (back ? 186 + (way - 750) : 936 - way); truck.sx = back ? -0.6 : 0.6
    lamps[0].a = lit * (0.72 + 0.28 * wave(now, 3.4)); lamps[1].a = lit * (0.72 - 0.28 * wave(now, 3.4)); lamps[2].a = lit
  }
  return { far, holy, live }
}
