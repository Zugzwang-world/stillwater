// What the picture shows at each cue of the script. A line that names nothing leaves the picture where it is.
import { walk } from '../look/Walk.tsx'

export interface Goal {
  /** What is lit. Several together are lit as one. */
  on?: string | string[]
  /** A beat of the walkthrough on this page. The walkthrough is a picture of its own, so nothing is dimmed. */
  beat?: [id: string, at: number]
  /** Pressed when the cue comes, for example to play a drawing again. */
  press?: string
  /** Room around it, in pixels. */
  room?: number
  /** How much closer the page comes. */
  near?: number
}
type Goals = Record<string, Goal>
const beats = (id: string, names: string[]): Goals => Object.fromEntries(names.map((n, i) => [n, { beat: [id, i] }]))
export const goals: Record<string, Goals> = {
  impact: beats('impact', ['before', 'now', 'numbers', 'next', 'close']),
  real: {
    top: { on: '.rl-head' }, chain: { on: '.rl-kicker' }, lock: { on: ['.rl-lock svg', '.rl-say'], press: '.rl-again', room: 0 }, line: { on: '.rl-line' },
    sample: { on: '.rl-made' }, promise: { on: '.rl-story > div:nth-of-type(1)' }, ranges: { on: '.rl-story > div:nth-of-type(2)' }, claim: { on: '.rl-story > div:nth-of-type(3)' }, question: { on: '.rl-story > div:nth-of-type(4)' },
    jury: { on: '.rl-jury' }, ruling: { on: '.rl-ruling' }, record: { on: ['.rl-record > h2', '.rl-record > ol'] }, links: { on: '.rl-places' }, honest: { on: '.rl-honest' },
  },
}
export const apply = (g: Goal) => {
  if (g.press) { const b = document.querySelector<HTMLButtonElement>(g.press); if (b && !b.disabled) b.click() }
  if (g.beat) { document.querySelector(`[data-walk=${g.beat[0]}]`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }); walk(g.beat[0], 'go', g.beat[1]) }
}
