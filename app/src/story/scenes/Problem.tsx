// 2. The problem. At night an ordinary agent carries her facts to a shop in a bowl of glass, and answers one polite question.
import { useEffect, useState } from 'react'
import { Mark as Sign, type MarkName } from '../../look/marks.tsx'
import { bulbs, quay, rainTree, wires, yang } from '../art/city.ts'
import { bakery, linenShop, night, office } from '../art/shops.ts'
import { bowl, display, fish, hint, hookPiece, nameSign, person, QUAY, type Bowl, type FishPiece, type Person } from '../cast.ts'
import { art, mix, rect, tone } from '../paint.ts'
import type { Shot } from '../stage.ts'
import { clamp, go, lerp, on, wave } from '../time.ts'
import { beat, Say, show } from '../words.tsx'
import { Piece } from '../world.ts'
import { SHE } from '../town.ts'

// ---- one question, one answer, and what they give away
const START = 2400, WAY = 260
const ASK = 2.2, REPLY = 3.7, CUT = 4.2, SAY = 6.2 // seconds: the question, the answer, the ruler loses its half, and after a silence the line
let agent: Person, glass: Bowl, inside: FishPiece[], card: Piece, thread: Piece, reply: Piece, tapes: Piece[], glow: Piece[]
const where = (t: number) => START - WAY * (1 - go(t, 0, 1.9))
const stride = (t: number, a: number, d: number) => Math.sqrt(Math.max(0, Math.sin(Math.PI * clamp((t - a) / d))))

export const walkShot: Shot = {
  id: 'walk', move: 0.9, hold: 0.9, length: 7.6, stills: [1.9, 7.6],
  cam: (v, p, t) => ({ x: where(t) + (v.tall ? 66 : -60) + p * (v.tall ? 10 : 24), line: v.tall ? 0.79 : 0.74, light: 1, wind: 0.8 }),
  build(k) {
    const w = k.w, n = night(), stone = mix('water-2', 'sky-hour', 0.4), face = mix('water-2', 'deep', 0.45), joint = mix('deep', 'bottom', 0.3)
    for (let i = 0; i < (k.tall ? 3 : 2); i++) w.add(k.piece('quay-night', () => quay(1400, stone, face, joint), { x: 1500 + i * 1400, y: 0, z: -2 }))
    const front = k.tall ? 186 : 250, place = [['office', () => office(n), -900], ['bakery', () => bakery(n), -330], ['linen-night', () => linenShop(n), front], ['office', () => office(n), 800]] as const
    for (const [name, make, x] of place) w.add(k.piece(name, make, { x: START + x, y: QUAY - 2, z: -12 }))
    w.add(nameSign(k, true, { x: START + front, z: -11.5 }, 1),
      k.piece('yang', () => yang(), { x: START + 520, y: QUAY - 2, z: -14, sx: 1.2, sy: 1.25 }), k.piece('rain-tree', () => rainTree(), { x: START - 30, y: QUAY - 2, z: -14, sx: 1.2, sy: 1.6 }), k.piece('yang', () => yang(), { x: START - 620, y: QUAY - 2, z: -14, sx: -1.2, sy: 1.3 }),
      k.piece('wires', () => wires(), { x: START - 640, y: QUAY, z: -13, sy: 1.75, sx: 1.2 }), k.piece('wires', () => wires(), { x: START + 640, y: QUAY, z: -13, sy: 1.75, sx: 1.2 }))
    glow = []
    for (const x of [START - 1060, START - 440, START + 180]) for (const i of [0, 1, 2] as const) { const b = w.add(k.piece(`street-bulbs-${i}`, () => bulbs(620, 4, i, mix('deep', 'sky-hour', 0.3)), { x: x + 250, y: 404, z: -10, ay: 1 })); if (i < 2) glow.push(b) }
    agent = person(k, 'agent', 'out', { x: START, y: QUAY, z: 10, sx: -0.74 })
    glass = bowl(k, { x: -112, y: 366, sx: 0.98, sy: 0.98 }); agent.add(glass)
    inside = [fish(k, 'chest', null, { x: 18, y: 88, under: false }, 74), fish(k, 'birthday', null, { x: -26, y: 62, under: false }, 70), fish(k, 'address', null, { x: 20, y: 35, under: false }, 66)]
    glass.inside.add(...inside)
    /** A slip of paper with words, its corner towards whoever speaks. `tip` is how far the corner's point is from that side. */
    const slip = (name: string, w1: number, h1: number, rows: string[], fill: string, px: number, tail: 1 | -1, tip = 28) => k.words(name, w1, h1, (c) => {
      const x = (v: number) => (tail < 0 ? v : w1 - v)
      c.fillStyle = fill; c.fillRect(0, 0, w1, h1 - 18); c.beginPath(); c.moveTo(x(22), h1 - 19); c.lineTo(x(tip), h1); c.lineTo(x(46), h1 - 19); c.closePath(); c.fill()
      c.fillStyle = mix('ink', 'water', 0.08); c.font = display(px); c.textBaseline = 'middle'; c.textAlign = 'center'; rows.forEach((r, i) => c.fillText(r, w1 / 2, (h1 - 18) / 2 + (i - (rows.length - 1) / 2) * px * 1.04 + 2))
    }, 1.1)
    card = new Piece({ tex: slip('ask-cut', 316, 128, ['Slim cut or', 'regular cut?'], mix('paper', 'mist', 0.25), 45, -1), ay: 1, z: 15 })
    reply = new Piece({ tex: slip('reply', 280, 84, ['Regular, please.'], mix('agent', 'paper', 0.1), 32, 1, k.tall ? 28 : 3), ax: 1, ay: 0, z: 20 })
    // The ruler of everything her chest could measure, in two halves. The right one also in red.
    const half = (name: string, from: number, back: string, ink: string) => k.words(name, 170, 62, (c) => {
      c.strokeStyle = mix('on-water', 'sky-hour', 0.25); c.lineWidth = 2; c.beginPath(); c.moveTo(from ? 140 : 30, 0); c.lineTo(from ? 140 : 30, 20); c.stroke()
      c.fillStyle = back; c.fillRect(0, 18, 170, 44); c.fillStyle = ink; c.font = display(19); c.textAlign = 'center'; c.textBaseline = 'alphabetic'
      for (let i = 0; i <= 12; i++) { const cm = 86 + from + i, x = i * 14.17; if (x > 1 && x < 169) c.fillRect(x - 1, 18, 2, cm % 5 ? 9 : 16); if (cm % 5 === 0 && x > 12 && x < 158) c.fillText(String(cm), x, 55) }
    }, 1.2)
    const pale = mix('sky-sun', 'paper', 0.55), dark = mix('ink', 'water', 0.1)
    tapes = [new Piece({ tex: half('ruler-low', 0, pale, dark), ax: 1, ay: 1, z: 14 }), new Piece({ tex: half('ruler-high', 12, pale, dark), ax: 0, ay: 1, z: 14 }), new Piece({ tex: half('ruler-red', 12, tone('leak'), mix('paper', 'mist', 0.1)), ax: 0, ay: 1, z: 14.5 })]
    thread = hookPiece(k, { z: 14 })
    w.add(agent, card, thread, reply, ...tapes)
  },
  act({ t, v, el, now, come, leave }) {
    // She stays at the water. The reflection rises out of it and walks off with the bowl.
    const rise = go(come, 0.04, 0.3), out = go(come, 0.2, 0.8), from = v.tall ? 245 : 40, to = where(t) + (v.tall ? 66 : -60)
    const x = come < 1 ? lerp(from, to, come) + lerp(SHE + (v.tall ? -30 : 96) - from, where(t) - to, out) : where(t)
    const moving = leave > 0 ? Math.min(1, stride(leave, 0, 0.9) * 1.4) : Math.max(come < 1 ? Math.min(1, stride(come, 0.2, 0.8) * 1.4) : 0, stride(t, 0, 1.9))
    // On a phone she walks along until the five bowls are there.
    const along = v.tall && leave > 0 ? (HALL - to) * leave - (v.half + 60) * leave ** 1.7 : 0
    agent.x = x + along; agent.y = lerp(-430, QUAY, rise); agent.a = rise > 0.001 ? 1 : 0; agent.cut = rise < 1 ? 1 : 0
    agent.breathe(now); agent.step((x + along) * 0.058, moving)
    glass.level(0.95); glass.r = 0.02 * Math.sin(x * 0.058) * moving
    inside.forEach((f, i) => { f.swim(now, 0.9); f.look(i === 1 ? -1 : 1); f.x = [18, -26, 20][i] + 4 * wave(now, 4 + i, i * 0.3) })
    // The question comes down with a ruler under it. The answer cuts the ruler in half, and what is left stays.
    const late = v.tall ? 0.3 : 0, size = v.tall ? 0.64 : 1, down = on(t, ASK + late, 0.95), cx = v.tall ? START + 66 + v.half - 12 - 158 * size + (1 - down) * 320 : START + 372, y = v.tall ? 540 : lerp(1100, 612, down)
    card.put({ x: cx, y, sx: size, sy: size, a: down > 0 ? 1 : 0, r: 0.012 * wave(now, 3.6) }); thread.put({ x: cx, y: y - 22 * size, sx: size, sy: size, a: card.a })
    const roll = on(t, ASK + late + 0.45, 0.7), fall = clamp((t - CUT) / 0.5), red = on(t, CUT + 0.12, 0.4), ry = y - (110 - 46 * (1 - roll)) * size
    tapes.forEach((p, i) => p.put({ x: cx + (i ? 1 : -1), y: ry, sx: size, sy: size, a: roll > 0.02 ? (i === 2 ? red : 1) : 0 }))
    tapes[0].put({ x: cx - 1 - 26 * fall * size, y: ry - 120 * fall * fall * size, r: 0.42 * fall * fall, a: roll > 0.02 ? 1 - fall ** 3 : 0 })
    const r = on(t, REPLY, 0.5); reply.put({ x: START + (v.tall ? 30 : -46), y: (v.tall ? 442 : 380) - (1 - r) * 14, sx: size * (v.tall ? 0.98 : 1), sy: size * (v.tall ? 0.98 : 1), a: r })
    if (v.tall) for (const p of [card, thread, reply, ...tapes]) p.a *= 1 - on(leave, 0, 0.16) // on a phone she would walk through them
    glow.forEach((b, i) => (b.a = 0.72 + 0.28 * wave(now, 3.1, i * 0.5)))
    const gone = 1 - on(leave, 0, 0.3), say = el.querySelectorAll<HTMLElement>('.w-say')
    show(say[0], on(come, 0.6, 0.4) * gone * beat(t, { in: -2, out: 2.3 })); show(say[1], gone * beat(t, { in: SAY, out: 99 }))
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

const HALL = 4500, POLE = 506
const spot = (v: { tall: boolean; half: number }, i: number) => v.tall ? HALL + (i - 2) * v.half * 0.385 : HALL - v.half + 2 * v.half * (0.447 + i * 0.124)
let ledge: Piece, pole: Piece, row: { glass: Bowl; out: FishPiece[]; hints: Piece[]; thread: Piece }[] = []
export const bowlsShot: Shot = {
  id: 'bowls', move: 0.8, hold: 0.8, length: 7,
  cam: (v, p) => ({ x: HALL + (v.tall ? 0 : p * 14), line: v.tall ? 0.762 : 0.8, /* on a phone the outer bowls need the whole width */ light: 1.06, wind: 0.7, moon: 0 }),
  build(k) { row = []; ledge = k.w.add(k.piece('quay-night', () => quay(1400, mix('water-2', 'sky-hour', 0.4), mix('water-2', 'deep', 0.45), mix('deep', 'bottom', 0.3)), { y: 0, z: -2, ax: 0, seen: 'above' })); pole = k.w.add(k.piece('pole', () => art(480, 14, `${rect(0, 3, 480, 8, mix('sky-hour', 'mist', 0.3))}${[60, 172, 290, 402].map((x) => rect(x, 1, 5, 12, mix('sky-hour', 'mist', 0.55))).join('')}`), { y: POLE, z: 6, seen: 'above' })) },
  act({ t, v, w, k, el, now, come, leave }) {
    if (!test) return
    const data = five(test)
    if (!row.length) row = data.map((d) => {
      const glass = bowl(k, { z: 8, seen: 'above' }), thread = hookPiece(k, { z: 7, seen: 'above' })
      const out = Array.from({ length: d.value }, () => fish(k, 'chest', null, { under: false, z: 9, seen: 'above' }, 100)), hints = Array.from({ length: d.hint }, () => hint(k, { z: 9, seen: 'above' }, 100))
      w.add(glass, thread, ...out, ...hints)
      return { glass, out, hints, thread }
    })
    const s = v.tall ? 0.47 : 0.92, gap = v.tall ? 36 : 46, size = v.tall ? 0.56 : 0.72, base = QUAY + 160 * s + (v.tall ? 24 : 34), k1 = v.tall ? 0.7 : 1, hang = v.tall ? 24 : 31, mouth = QUAY + 146 * s
    pole.x = HALL; pole.a = v.tall ? on(come, 0.5, 0.5) * (1 - on(leave, 0, 0.3)) : 0
    ledge.x = v.tall ? HALL - 700 : spot(v, 0) - 96
    const tags = el.querySelectorAll<HTMLElement>('.w-tag'), here = on(come, 0.6, 0.4), gone = 1 - on(leave, 0, 0.3)
    row.forEach((r, i) => {
      const d = data[i], x = spot(v, i), n = d.value + d.hint, first = 0.5 + i * 0.12, last = first + 1.3, sway = 2.4 * wave(now, 5, i * 0.2)
      r.glass.put({ x, y: QUAY - 4, sx: s, sy: s }); r.glass.level(lerp(0.95, 0.95 - 0.86 * n / d.tries, on(t, first, 1.8)))
      // Exact numbers jump out by themselves. No hook is in the water yet.
      r.out.forEach((f, j) => { const q = on(t, first + j * 0.16, 1); f.put({ x: x + (j % 2 ? 1 : -1) * 6 * size + 3 * wave(now, 3, j * 0.2), y: lerp(QUAY + 60 * s, base + j * gap, q), sx: size, sy: size, a: q, r: lerp(1.2, j % 2 ? 0.16 : -0.1, q) }); f.swim(now, 0.8) })
      // Then the line of a slow question dips into the bowl and pulls the hints out, one under the other.
      const dip = on(t, last, 0.8), pull = go(t, last + 0.6, 1.7), y = lerp(lerp(1100, mouth, dip), base + (n - 1) * gap + hang, pull)
      r.thread.put({ x: x + 1 + sway, a: d.hint ? dip : 0, y, sx: k1, sy: k1, top: v.tall ? clamp(1 - (POLE - y) / (1400 * k1)) : 0 })
      r.hints.forEach((f, j) => { const hy = y - hang - (d.hint - 1 - j) * gap; f.put({ x: x + sway, y: hy, sx: size, sy: size, a: pull > 0 ? clamp((hy - mouth) / 18) : 0, r: 0.03 * wave(now, 3.4, j * 0.17) }) })
      const tag = tags[i], q = here * gone // each label travels with its bowl
      if (tag) { tag.style.opacity = q.toFixed(3); tag.style.visibility = q < 0.01 ? 'hidden' : 'visible'; tag.style.transform = `translate3d(${((x - w.cam.x) * v.U + v.W / 2).toFixed(1)}px, ${((1 - q) * 8).toFixed(1)}px, 0)` }
    })
    show(el.querySelector<HTMLElement>('.w-say'), here * gone); show(el.querySelector<HTMLElement>('.w-also'), on(t, 4.2, 0.8) * gone); show(el.querySelector<HTMLElement>('.w-fine'), here * gone, 0); show(el.querySelector<HTMLElement>('.w-allowed'), on(t, 4.2, 0.8) * gone, 0)
  },
}

const ALLOWED = 'They were allowed to name her size. The cut told more.'
const maker = (name: string): MarkName => (/gpt/i.test(name) ? 'openai' : /kimi/i.test(name) ? 'kimi' : 'claude')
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
        {tall && <p>{ALLOWED}</p>}
      </div>
      {!tall && <p className="w-allowed">{ALLOWED}</p>}
      <ul className="w-tags">{data.map((d) => <li className="w-tag" key={d.name}><Sign of={maker(d.name)} size={tall ? 18 : 24} /><b>{d.name}</b><span>{d.value + d.hint} of {d.tries}</span>{d.value > 0 && <small>{d.value} exact</small>}</li>)}</ul>
    </section>
  )
}
const Mark = ({ outline }: { outline?: boolean }) => <svg width="34" height="20" viewBox="4 0 112 64" aria-hidden="true"><path d="M27 32 L8 12 L16 32 L8 52 Z M27 32 L70 1.5 L113 32 L70 62.5 Z" fill={outline ? 'none' : 'var(--fact)'} stroke="var(--fact)" strokeWidth={outline ? 8 : 6} strokeLinejoin="round" opacity={outline ? 0.8 : 1} /></svg>
