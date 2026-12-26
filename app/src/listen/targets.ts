// What the picture shows at each cue of the script. A line that names nothing leaves the picture where it is.
import { walk } from '../look/Walk.tsx'

export interface Goal {
  /** What is lit. Several together are lit as one. */
  on?: string | string[]
  /** A beat of the walkthrough on this page. The walkthrough is a picture of its own, so nothing is dimmed. */
  beat?: [id: string, at: number]
  /** A scene of the story, which plays when the page stands there. */
  scene?: string
  /** In the scene of the rules, how deep the fish swims: 0 Never, 1 Prove, 2 Share. */
  depth?: 0 | 1 | 2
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
  impact: beats('impact', ['before', 'now', 'numbers', 'next', 'light', 'model', 'aim', 'close']),
  story: { ...Object.fromEntries(['hook', 'walk', 'bowls', 'rules', 'buy', 'court', 'others'].map((scene) => [scene, { scene }])), never: { depth: 0 }, prove: { depth: 1 }, share: { depth: 2 } },
  hood: { ...beats('hood', ['lock', 'choose', 'ask', 'prove', 'cheat', 'pay', 'wrong', 'court', 'refund', 'whole']), parts: { on: ['.h-steps', '.h-scroll'], near: 1 }, look: { on: '.h-look', near: 1.1 } },
  attack: {
    ...beats('attack', ['who', 'what', 'behind', 'leak', 'wall', 'proof', 'why']),
    try: { on: ['.try .counter', '.try h1'], near: 1.15 }, same: { on: '.same-two' }, counts: { on: '.counts table tbody', near: 1.1 }, shirts: { on: '.counts tbody tr:last-child', near: 1.2 }, method: { on: '.method ul', near: 1.15 },
  },
  real: {
    top: { on: '.rl-head' }, chain: { on: '.rl-kicker' }, lock: { on: ['.rl-lock svg', '.rl-say'], press: '.rl-again', room: 0 }, line: { on: '.rl-line' },
    sample: { on: '.rl-made' }, promise: { on: '.rl-story > div:nth-of-type(1)' }, ranges: { on: '.rl-story > div:nth-of-type(2)' }, claim: { on: '.rl-story > div:nth-of-type(3)' }, question: { on: '.rl-story > div:nth-of-type(4)' },
    jury: { on: '.rl-jury' }, ruling: { on: '.rl-ruling' }, record: { on: ['.rl-record > h2', '.rl-record > ol'] }, links: { on: '.rl-places' }, honest: { on: '.rl-honest' },
  },
}
interface Stop { shot: { id: string }; from: number }
const stage = () => (window as unknown as { story?: { stops?: Stop[]; again(id: string, t?: number): void } }).story
/** Where a scene of the story stands on the long scroll. The page itself knows where each one begins. */
function sceneAt(id: string) {
  const stops = stage()?.stops, stop = stops?.find((x) => x.shot.id === id), second = stops?.find((x) => x.shot.id === 'others')
  if (!stop || !second) return
  const high = document.querySelector('.w-world')?.clientHeight || innerHeight // the stage ends above the subtitles
  const [one, two] = [...document.querySelectorAll('.w-film')].map((e) => e.getBoundingClientRect().top + scrollY)
  return Math.round((stop.from < second.from ? one + stop.from * high : two + (stop.from - second.from) * high) + high * 0.05)
}
export const apply = (g: Goal) => {
  if (g.depth !== undefined) dispatchEvent(new CustomEvent('depth', { detail: g.depth }))
  if (g.scene) {
    // The scene begins with its line. The first one is running already: from here on, its words come up as the voice says them.
    stage()?.again(g.scene, g.scene === 'hook' ? 3.2 : 0)
    const y = sceneAt(g.scene); if (y !== undefined && Math.abs(y - scrollY) > 40) scrollTo({ top: g.scene === 'hook' ? 0 : y, behavior: 'smooth' })
  }
  if (g.press) { const b = document.querySelector<HTMLButtonElement>(g.press); if (b && !b.disabled) b.click() }
  if (g.beat) { document.querySelector(`[data-walk=${g.beat[0]}]`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }); walk(g.beat[0], 'go', g.beat[1]) }
}
