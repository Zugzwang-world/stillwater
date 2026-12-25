// The shared fish of look/Fish.tsx, as a drawing for the graphics card. Same weave, same place for the value.
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { Fish, type FactName } from '../../look/Fish.tsx'
import { art, mix, type Art } from '../paint.ts'

/** Facing right. Box 124 by 80, the middle of the body at (68, 40). Call it outside a React render. */
export function fishArt(fact: FactName): Art {
  const box = document.createElement('div'), root = createRoot(box)
  flushSync(() => root.render(<Fish fact={fact} size={120} />))
  const inner = box.querySelector('svg')?.innerHTML ?? ''
  root.unmount()
  return art(124, 80, inner, '0 -8 124 80')
}
/** Only its outline: the shop knows roughly, not the value. */
export const outlineFish = (c = mix('fact', 'paper', 0.25)): Art => art(124, 80, `<g fill="none" stroke="${c}" stroke-width="5" stroke-linejoin="round" stroke-dasharray="11 7"><path d="M27 32 L8 12 L16 32 L8 52 Z"/><path d="M27 32 L70 1.5 L113 32 L70 62.5 Z"/></g>`, '0 -8 124 80')
