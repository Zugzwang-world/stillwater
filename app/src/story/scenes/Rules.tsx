// 3. The rules. One fish and three depths. The visitor moves it, and the shop above sees what that depth allows.
import { useEffect, useRef, useState } from 'react'
import { palm, quay, rainTree, yang } from '../art/city.ts'
import { keeper } from '../art/people.ts'
import { day, linenShop } from '../art/shops.ts'
import { display, fish, hue, nameSign, QUAY, type FishPiece } from '../cast.ts'
import { mix, tone } from '../paint.ts'
import type { Shot, View } from '../stage.ts'
import { clamp, lerp, on, wave } from '../time.ts'
import { Say, show } from '../words.tsx'
import { Piece } from '../world.ts'

export const HOME = 6900
type Depth = 0 | 1 | 2 // never, prove, share
const value = '98.3 cm'
const place = (v: View) => v.tall ? { shop: HOME + 52 + (v.half - 231) * 0.6, k: 0.8, line: 0.5, fishX: HOME + 96 + (v.half - 231) * 0.6, size: 168 } : { shop: HOME + 400, k: 1.02, line: 0.43, fishX: HOME + 60, size: 214 }
const depths = (v: View) => [v.tall ? -400 : -430, v.tall ? -46 : -52, v.tall ? 118 : 150]

const state = { depth: 0 as Depth, drag: null as number | null, y: -430, x: 0, vy: 0, touched: false, since: 0, seen: 0 as Depth, tell: (_: Depth) => {} }
export const setDepth = (d: Depth, byHand = true) => { if (byHand) state.touched = true; if (d !== state.depth) { state.depth = d; state.since = 0; state.tell(d) } }

let turned = [1, 0, 0]
let f: FishPiece, who: Piece, boards: Piece[], shopPiece: Piece, trees: Piece[], ground: Piece, name: Piece
export const rulesShot: Shot = {
  id: 'rules', move: 0.8, hold: 1, length: 9,
  cam: (v, p) => ({ x: HOME + p * 16, line: place(v).line, light: 2, wind: 0.55 }),
  build(k) {
    const w = k.w, d = day(), a = mix('proof-2', 'water', 0.5), b = mix('proof-2', 'sky-first', 0.35)
    ground = k.piece('quay-day', () => quay(1400, mix('paper', 'mist', 0.3), mix('mist-2', 'sky-hour', 0.24), mix('mist-2', 'sky-hour', 0.5)), { x: HOME, y: 0, z: -2, ax: 0 })
    shopPiece = k.piece('linen-day', () => linenShop(d), { x: HOME, y: QUAY - 2, z: -8 })
    who = k.piece('keeper', () => keeper({ hair: mix('ink', 'water', 0.1), skin: mix('sky-sun', 'fact-2', 0.5), skinDark: mix('sky-sun', 'leak-2', 0.34), top: mix('water', 'sky-hour', 0.5), topDark: mix('water', 'water-2', 0.3) }, 0), { z: -7, ay: 0, ax: 0.5 })
    trees = [k.piece('yang-day', () => yang(a, b), { z: -10, sx: 1.3, sy: 1.3 }), k.piece('rain-day', () => rainTree(a, b), { z: -11, sx: 1.3, sy: 1.6 }), k.piece('palm-day', () => palm(a, b), { z: -10, sx: 1.2, sy: 1.2 })]
    const ink = mix('ink', 'water', 0.06), paper = mix('paper', 'mist', 0.2)
    const board = (name: string, text: string, mark: string) => new Piece({ z: -6, ay: 0.5, tex: k.words(name, 300, 104, (c) => {
      c.fillStyle = ink; c.fillRect(0, 0, 300, 104); c.fillStyle = paper; c.fillRect(7, 7, 286, 90); c.fillStyle = mark; c.fillRect(7, 89, 286, 8)
      c.fillStyle = ink; c.font = display(text.length > 8 ? 46 : 54); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, 150, 51)
    }, 1.2) })
    boards = [board('board-0', '', mix('mist-2', 'sky-hour', 0.3)), board('board-1', 'Size M fits', tone('proof')), board('board-2', value, tone('fact'))]
    f = fish(k, 'chest', value, { z: 42 }, 214)
    name = nameSign(k, false, { z: -6.5 }, 1)
    w.add(ground, shopPiece, who, name, ...trees, ...boards, f)
    Object.assign(state, { depth: 0, drag: null, touched: false, seen: 0 }); turned = [1, 0, 0]
  },
  act({ t, v, w, el, now, dt, come, leave, still }) {
    const g = place(v), ys = depths(v)
    ground.x = g.shop - 260 * g.k; shopPiece.put({ x: g.shop, sx: g.k, sy: g.k }); name.put({ x: g.shop, y: QUAY - 2 + 174 * g.k, sx: g.k, sy: g.k })
    trees[0].put({ x: g.shop + 268 * g.k, y: QUAY }); trees[1].put({ x: g.shop + 420, y: QUAY }); trees[2].put({ x: g.shop - 262 * g.k, y: QUAY, sx: -1.1 * g.k, sy: 1.2 * g.k })
    // It plays through the three depths by itself, until a hand takes over.
    if (!state.touched) setDepth(t < 2.4 ? 0 : t < 5 ? 1 : t < 7.4 ? 2 : 1, false)
    if (still && !state.touched) setDepth(1, false)
    state.since += dt
    const target = state.drag ?? ys[state.depth], over = clamp(state.y / Math.max(1, ys[2])), tx = lerp(g.fishX, g.shop - 78 * g.k, state.drag === null ? (state.depth === 2 ? 1 : 0) : 0)
    const pull = state.drag === null ? 5.2 : 16, before = state.y
    if (still) { state.y = target; state.x = tx } else { state.y += (target - state.y) * (1 - Math.exp(-dt * pull)); state.x = (state.x || g.fishX) + (tx - (state.x || g.fishX)) * (1 - Math.exp(-dt * 4)) }
    const vy = dt ? (state.y - before) / dt : 0; state.vy = lerp(state.vy, vy, 0.2)
    // Where it is decides what the shop sees.
    const seen: Depth = state.y > 40 ? 2 : state.y > -96 ? 1 : 0
    if (seen !== state.seen || (still && state.since === 0 && seen === 1)) {
      if (seen === 1 && state.seen === 0) { w.ring(state.x, 44, v.tall ? 230 : 330, hue('proof'), 1.9, 4.6); w.ring(state.x, 44, v.tall ? 120 : 190, hue('proof'), 1.5, 3.6) }
      if (seen === 2 || state.seen === 2) w.ring(state.x, 26, 190, hue('on-water'), 1.2, 3)
      state.seen = seen
      if (state.drag !== null) { state.depth = seen; state.since = 0; state.tell(seen) } // the words follow the hand
    }
    if (seen === 1 && state.since > 3.4 && !still) { state.since = 0.01; w.ring(state.x, 44, v.tall ? 210 : 300, hue('proof'), 1.6, 4.4) }
    const s = g.size / 214
    f.put({ x: state.x + 6 * wave(now, 6.4), y: state.y + 5 * wave(now, 4.8), sx: s, sy: s, r: clamp(state.vy / 900, -0.5, 0.5) + (seen === 2 ? 0.1 : 0.02 * wave(now, 5)), a: on(come, 0.3, 0.5), under: seen !== 2 })
    f.swim(now, 1 + Math.min(1.6, Math.abs(state.vy) / 240)); f.body.tint = [...hue(mix('water-2', 'deep', 0.4)), 0.16 * clamp(-state.y / 430)]
    if (f.label) f.label.a = 1
    // The sign turns over to its next side.
    boards.forEach((b, i) => { const want = i === seen ? 1 : 0; turned[i] = still ? want : lerp(turned[i], want, 1 - Math.exp(-dt * 9)); const side = clamp(turned[i] * 2 - 1); b.put({ a: side > 0.01 ? 1 : 0, x: g.shop - 4, y: QUAY + 246 * g.k, sx: g.k, sy: g.k * side }) })
    who.put({ x: g.shop + 122 * g.k, y: QUAY + 2, sx: 0.86 * g.k, sy: 0.86 * g.k, r: still ? 0 : lerp(who.r, seen === 0 ? -0.05 : seen === 1 ? 0.03 : 0.12, 1 - Math.exp(-dt * 5)) })
    const gone = 1 - on(leave, 0, 0.3), here = on(come, 0.55, 0.45) * gone
    show(el.querySelector<HTMLElement>('.w-depths'), here, 0, true)
    const grab = el.querySelector<HTMLElement>('.w-grab')
    if (grab) { grab.style.transform = `translate3d(${((f.x - w.cam.x) * v.U + v.W / 2).toFixed(1)}px, ${(g.line * v.H - f.y * v.U).toFixed(1)}px, 0) translate(-50%, -50%)`; const nudge = el.querySelector<HTMLElement>('.w-nudge'); show(nudge, here * (state.touched ? 0 : on(t, 7.8, 0.7)), 0); if (nudge) nudge.style.transform = `translate3d(${((f.x - w.cam.x) * v.U + v.W / 2).toFixed(1)}px, ${(g.line * v.H - (f.y - 84 * s) * v.U).toFixed(1)}px, 0) translate(-50%, 0)` }
    void over
  },
}

const names = ['Never.', 'Prove.', 'Share.'] as const
const says = ['It stays in the deep.', 'The shop sees that size M fits, and that her rule allowed it.', 'This one shop gets the number.'] as const
export function RulesLines({ tall }: { tall: boolean }) {
  const [depth, set] = useState<Depth>(state.depth), grip = useRef<{ y: number; at: number; id: number } | null>(null)
  useEffect(() => { state.tell = set; return () => { state.tell = () => {} } }, [])
  // The voice names the depths one by one, and the fish goes there (app/src/listen/targets.ts).
  useEffect(() => { const on = (e: Event) => setDepth((e as CustomEvent<Depth>).detail, true); addEventListener('depth', on); return () => removeEventListener('depth', on) }, [])
  const unit = () => innerHeight / 1000
  return (
    <section className="w-shot w-rules" id="s-rules" aria-label="Never. Prove. Share.">
      <div className="w-depths" role="radiogroup" aria-label="How deep one fact lives" onFocus={() => { state.touched = true }}>
        {([2, 1, 0] as Depth[]).map((d) => (
          <button key={d} type="button" role="radio" aria-checked={depth === d} tabIndex={depth === d ? 0 : -1} className={`w-depth w-depth-${d}`} onClick={() => setDepth(d)}
            onKeyDown={(e) => { const go = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0; if (!go) return; e.preventDefault(); const n = clamp(depth + go, 0, 2) as Depth; setDepth(n); e.currentTarget.parentElement?.querySelector<HTMLElement>(`.w-depth-${n}`)?.focus() }}>
            <b className="d2">{names[d]}</b><span>{says[d]}</span>
          </button>
        ))}
      </div>
      <div className="w-grab" aria-hidden="true"
        onPointerDown={(e) => { if (grip.current) return; e.currentTarget.setPointerCapture(e.pointerId); grip.current = { y: e.clientY, at: state.y, id: e.pointerId }; state.touched = true; state.drag = state.y }}
        onPointerMove={(e) => { const g = grip.current; if (!g || g.id !== e.pointerId) return; const y = g.at - (e.clientY - g.y) / unit(); state.drag = y > 210 ? 210 + (y - 210) * 0.25 : y < -460 ? -460 + (y + 460) * 0.25 : y }}
        onPointerUp={() => { const y = state.drag ?? state.y; grip.current = null; state.drag = null; const lean = state.vy > 320 ? 1 : state.vy < -320 ? -1 : 0, near = y > 30 ? 2 : y > -210 ? 1 : 0; const next = clamp(near + (near === state.depth ? lean : 0), 0, 2) as Depth; state.depth = next; state.since = 0; state.tell(next) }}
        onPointerCancel={() => { grip.current = null; state.drag = null }} />
      <p className="w-nudge">Move the fish.</p>
      <Say isTall={tall} className="w-sr" as="h2" wide={['Never.', 'Prove.', 'Share.']} />
    </section>
  )
}
