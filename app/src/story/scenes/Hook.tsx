// 1. The hook. She stands at the water at the blue hour. What the water shows is her agent.
import type { FactName } from '../../look/Fish.tsx'
import { bulbs, chedi, landing, oldTown, oldWall, palm, quay, rainTree, songthaew, viharn, wires, yang } from '../art/city.ts'
import { fish, hookPiece, hue, person, type FishPiece, type Person } from '../cast.ts'
import { mix } from '../paint.ts'
import type { Shot } from '../stage.ts'
import { go, lerp, on, wave } from '../time.ts'
import { beat, lift, mirrorWords, Say, show, type Beat } from '../words.tsx'
import type { Piece } from '../world.ts'

export const SHE = 340
const beats: Beat[] = [{ in: -2, out: 2.5 }, { in: 2.7, out: 5.1 }, { in: 5.3, out: 7.5 }, { in: 7.7, out: 10.3 }, { in: 10.5, out: 99 }]
const under: Beat[] = [{ in: 8.3, out: 10.3 }, { in: 11, out: 99 }]
//           fact, value, place on a wide screen, place on a phone
const school: [FactName, string, number, number, number, number][] = [
  ['chest', '98.3 cm', 168, -118, 96, -92], ['waist', '81.2 cm', 520, -104, 226, -176], ['shoulders', '45.1 cm', 672, -196, 64, -206], ['sleeve', '61.2 cm', 92, -262, 196, -276],
  ['birthday', '17 April 2003', 552, -300, 74, -330], ['PIN', '4827', 208, -372, 398, -246], ['name', 'Ana Velasco', 716, -368, 220, -384], ['address', '14 Ratchaphruek Lane 3', 470, -418, 372, -392],
]
const baits = [[118, 150, 40, 120], [262, 250, 150, 230], [448, 190, 262, 150], [604, 262, 396, 190], [742, 150, 300, 330]]

let she: Person, agent: Person, fishes: FishPiece[], hooks: Piece[], truck: Piece, lamps: Piece[], words: { key: string; pieces: Piece[] }
export const hookLine = (tall: boolean) => (tall ? 0.555 : 0.52)
export const hookShot: Shot = {
  id: 'hook', move: 0, hold: 1.1, length: 12.5,
  cam: (v, p, t) => ({ x: (v.tall ? 205 : 0) + p * 40, line: hookLine(v.tall), light: 0, wind: lerp(1, 0.14, on(t, 7.7, 2.4)) }),
  build(k) {
    const w = k.w, stone = mix('water-2', 'sky-hour', 0.52), face = mix('water-2', 'deep', 0.15), far = mix('water-2', 'deep', 0.35)
    words = { key: '', pieces: [] }
    // The far side of the water, from left to right.
    w.add(
      k.piece('rain-tree', () => rainTree(), { x: -742, y: 6, z: -32, sx: 1.15, sy: 1.1 }), k.piece('yang', () => yang(), { x: -560, y: 6, z: -33 }), k.piece('wall', () => oldWall(), { x: -420, y: 4, z: -30 }),
      k.piece('palm', () => palm(), { x: -236, y: 6, z: -31, sx: 0.8, sy: 0.8 }), k.piece('old-town', () => oldTown(), { x: -52, y: 6, z: -30, sx: 0.78, sy: 0.78 }),
      k.piece('chedi', () => chedi(), { x: 186, y: 6, z: -29, sx: 1.06, sy: 1.06 }), k.piece('rain-tree', () => rainTree(), { x: 60, y: 6, z: -28, sx: 0.5, sy: 0.5 }),
      k.piece('viharn', () => viharn(), { x: 590, y: 6, z: -29, sx: 1.02, sy: 1.02 }), k.piece('yang', () => yang(), { x: 452, y: 6, z: -31, sx: -0.8, sy: 0.8 }), k.piece('palm', () => palm(), { x: 768, y: 6, z: -28 }),
      k.piece('rain-tree', () => rainTree(), { x: 900, y: 6, z: -28, sx: 1.1, sy: 1.1 }), k.piece('old-town', () => oldTown(), { x: 1190, y: 6, z: -30, sx: 0.8, sy: 0.8 }), k.piece('yang', () => yang(), { x: 1420, y: 6, z: -31 }),
      k.piece('far-quay', () => quay(1400, stone, far, face), { x: -240, y: 0, z: -26, sy: 0.5 }), k.piece('far-quay', () => quay(1400, stone, far, face), { x: 1160, y: 0, z: -26, sy: 0.5 }),
      k.piece('wires', () => wires(), { x: -470, y: 6, z: -27, sx: 0.62, sy: 0.62 }),
    )
    truck = w.add(k.piece('songthaew', () => songthaew(), { x: 700, y: 11, z: -27, sx: 0.6, sy: 0.6 }))
    lamps = ([0, 1, 2] as const).map((i) => w.add(k.piece(`bulbs-${i}`, () => bulbs(560, 4, i), { x: 700, y: 214, z: -26, ay: 1, sx: 1.1 })))
    w.add(k.piece('landing', () => landing(stone, face, far), { x: 256, y: 0, z: 0, ax: 0 }), k.piece('quay', () => quay(1400, stone, face, far), { x: 950, y: 14, z: -1, ax: 0 }))
    she = person(k, 'ana', 'phone', { x: SHE, y: 24, z: 10, seen: 'above' }); agent = person(k, 'agent', 'phone', { x: SHE, y: 24, z: 10, seen: 'mirror' })
    fishes = school.map(([f, value, x, y]) => fish(k, f, value, { x, y, z: 40 }))
    hooks = baits.map(([x]) => hookPiece(k, { x, y: 700, z: 46 }))
    w.add(she, agent, ...fishes, ...hooks)
  },
  act({ t, v, w, k, el, now, leave, hit }) {
    const line = hookLine(v.tall)
    she.breathe(now); agent.breathe(now)
    truck.x = 900 - ((now * 46 + 260) % 2000); lamps[0].a = 0.72 + 0.28 * wave(now, 3.4); lamps[1].a = 0.72 - 0.28 * wave(now, 3.4)
    // The lines, and the same lines in the water.
    const say = [...el.querySelectorAll<HTMLElement>('.w-above .w-say')], low = [...el.querySelectorAll<HTMLElement>('.w-below .w-say')]
    const key = `${v.W}x${v.H}x${say.map((s) => `${s.offsetWidth}.${s.offsetHeight}`).join()}`
    if (words.key !== key && document.fonts.check("700 40px 'Bai Jamjuree'")) {
      for (const p of words.pieces) { w.pieces.splice(w.pieces.indexOf(p), 1); if (p.tex) w.forget(p.tex) }
      words = { key, pieces: say.slice(0, 3).map((s) => mirrorWords(k, v, s, line)) }; w.add(...words.pieces)
    }
    const gone = on(leave, 0, 0.35)
    say.forEach((s, i) => { const x = beat(t, beats[i]) * (1 - gone); lift(s, x); const m = words.pieces[i]; if (m) { m.a = x * (i === 0 ? 0.95 : 0.6); m.y = (line * v.H - s.offsetTop - s.offsetHeight) / v.U - (1 - x) * s.offsetHeight / v.U } })
    low.forEach((s, i) => lift(s, beat(t, under[i]) * (1 - gone), true))
    show(el.querySelector<HTMLElement>('.w-ways'), on(t, 11.5, 0.8) * (1 - gone))
    // Her facts come up around the reflection, then sink out of reach.
    const sink = go(t, 8, 2.6)
    fishes.forEach((f, i) => {
      const [, , wx, wy, tx, ty] = school[i], up = on(t, 2.9 + i * 0.14, 1.3)
      const x = v.tall ? tx : wx, y = v.tall ? ty : wy, deep = (v.tall ? -330 : -400) - (i % 3) * 32
      const flee = on(t, 5.9 + (i % 4) * 0.2, 0.9) * (1 - sink) * 16 * (i % 2 ? 1 : -1)
      f.x = x + 12 * wave(now, 7 + i, i * 0.31) + flee + (1 - up) * 50; f.y = lerp(lerp(y - 90, y, up), Math.min(y, deep), sink) + 7 * wave(now, 5.3 + i * 0.4, i * 0.2)
      f.a = up * lerp(1, 0.42, sink) * (1 - gone); f.body.tint = [...hue(mix('water-2', 'deep', 0.5)), 0.34 * sink]
      if (f.label) f.label.a = 1 - sink
      f.sx = f.sy = (v.tall ? 0.84 : 1) * lerp(1, 0.8, sink); f.look(i % 2 ? -1 : 1); f.swim(now, 1 + 0.7 * on(t, 5.9, 0.8) * (1 - sink))
    })
    hooks.forEach((h, i) => {
      const [wx, wd, tx, td] = baits[i], x = v.tall ? tx : wx, d = v.tall ? td : wd, a = 5.4 + i * 0.2, down = on(t, a, 1.5), up = go(t, 9.6 + i * 0.12, 1.3)
      h.x = x + 5 * wave(now, 5, i * 0.2); h.y = lerp(720, -d, down) - 34 * on(t, 8.6, 1.4) + up * 900; h.r = 0.03 * wave(now, 4.2, i * 0.3); h.a = (down > 0.001 && up < 0.99 ? 1 : 0) * (1 - gone)
      if (hit(a + 0.42)) w.ring(x, 10, 120, hue('on-water'), 0.9)
      if (hit(8.9 + i * 0.22)) w.ring(x, d * 0.55 + 20, 190, hue('on-water'), 0.9, 3.6) // it finds only ripples
    })
    agent.sy = 0.74 * (1 - on(leave, 0.06, 0.24)) + 0.0001; agent.a = leave > 0.3 ? 0 : 1
  },
}

export const HookLines = ({ tall }: { tall: boolean }) => (
  <section className="w-shot w-hook" id="s-hook" aria-label="Your AI is a reflection of you">
    <div className="w-above">
      <Say as="h1" isTall={tall} wide={['Your AI is', 'a reflection', 'of you.']} />
      <Say isTall={tall} wide={['To act like you,', 'it has to', 'know you.']} tall={['To act', 'like you,', 'it has to', 'know you.']} />
      <Say isTall={tall} wide={['And anyone', 'can ask it.']} tall={['And', 'anyone', 'can ask it.']} />
      <Say isTall={tall} wide={['Still water', 'reflects you.']} />
      <Say isTall={tall} wide={['Your AI deals.']} tall={['Your AI', 'deals.']} />
    </div>
    <div className="w-below">
      <Say isTall={tall} wide={['It keeps what', 'lies beneath.']} />
      <Say isTall={tall} wide={['Your secrets', 'stay still.']} />
      <p className="w-ways"><a className="btn light" href="#/shop">Open the shop</a><a className="btn plain" href="#/judge">Judges start here</a></p>
    </div>
  </section>
)
