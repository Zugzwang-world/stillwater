// 9. The close. The first picture again, now at sunrise. The water is still, and her facts are deep and calm.
import { fish, hue, person, type FishPiece, type Person } from '../cast.ts'
import { mix } from '../paint.ts'
import type { Shot } from '../stage.ts'
import { on, wave } from '../time.ts'
import { SHE, town } from '../town.ts'
import { lift, Say, show } from '../words.tsx'

export const CLOSE = 16000
type Tint = [number, number, number, number]
const rest: Tint[] = [ // eight facts asleep: place on a wide screen, place on a phone
  [92, -290, 30, -216], [196, -248, 112, -240], [352, -258, 196, -214], [508, -296, 284, -238], [664, -262, 366, -216], [186, -346, 70, -264], [430, -346, 160, -268], [586, -350, 250, -266],
]
let she: Person, agent: Person, school: FishPiece[], place: ReturnType<typeof town>
export const closeShot: Shot = {
  id: 'close', move: 1, hold: 0.9, length: 5, cut: true,
  cam: (v, p) => ({ x: CLOSE + (v.tall ? 205 : 0) + p * 20, line: v.tall ? 0.555 : 0.52, light: 4, wind: 0.12 }),
  build(k) {
    const top = mix('paper', 'sky-sun', 0.34), face = mix(mix('sky-sun', 'agent', 0.42), 'sky-hour', 0.3), joint = mix(mix('sky-sun', 'agent', 0.5), 'sky-hour', 0.5)
    place = town(k, CLOSE, { name: 'dawn', top, face, joint, farJoint: mix(mix('sky-sun', 'agent', 0.5), 'sky-hour', 0.44) })
    const warm: Tint = [...hue(mix(mix(mix('agent', 'sky-sun', 0.42), 'sky-hour', 0.3), 'paper', 0.14)), 0.58], gold: Tint = [...hue('sky-sun'), 0.4]
    for (const p of place.far) p.tint = warm; for (const p of place.holy) p.tint = gold
    she = person(k, 'ana', 'empty', { x: CLOSE + SHE, y: 24, z: 10, seen: 'above' }); agent = person(k, 'agent', 'empty', { x: CLOSE + SHE, y: 24, z: 10, seen: 'mirror' })
    school = (['chest', 'waist', 'shoulders', 'sleeve', 'birthday', 'PIN', 'name', 'address'] as const).map((n) => fish(k, n, null, { z: 40 }, 112))
    k.w.add(she, agent, ...school)
  },
  act({ t, v, el, now, leave, come }) {
    she.breathe(now); agent.breathe(now); place.live(now, 0.5, !v.tall)
    const gone = 1 - on(leave, 0, 0.3), say = el.querySelectorAll('.w-say'), here = on(come, 0.6, 0.4)
    lift(say[0], on(t, 0, 1) * here * gone); lift(say[1], on(t, 1.3, 1) * here * gone, true)
    show(el.querySelector<HTMLElement>('.w-ways'), on(t, 2.6, 0.8) * here, 14, true); show(el.querySelector<HTMLElement>('.w-end'), on(t, 3.4, 0.9) * here, 0, true)
    school.forEach((f, i) => { const [wx, wy, tx, ty] = rest[i]; f.put({ x: CLOSE + (v.tall ? tx : wx) + 14 * wave(now, 9 + i, i * 0.23), y: (v.tall ? ty : wy) + 6 * wave(now, 6.5, i * 0.21), a: 0.92 * on(come, 0.4, 0.6), sx: v.tall ? 0.7 : 0.92, sy: v.tall ? 0.7 : 0.92 }); f.swim(now, 0.6); f.body.tint = [...hue(mix('water', 'water-2', 0.4)), 0.3] })
  },
}
export const CloseLines = ({ tall }: { tall: boolean }) => (
  <section className="w-shot w-close" id="s-close" aria-label="The close">
    <div className="w-above"><Say isTall={tall} as="h2" wide={['Web2 asks', 'your AI to keep', 'your secret.']} tall={['Web2 asks', 'your AI', 'to keep', 'your secret.']} /></div>
    <div className="w-below">
      <Say isTall={tall} wide={['We never gave', 'it the secret.']} />
      <p className="w-ways"><a className="btn light" href="#/shop">Open the shop</a><a className="btn plain" href="#/judge">Judges start here</a></p>
    </div>
    <footer className="w-end">
      <p className="w-real"><span>Real here: the proofs, the contracts, the assistants and our test.</span> <span>Simulated: the chain, the jurors, the ID office and the money.</span></p>
      <p className="w-proverb"><b lang="th">น้ำนิ่งไหลลึก</b> <span>Still water runs deep.</span> <a href="https://github.com/Zugzwang-world/stillwater">Stillwater on GitHub</a></p>
    </footer>
  </section>
)
