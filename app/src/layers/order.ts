// One order, followed through every layer. Each step is a path in the picture, what travels on it,
// and the places that light up. The whole trip is a function of time, so it can play, stop and step.
import type { LayerId } from './data.ts'
import { M, price } from './data.ts'
import { vendor } from '../vendor/vendor.ts'
import type { Plan } from './places.ts'

export type Token = 'word' | 'ask' | 'sealed' | 'proof' | 'coin' | 'wrong' | 'ruling'
type P = [number, number]
export interface Look { x: number; y: number; k: number } // what the camera looks at, and how close it is
interface Leg { from: P; to: P; bend: number; token: Token; then?: Token; wait: number; lit: LayerId[] } // bend: how high the path arcs. wait: the camera gets there before the traveller leaves
export interface Step { key: string; words: string; legs: Leg[]; rest: number; look?: Look }

export function trip(p: Plan): Step[] {
  const agent: P = [p.ana.x + 6, p.line + 62], ana: P = [p.ana.x + 30, p.ana.y - 120]
  const shop: P = [p.shop.x + 40, p.shop.y - 70], rules: P = [p.touch.x, p.line - 4], deep: P = [p.shoal.x, p.shoal.y]
  const top: P = [p.rise.x, p.rise.y - 4], hall: P = [p.sala.x, p.sala.y - 90 * p.sala.k], court: P = [p.scales.x - 88 * p.scales.k, p.scales.y - 158 * p.scales.k]
  const leg = (from: P, to: P, bend: number, token: Token | [Token, Token], wait: number, ...lit: LayerId[]): Leg => ({ from, to, bend, token: Array.isArray(token) ? token[0] : token, then: Array.isArray(token) ? token[1] : undefined, wait, lit })
  return [
    { key: 'Ask', rest: 700, words: `Her AI asks the shop for ${/^[aeiou]/i.test(vendor.item) ? 'an' : 'a'} ${vendor.item}.`, legs: [leg(agent, shop, 70, 'word', 700, 'agent'), leg(shop, agent, -60, 'ask', 250, 'shop')] },
    { key: 'Rule', rest: 800, words: `Her rules let this shop ask one thing: does size ${M.key} fit?`, legs: [leg(agent, rules, 40, 'ask', 0, 'rules')] },
    { key: 'Proof', rest: 600, words: 'Her vault answers with a proof, and no number.', legs: [leg(rules, deep, 0, 'ask', 0, 'vault'), leg(deep, top, -30, ['sealed', 'proof'], 900, 'proof')] },
    { key: 'Payment', rest: 800, words: `The contract checks the proof and holds ${price} USDC.`, legs: [leg(top, hall, 60, 'proof', 0, 'contract'), leg(ana, hall, 150, 'coin', 1750, 'contract')] },
    { key: 'Parcel', rest: 700, words: 'The shop sends a shirt. It is the wrong size.', legs: [leg(shop, ana, 90, 'wrong', 900, 'shop')] },
    { key: 'Court', rest: 2100, look: { x: p.scales.x, y: p.scales.y - 118 * p.scales.k, k: 2.15 / p.scales.k }, words: "Kleros weighs the shirt against the shop's own chart.", legs: [leg(ana, court, 190, 'wrong', 0, 'kleros')] },
    { key: 'Money', rest: 4300, words: `The ruling sends ${price} USDC back to Ana.`, legs: [leg([p.scales.x, p.scales.y - 120 * p.scales.k], hall, 60, 'ruling', 0, 'kleros', 'contract'), leg(hall, ana, 150, 'coin', 250, 'contract')] },
  ]
}
const LEG = 1500 // milliseconds on a path
const goes = (s: Step) => s.legs.reduce((sum, l) => sum + l.wait + LEG, 0)
export const lengthOf = (s: Step) => goes(s) + s.rest

const middle = ({ from, to, bend }: Leg): P => [(from[0] + to[0]) / 2, (bend < 0 ? Math.max(from[1], to[1]) : Math.min(from[1], to[1])) - bend]
export const curveOf = (l: Leg) => `M${l.from} Q${middle(l)} ${l.to}`
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
/** Where the traveller is `ms` into a step. */
export function during(step: Step, time: number) {
  const ms = Math.max(0, time) // the first frame can be stamped a moment before the clock was read
  let i = 0, begins = 0
  while (i < step.legs.length - 1 && ms >= begins + step.legs[i].wait + LEG) { begins += step.legs[i].wait + LEG; i++ }
  const leg = step.legs[i], since = ms - begins - leg.wait // since it left
  const raw = Math.min(1, Math.max(0, since / (LEG * 0.88)))
  const t = ease(raw), u = 1 - t, mid = middle(leg)
  const x = u * u * leg.from[0] + 2 * u * t * mid[0] + t * t * leg.to[0]
  const y = u * u * leg.from[1] + 2 * u * t * mid[1] + t * t * leg.to[1]
  const change = leg.then ? 1 - 0.4 * Math.exp(-(((t - 0.5) / 0.09) ** 2)) : 1 // it closes for a moment while it becomes something else
  return {
    x, y, t, leg: i, size: Math.min(1, Math.max(0, leg.then ? (since + 620) / 420 : (since + 340) / 340)) * change, token: leg.then && t > 0.5 ? leg.then : leg.token, lit: since < 0 && i ? step.legs[i - 1].lit : leg.lit,
    since, waits: since < 0, landed: raw >= 1 && i === step.legs.length - 1, after: ms - goes(step), curve: curveOf(leg),
  }
}

const GLIDE = 850 // what the camera needs to get to the next traveller
const BACK = 500 // after the last landing the camera swims back to the whole picture
/** What the camera looks at. Nothing means the whole picture. It may ask for a time past the end of a step. */
export function lookAt(steps: Step[], i: number, ms: number): Look | null {
  while (i < steps.length - 1 && ms >= lengthOf(steps[i])) { ms -= lengthOf(steps[i]); i++ }
  const step = steps[i], d = during(step, ms), leg = step.legs[d.leg]
  if (i === steps.length - 1 && d.after > BACK) return null
  if (step.look && d.after > -250) return step.look
  if (d.since < -GLIDE && d.leg) { const [x, y] = step.legs[d.leg - 1].to; return { x, y, k: 2 } } // it stays to see what the last one did
  const far = Math.hypot(leg.to[0] - leg.from[0], leg.to[1] - leg.from[1])
  return { x: d.x, y: d.y, k: Math.min(2.1, Math.max(1.5, 1500 / (far * 0.6 + 500))) }
}

type Gate = '' | 'open' | 'shut'
/** What stands where at this moment: the money in the pavilion, the shirt on the scales, the votes. */
export function standing(step: number, steps: Step[], ms: number): { coin: boolean; shirt: 'wrong' | null; votes: number; checks: number; gate: Gate; fold: boolean; walked: number; glow: boolean } {
  if (step < 0) return { coin: true, shirt: 'wrong' as const, votes: 0, checks: 0, gate: '' as Gate, fold: false, walked: 0, glow: false } // at rest the picture tells the whole story
  const d = during(steps[step], ms)
  return {
    coin: (step === 3 && d.landed) || step === 4 || step === 5 || (step === 6 && (d.leg === 0 || d.waits)),
    shirt: (step === 5 && d.landed) || step === 6 ? ('wrong' as const) : null,
    votes: step === 5 ? Math.min(3, Math.max(0, Math.floor((d.after - 250) / 330))) : step === 6 ? 3 : 0,
    checks: step > 3 ? 3 : step < 3 || d.leg === 0 ? 0 : Math.min(3, Math.max(0, Math.floor((d.since + 1750) / 240))), // the contract's three checks, one after another
    gate: (step === 1 && d.landed) || (step === 2 && d.leg === 0 && d.t < 0.12) ? 'shut' : (step === 1 && d.t > 0.45) || (step === 2 && d.leg === 0 && d.t < 0.3) ? 'open' : '', // her rule closes around the question it allows
    fold: step === 2 && ((d.leg === 0 && d.t > 0.85) || (d.leg === 1 && d.t < 0.6)), // her facts close into the seal
    walked: steps.slice(0, step).reduce((n, s) => n + s.legs.length, 0) + d.leg + (d.landed ? 1 : 0),
    glow: step === steps.length - 1 && d.after > BACK,
  }
}
export type Standing = ReturnType<typeof standing>
