// 1. The hook. She stands at the water at the blue hour. What the water shows is her agent.
import type { FactName } from '../../look/Fish.tsx'
import { drop, lantern } from '../art/things.ts'
import { fish, hookPiece, hue, person, type FishPiece, type Person } from '../cast.ts'
import { mix, tone } from '../paint.ts'
import type { Shot } from '../stage.ts'
import { clamp, ease, go, lerp, on, wave } from '../time.ts'
import { SHE, town } from '../town.ts'
import { beat, lift, mirrorWords, Say, show, type Beat } from '../words.tsx'
import { Piece } from '../world.ts'

// The page begins on black, still water. One drop falls, and its ring brings the picture.
const OPEN = 3, FALL = 0.72, LATE = 2.7 // LATE: the story after it begins this much later
const beats: Beat[] = [{ in: -9, out: 2.5 }, { in: 2.7, out: 5.1 }, { in: 5.3, out: 7.5 }, { in: 7.7, out: 10.3 }, { in: 10.5, out: 99 }]
const under: Beat[] = [{ in: 8.3, out: 10.3 }, { in: 11, out: 99 }]
//           fact, value, place on a wide screen, place on a phone; in the deep they rest side by side
const school: [FactName, string, number, number, number, number][] = [
  ['chest', '98.3 cm', 150, -112, 214, -92], ['waist', '81.2 cm', 508, -108, 354, -106], ['shoulders', '45.1 cm', 640, -186, 352, -172], ['sleeve', '61.2 cm', 74, -240, 0, 0], // a phone has room for seven
  ['birthday', '17 April 2003', 520, -276, 70, -244], ['PIN', '4827', 214, -336, 212, -166], ['name', 'Ana Velasco', 652, -344, 208, -242], ['address', '14 Ratchaphruek Lane 3', 470, -392, 350, -236],
]
const rest: [number, number, number, number][] = [ // where each one sleeps
  [120, -296, 40, -196], [470, -322, 226, -164], [716, -352, 320, -206], [2, -322, 0, 0], [590, -378, 268, -262], [236, -372, 98, -258], [676, -424, 392, -168], [352, -418, 178, -216],
]
//            x, how far away (0 near, 1 far), and the same on a phone
const lanterns: [number, number, number, number][] = [
  [214, 0.15, 70, 0.8], [300, 0.95, 118, 1], [452, 0.3, 214, 0.6], [520, 1, 262, 1], [604, 0, 398, 0.2], [650, 0.8, 318, 0.9], [716, 0.35, 424, 0.5], [774, 0.9, 24, 0.9],
  [246, 0.7, 168, 0.7], [410, 1, 356, 0.65], [560, 0.55, 292, 0.75], [690, 0.08, 96, 0.6], [182, 1, 236, 0.95], [750, 0.6, 410, 1], [330, 0.6, 2, 0.65], [480, 0.85, 190, 1],
  [620, 0.5, 336, 1], [268, 1, 140, 0.85], [704, 1, 48, 1], [540, 0.75, 372, 0.95], [786, 0.2, 280, 0.6], [386, 0.8, 84, 0.95],
  [160, 0.75, 12, 0.7], [236, 0.55, 60, 0.62], [428, 0.62, 110, 0.75], [574, 0.9, 156, 0.9], [664, 0.45, 200, 0.65], [736, 0.7, 246, 0.8], [798, 0.5, 306, 0.62], [500, 0.4, 344, 0.85],
]
const baits = [[118, 150, 40, 120], [262, 250, 150, 220], [448, 190, 262, 140], [604, 262, 396, 180], [742, 150, 300, 236]]

let she: Person, agent: Person, sky: [Piece, Piece][], tear: [Piece, Piece], splash: Piece[], shy: { x: number; y: number; n: number }[], hello = 0, fishes: FishPiece[], hooks: Piece[], place: ReturnType<typeof town>, words: { key: string; pieces: Piece[] }
export const hookLine = (tall: boolean) => (tall ? 0.555 : 0.52)
export const hookShot: Shot = {
  id: 'hook', move: 0, hold: 0.9, length: 12.5 + LATE, opening: OPEN, stills: [1.8, 4.8, 7.2, 12.5].map((t) => t + LATE),
  cam: (v, p, t) => ({ x: (v.tall ? 205 : 0) + p * 40, line: hookLine(v.tall), light: 0, wind: go(t, FALL, 3) * lerp(1, 0.14, on(t - LATE, 7.7, 2.4)) }),
  build(k) {
    const w = k.w, stone = mix('water-2', 'sky-hour', 0.52), face = mix('water-2', 'deep', 0.15), far = mix('water-2', 'deep', 0.35)
    words = { key: '', pieces: [] }
    place = town(k, 0, { name: 'dusk', top: stone, face, joint: far, farJoint: far })
    she = person(k, 'ana', 'phone', { x: SHE, y: 24, z: 10, seen: 'above' }); agent = person(k, 'agent', 'phone', { x: SHE, y: 24, z: 10, seen: 'mirror' }, true)
    sky = lanterns.map((l) => (['above', 'mirror'] as const).map((seen) => k.piece('lantern', () => lantern(), { seen, ay: 0, z: k.tall && l[3] > 0.5 ? -51 : -29.6 })) as [Piece, Piece])
    tear = [k.piece('drop', () => drop(tone('on-water')), { z: 60, ay: 0, bright: true }), k.piece('drop-agent', () => drop(tone('agent')), { z: 60, ay: 0, bright: true, sy: -1 })]
    splash = [0, 1, 2, 3, 4].map(() => k.piece('drop', () => drop(tone('on-water')), { z: 60, ay: 0.4, bright: true })); shy = school.map(() => ({ x: 0, y: 0, n: 0 })); hello = 0
    fishes = school.map(([f, value, x, y]) => fish(k, f, value, { x, y, z: 40 }))
    hooks = baits.map(([x]) => hookPiece(k, { x, y: 700, z: 46 }))
    w.add(...sky.flat(), she, agent, ...fishes, ...hooks, ...tear, ...splash)
  },
  act({ t: clock, v, w, k, el, now, dt, leave, hit: at }) {
    const line = hookLine(v.tall), t = clock - LATE, hit = (s: number) => at(s + LATE)
    // One drop. In the water its reflection rises to meet it. Where they touch, the ring begins, and everything it passes is there.
    const dx = SHE - (v.tall ? 34 : 60), dd = v.tall ? 150 : 176, q = clamp(clock / FALL), high = 640 * (1 - q * q), falls = clock > 0.02 && clock < FALL ? 1 : 0
    tear[0].put({ x: dx, y: -dd + high, a: falls, sx: 1.25, sy: 1.25 + 0.6 * q }); tear[1].put({ x: dx, y: -dd - high, a: falls * (v.tall && dd + high > 290 ? 0 : 0.95), sx: 1.25, sy: -1.25 - 0.6 * q })
    splash.forEach((s, i) => { const f = clamp((clock - FALL) / (0.5 + 0.07 * i)); s.put({ x: dx + (i - 2) * 46 * f, y: -dd + (150 - 26 * Math.abs(i - 2)) * 4 * f * (1 - f) * 0.8, a: f > 0 && f < 1 ? 1 : 0, sx: 0.42, sy: 0.42 }) })
    if (at(FALL)) { w.ring(dx, dd, 300, hue('agent'), 1.5, 3.6); w.ring(dx, dd, 150, hue('on-water'), 1.2, 2.6) }
    if (clock < OPEN) {
      const wide = Math.hypot(v.half + Math.abs(dx - w.cam.x), ((1 - line) * 1000 - dd) / 0.3) + 160
      w.dawn = { x: dx, d: dd, run: lerp(-40, wide, clamp((clock - FALL) / 1.3) ** 0.9), rise: lerp(-40, line * 1000 + 230, (ease((clock - 1.7) / 1.3) + clamp((clock - 1.7) / 1.3)) / 2) }
    }
    // Paper lanterns rise over the town, and in the water they sink.
    sky.forEach(([up, low], i) => {
      const [wx, wf, tx, tf] = lanterns[i], far = v.tall ? tf : wf, q = (now / lerp(34, 60, far) + i * 0.381966) % 1, top = v.tall ? 448 : 398, y = lerp(40, lerp(40, top, q), on(clock, 1.7 + (i % 7) * 0.09, 3)), s = lerp(v.tall ? 1.1 : 1.3, 0.34, far) * lerp(1, 0.72, q) // they start together from the roofs
      const a = on(q, 0, 0.1) * (1 - on(q, 0.84, 0.16)) * (1 - on(leave, 0.2, 0.6)), p = { x: (v.tall ? tx : wx) + 11 * wave(now, 9 + i * 0.7, i * 0.37), y, sx: s, sy: s, r: 0.07 * wave(now, 7 + i * 0.5, i * 0.21) }
      up.put({ ...p, a }); low.put({ ...p, a: a * (v.tall ? clamp((282 - y - 74 * s) / 40) : 1) }) // on a phone the lines at the foot of the page stay free
    })
    she.breathe(now); agent.breathe(now)
    // She looks at her phone. Her reflection looks up, and waves at whoever comes near.
    const f0 = w.finger, by = now - f0.at < 1.4 && Math.abs(f0.x - SHE) < (v.tall ? 170 : 330) && f0.d > 4, turn = (clock - 2.6) % 11, self = clock > 2.6 ? on(turn, 0, 0.6) * (1 - on(turn, 2.6, 0.7)) : 0
    hello += ((by ? 1 : 0) - hello) * (1 - Math.exp(-dt * 6)); const hi = Math.max(hello, self) * (1 - on(leave, 0, 0.2))
    agent.head!.r = -0.62 * hi - 0.05 * wave(now, 6.4); agent.far!.r = hi * (v.tall ? 2.72 + 0.2 * wave(now, 0.62) : 2.25 + 0.32 * wave(now, 0.62)); agent.far!.a = clamp(hi * 6)
    place.live(now); for (const p of [place.holy[0], place.far[4]]) p.tint = v.tall ? [...hue(mix('water', 'water-2', 0.5)), 0.62] : [0, 0, 0, 0] // on a phone the words stand before them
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
    show(el.querySelector<HTMLElement>('.w-start'), 1 - gone, 0, true)
    // Her facts come up around the reflection, then sink out of reach.
    const sink = go(t, 8, 2.6)
    fishes.forEach((f, i) => {
      const [, , wx, wy, tx, ty] = school[i], up = on(t, 2.9 + i * 0.14, 1.3)
      const x = v.tall ? tx : wx, y = v.tall ? ty : wy, [dx, dy] = v.tall ? rest[i].slice(2) : rest[i]
      const flee = on(t, 5.9 + (i % 4) * 0.2, 0.9) * (1 - sink) * 16 * (i % 2 ? 1 : -1)
      f.x = lerp(x + flee + (1 - up) * 50, dx, sink) + 12 * wave(now, 7 + i, i * 0.31); f.y = lerp(lerp(y - 90, y, up), dy, sink) + 7 * wave(now, 5.3 + i * 0.4, i * 0.2)
      // The fish keep away from a hand in the water.
      const s = shy[i], ax = f.x - f0.x, ay = f.y + f0.d, far = Math.hypot(ax, ay * 1.3) || 1, near = now - f0.at < 1.1 ? clamp(1 - far / 250) * up : 0, k1 = 1 - Math.exp(-dt * (near > s.n ? 13 : 1.4)), wall = v.half - (v.tall ? 62 : 90)
      s.x += (near * (v.tall ? 120 : 230) * ax / far - s.x) * k1; s.y += (near * 90 * ay / far - s.y) * k1; s.n += (near - s.n) * k1; if (s.n > 0.01) { f.x = clamp(f.x + s.x, Math.min(f.x, w.cam.x - wall), Math.max(f.x, w.cam.x + wall)); f.y = Math.min(-58, f.y + s.y) }
      f.a = up * lerp(1, 0.9, sink) * (1 - gone) * (v.tall && !tx ? 0 : 1); f.body.tint = [...hue(mix('water', 'water-2', 0.5)), 0.42 * sink]
      if (f.label) f.label.a = 1 - on(sink, 0, 0.5)
      f.sx = f.sy = (v.tall ? 0.84 : 1) * lerp(1, 0.8, sink); f.look(s.n > 0.1 ? (s.x < 0 ? -1 : 1) : i % 2 && sink < 0.5 ? -1 : 1); f.swim(now, lerp(1 + 0.7 * on(t, 5.9, 0.8), 0.6, sink) + s.n * 1.4)
    })
    hooks.forEach((h, i) => {
      const [wx, wd, tx, td] = baits[i], x = v.tall ? tx : wx, d = v.tall ? td : wd, a = 5.4 + i * 0.2, seek = v.tall ? 7.7 + i * 0.12 : 8.5 + i * 0.16, down = on(t, a, 1.5), up = go(t, v.tall ? 8.3 + i * 0.09 : 9.6 + i * 0.12, 1.3)
      h.x = x + 5 * wave(now, 5, i * 0.2); h.y = lerp(720, -d, down) - 34 * on(t, seek - 0.1, 1.2) + up * 900; h.r = 0.03 * wave(now, 4.2, i * 0.3); h.a = (down > 0.001 && up < 0.99 ? 1 : 0) * (1 - gone)
      if (hit(a + 0.42)) w.ring(x, 10, 120, hue('on-water'), 0.9)
      if (hit(seek)) w.ring(x, v.tall ? d + 90 : d * 0.55 + 20, v.tall ? 110 : 180, hue('on-water'), v.tall ? 0.7 : 0.9, v.tall ? 1.8 : 2.8) // it finds only ripples
    })
    agent.y = 24 - 454 * go(leave, 0.02, 0.26) // the reflection leaves the water
  },
}

export const HookLines = ({ tall }: { tall: boolean }) => (
  <section className="w-shot w-hook" id="s-hook" aria-label="Your AI is a reflection of you">
    {/* The moving lines come and go, so a screen reader gets the whole text once, in order. */}
    <h1 className="w-sr">Your AI is a reflection of you.</h1>
    <p className="w-sr">To act like you, it has to know you. And anyone can ask it. Still water reflects you. It keeps what lies beneath. Your AI deals. Your secrets stay still.</p>
    <div className="w-above" aria-hidden="true">
      <Say isTall={tall} wide={['Your AI is', 'a reflection', 'of you.']} />
      <Say isTall={tall} wide={['To act like you,', 'it has to', 'know you.']} tall={['To act', 'like you,', 'it has to', 'know you.']} />
      <Say isTall={tall} wide={['And anyone', 'can ask it.']} tall={['And', 'anyone', 'can ask it.']} />
      <Say isTall={tall} wide={['Still water', 'reflects you.']} />
      <Say isTall={tall} wide={['Your AI deals.']} tall={['Your AI', 'deals.']} />
    </div>
    <div className="w-below" aria-hidden="true">
      <Say isTall={tall} wide={['It keeps what', 'lies beneath.']} />
      <Say isTall={tall} wide={['Your secrets', 'stay still.']} />
    </div>
    <div className="w-start">
      <p>A vault for AI shoppers. Zero-knowledge proofs answer the shop. Kleros settles the parcel.</p>
      <p className="w-ways"><a className="btn light" href="#/shop">Open the shop</a><a className="btn plain" href="#/judge">Judges start here</a></p>
    </div>
  </section>
)
