// The story without a graphics card: the same drawings and the same words, as finished pictures one under the other.
import type { ReactNode } from 'react'
import { bulbs, chedi, palm, quay, rainTree, viharn } from './art/city.ts'
import { fishArt } from './art/fish.tsx'
import { armDown, armPhone, armsOut, dress, foot, scarf, skirt, upper } from './art/people.ts'
import { cafe, club, day, linenShop, night, rental } from './art/shops.ts'
import { beam, bowlBack, bowlFront, bowlWater, chartBoard, coin, jurors, lantern, pan, parcel, post, raft, shirt, vote } from './art/things.ts'
import { mix, path, rect, tone, type Art } from './paint.ts'
import { vendor } from '../vendor/vendor.ts'

interface At { x?: number; y?: number; ax?: number; ay?: number; s?: number; flip?: boolean; turn?: number }
/** Puts a drawing down as the world does: `y` counts up from the waterline, `ax` and `ay` are the point it stands on. */
const put = (a: Art, { x = 0, y = 0, ax = 0.5, ay = 0, s = 1, flip = false, turn = 0 }: At = {}) => {
  const [bx, by, bw, bh] = a.box.split(' ').map(Number)
  return `<g transform="translate(${x} ${-y}) rotate(${turn}) scale(${flip ? -s : s} ${s}) translate(${-ax * a.w} ${-(1 - ay) * a.h}) scale(${a.w / bw} ${a.h / bh}) translate(${-bx} ${-by})">${a.svg}</g>`
}
const group = (inner: string, x = 0, y = 0, s = 1, flip = false) => `<g transform="translate(${x} ${-y}) scale(${flip ? -s : s} ${s})">${inner}</g>`
const person = (who: keyof typeof dress, arms: 'phone' | 'empty' | 'out') => {
  const d = dress[who]()
  const arm = arms === 'out' ? put(armsOut(d), { x: 8, y: 430, ax: 128 / 150, ay: 1 - 16 / 110 }) : arms === 'phone' ? put(armPhone(d), { x: 8, y: 432, ax: 78 / 110, ay: 1 - 16 / 130 }) : put(armDown(d, true), { x: 8, y: 432, ax: 38 / 70, ay: 1 - 14 / 230 })
  return put(foot(d, true), { x: -16, ax: 0 }) + put(foot(d), { x: -58, ax: 0 }) + put(skirt(d), { y: 332, ax: 0.52, ay: 1 }) + put(scarf(d), { x: 16, y: 444, ax: 0.18, ay: 1 }) + put(upper(d), { y: 312, ax: 0.52, ay: 10 / 280 }) + arm
}
/** A whole figure as one drawing, for pictures outside the story. She stands on its foot. */
export const figure = (who: keyof typeof dress, arms: 'phone' | 'empty' | 'out'): Art => ({ svg: person(who, arms), w: 260, h: 570, box: '-130 -566 260 570' })
/** Words in the picture. Here they can be real text. */
const type = (words: string, x: number, y: number, px: number, fill: string) => `<text x="${x}" y="${-y}" fill="${fill}" text-anchor="middle" dominant-baseline="central" style="font:700 ${px}px var(--display)">${words.replace(/[&<]/g, (c) => (c === '&' ? '&amp;' : '&lt;'))}</text>`
const sign = (x: number, y: number, s: number, dark = false) => { const w = (34 + vendor.shop.length * 13.4) * s; const e = dark ? 0 : 3 * s; return rect(x - w / 2, -y - 17 * s, w, 34 * s, mix('water', 'water-2', 0.35)) + rect(x - w / 2 + e, -y - 17 * s + e, w - 2 * e, 34 * s - 2 * e, mix('paper', 'mist', 0.12)) + type(vendor.shop, x, y, 23 * s, mix('ink', 'water', 0.06)) }
const mirror = (inner: string, a = 0.42) => `<g transform="scale(1 -1)" opacity="${a}">${inner}</g>`

const pictures: Record<string, () => string> = {
  hook: () => { const lamps = [[-330, 250, 0.7], [-262, 330, 0.46], [-120, 372, 0.4], [118, 236, 0.86], [172, 344, 0.5], [262, 286, 0.72], [330, 352, 0.44], [372, 214, 0.9], [-386, 372, 0.36]].map(([x, y, s], i) => `<g class="w-lamp" style="animation-delay:${-i * 1.7}s">${put(lantern(), { x, y, s })}</g>`).join(''), s = quay(1400, mix('water-2', 'sky-hour', 0.52), mix('water-2', 'deep', 0.15), mix('water-2', 'deep', 0.35)), back = put(chedi(), { x: -170, y: 6 }) + put(viharn(), { x: 235, y: 6 }) + put(bulbs(560, 4, 2), { x: 300, y: 214, ay: 1 }) + put(s, { ax: 0.5 }) + lamps; return back + group(person('ana', 'phone'), 0, 24, 0.74) + mirror(back) + mirror(group(person('agent', 'phone'), 0, 24, 0.74), 0.95) },
  walk: () => { const n = night(), s = quay(1400, mix('water-2', 'sky-hour', 0.4), mix('water-2', 'deep', 0.45), mix('deep', 'bottom', 0.3)), bowl = put(bowlBack()) + put(bowlWater()) + put(fishArt('chest'), { x: 12, y: 86, ay: 0.5, s: 0.62 }) + put(fishArt('birthday'), { x: -18, y: 46, ay: 0.5, s: 0.56, flip: true }) + put(bowlFront()), all = put(rainTree(), { x: -380, y: 24, s: 1.3 }) + put(linenShop(n), { x: 170, y: 24 }) + sign(170, 200, 1, true) + put(s), ink = mix('ink', 'water', 0.08)
    const ask = rect(76, -566, 300, 104, mix('paper', 'mist', 0.25)) + type('Slim cut or', 226, 538, 42, ink) + type('regular cut?', 226, 492, 42, ink), say = rect(-394, -506, 270, 62, mix('agent', 'paper', 0.1)) + path('M-146 -446 L-134 -424 L-168 -446 Z', mix('agent', 'paper', 0.1)) + type('Regular, please.', -259, 475, 31, ink)
    let marks = ''; for (let i = 0; i < 12; i++) marks += rect(236 + i * 14, -446, 2, i % 5 === 2 ? 16 : 9, mix('paper', 'mist', 0.1))
    return all + group(person('agent', 'out') + group(bowl, -112, 366, 0.98), -100, 26, 0.74, true) + ask + say + rect(228, -446, 170, 42, tone('leak')) + marks + mirror(all) },
  buy: () => { const s = quay(1400, mix('paper', 'mist', 0.3), mix('mist-2', 'sky-hour', 0.24), mix('mist-2', 'sky-hour', 0.5)), all = put(palm(mix('proof-2', 'water', 0.5), mix('proof-2', 'sky-first', 0.35)), { x: -330, y: 24, s: 1.2 }) + put(linenShop(day()), { x: 150, y: 24, s: 1.18, flip: true }) + sign(150, 230, 1.18) + put(s) + put(parcel(), { x: -205, y: 26, s: 0.5 }); return all + group(person('ana', 'empty'), -280, 26, 0.36, true) + mirror(all) },
  court: () => { const k = 0.8, X = 118, hang = (x: number, y: number, inner: string) => put(pan(), { x, y, ay: 1, s: k * 0.86 }) + inner, who = (n: keyof typeof dress) => group(person(n, 'phone'), -340, 26, 0.5, true), votes = [-1, 0, 1].map((i) => put(vote(), { x: X - 212 + i * 36, y: 146, s: 0.7 })).join('')
    const all = put(quay(330, mix('paper', 'mist', 0.3), mix('mist-2', 'sky-hour', 0.24), mix('mist-2', 'sky-hour', 0.5)), { x: -196, ax: 1 }) + put(parcel(), { x: -246, y: 26, s: 0.5 }) + put(post(), { x: X, y: -30, s: k }) + put(beam(), { x: X, y: 287, ay: 0.5, s: k, turn: -7 }) + hang(X - 212, 260, put(shirt(tone('leak'), mix('leak', 'leak-2', 0.6), mix('leak', 'paper', 0.5)), { x: X - 212, y: 134, s: 0.6 }) + votes) + hang(X + 212, 312, put(chartBoard(), { x: X + 212, y: 190, s: 0.66 })) + put(jurors(), { x: X, s: 1.1 }) + put(raft(), { x: -130, s: 0.6, ay: 0.32 })
    return all + who('ana') + put(coin(), { x: -278, y: 176, s: 0.62 }) + mirror(all, 0.3) + mirror(who('agent'), 0.9) },
  others: () => { const d = day(), s = quay(1400, mix('paper', 'mist', 0.3), mix('mist-2', 'sky-hour', 0.24), mix('mist-2', 'sky-hour', 0.5)), all = put(club(d), { x: -330, y: 24, s: 0.62 }) + put(cafe(d), { y: 24, s: 0.62 }) + put(rental(d), { x: 330, y: 24, s: 0.62 }) + put(s); return all + mirror(all, 0.3) },
  close: () => { const s = quay(1400, mix('paper', 'sky-sun', 0.34), mix(mix('sky-sun', 'agent', 0.42), 'sky-hour', 0.3), mix(mix('sky-sun', 'agent', 0.5), 'sky-hour', 0.5)), back = put(chedi(), { x: -170, y: 6 }) + put(viharn(), { x: 235, y: 6 }) + put(s); return back + group(person('ana', 'empty'), 0, 24, 0.74) + mirror(back, 0.3) + mirror(group(person('agent', 'empty'), 0, 24, 0.74), 0.9) + put(fishArt('chest'), { x: -230, y: -110, s: 0.8 }) + put(fishArt('birthday'), { x: 170, y: -140, s: 0.8 }) + put(fishArt('PIN'), { x: 330, y: -90, s: 0.8 }) },
}

/** All pictures, drawn once and outside a React render, because the fish comes out of React too. */
export const drawFlat = () => Object.fromEntries(Object.entries(pictures).map(([id, make]) => [id, make()]))
/** One finished picture with its words. Its light is the light of the scene. */
export function Flat({ of, svg, children }: { of: string; svg?: string; children: ReactNode }) {
  return (
    <div className="w-flat" data-of={of}>
      {children}
      {svg && <svg viewBox={of === 'others' ? '-560 -330 1120 450' : '-430 -470 860 640'} aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />}
    </div>
  )
}
