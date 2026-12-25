// 9. The close. Sunrise over the Ping, on the other side of town. The water is still.
import { bridge, landing, quay } from '../art/city.ts'
import { fish, hue, person, type FishPiece, type Person } from '../cast.ts'
import { mix } from '../paint.ts'
import type { Shot } from '../stage.ts'
import { on, wave } from '../time.ts'
import { lift, Say } from '../words.tsx'
import type { Piece } from '../world.ts'

export const CLOSE = 16000
let she: Person, agent: Person, school: FishPiece[], step: Piece
export const closeShot: Shot = {
  id: 'close', move: 1.1, hold: 1.4, length: 4,
  cam: (v, p) => ({ x: CLOSE + (v.tall ? 205 : 0) + p * 20, line: v.tall ? 0.56 : 0.54, light: 3, wind: 0.14 }),
  build(k) {
    const w = k.w, stone = mix('paper', 'sky-sun', 0.3), face = mix('mist-2', 'agent-2', 0.24), joint = mix('mist-2', 'agent-2', 0.5)
    const c = mix(mix('sky-sun', 'agent', 0.5), 'sky-hour', 0.6), d = mix(mix('sky-sun', 'agent', 0.5), 'sky-hour', 0.42)
    w.add(k.piece('bridge', () => bridge(c, d), { x: CLOSE - 330, y: 0, z: -20, sx: 1.15, sy: 1.15 }))
    step = k.piece('landing-sun', () => landing(stone, face, joint), { x: CLOSE + 256, y: 0, z: 0, ax: 0 })
    w.add(step, k.piece('quay-sun', () => quay(1400, stone, face, joint), { x: CLOSE + 950, y: 14, z: -1, ax: 0 }))
    she = person(k, 'ana', 'empty', { x: CLOSE + 340, y: 24, z: 10, seen: 'above' }); agent = person(k, 'agent', 'empty', { x: CLOSE + 340, y: 24, z: 10, seen: 'mirror' })
    school = (['chest', 'waist', 'shoulders', 'sleeve', 'birthday', 'PIN', 'name', 'address'] as const).map((n) => fish(k, n, null, { z: 40 }, 112))
    w.add(she, agent, ...school)
  },
  act({ t, v, el, now, leave, come }) {
    she.breathe(now); agent.breathe(now)
    const gone = 1 - on(leave, 0, 0.3), say = el.querySelectorAll('.w-say'), here = on(come, 0.6, 0.4)
    lift(say[0], on(t, 0, 1) * here * gone); lift(say[1], on(t, 1.3, 1) * here * gone, true)
    school.forEach((f, i) => { const w1 = v.tall ? 50 : 170; f.put({ x: CLOSE + (v.tall ? 30 : -560) + i * w1 + 16 * wave(now, 9 + i, i * 0.23), y: (v.tall ? -350 : -372) - (i % 3) * 30 + 6 * wave(now, 6.5, i * 0.21), a: 0.6 * here, sx: v.tall ? 0.7 : 0.9, sy: v.tall ? 0.7 : 0.9 }); f.look(i % 3 ? 1 : -1); f.swim(now, 0.7); f.body.tint = [...hue(mix('water-2', 'deep', 0.4)), 0.34] })
  },
}
export const CloseLines = ({ tall }: { tall: boolean }) => (
  <section className="w-shot w-close" id="s-close" aria-label="The close">
    <div className="w-above"><Say isTall={tall} as="h2" wide={['Web2 asks', 'your AI to keep', 'your secret.']} tall={['Web2 asks', 'your AI', 'to keep', 'your secret.']} /></div>
    <div className="w-below"><Say isTall={tall} wide={['We never gave', 'it the secret.']} /></div>
  </section>
)
