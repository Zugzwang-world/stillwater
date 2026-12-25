// 4. One shirt: ask, ring, the money waits, the parcel. The door leads into the working shop.
import { palm, quay, yang } from '../art/city.ts'
import { day, linenShop } from '../art/shops.ts'
import { chartBoard, coin, parcel, raft, lid } from '../art/things.ts'
import { fish, hue, nameSign, person, QUAY, type FishPiece, type Person } from '../cast.ts'
import { art, line, mix, path, rect, tone } from '../paint.ts'
import type { Shot, View } from '../stage.ts'
import { clamp, go, lerp, on, wave } from '../time.ts'
import { Say, show } from '../words.tsx'
import { Piece } from '../world.ts'

export const BUY = 8900
/** Where everything stands. `k` is the size of the shop, `who` of Ana, `s` of the fish and the chart, `load` of parcel and money. */
const plan = (v: View) => {
  const e = v.half - 231, g = v.tall ? { k: 1, door: 59 + e * 0.15, she: -194 - e * 0.7, edge: -138 - e * 0.6, raft: 0.4, s: 0.56, load: 0.4, who: 0.33, gift: 40 } : { k: 1.8, door: 150, she: -480, edge: -330, raft: 0.8, s: 0.86, load: 0.62, who: 0.444, gift: 84 }
  const far = g.door - 104 * g.k // the edge of the quay on the shop's side
  return { ...g, line: 0.66, far, mid: (g.edge + far) / 2 }
}
let she: Person, agent: Person, f: FishPiece, board: Piece, cord: Piece, ok: Piece, boat: Piece, money: Piece, box: Piece, ferry: Piece, shop: Piece, left: Piece, right: Piece, tree: Piece[], name: Piece, arm: Piece
const ARM = 292 // on a phone the chart hangs from an arm on the shop, so that its cord stays clear of the words
const arc = (a: [number, number], b: [number, number], q: number, up: number): [number, number] => [lerp(a[0], b[0], q), lerp(a[1], b[1], q) + 4 * up * q * (1 - q)]

/** A small wooden boat for the parcel. Box 260 by 60. */
const boatArt = () => { const a = mix('water', 'sky-first', 0.3), b = mix('water', 'water-2', 0.5); return art(260, 60, `${path('M2 6 C40 26 200 26 258 0 C246 34 214 54 180 56 H70 C38 54 12 34 2 6 Z', a)}${path('M20 32 C80 44 190 42 246 26 C234 44 208 55 180 56 H70 C46 54 30 44 20 32 Z', b)}${line('M8 12 C60 28 200 28 252 7', mix('paper', 'mist', 0.4), 3)}`) }

export const buyShot: Shot = {
  id: 'buy', move: 0.8, hold: 0.8, length: 11, rest: 4,
  cam: (v, p) => ({ x: BUY + p * 14, line: plan(v).line, light: 2.06, wind: 0.6 }),
  build(k) {
    const w = k.w, stone = () => quay(1400, mix('paper', 'mist', 0.3), mix('mist-2', 'sky-hour', 0.24), mix('mist-2', 'sky-hour', 0.5)), a = mix('proof-2', 'water', 0.5), b = mix('proof-2', 'sky-first', 0.35)
    left = k.piece('quay-day', stone, { y: 0, z: -2, ax: 1 }); right = k.piece('quay-day', stone, { y: 0, z: -3, ax: 0 })
    shop = k.piece('linen-day', () => linenShop(day()), { y: QUAY - 2, z: -8 }, k.tall ? 1.2 : 1.8)
    name = nameSign(k, false, { z: -7.5 }, k.tall ? 1 : 1.8)
    tree = [k.piece('yang-day', () => yang(a, b), { z: -10, y: QUAY }), k.piece('palm-day', () => palm(a, b), { z: -10, y: QUAY })]
    she = person(k, 'ana', 'reach', { y: QUAY, z: 10, seen: 'above', sx: -0.74 }); agent = person(k, 'agent', 'reach', { y: QUAY, z: 10, seen: 'mirror', sx: -0.74 })
    f = fish(k, 'chest', null, { z: 40 }, 170)
    cord = k.piece('cord', () => art(6, 900, line('M3 0 V900', mix('water', 'sky-hour', 0.2), 2.4)), { ay: 0, z: 4 })
    board = k.piece('chart', () => chartBoard(), { ay: 0, z: 5 })
    ok = k.piece('ok', () => art(60, 60, path('M30 2 L58 30 L30 58 L2 30 Z', tone('proof')) + line('M18 30 L27 40 L43 21', mix('paper', 'mist', 0.1), 6)), { ay: 0.5, z: 6 })
    boat = k.piece('raft', () => raft(), { z: 12, ay: 0.32 }); money = k.piece('coin', () => coin(), { z: 13, ay: 0 })
    box = new Piece({ z: 14 }).add(k.piece('parcel', () => parcel()), k.piece('lid', () => lid(), { y: 84 })); ferry = k.piece('boat', boatArt, { z: 13.5, ay: 0.3 })
    arm = k.piece('arm', () => art(74, 40, `${rect(0, 4, 74, 6, mix('water', 'water-2', 0.4))}${line('M70 34 L40 8', mix('water', 'water-2', 0.4), 4)}`), { y: ARM, z: -7, ax: 1, ay: 0.82 })
    w.add(left, right, shop, name, arm, ...tree, she, agent, f, cord, board, ok, boat, money, ferry, box)
  },
  act({ t, v, w, el, now, come, leave, hit }) {
    const g = plan(v), X = BUY, mid = X + g.mid, s = g.s, L = g.load, sx = X + g.door + 122 * g.k
    left.x = X + g.edge; right.x = X + g.far; shop.put({ x: sx, sx: -g.k, sy: g.k }); name.put({ x: v.tall ? X + g.door + 74 : sx })
    tree[0].put({ x: X + g.she - (v.tall ? 34 : 150), sx: 0.78, sy: 0.8, a: v.tall ? 0 : 1 }); tree[1].put({ x: X + g.she - (v.tall ? 90 : 290), sx: 0.8, sy: 0.84, a: v.tall ? 0 : 1 })
    for (const p of [she, agent]) { p.x = X + g.she; p.sx = -g.who; p.sy = g.who; p.breathe(now) }
    // Her arm holds out the money, lets go, and comes up once more for the parcel.
    const reach = 1.25 * (1 - go(t, 0.1, 0.7) + go(t, 5.1, 0.8) - 0.62 * go(t, 7.5, 0.6) + 0.62 * go(t, 8.7, 0.8)); she.arm.r = agent.arm.r = reach + 0.02 * wave(now, 4)
    // Ask: the shop lowers its chart to the water.
    const ask = on(t, 0.3, 1.1), back = go(t, 3.9, 0.9), high = v.tall ? ARM - 190 * s : 1000, by = lerp(lerp(high, v.tall ? 74 : 60, ask), high, back)
    arm.put({ x: X + g.door - 104 * g.k + 14, a: v.tall ? 1 : 0 })
    board.put({ x: mid, y: by, sx: s * 1.15, sy: s * 1.15, r: 0.02 * wave(now, 4), a: v.tall ? on(ask, 0, 0.3) * (1 - on(back, 0.7, 0.3)) : ask > 0.01 && back < 0.99 ? 1 : 0 }); cord.put({ x: mid, y: by + 170 * s, a: board.a, top: v.tall ? clamp(1 - (ARM - by - 170 * s) / 900) : 0 }); ok.put({ x: mid + 52 * s, y: by + 150 * s, sx: s * on(t, 3, 0.5), sy: s * on(t, 3, 0.5), a: board.a * on(t, 3, 0.4) })
    // Ring: the fish touches the surface from below. It stays in the water.
    const up = go(t, 1.5, 1.3), down = go(t, 3.7, 1.8), deep = v.tall ? -164 : -236
    f.put({ x: mid + 5 * wave(now, 5), y: lerp(deep, v.tall ? -40 : -52, up - down) + 5 * wave(now, 4.4), sx: s, sy: s, a: on(come, 0.3, 0.6) * (1 - on(leave, 0, 0.5)) * lerp(0.75, 1, up - down), r: 0.3 * (go(t, 1.5, 0.7) - go(t, 2.2, 0.8)) }); f.swim(now, 1)
    if (hit(2.7)) { w.ring(mid, 34, v.tall ? 170 : 300, hue('proof'), 1.9, 4.4); w.ring(mid, 34, v.tall ? 100 : 180, hue('proof'), 1.5, 3.4) }
    // The money waits on a raft between the two sides.
    const drift = go(t, 4.1, 1.1), paid = go(t, 8.4, 1.3), bx = lerp(X + g.edge + 30 * L, mid, drift) + paid * (right.x - mid - 100 * g.raft), bob = 3 * wave(now, 3.2)
    boat.put({ x: bx, y: 4 + bob, sx: g.raft, sy: g.raft, a: on(t, 4, 0.5) })
    const drop = go(t, 4.7, 0.8), take = go(t, 9.6, 0.8), hand: [number, number] = [X + g.she + 119 * g.who, QUAY + 481 * g.who], deck: [number, number] = [bx, 26 * g.raft + bob], till: [number, number] = [X + g.door, QUAY + 46 * g.k]
    const [mx, my] = take > 0 ? arc(deck, till, take, 90 * g.raft) : arc(hand, deck, drop, 70)
    money.put({ x: mx, y: my, sx: L, sy: L, a: on(t, 0.55, 0.35) * (1 - on(t, 10.2, 0.4)), r: drop > 0 && drop < 1 ? drop * 6.28 : 0 })
    if (hit(5.45)) w.ring(bx, 14, 150 * g.raft + 30, hue('on-water'), 1, 3)
    // The parcel crosses the water. Then the money moves on.
    const sail = go(t, 6, 1.9), home = go(t, 7.8, 0.7), px = lerp(right.x - 90 * L, X + g.edge + 130 * L, sail)
    ferry.put({ x: px, y: 2 + bob, sx: L, sy: L, a: on(t, 5.8, 0.4) * (1 - on(t, 8.6, 0.6)) })
    const [ox, oy] = arc([px, 24 * L + bob], [X + g.she + g.gift, QUAY], home, 80 * L)
    box.put({ x: ox, y: oy, sx: L * 0.92, sy: L * 0.92, a: on(t, 5.8, 0.4) })
    if (hit(10.1)) w.ring(right.x - 40, 10, 110, hue('on-water'), 0.9, 2.6)
    const here = on(come, 0.6, 0.4), gone = 1 - on(leave, 0, 0.3)
    show(el.querySelector<HTMLElement>('.w-say'), here * gone); show(el.querySelector<HTMLElement>('.w-go'), here * gone, 14, true); show(el.querySelector<HTMLElement>('.w-note'), on(t, 2.9, 0.8) * here * gone, 0)
    const way = el.querySelector<HTMLElement>('.w-door')
    if (way) {
      const U = v.U, dw = 108 * g.k * U, dh = 128 * g.k * U
      const x = (X + g.door - w.cam.x) * U + v.W / 2 - dw / 2, y = g.line * v.H - (QUAY - 2 + 128 * g.k) * U, box = `${dw.toFixed(1)}px`
      if (way.style.width !== box) { way.style.width = box; way.style.height = `${dh.toFixed(1)}px` }
      way.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`
      show(way, on(come, 0.75, 0.25) * (1 - on(leave, 0, 0.25)), 0, true)
    }
  },
}
export const BuyLines = ({ tall }: { tall: boolean }) => (
  <section className="w-shot w-buy" id="s-buy" aria-label="One shirt, from question to payment">
    <Say isTall={tall} as="h2" wide={['One shirt,', 'from question', 'to payment.']} />
    <a className="btn light w-go" href="#/shop">Open the shop</a>
    <p className="w-note">The proof shows that her own rule allowed this very question, for this shop and this order.</p>
    <p className="w-sr">The shop shows its size chart. Her fish touches the surface from below, and a ring says that the size fits. Her money waits on a raft between them. The parcel arrives, and the money moves on to the shop.</p>
    <a className="w-door" href="#/shop" tabIndex={-1} aria-hidden="true" />
  </section>
)
