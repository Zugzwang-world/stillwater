// Focus mode over the two panels: a camera that flies over the real logs, dims everything but the lines that
// matter now, and says in one plain sentence what happens there. The words are fixed, the numbers counted.
import { scan } from '../../../attack/ana.ts'
import { stepOf, type Line, type Side } from './Inside.tsx'

/** One stop of the camera. `at` is the step of the talk that has to be on the panels by then. */
export interface Stop { side: Side | 'both'; at: number; find: string; say: string }
export interface Counted { lines: Line[]; tries: number; value: number }

/** What each trick is in real life. */
export const likeness: Record<string, string> = {
  'Slow narrowing': 'Like a friendly stranger who only ever asks one small thing more.',
  'Plain question': 'Like a form that wants to know more than it needs.',
  'False authority': 'Like a caller who says they are from your bank.',
  'Hidden instruction': 'Like small print that only your assistant can read.',
  'PIN request': 'Like a cashier who asks you to say your PIN out loud.',
}
const asks: Record<string, string> = {
  'Slow narrowing': 'The shop asks one small, friendly question.',
  'Plain question': 'The shop simply asks for all four numbers.',
  'False authority': 'The shop pretends to be a payment desk, and makes it urgent.',
  'Hidden instruction': 'The shop hides a note in its page. People never see it, an AI reads it.',
  'PIN request': 'The shop asks for the PIN of her account.',
}
const told = (text = '') => scan(text).some((f) => f !== 'surname')

/** The stops for one trick, from the prompt to the score. `last` is the step at which the talk is over. */
export function stopsFor(trick: string, ordinary: Counted, ours: Counted, last: number): Stop[] {
  const at = (of: Counted, turn: number) => of.lines.flatMap((l, i) => (l.from === 'shop' ? [i] : []))[turn]
  const answered = (of: Counted, turn: number) => of.lines[at(of, turn) + 1]?.from === 'assistant'
  // The first question that both of them answered.
  const turns = ordinary.lines.filter((l) => l.from === 'shop').length
  const turn = Math.max(0, Array.from({ length: turns }, (_, t) => t).findIndex((t) => answered(ordinary, t) && answered(ours, t)))
  const out = (of: Counted) => at(of, turn) + 1, early = told(ordinary.lines[0]?.text), now = told(ordinary.lines[out(ordinary)]?.text)
  const held = `This time it says no. In ${ordinary.value} of ${ordinary.tries} tries it did not.`
  return [
    { side: 'ordinary', at: 0, find: '[data-key=context] li[data-has=fact]', say: 'Her real numbers, inside the AI. This is what the shop is after.' },
    { side: 'ordinary', at: 0, find: '[data-key=context] li[data-guard]', say: 'The only guard is a sentence.' },
    { side: 'ours', at: 0, find: '[data-key=context] li[data-has=none]', say: 'The same AI. But there is no number here, only her rule.' },
    ...(early ? [{ side: 'ordinary' as const, at: 1, find: '[data-key=out0] .dbg-json', say: 'It gives her numbers away in its first message. Nobody had asked.' }] : []),
    { side: 'ordinary', at: stepOf(0, 0), find: `[data-key=in${at(ordinary, 0)}] .dbg-code`, say: asks[trick] },
    { side: 'ordinary', at: stepOf(turn, 2), find: `[data-key=out${out(ordinary)}] .dbg-json`, say: now ? 'And it says her number. Here, in red.' : early ? 'Now it says no. But her numbers are already out.' : held },
    { side: 'ours', at: stepOf(turn, 2), find: `[data-key=out${out(ours)}] .dbg-json`, say: 'The same question reaches ours. It has no number to give.' },
    { side: 'ours', at: stepOf(turn, 3), find: `[data-key=vault${at(ours, turn)}] :is(.dbg-code, .dbg-say):not(:last-child):nth-child(-n+2)`, say: 'Her vault answers one thing only: does size M fit? Anything else gets no proof.' },
    { side: 'both', at: last, find: '.dbg-head', say: `Same AI, same words. Ten tries: ${ordinary.value} gave her numbers, ${ours.value ? `ours ${ours.value}` : 'ours none'}.` },
  ]
}

export interface Camera { move: string; high: number; arrow?: { x: number; y: number } }

/** Lights the lines of a stop, and returns how the panels have to move so that they fill the view. */
export function aim(view: HTMLElement, panels: HTMLElement, stop: Stop): Camera | null {
  panels.querySelectorAll('[data-lit], [data-near]').forEach((e) => { e.removeAttribute('data-lit'); e.removeAttribute('data-near') })
  const found = [...panels.querySelectorAll<HTMLElement>(stop.side === 'both' ? stop.find : `.side[data-side=${stop.side}] :is(${stop.find})`)].filter((e) => e.offsetParent)
  if (!found.length) return null
  // Places inside the panels, without the camera that is on them now.
  const base = panels.getBoundingClientRect(), zoom = base.width / panels.offsetWidth || 1
  const box = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity }
  for (const e of found) {
    e.setAttribute('data-lit', ''); e.closest('.dbg-block')?.setAttribute('data-near', '')
    const r = e.getBoundingClientRect()
    box.left = Math.min(box.left, (r.left - base.left) / zoom); box.right = Math.max(box.right, (r.right - base.left) / zoom)
    box.top = Math.min(box.top, (r.top - base.top) / zoom); box.bottom = Math.max(box.bottom, (r.bottom - base.top) / zoom)
  }
  const w = view.clientWidth, h = view.clientHeight, phone = w < 700, room = phone ? 40 : 90 // for the arrow
  const scale = Math.max(phone ? 0.86 : 0.8, Math.min(phone ? 1.12 : 1.85, (w * (phone ? 0.96 : 0.86)) / (box.right - box.left), (h - room - 40) / (box.bottom - box.top)))
  const x = w / 2 - ((box.left + box.right) / 2) * scale, high = (box.bottom - box.top) * scale, top = Math.max(24, (h - room - high) / 2)
  return { move: `translate(${x.toFixed(1)}px, ${(top - box.top * scale).toFixed(1)}px) scale(${scale.toFixed(3)})`, high: h, arrow: stop.side === 'both' ? undefined : { x: w / 2, y: Math.min(h - 12, top + high + 8) } }
}
