// Where everything stands: once for a wide screen, once for a tall one. Units are the picture's own.
import type { LayerId } from './data.ts'

export interface Spot { x: number; y: number; k: number }
export interface Plan {
  w: number; h: number // the part that always has to be visible
  line: number // the waterline
  lineAt: number // how far down the screen it sits, 0 to 1
  shop: Spot; ana: Spot; sala: Spot; scales: Spot; shoal: Spot; rise: Spot & { h: number }; touch: Spot; leap: Spot
  peak: { x: number; k: number }
  hit: Record<LayerId, [number, number, number, number]> // the area to press: x, y, width, height
  sign: Record<LayerId, [number, number]> // the middle of its name
}
export const wide: Plan = {
  w: 1580, h: 960, line: 450, lineAt: 0.462,
  shop: { x: 205, y: 450, k: 1.08 }, ana: { x: 452, y: 450, k: 1.06 }, sala: { x: 1098, y: 450, k: 0.98 }, scales: { x: 1408, y: 450, k: 1.06 },
  shoal: { x: 800, y: 716, k: 0.86 }, rise: { x: 838, y: 456, k: 1, h: 150 }, touch: { x: 690, y: 486, k: 0.74 }, leap: { x: 600, y: 372, k: 0.66 },
  peak: { x: 800, k: 18 },
  hit: { shop: [66, 200, 280, 460], agent: [386, 262, 128, 420], rules: [532, 312, 236, 270], vault: [620, 566, 360, 306], proof: [760, 410, 180, 160], contract: [962, 214, 262, 460], kleros: [1260, 180, 296, 490] },
  sign: { shop: [205, 640], agent: [452, 660], rules: [664, 560], vault: [800, 884], proof: [944, 524], contract: [1098, 650], kleros: [1408, 650] },
}
export const tall: Plan = {
  w: 780, h: 1380, line: 800, lineAt: 0.485,
  shop: { x: 150, y: 604, k: 1.06 }, ana: { x: 118, y: 800, k: 1 }, sala: { x: 500, y: 800, k: 0.78 }, scales: { x: 688, y: 800, k: 0.7 },
  shoal: { x: 390, y: 1130, k: 0.98 }, rise: { x: 384, y: 806, k: 0.72, h: 180 }, touch: { x: 252, y: 838, k: 0.7 }, leap: { x: 250, y: 716, k: 0.6 },
  peak: { x: 390, k: 18 },
  hit: { shop: [10, 364, 282, 246], agent: [40, 620, 150, 350], rules: [196, 672, 150, 236], vault: [190, 980, 400, 330], proof: [312, 814, 130, 190], contract: [416, 604, 176, 300], kleros: [596, 604, 182, 300] },
  sign: { shop: [216, 636], agent: [118, 988], rules: [250, 926], vault: [390, 1330], proof: [508, 962], contract: [524, 890], kleros: [690, 892] },
}
export const planFor = (isTall: boolean) => (isTall ? tall : wide)
/** The part of the picture that fills a screen of this size. */
export function viewOf(plan: Plan, W: number, H: number) {
  const k = Math.min(W / plan.w, H / (plan === wide ? plan.h : 1640)) // on a phone the title and the player need room too
  return { k, x: (plan === wide ? 800 : 390) - W / k / 2, y: plan.line - (H / k) * plan.lineAt, w: W / k, h: H / k }
}
export type View = ReturnType<typeof viewOf>

/** Twelve lines of the vault as twelve fish, 1-2-3-3-2-1, in the middle of the reflected mountain. */
export const shoal: [number, number][] = [1, 2, 3, 3, 2, 1].flatMap((many, row) =>
  Array.from({ length: many }, (_, i): [number, number] => [(i - (many - 1) / 2) * 124 + (row === 3 ? 62 : row === 2 ? -62 : 0) * 0.32, (row - 2.5) * 52]))
