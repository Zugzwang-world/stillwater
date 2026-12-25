// One order, followed through every layer. Each step is a path in the picture, what travels on it,
// and the places that light up. The whole trip is a function of time, so it can play, stop and step.
import type { LayerId } from './data.ts'
import { M, price } from './data.ts'
import { vendor } from '../vendor/vendor.ts'
import type { Plan } from './places.ts'

export type Token = 'word' | 'ask' | 'proof' | 'coin' | 'shirt' | 'wrong' | 'ruling'
type P = [number, number]
interface Leg { from: P; to: P; bend: number; token: Token; lit: LayerId[] } // bend: how high the path arcs
export interface Step { key: string; words: string; legs: Leg[] }

export function trip(p: Plan): Step[] {
  const agent: P = [p.ana.x + 6, p.line + 62], ana: P = [p.ana.x + 30, p.ana.y - 120]
  const shop: P = [p.shop.x + 40, p.shop.y - 70], rules: P = [p.touch.x, p.line - 4], deep: P = [p.shoal.x, p.shoal.y]
  const top: P = [p.rise.x, p.rise.y - 4], hall: P = [p.sala.x, p.sala.y - 90 * p.sala.k], court: P = [p.scales.x - 88 * p.scales.k, p.scales.y - 158 * p.scales.k]
  const leg = (from: P, to: P, bend: number, token: Token, ...lit: LayerId[]): Leg => ({ from, to, bend, token, lit })
  return [
    { key: 'Ask', words: `Her AI asks the shop for ${/^[aeiou]/i.test(vendor.item) ? 'an' : 'a'} ${vendor.item}.`, legs: [leg(agent, shop, 70, 'word', 'agent'), leg(shop, agent, -60, 'ask', 'shop')] },
    { key: 'Rule', words: `Her rules let this shop ask one thing: does size ${M.key} fit?`, legs: [leg(agent, rules, 40, 'ask', 'rules')] },
    { key: 'Proof', words: 'Her vault answers with a proof, and no number.', legs: [leg(rules, deep, 0, 'ask', 'vault'), leg(deep, top, -30, 'proof', 'proof')] },
    { key: 'Payment', words: `The contract checks the proof and holds ${price} USDC.`, legs: [leg(top, hall, 60, 'proof', 'contract'), leg(ana, hall, 150, 'coin', 'contract')] },
    { key: 'Parcel', words: 'The shop sends a shirt. It is the wrong size.', legs: [leg(shop, ana, 90, 'wrong', 'shop')] },
    { key: 'Court', words: "Kleros weighs the shirt against the shop's own chart.", legs: [leg(ana, court, 190, 'wrong', 'kleros')] },
    { key: 'Money', words: `The ruling sends ${price} USDC back to Ana.`, legs: [leg([p.scales.x, p.scales.y - 120 * p.scales.k], hall, 60, 'ruling', 'kleros', 'contract'), leg(hall, ana, 150, 'coin', 'contract')] },
  ]
}
export const LEG = 1500, REST = 1100 // milliseconds on a path, and to read the line after it
export const lengthOf = (s: Step) => s.legs.length * LEG + REST

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
/** Where the traveller is `ms` into a step. */
export function during(step: Step, time: number) {
  const ms = Math.max(0, time) // the first frame can be stamped a moment before the clock was read
  const i = Math.min(step.legs.length - 1, Math.floor(ms / LEG))
  const leg = step.legs[i]
  const raw = Math.min(1, (ms - i * LEG) / (LEG * 0.86))
  const t = ease(raw), u = 1 - t
  const mx = (leg.from[0] + leg.to[0]) / 2, my = Math.min(leg.from[1], leg.to[1]) - leg.bend
  const mid: P = leg.bend < 0 ? [mx, Math.max(leg.from[1], leg.to[1]) - leg.bend] : [mx, my]
  const x = u * u * leg.from[0] + 2 * u * t * mid[0] + t * t * leg.to[0]
  const y = u * u * leg.from[1] + 2 * u * t * mid[1] + t * t * leg.to[1]
  return { x, y, t, leg: i, size: Math.min(1, raw / 0.14), token: leg.token, lit: leg.lit, landed: raw >= 1 && i === step.legs.length - 1, curve: `M${leg.from} Q${mid} ${leg.to}` }
}

/** What stands where at this moment: the money in the pavilion, and the shirt on the scales. */
export function standing(step: number, leg: number, landed: boolean) {
  if (step < 0) return { coin: true, shirt: 'wrong' as const } // at rest the picture tells the whole story
  const coin = (step === 3 && landed) || step === 4 || step === 5 || (step === 6 && leg === 0)
  const shirt = (step === 5 && landed) || step === 6 ? ('wrong' as const) : null
  return { coin, shirt }
}
