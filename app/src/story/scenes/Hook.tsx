// 1. The hook. She stands at the water at the blue hour. What the water shows is her agent.
import type { FactName } from '../../look/Fish.tsx'
import { fish, hookPiece, hue, person, type FishPiece, type Person } from '../cast.ts'
import { mix } from '../paint.ts'
import type { Shot } from '../stage.ts'
import { go, lerp, on, wave } from '../time.ts'
import { SHE, town } from '../town.ts'
import { beat, lift, mirrorWords, Say, show, type Beat } from '../words.tsx'
import type { Piece } from '../world.ts'

const beats: Beat[] = [{ in: -2, out: 2.5 }, { in: 2.7, out: 5.1 }, { in: 5.3, out: 7.5 }, { in: 7.7, out: 10.3 }, { in: 10.5, out: 99 }]
const under: Beat[] = [{ in: 8.3, out: 10.3 }, { in: 11, out: 99 }]
//           fact, value, place on a wide screen, place on a phone; in the deep they rest side by side
const school: [FactName, string, number, number, number, number][] = [
  ['chest', '98.3 cm', 150, -112, 214, -92], ['waist', '81.2 cm', 508, -108, 354, -106], ['shoulders', '45.1 cm', 640, -186, 352, -172], ['sleeve', '61.2 cm', 74, -240, 0, 0], // a phone has room for seven
  ['birthday', '17 April 2003', 520, -276, 70, -244], ['PIN', '4827', 214, -336, 212, -166], ['name', 'Ana Velasco', 652, -344, 208, -242], ['address', '14 Ratchaphruek Lane 3', 470, -392, 350, -236],
]
const rest: [number, number, number, number][] = [ // where each one sleeps
  [120, -296, 40, -196], [470, -322, 226, -164], [716, -352, 320, -206], [2, -322, 0, 0], [590, -378, 268, -262], [236, -372, 98, -258], [676, -424, 392, -168], [352, -418, 178, -216],
]
const baits = [[118, 150, 40, 120], [262, 250, 150, 220], [448, 190, 262, 140], [604, 262, 396, 180], [742, 150, 300, 236]]

let she: Person, agent: Person, fishes: FishPiece[], hooks: Piece[], place: ReturnType<typeof town>, words: { key: string; pieces: Piece[] }
export const hookLine = (tall: boolean) => (tall ? 0.555 : 0.52)
export const hookShot: Shot = {
  id: 'hook', move: 0, hold: 0.9, length: 12.5, stills: [1.8, 4.8, 7.2, 12.5],
  cam: (v, p, t) => ({ x: (v.tall ? 205 : 0) + p * 40, line: hookLine(v.tall), light: 0, wind: lerp(1, 0.14, on(t, 7.7, 2.4)) }),
  build(k) {
    const w = k.w, stone = mix('water-2', 'sky-hour', 0.52), face = mix('water-2', 'deep', 0.15), far = mix('water-2', 'deep', 0.35)
    words = { key: '', pieces: [] }
    place = town(k, 0, { name: 'dusk', top: stone, face, joint: far, farJoint: far })
    she = person(k, 'ana', 'phone', { x: SHE, y: 24, z: 10, seen: 'above' }); agent = person(k, 'agent', 'phone', { x: SHE, y: 24, z: 10, seen: 'mirror' })
    fishes = school.map(([f, value, x, y]) => fish(k, f, value, { x, y, z: 40 }))
    hooks = baits.map(([x]) => hookPiece(k, { x, y: 700, z: 46 }))
    w.add(she, agent, ...fishes, ...hooks)
  },
  act({ t, v, w, k, el, now, leave, hit }) {
    const line = hookLine(v.tall)
    she.breathe(now); agent.breathe(now)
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
      f.a = up * lerp(1, 0.9, sink) * (1 - gone) * (v.tall && !tx ? 0 : 1); f.body.tint = [...hue(mix('water', 'water-2', 0.5)), 0.42 * sink]
      if (f.label) f.label.a = 1 - on(sink, 0, 0.5)
      f.sx = f.sy = (v.tall ? 0.84 : 1) * lerp(1, 0.8, sink); f.look(i % 2 && sink < 0.5 ? -1 : 1); f.swim(now, lerp(1 + 0.7 * on(t, 5.9, 0.8), 0.6, sink))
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
