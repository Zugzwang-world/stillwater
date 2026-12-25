// 8. Other shops on the same water. Only the fish and the question change.
import type { FactName } from '../../look/Fish.tsx'
import { palm, quay, rainTree } from '../art/city.ts'
import { shark } from '../art/ocean.ts'
import { cafe, club, day, rental, scooter } from '../art/shops.ts'
import { key, passport } from '../art/things.ts'
import { display, fish, hue, QUAY, type FishPiece } from '../cast.ts'
import { art, mix, path, rect, tone } from '../paint.ts'
import type { Shot } from '../stage.ts'
import { reducedMotion } from '../../look/motion.ts'
import { clamp, go, lerp, on, wave } from '../time.ts'
import { Say, show } from '../words.tsx'
import { Piece } from '../world.ts'

export const OTHER = 13600
const GAP = 520
const places = [{ x: -GAP, ask: '20 or over', fact: 'birthday' }, { x: 0, ask: 'No dairy', fact: 'waist' }, { x: GAP, ask: 'Licence valid', fact: 'name' }] as { x: number; ask: string; fact: FactName }[]
let fishes: FishPiece[], boards: Piece[], lit: Piece[], gifts: Piece[], pass: Piece, bikes: Piece[], fin: Piece, beast: Piece, born: Piece, tag: Piece
const cup = () => art(90, 100, `${path('M14 26 H70 L64 96 H20 Z', mix('paper', 'mist', 0.2))}${path('M44 26 H70 L64 96 H46 Z', mix('mist-2', 'sky-hour', 0.12))}${rect(8, 14, 68, 13, mix('proof-2', 'water', 0.4))}${path('M42 44 l10 12 l-10 12 l-10 -12 Z', mix('proof-2', 'water', 0.4))}`)
/** A phone shows one shop at a time and walks from door to door by itself. */
const EACH = 3
const tour = (p: number, t: number) => reducedMotion() ? clamp(p * 1.6 - 0.3) : (go(t, EACH, 1.1) + go(t, EACH * 2, 1.1)) / 2
export const othersShot: Shot = {
  id: 'others', move: 1, hold: 0.9, length: 9.8, cut: true,
  get rest() { return innerWidth / innerHeight < 0.9 ? undefined : 2 }, // on a phone the tour ends at the last shop
  cam: (v, p, t) => ({ x: OTHER + (v.tall ? lerp(-GAP, GAP, tour(p, t)) : p * 14), line: v.tall ? 0.66 : 0.655, light: 3, wind: 0.55 }),
  build(k) {
    const w = k.w, d = day(), a = mix('proof-2', 'water', 0.5), b = mix('proof-2', 'sky-first', 0.35)
    for (const i of [0, 1]) w.add(k.piece('quay-day', () => quay(1400, mix('paper', 'mist', 0.3), mix('mist-2', 'sky-hour', 0.24), mix('mist-2', 'sky-hour', 0.5)), { x: OTHER - 700 + i * 1400, y: 0, z: -2 }))
    w.add(k.piece('club', () => club(d), { x: OTHER - GAP, y: QUAY - 2, z: -8 }), k.piece('cafe', () => cafe(d), { x: OTHER, y: QUAY - 2, z: -8 }), k.piece('rental', () => rental(d), { x: OTHER + GAP, y: QUAY - 2, z: -8 }),
      k.piece('palm-day', () => palm(a, b), { x: OTHER - 262, y: QUAY, z: -10, sx: 1.2, sy: 1.35 }), k.piece('rain-day', () => rainTree(a, b), { x: OTHER + 262, y: QUAY, z: -11, sx: 1.1, sy: 1.8 }), k.piece('palm-day', () => palm(a, b), { x: OTHER - 780, y: QUAY, z: -10, sx: -1.2, sy: 1.3 }), k.piece('rain-day', () => rainTree(a, b), { x: OTHER + 860, y: QUAY, z: -11, sx: 1.3, sy: 1.8 }))
    const ink = mix('ink', 'water', 0.06), paper = mix('paper', 'mist', 0.2)
    const board = (text: string, ok: boolean) => new Piece({ z: -9, ay: 0, tex: k.words(`other-${text}-${ok}`, 270, 140, (c) => { c.fillStyle = ink; c.fillRect(48, 70, 6, 70); c.fillRect(216, 70, 6, 70); c.fillStyle = ok ? mix('proof', 'proof-2', 0.12) : ink; c.fillRect(0, 0, 270, 76); c.fillStyle = paper; c.fillRect(6, 6, 258, 64); c.fillStyle = ink; c.font = display(text.length > 11 ? 35 : 38); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 135, 40) }) })
    boards = places.map((p) => board(p.ask, false)); lit = places.map((p) => board(p.ask, true)); fishes = places.map((p) => fish(k, p.fact, null, { z: 40 }, 150))
    gifts = [k.piece('ticket', () => art(110, 60, `${path('M4 4 H106 V22 C98 22 98 38 106 38 V56 H4 V38 C12 38 12 22 4 22 Z', mix('paper', 'mist', 0.2))}${path('M52 14 l14 16 l-14 16 l-14 -16 Z', mix('agent', 'agent-2', 0.3))}`), { z: 12, ay: 0.5 }), k.piece('cup', cup, { z: 12, ay: 0.5 }), k.piece('key', () => key(), { z: 12, ay: 0.5 })]
    pass = k.piece('passport', () => passport(), { z: 41, ay: 0.5, under: true })
    const dark = mix('ink', 'water', 0.1), pale = mix('paper', 'mist', 0.3)
    bikes = [k.piece('scooter-a', () => scooter(mix('sky-hour', 'mist', 0.25), mix('sky-hour', 'water', 0.4), dark, pale), { x: OTHER + GAP + 110, y: QUAY - 1, z: 2 }), k.piece('scooter-b', () => scooter(mix('paper', 'mist', 0.4), mix('mist-2', 'sky-hour', 0.24), dark, pale), { x: OTHER + GAP - 60, y: QUAY - 1, z: 1 })]
    // Her birthday is the shark. One piece shows what is above the water, one what is below it.
    fin = k.piece('oc-shark', () => shark(), { z: 43, ax: 0.5, ay: 0.5, cut: 1 }, 1.2); beast = k.piece('oc-shark', () => shark(), { z: 42, ax: 0.5, ay: 0.5, cut: 2, under: true }, 1.2)
    born = new Piece({ z: 44, ay: 0.5, under: true, tex: k.words('born-shark', 300, 60, (c, x, y) => { c.font = display(34); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = mix('sky-sun', 'paper', 0.8); c.lineWidth = 10; c.fillStyle = tone('ink'); c.strokeText('17 April 2003', x / 2, y / 2); c.fillText('17 April 2003', x / 2, y / 2) }, 1.2) })
    tag = new Piece({ z: 45, ay: 0, tex: k.words('fin-tag', 190, 66, (c) => { c.fillStyle = tone('proof'); c.fillRect(0, 0, 190, 56); c.beginPath(); c.moveTo(83, 56); c.lineTo(107, 56); c.lineTo(95, 66); c.fill(); c.fillStyle = paper; c.fillRect(5, 5, 180, 46); c.fillStyle = ink; c.font = display(30); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('20 or over', 95, 29) }, 1.4) })
    w.add(...boards, ...lit, ...fishes.slice(1), ...gifts, pass, ...bikes, beast, born, fin, tag)
  },
  act({ t, v, w, el, now, come, leave, hit }) {
    const here = on(come, 0.3, 0.6), gone = 1 - on(leave, 0, 0.3)
    places.forEach((p, i) => {
      const x = OTHER + p.x, s0 = v.tall ? i * EACH + (i ? 0.2 : -0.2) : i * 0.7, up = go(t, s0 + 0.7, 1.2), down = go(t, s0 + 3.4, 1.5), yes = on(t, s0 + 2.1, 0.5), fx = x + (i === 2 ? -30 : i === 0 ? 20 : 0)
      const by = QUAY + (i === 0 ? 268 : i === 1 ? 296 : 298)
      boards[i].put({ x, y: by }); lit[i].put({ x, y: by, a: yes })
      fishes[i].put({ x: fx - (v.tall ? 142 * (1 - up + down) : 0) + 6 * wave(now, 6, i * 0.3), y: lerp(v.tall ? -124 : -146, -56, up - down) + 5 * wave(now, 5, i * 0.2), a: here * gone, r: 0.22 * (go(t, s0 + 0.7, 0.6) - go(t, s0 + 1.3, 0.8)) }); fishes[i].swim(now, 1)
      if (i === 0) { // the fin comes up, and the rest stays under water
        const s = v.tall ? 0.7 : 0.82, sway = 6 * wave(now, 6), sy0 = lerp(v.tall ? -200 : -230, -54 * s, up) + 3 * wave(now, 5), off = v.tall ? 0 : go(t, 8.2, 1.5), sx0 = x + (1 - up) * (v.tall ? 260 : 330) - 420 * off + sway, bend = 16 * s, beat = now * 1.8, a = here * gone * on(up, 0, 0.3) * (1 - on(off, 0.4, 0.6))
        for (const q of [fin, beast]) q.put({ x: sx0, y: sy0, sx: -s, sy: s, bend, beat, a })
        born.put({ x: sx0 + 24 * s, y: sy0 - 16 * s, sx: s * 1.1, sy: s * 1.1, a: a * on(t, s0 + 1.2, 0.6) })
        const pop = on(t, s0 + 2.1, 0.5) * (1 - on(off, 0, 0.3)); tag.put({ x: sx0 - 8 * s, y: sy0 + 134 * s, sx: pop, sy: pop, a: pop > 0.01 ? here * gone : 0 })
        if (hit(s0 + 1.75)) { w.ring(x, 20, v.tall ? 210 : 300, hue('proof'), 2, 4.4); w.ring(x, 20, v.tall ? 120 : 170, hue('proof'), 1.6, 3.4) }
      } else if (hit(s0 + 1.75)) { w.ring(fx, 34, 230, hue('proof'), 1.8, 4); w.ring(fx, 34, 140, hue('proof'), 1.4, 3.2) }
      const give = on(t, s0 + 2.7, 1), gx = x + (i === 0 ? 40 : i === 1 ? -66 : 0) // the key hangs between the posts of the sign
      gifts[i].put({ x: gx, y: lerp(QUAY + (i === 2 ? 290 : 60), QUAY + (i === 1 ? 128 : i === 2 ? 332 : 176), give) + 4 * wave(now, 3.6, i * 0.3) * (i === 2 ? 0.4 : 1), a: give, sx: i === 2 ? 0.8 : 0.96, sy: i === 2 ? 0.8 : 0.96, r: i === 2 ? 1.57 : 0 })
    })
    pass.put({ x: OTHER + GAP + (v.tall ? 158 : 196) + 5 * wave(now, 7), y: (v.tall ? -84 : -92) + 5 * wave(now, 6), r: 0.14 + 0.04 * wave(now, 6.2), a: here * gone * 0.9, sx: 0.86, sy: 0.86 })
    show(el.querySelector<HTMLElement>('.w-say'), on(come, 0.6, 0.4) * gone)
    el.querySelectorAll<HTMLElement>('.w-place').forEach((n, i) => { const px = `${Math.round((OTHER + places[i].x - w.cam.x) * v.U + v.W / 2)}px`; n.style.transform = `translate3d(${px}, 0, 0)`; n.style.opacity = String(on(come, 0.6, 0.4) * gone) })
    void tone; void bikes
  },
}
export const OthersLines = ({ tall }: { tall: boolean }) => (
  <section className="w-shot w-others" id="s-others" aria-label="Other shops on the same water">
    <Say isTall={tall} as="h2" wide={['Another shop asks for another fish.']} tall={['Another shop asks', 'for another fish.']} />
    <div className="w-places">
      <p className="w-place"><b>River Club</b><span>Her age is proven. Her birthday stays. The ID office is simulated.</span><a className="btn light" href="#/shop/club">Go to the club</a></p>
      <p className="w-place"><b>A café</b><span>Her diet is proven. Her health record stays.</span><em>Planned</em></p>
      <p className="w-place"><b>Scooter rental</b><span>Her licence is proven. Her passport stays.</span><em>Planned</em></p>
    </div>
  </section>
)
