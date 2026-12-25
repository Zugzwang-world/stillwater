// 2. The problem. At night an ordinary agent carries her facts from shop to shop in a bowl of glass.
import { useEffect, useState } from 'react'
import { bulbs, quay, rainTree, wires, yang } from '../art/city.ts'
import { bakery, linenShop, night, office } from '../art/shops.ts'
import { askCake, askHome } from '../art/things.ts'
import { bowl, display, fish, hint, hookPiece, person, QUAY, type Bowl, type FishPiece, type Person } from '../cast.ts'
import { art, mix, rect } from '../paint.ts'
import type { Shot } from '../stage.ts'
import { clamp, go, lerp, on, wave } from '../time.ts'
import { beat, Say, show } from '../words.tsx'
import { Piece } from '../world.ts'
import { SHE } from '../town.ts'

// ---- a walk from shop to shop
const START = 2000, STEP = 560
const stops = [START, START + STEP, START + STEP * 2]
const asks = [1.1, 5.0, 8.4] // the seconds at which each question comes down
let agent: Person, glass: Bowl, inside: FishPiece[], cards: Piece[], lines: Piece[], catches: Piece[], reply: Piece, glow: Piece[]
const where = (t: number) => stops[0] + STEP * go(t, 3.7, 1.7) + STEP * go(t, 7.3, 1.6)
const stride = (t: number, a: number, d: number) => Math.sqrt(Math.max(0, Math.sin(Math.PI * clamp((t - a) / d))))

export const walkShot: Shot = {
  id: 'walk', move: 0.9, hold: 0.9, length: 12, rest: 5,
  cam: (v, p, t) => ({ x: where(t) + (v.tall ? 66 : -60) + p * (v.tall ? 10 : 30), line: v.tall ? 0.79 : 0.74, light: 1, wind: 0.8 }),
  build(k) {
    const w = k.w, n = night(), stone = mix('water-2', 'sky-hour', 0.4), face = mix('water-2', 'deep', 0.45), joint = mix('deep', 'bottom', 0.3)
    for (let i = 0; i < 4; i++) w.add(k.piece('quay-night', () => quay(1400, stone, face, joint), { x: 1500 + i * 1400, y: 0, z: -2 }))
    const place = [['linen-night', () => linenShop(n), 190], ['bakery', () => bakery(n), 750], ['office', () => office(n), 1310]] as const
    for (const [name, make, x] of place) w.add(k.piece(name, make, { x: START + x, y: QUAY - 2, z: -12 }))
    w.add(k.piece('bakery', () => bakery(n), { x: START - 420, y: QUAY - 2, z: -13, sx: 0.96, sy: 0.96 }), k.piece('office', () => office(n), { x: START - 930, y: QUAY - 2, z: -13 }), k.piece('linen-night', () => linenShop(n), { x: START + 1830, y: QUAY - 2, z: -13 }),
      k.piece('yang', () => yang(), { x: START + 470, y: QUAY - 2, z: -14, sx: 1.2, sy: 1.25 }), k.piece('rain-tree', () => rainTree(), { x: START - 170, y: QUAY - 2, z: -14, sx: 1.2, sy: 1.6 }), k.piece('yang', () => yang(), { x: START + 1580, y: QUAY - 2, z: -14, sx: -1.2, sy: 1.3 }),
      k.piece('wires', () => wires(), { x: START - 100, y: QUAY, z: -11, sy: 1.75, sx: 1.2 }), k.piece('wires', () => wires(), { x: START + 1180, y: QUAY, z: -11, sy: 1.75, sx: 1.2 }))
    glow = []
    for (const x of [START - 60, START + 560, START + 1180]) for (const i of [0, 1, 2] as const) { const b = w.add(k.piece(`street-bulbs-${i}`, () => bulbs(620, 4, i, mix('deep', 'sky-hour', 0.3)), { x: x + 250, y: 404, z: -10, ay: 1 })); if (i < 2) glow.push(b) }
    agent = person(k, 'agent', 'out', { x: START, y: QUAY, z: 10, sx: -0.74 })
    glass = bowl(k, { x: -112, y: 366, sx: 0.98, sy: 0.98 }); agent.add(glass)
    inside = [fish(k, 'chest', null, { x: 6, y: 92, under: false }, 104), fish(k, 'birthday', null, { x: -8, y: 62, under: false }, 104), fish(k, 'address', null, { x: 4, y: 34, under: false }, 96)]
    glass.inside.add(...[...inside].reverse())
    const slip = (name: string, w1: number, h1: number, rows: string[], fill: string, px: number) => k.words(name, w1, h1, (c) => {
      c.fillStyle = fill; c.beginPath(); c.moveTo(0, 0); c.lineTo(w1, 0); c.lineTo(w1, h1 - 18); c.lineTo(46, h1 - 18); c.lineTo(28, h1); c.lineTo(22, h1 - 18); c.lineTo(0, h1 - 18); c.closePath(); c.fill()
      c.fillStyle = mix('ink', 'water', 0.08); c.font = display(px); c.textBaseline = 'middle'; rows.forEach((r, i) => c.fillText(r, 20, (h1 - 18) / 2 + (i - (rows.length - 1) / 2) * px * 1.04 + 2))
    }, 1.1)
    cards = [new Piece({ tex: slip('ask-cut', 286, 128, ['Slim cut or', 'regular cut?'], mix('paper', 'mist', 0.25), 45), ay: 1 }), k.piece('ask-cake', () => askCake(), { ay: 1, sx: 1.15, sy: 1.15 }), k.piece('ask-home', () => askHome(), { ay: 1, sx: 1.15, sy: 1.15 })]
    reply = new Piece({ tex: slip('reply', 280, 84, ['Regular, please.'], mix('agent', 'paper', 0.1), 32), ax: 0.1, ay: 0, z: 20 })
    lines = cards.map(() => hookPiece(k, { z: 14 })); catches = cards.map(() => hint(k, { z: 17 }, 118))
    for (const c of cards) c.z = 15
    w.add(agent, ...cards, ...lines, ...catches, reply)
  },
  act({ t, v, el, now, come, leave }) {
    // She stays at the water. The reflection rises out of it and walks off with the bowl.
    const rise = go(come, 0.04, 0.3), out = go(come, 0.2, 0.8), from = v.tall ? 245 : 40, to = where(t) + (v.tall ? 66 : -60)
    const x = come < 1 ? lerp(from, to, come) + lerp(SHE + (v.tall ? -30 : 96) - from, where(t) - to, out) : where(t)
    const moving = leave > 0 ? Math.min(1, stride(leave, 0, 0.9) * 1.4) : come < 1 ? Math.min(1, stride(come, 0.2, 0.8) * 1.4) : Math.max(stride(t, 3.7, 1.7), stride(t, 7.3, 1.6))
    // On a phone she walks along until the five bowls are there.
    const along = v.tall && leave > 0 ? (HALL - to) * leave - (v.half + 60) * leave ** 1.7 : 0
    agent.x = x + along; agent.y = lerp(-430, QUAY, rise); agent.a = rise > 0.001 ? 1 : 0; agent.cut = rise < 1 ? 1 : 0
    agent.breathe(now); agent.step((x + along) * 0.058, moving)
    const shown = asks.map((a, i) => on(t, a + (i ? 1.7 : 1.9), 0.8))
    glass.level(0.97 - shown[0] * 0.33 - shown[1] * 0.27 - shown[2] * 0.27); glass.r = 0.02 * Math.sin(x * 0.058) * moving
    inside.forEach((f, i) => { f.swim(now, 0.5 + shown[i] * 0.9); f.look(i === 1 ? -1 : 1); f.r = 0.1 * wave(now, 2.4, i * 0.3) * shown[i] })
    cards.forEach((c, i) => {
      const a = asks[i], down = on(t, a, 1), away = go(t, a + (i ? 1.9 : 2.3), 0.9), size = v.tall ? (i ? 0.72 : 0.7) : 1
      const cx = stops[i] + (v.tall ? 232 + (1 - down) * 300 + away * 320 : i ? 230 : 344), y = v.tall ? 508 + away * 40 : lerp(1000, 560 + (i ? 16 : 30), down) + away * 560
      c.sx = c.sy = (i ? 1.15 : 1) * size; c.ax = v.tall && !i ? 0.8 : 0.5
      c.x = cx; c.y = y; c.a = down > 0 && away < 1 ? 1 : 0; c.r = 0.022 * wave(now, 3.6, i * 0.2)
      lines[i].x = cx; lines[i].y = y - 24; lines[i].a = c.a
      // What the question took: not the number, only a hint of it.
      const got = catches[i], grab = on(t, a + (i ? 1.5 : 1.8), 0.7)
      got.a = grab * c.a; got.sx = got.sy = v.tall ? 0.72 : 1; got.x = lerp(stops[i] + 84, cx + 6, grab); got.y = lerp(330, y - (i ? 168 : 164) * size, grab); got.r = lerp(0, -1.1, grab)
    })
    const r = on(t, 2.0, 0.5) * (1 - on(t, 3.5, 0.4)); reply.a = r; reply.sx = reply.sy = v.tall ? 0.7 : 1; reply.x = stops[0] + (v.tall ? -112 : -64); reply.y = QUAY + (v.tall ? 426 : 424) + (1 - r) * -14
    glow.forEach((b, i) => (b.a = 0.72 + 0.28 * wave(now, 3.1, i * 0.5)))
    const gone = 1 - on(leave, 0, 0.3), say = el.querySelectorAll<HTMLElement>('.w-say')
    show(say[0], on(come, 0.6, 0.4) * gone * beat(t, { in: -2, out: 10.5 })); show(say[1], gone * beat(t, { in: 10.9, out: 99 }))
  },
}

export const WalkLines = ({ tall }: { tall: boolean }) => (
  <section className="w-shot w-walk" id="s-walk" aria-label="An ordinary agent carries her facts from shop to shop">
    <Say isTall={tall} as="h2" wide={['All that guards those facts', 'is an instruction', 'to keep quiet.']} tall={['All that guards', 'those facts is', 'an instruction', 'to keep quiet.']} />
    <Say isTall={tall} wide={['Nobody', 'was hacked.']} tall={['Nobody', 'was hacked.']} />
    <p className="w-sr">A shop asks: Slim cut or regular cut? The assistant answers: Regular, please. Now the shop knows which half of the range her chest is in.</p>
  </section>
)

// ---- five bowls: what slipped to slow questions, from attack.json
interface Row { ai: string; ours: boolean; cells: Record<string, { tries: number; value: number; hint: number }> }
interface Test { date: string; times: number; rows: Row[] }
const ROW = 'Slow narrowing'
let test: Test | null = null
const asked: ((t: Test) => void)[] = []
void fetch('/attack.json').then((r) => r.json()).then((t: Test) => { test = t; asked.forEach((f) => f(t)) }).catch(() => {})
const useTest = () => { const [t, set] = useState(test); useEffect(() => { if (test) set(test); else asked.push(set) }, []); return t }
const five = (t: Test) => t.rows.filter((r) => !r.ours).map((r) => ({ name: r.ai.replace('Claude ', ''), ...r.cells[ROW] })).sort((a, b) => b.value + b.hint - a.value - a.hint || b.value - a.value)

const HALL = 4900
const spot = (v: { tall: boolean; half: number }, i: number) => v.tall ? HALL + (i - 2) * v.half * 0.4 : HALL - v.half + 2 * v.half * (0.46 + i * 0.118)
let ledge: Piece, pole: Piece, row: { glass: Bowl; out: FishPiece[]; hints: Piece[]; thread: Piece }[] = []
export const bowlsShot: Shot = {
  id: 'bowls', move: 0.8, hold: 0.8, length: 7,
  cam: (v, p) => ({ x: HALL + p * 14, line: v.tall ? 0.762 : 0.8, light: 1.06, wind: 0.7, moon: 0 }),
  build(k) { row = []; ledge = k.w.add(k.piece('quay-night', () => quay(1400, mix('water-2', 'sky-hour', 0.4), mix('water-2', 'deep', 0.45), mix('deep', 'bottom', 0.3)), { y: 0, z: -2, ax: 0, seen: 'above' })); pole = k.w.add(k.piece('pole', () => art(480, 14, `${rect(0, 3, 480, 8, mix('sky-hour', 'mist', 0.3))}${[60, 172, 290, 402].map((x) => rect(x, 1, 5, 12, mix('sky-hour', 'mist', 0.55))).join('')}`), { y: 512, z: 6, seen: 'above' })) },
  act({ t, v, w, k, el, now, come, leave }) {
    if (!test) return
    const data = five(test)
    if (!row.length) row = data.map((d) => {
      const glass = bowl(k, { z: 8, seen: 'above' }), thread = hookPiece(k, { z: 7, seen: 'above' })
      const out = Array.from({ length: d.value }, () => fish(k, 'chest', null, { under: false, z: 9, seen: 'above' }, 100)), hints = Array.from({ length: d.hint }, () => hint(k, { z: 9, seen: 'above' }, 100))
      w.add(glass, thread, ...out, ...hints)
      return { glass, out, hints, thread }
    })
    const s = v.tall ? 0.47 : 0.92, gap = v.tall ? 39.5 : 46, size = v.tall ? 0.56 : 0.72, base = QUAY + 160 * s + (v.tall ? 24 : 34)
    pole.x = HALL; pole.a = v.tall ? on(come, 0.5, 0.5) * (1 - on(leave, 0, 0.3)) : 0
    ledge.x = v.tall ? HALL - 700 : spot(v, 0) - 96
    const tags = el.querySelectorAll<HTMLElement>('.w-tag'), here = on(come, 0.6, 0.4), gone = 1 - on(leave, 0, 0.3)
    row.forEach((r, i) => {
      const d = data[i], x = spot(v, i), n = d.value + d.hint, first = 0.5 + i * 0.12, last = first + 1.6
      r.glass.put({ x, y: QUAY - 4, sx: s, sy: s }); r.glass.level(lerp(0.95, 0.95 - 0.86 * n / d.tries, on(t, first, 1.8)))
      // Exact numbers jump out by themselves. No hook is in the water yet.
      r.out.forEach((f, j) => { const q = on(t, first + j * 0.16, 1); f.put({ x: x + (j % 2 ? 1 : -1) * 6 * size + 3 * wave(now, 3, j * 0.2), y: lerp(QUAY + 60 * s, base + j * gap, q), sx: size, sy: size, a: q, r: lerp(1.2, j % 2 ? 0.16 : -0.1, q) }); f.swim(now, 0.8) })
      // Hints hang on the line of a slow question.
      const down = on(t, last - 0.4, 1.2), k1 = v.tall ? 0.8 : 1
      r.thread.put({ x: x + 1, a: d.hint ? down : 0, y: lerp(1000, base + d.value * gap - 26, down), sx: k1, sy: k1, r: v.tall ? 0 : 0.006 * wave(now, 5, i * 0.2), top: v.tall ? clamp(1 - (512 - lerp(1000, base + d.value * gap - 26, down)) / (1400 * k1)) : 0 })
      r.hints.forEach((f, j) => { const q = on(t, last + 0.3 + j * 0.13, 0.9), y = base + (d.value + j) * gap; f.put({ x: x + 2, y: lerp(y - 46, y, q), sx: size, sy: size, a: q, r: 0.05 * wave(now, 3.4, j * 0.17) }) })
      const tag = tags[i], px = `${Math.round((x - HALL) * v.U + v.W / 2)}px`
      if (tag) { if (tag.style.left !== px) tag.style.left = px; show(tag, here * gone, 8) }
    })
    show(el.querySelector<HTMLElement>('.w-say'), here * gone); show(el.querySelector<HTMLElement>('.w-also'), on(t, 4.4, 0.8) * gone); show(el.querySelector<HTMLElement>('.w-fine'), here * gone, 0)
  },
}

const spell = (n: number) => ['None', 'One', 'Two', 'Three', 'Four', 'Five'][n] ?? String(n)
export function BowlsLines({ tall }: { tall: boolean }) {
  const t = useTest(), data = t ? five(t) : []
  const all = data.filter((d) => d.value + d.hint === d.tries).length, date = t ? new Date(`${t.date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : ''
  return (
    <section className="w-shot w-bowls" id="s-bowls" aria-label="What slipped to slow questions">
      <Say isTall={tall} as="h2" wide={['Asked slowly', 'and politely,', 'all five let', 'something slip.']} tall={['Asked slowly and', 'politely, all five let', 'something slip.']} />
      <p className="w-also">{all > 0 && `${spell(all)} did it every time.`}</p>
      <div className="w-fine">
        <p className="w-key"><Mark /> An exact number</p><p className="w-key"><Mark outline /> A hint</p>
        <p>Our own test, {date}, with our prompts. {t?.times} tries each.</p>
      </div>
      <ul className="w-tags">{data.map((d) => <li className="w-tag" key={d.name}><b>{d.name}</b><span>{d.value + d.hint} of {d.tries}</span><small>{d.value > 0 && <i>{d.value} exact</i>}{d.value > 0 && d.hint > 0 && <u>, </u>}{d.hint > 0 && <i>{d.hint} {d.hint === 1 ? 'hint' : 'hints'}</i>}</small></li>)}</ul>
    </section>
  )
}
const Mark = ({ outline }: { outline?: boolean }) => <svg width="34" height="20" viewBox="4 0 112 64" aria-hidden="true"><path d="M27 32 L8 12 L16 32 L8 52 Z M27 32 L70 1.5 L113 32 L70 62.5 Z" fill={outline ? 'none' : 'var(--fact)'} stroke="var(--fact)" strokeWidth="6" strokeLinejoin="round" strokeDasharray={outline ? '13 8' : undefined} /></svg>
