// 5. The wrong shirt. The scales weigh the shirt, the chart and the tape. The fish stay below.
import { quay } from '../art/city.ts'
import { beam, chartBoard, coin, lid, pan, parcel, post, raft, shirt, tape } from '../art/things.ts'
import { fish, hue, person, QUAY, type FishPiece, type Person } from '../cast.ts'
import { art, dot, line, mix, path, rect, tone } from '../paint.ts'
import type { Shot, View } from '../stage.ts'
import { arc, go, lerp, on, wave } from '../time.ts'
import { lift, Say, show } from '../words.tsx'
import { Piece } from '../world.ts'

export const COURT = 10700
/** Where everything stands. `k` is the size of the scales and the parcel, `who` of Ana, `bench` of the jurors. */
const plan = (v: View) => {
  const e = v.half - 231
  return v.tall ? { line: 0.62, scale: 42 + e * 0.3, k: 0.5, high: 1.5, box: -122 - e * 0.5, she: -194 - e * 0.8, who: 0.34, hand: 250, show: [34, 92], sk: 0.64, edge: -78 - e * 0.4, raft: 0.5, bench: 0.68, wait: 178 + e * 0.8 }
    : { line: 0.58, scale: 486, k: 0.75, high: 1, box: 122, she: -18, who: 0.74, hand: 330, show: [306, 200], sk: 0.86, edge: 212, raft: 0.74, bench: 1.2, wait: Math.min(706, v.half - 84) }
}
let she: Person, agent: Person, box: Piece, top: Piece, wrong: Piece, right: Piece, stand: Piece, bar: Piece, pans: Piece[], chart: Piece, ruler: Piece, boat: Piece, money: Piece, school: FishPiece[], ground: Piece, votes: Piece[], bench: Piece
/** One vote, as on the page inside Kleros: a white stone with a red cross, because the shirt does not match. */
const vote = () => art(56, 56, `${path('M28 1 L55 28 L28 55 L1 28 Z', mix('paper', 'mist', 0.12))}${path('M28 1 L55 28 L28 55 Z', mix('mist', 'mist-2', 0.4))}${line('M19 19 L37 37 M37 19 L19 37', tone('leak'), 7)}`)
/** Three jurors on their bench, the same figures as on the pages inside. Box 240 by 86. */
const jurors = () => {
  const skin = mix('sky-sun', 'fact-2', 0.5), white = mix('paper', 'mist', 0.12), one = (x: number, robe: string) => `${path(`M${x - 24} 72 C${x - 24} 42 ${x - 14} 27 ${x} 27 C${x + 14} 27 ${x + 24} 42 ${x + 24} 72 Z`, robe)}${path(`M${x - 8} 28 L${x} 50 L${x + 8} 28 Z`, white)}${dot(x, 14, 13, skin)}`
  return art(240, 86, one(52, mix('water', 'sky-hour', 0.5)) + one(120, mix('water', 'water-2', 0.2)) + one(188, mix('water', 'sky-hour', 0.5)) + rect(0, 70, 240, 16, mix('water-2', 'deep', 0.4)))
}
// Seconds. Somebody who never stops scrolling still sees the votes and the money, so nothing here may take long.
const VOTES = [2.6, 2.95, 3.3], RULED = 3.9, BACK = 4, GIVE = 5.1
export const courtShot: Shot = {
  id: 'court', move: 0.8, hold: 2, length: 6.4, carry: true,
  cam: (v, p) => ({ x: COURT + p * 14, line: plan(v).line, light: 3, wind: 0.5 }),
  build(k) {
    const w = k.w
    ground = k.piece('pier-day', () => quay(330, mix('paper', 'mist', 0.3), mix('mist-2', 'sky-hour', 0.24), mix('mist-2', 'sky-hour', 0.5)), { y: 0, z: -2, ax: 1 })
    votes = VOTES.map(() => k.piece('vote', vote, { z: 12, ay: 0 })); bench = k.piece('jurors', jurors, { z: 10.5, ay: 0, cut: 1 })
    she = person(k, 'ana', 'phone', { y: QUAY, z: 4, seen: 'above', sx: -0.74 }); agent = person(k, 'agent', 'phone', { y: QUAY, z: 4, seen: 'mirror', sx: -0.74 })
    top = k.piece('lid', () => lid(), { y: 84, ax: 0.02, ay: 0.1, x: -78 }); box = new Piece({ z: 12 }).add(k.piece('parcel', () => parcel()), top)
    wrong = k.piece('shirt-wrong', () => shirt(tone('leak'), mix('leak', 'leak-2', 0.6), mix('leak', 'paper', 0.5)), { z: 11, ay: 0.5 })
    right = k.piece('shirt-chart', () => shirt(mix('paper', 'mist', 0.1), '', '', { ghost: true }), { z: 13, ay: 0.5 })
    stand = k.piece('post', () => post(), { z: 6, ay: 0, cut: 1 }); bar = k.piece('beam', () => beam(), { z: 8, ay: 0.5, cut: 1 })
    pans = [0, 1].map(() => k.piece('pan', () => pan(), { z: 7, ay: 1, cut: 1 }))
    chart = k.piece('chart', () => chartBoard(), { z: 9, ay: 0 }); ruler = k.piece('tape', () => tape(), { z: 10, ay: 0 })
    boat = k.piece('raft', () => raft(), { z: 14, ay: 0.32 }); money = k.piece('coin', () => coin(), { z: 15, ay: 0 })
    school = (['waist', 'chest', 'birthday', 'shoulders', 'sleeve'] as const).map((n) => fish(k, n, null, { z: 40 }, 116))
    w.add(ground, ...votes, she, agent, box, wrong, right, stand, bar, ...pans, bench, chart, ruler, boat, money, ...school)
  },
  act({ t, v, w, el, now, come, leave, hit }) {
    const g = plan(v), X = COURT, sc = X + g.scale, K = g.k
    ground.x = X + g.edge
    for (const p of [she, agent]) { p.x = X + g.she; p.sx = -g.who; p.sy = g.who; p.breathe(now) }
    box.put({ x: X + g.box, y: QUAY, sx: K, sy: K }); top.r = 1.9 * on(t, 0, 0.6)
    // It does not match the chart.
    const out = on(t, 0.2, 0.8), weigh = go(t, 1.6, 0.8), rise = on(t, 0.7, 1), since = (i: number) => Math.max(0, t - VOTES[i] - 0.5)
    // Every vote tips the scales a little more, and the beam swings before it rests.
    const tilt = VOTES.reduce((sum, _, i) => sum + 0.047 * on(since(i), 0, 0.6) + (since(i) ? 0.014 * Math.sin(since(i) * 8) * Math.exp(-since(i) * 2.6) : 0), 0)
    const hx = 268 * K, top0 = lerp(-430, -40, rise) * K * g.high, by = top0 + (420 - 24) * K * g.high
    const end = (side: number): [number, number] => [sc + side * hx * Math.cos(tilt), by + side * hx * Math.sin(tilt)]
    stand.put({ x: sc, y: top0, sx: K, sy: K * g.high }); bar.put({ x: sc, y: by, sx: K, sy: K, r: tilt }); bench.put({ x: sc, y: lerp(-100, 0, rise) * g.bench, sx: g.bench, sy: g.bench })
    pans.forEach((p, i) => { const [ex, ey] = end(i ? 1 : -1); p.put({ x: ex, y: ey, sx: K * 0.86, sy: K * 0.86, r: 0.02 * wave(now, 4, i * 0.4) * rise }) })
    const [lx, ly] = end(-1), [rx, ry] = end(1), dish = 146 * K * 0.86
    const from: [number, number] = [X + g.box, QUAY + 60 * K], held: [number, number] = [X + g.show[0], QUAY + g.show[1] + 130 * g.sk]
    const sx = lerp(lerp(from[0], held[0], out), lx, weigh), sy = lerp(lerp(from[1], held[1], out), ly - dish + 78 * K, weigh) + 60 * Math.sin(Math.PI * weigh), ss = lerp(lerp(0.3, g.sk, out), 0.62 * K, weigh)
    wrong.put({ x: sx, y: sy, sx: ss * 1.22, sy: ss * 1.1, a: on(t, 0.2, 0.25) }); right.put({ x: held[0], y: held[1], sx: g.sk * 0.92, sy: g.sk * 0.92, a: on(t, 0.75, 0.35) * (1 - on(t, 1.45, 0.25)) })
    // Each juror lifts a vote and it flies onto the shirt.
    votes.forEach((s, i) => {
      const up = on(t, VOTES[i] - 0.4, 0.3), size = (v.tall ? 0.62 : 0.78) * lerp(0.6, 1, up)
      const [x, y] = arc([sc + (i - 1) * 68 * g.bench, 92 * g.bench], [lx + (i - 1) * 46 * K, ly - dish + 1], go(t, VOTES[i], 0.5), 90 * K)
      s.put({ x, y: y + (since(i) > 0 ? 9 * Math.exp(-since(i) * 7) * Math.abs(Math.sin(since(i) * 14)) : 0), sx: size, sy: size, a: up })
    })
    const lay = go(t, 1.65, 0.8), roll = go(t, 1.8, 0.8)
    chart.put({ x: rx - 26 * K, y: lerp(900, ry - dish - 4 * K, lay), sx: K * 0.82, sy: K * 0.82, a: lay > 0 ? 1 : 0 }); ruler.put({ x: rx + (v.tall ? 26 : 52) * K, y: lerp(1000, ry - dish - 2 * K, roll), sx: K * 0.6, sy: K * 0.6, a: roll > 0 ? 1 : 0 })
    if (hit(0.9)) { w.ring(sc, 16, 300 * K, hue('on-water'), 1.2, 3.6); w.ring(sc, 16, 180 * K, hue('on-water'), 1, 3) }
    // The ruling sends the money across the water, from the shop's side back to her.
    const bob = 3 * wave(now, 3.2), bx = lerp(X + g.wait, X + g.edge + 104 * g.raft, go(t, BACK, 1.2)), [mx, my] = arc([bx, 26 * g.raft + bob], [X + g.she + 114 * g.who, QUAY + g.hand * g.who + bob], go(t, GIVE, 0.7), 110 * K)
    boat.put({ x: bx, y: 4 + bob, sx: g.raft, sy: g.raft, a: on(come, 0.4, 0.5) }); money.put({ x: mx, y: my, sx: g.raft, sy: g.raft, a: on(come, 0.4, 0.5) })
    if (hit(RULED)) w.ring(sc, 16, 340 * K, hue('on-water'), 1.4, 4)
    school.forEach((f, i) => { f.put({ x: X + (v.tall ? -150 + i * 78 : 20 + i * 158) + 14 * wave(now, 8 + i, i * 0.27), y: v.tall ? -146 - (i % 2) * 46 : -270 - (i % 2) * 58 + 7 * wave(now, 6, i * 0.2), a: 0.72 * (1 - on(leave, 0.4, 0.5)) * on(come, 0.3, 0.6), sx: v.tall ? 0.8 : 1, sy: v.tall ? 0.8 : 1 }); f.look(i % 2 ? -1 : 1); f.swim(now, 0.8); f.body.tint = [...hue(mix('water-2', 'deep', 0.5)), 0.3] })
    const say = el.querySelectorAll('.w-say'), here = on(come, 0.55, 0.45) * (1 - on(leave, 0, 0.3)), [who, what] = el.querySelectorAll<HTMLElement>('.w-rule b')
    lift(say[0], here); lift(say[1], on(t, 0.3, 0.7) * here, true)
    show(who, on(t, 0.5, 0.5) * here, 10, true); show(what, on(t, BACK, 0.5) * here, 10, true); show(el.querySelector<HTMLElement>('.w-note'), on(t, 0.9, 0.6) * here, 0)
  },
}
export const CourtLines = ({ tall }: { tall: boolean }) => (
  <section className="w-shot w-court" id="s-court" aria-label="The wrong shirt and the court">
    <h2 className="w-sr">The shirt gets measured, not the person.</h2>
    <div className="w-above" aria-hidden="true"><Say isTall={tall} wide={['The shirt gets', 'measured,']} /></div>
    <div className="w-below" aria-hidden="true"><Say isTall={tall} wide={['not the person.']} /></div>
    <p className="w-rule"><b>Three Kleros jurors decide.</b> <b>Ana gets her money back.</b></p>
    <p className="w-note">Her exact measurements never reach the court. The jurors here are simulated.</p>
    <p className="w-sr">The parcel holds a shirt that does not match the chart. Scales rise from the water and weigh the shirt against the chart and the tape. All three votes say that it does not match, and the money crosses the water back to Ana.</p>
  </section>
)
