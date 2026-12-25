// 5. The wrong shirt. The scales weigh the shirt, the chart and the tape. The fish stay below.
import { palm, quay } from '../art/city.ts'
import { beam, chartBoard, coin, lid, pan, parcel, post, raft, shirt, tape } from '../art/things.ts'
import { fish, hue, person, QUAY, type FishPiece, type Person } from '../cast.ts'
import { mix, tone } from '../paint.ts'
import type { Shot, View } from '../stage.ts'
import { go, lerp, on, wave } from '../time.ts'
import { Say, show } from '../words.tsx'
import { Piece } from '../world.ts'

export const COURT = 10700
const plan = (v: View) => v.tall ? { line: 0.6, scale: 40, k: 0.72, box: -150, she: -196, show: [-60, 150], sk: 0.72, edge: -96, raft: 0.56 } : { line: 0.6, scale: 330, k: 1, box: -470, she: -640, show: [-250, 60], sk: 1.02, edge: -380, raft: 0.95 }
let she: Person, agent: Person, box: Piece, top: Piece, wrong: Piece, wrongDark: Piece, right: Piece, stand: Piece, bar: Piece, pans: Piece[], chart: Piece, ruler: Piece, boat: Piece, money: Piece, school: FishPiece[], ground: Piece, tree: Piece
export const courtShot: Shot = {
  id: 'court', move: 0.9, hold: 1.7, length: 11.5, rest: 5,
  cam: (v, p) => ({ x: COURT + p * 14, line: plan(v).line, light: 2.3, wind: 0.5 }),
  build(k) {
    const w = k.w
    ground = k.piece('quay-day', () => quay(1400, mix('paper', 'mist', 0.3), mix('mist-2', 'sky-hour', 0.24), mix('mist-2', 'sky-hour', 0.5)), { y: 0, z: -2, ax: 1 }); tree = k.piece('palm-day', () => palm(), { z: -10, y: QUAY })
    she = person(k, 'ana', 'phone', { y: QUAY, z: 4, seen: 'above', sx: -0.74 }); agent = person(k, 'agent', 'phone', { y: QUAY, z: 4, seen: 'mirror', sx: -0.74 })
    top = k.piece('lid', () => lid(), { y: 84, ax: 0.02, ay: 0.1, x: -78 }); box = new Piece({ z: 12 }).add(k.piece('parcel', () => parcel()), top)
    wrong = k.piece('shirt-wrong', () => shirt(tone('leak'), mix('leak', 'leak-2', 0.6), mix('leak', 'paper', 0.5)), { z: 11, ay: 0.5 }); wrongDark = new Piece()
    right = k.piece('shirt-chart', () => shirt(mix('paper', 'mist', 0.1), '', '', { ghost: true }), { z: 13, ay: 0.5 })
    stand = k.piece('post', () => post(), { z: 6, ay: 0, cut: 1 }); bar = k.piece('beam', () => beam(), { z: 8, ay: 0.5, cut: 1 })
    pans = [0, 1].map(() => k.piece('pan', () => pan(), { z: 7, ay: 1, cut: 1 }))
    chart = k.piece('chart', () => chartBoard(), { z: 9, ay: 0 }); ruler = k.piece('tape', () => tape(), { z: 10, ay: 0 })
    boat = k.piece('raft', () => raft(), { z: 14, ay: 0.32 }); money = k.piece('coin', () => coin(), { z: 15, ay: 0 })
    school = (['waist', 'chest', 'birthday', 'shoulders', 'sleeve'] as const).map((n) => fish(k, n, null, { z: 40 }, 116))
    w.add(ground, tree, she, agent, box, wrong, right, stand, bar, ...pans, chart, ruler, boat, money, ...school)
  },
  act({ t, v, w, el, now, come, leave, hit }) {
    const g = plan(v), X = COURT, sc = X + g.scale, K = g.k
    ground.x = X + g.edge; tree.put({ x: X + g.she - 150, sx: 1.2, sy: 1.25 }); she.x = agent.x = X + g.she; she.breathe(now); agent.breathe(now)
    if (v.tall) { she.a = agent.a = 0 } else { she.a = agent.a = 1 }
    box.put({ x: X + g.box, y: QUAY, sx: K, sy: K }); top.r = 1.9 * on(t, 0.4, 0.9)
    // It does not match the chart.
    const out = on(t, 1, 1.2), weigh = go(t, 5, 1.2), rise = on(t, 3.8, 1.5), tilt = 0.13 * on(t, 6.3, 1.4)
    const hx = 268 * K, top0 = lerp(-430, -40, rise) * K, by = top0 + (420 - 24) * K
    const end = (side: number): [number, number] => [sc + side * hx * Math.cos(tilt), by - side * hx * Math.sin(-tilt) * -1]
    stand.put({ x: sc, y: top0, sx: K, sy: K }); bar.put({ x: sc, y: by, sx: K, sy: K, r: tilt })
    pans.forEach((p, i) => { const [ex, ey] = end(i ? 1 : -1); p.put({ x: ex, y: ey, sx: K * 0.86, sy: K * 0.86, r: 0.02 * wave(now, 4, i * 0.4) * rise }) })
    const [lx, ly] = end(-1), [rx, ry] = end(1), dish = 146 * K * 0.86
    const from: [number, number] = [X + g.box, QUAY + 60 * K], held: [number, number] = [X + g.show[0], QUAY + g.show[1] + 130 * g.sk]
    const sx = lerp(lerp(from[0], held[0], out), lx, weigh), sy = lerp(lerp(from[1], held[1], out), ly - dish + 78 * K, weigh) + 60 * Math.sin(Math.PI * weigh), ss = lerp(lerp(0.3, g.sk, out), 0.62 * K, weigh)
    wrong.put({ x: sx, y: sy, sx: ss * 1.22, sy: ss * 1.1, a: on(t, 1, 0.3) }); right.put({ x: held[0], y: held[1], sx: g.sk * 0.92, sy: g.sk * 0.92, a: on(t, 2.1, 0.6) * (1 - on(t, 4.8, 0.5)) })
    const lay = go(t, 5.2, 1.1)
    chart.put({ x: rx - 26 * K, y: lerp(900, ry - dish - 4 * K, lay), sx: K * 0.82, sy: K * 0.82, a: lay > 0 ? 1 : 0 }); ruler.put({ x: rx + 52 * K, y: lerp(1000, ry - dish - 2 * K, go(t, 5.5, 1.1)), sx: K * 0.6, sy: K * 0.6, a: go(t, 5.5, 1.1) > 0 ? 1 : 0 })
    if (hit(3.95)) { w.ring(sc, 16, 300 * K, hue('on-water'), 1.2, 3.6); w.ring(sc, 16, 180 * K, hue('on-water'), 1, 3) }
    // The ruling moves the money back to her.
    const back = go(t, 8, 1.8), wait = X + (v.tall ? -40 : -120), home = X + g.edge + 70 * g.raft, bx = lerp(wait, home, back), bob = 3 * wave(now, 3.2)
    boat.put({ x: bx, y: 4 + bob, sx: g.raft, sy: g.raft, a: on(come, 0.4, 0.5) }); const hop = go(t, 9.7, 0.8)
    money.put({ x: lerp(bx, X + g.box + 120 * K, hop), y: lerp(26 * g.raft + bob, QUAY, hop) + 260 * hop * (1 - hop), sx: g.raft, sy: g.raft, a: on(come, 0.4, 0.5) })
    if (hit(7.9)) w.ring(sc, 16, 340 * K, hue('proof'), 1.6, 4)
    school.forEach((f, i) => { f.put({ x: X + (v.tall ? -150 + i * 78 : -260 + i * 190) + 14 * wave(now, 8 + i, i * 0.27), y: (v.tall ? -250 : -270) - (i % 2) * 58 + 7 * wave(now, 6, i * 0.2), a: 0.72 * (1 - on(leave, 0.4, 0.5)) * on(come, 0.3, 0.6), sx: v.tall ? 0.8 : 1, sy: v.tall ? 0.8 : 1 }); f.look(i % 2 ? -1 : 1); f.swim(now, 0.8); f.body.tint = [...hue(mix('water-2', 'deep', 0.5)), 0.3] })
    const gone = 1 - on(leave, 0, 0.3)
    show(el.querySelector<HTMLElement>('.w-say'), on(come, 0.6, 0.4) * gone); show(el.querySelector<HTMLElement>('.w-note'), on(t, 6.4, 0.8) * gone, 0)
  },
}
export const CourtLines = ({ tall }: { tall: boolean }) => (
  <section className="w-shot w-court" id="s-court" aria-label="The wrong shirt and the court">
    <Say isTall={tall} as="h2" wide={['The shirt gets measured,', 'not the person.']} tall={['The shirt gets', 'measured, not', 'the person.']} />
    <p className="w-note">Kleros rules on the shirt. Her exact measurements never reach the court. The jurors here are simulated.</p>
    <p className="w-sr">The parcel holds a shirt that does not match the chart. Scales rise from the water and weigh the shirt against the chart and the tape. The ruling sends the money back to her.</p>
  </section>
)
/** Under the surface, between the court and the parts of the machine. */
export const deepShot: Shot = { id: 'deep', move: 1, hold: 0.001, length: 1, cam: (v) => ({ x: COURT + 700, line: -0.3, light: 2.4, wind: 0.4 }), build() {}, act() {} }
