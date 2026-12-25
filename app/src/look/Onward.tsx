// The last step of every page: one question, one button, and a small picture of the page that answers it.
import type { ReactNode } from 'react'
import { useInView } from './motion.ts'
import './onward.css'

type From = 'story' | 'shop' | 'layers' | 'attack' | 'impact'

/** The shop: one drop lands, and the water around it stays still. */
const Drop = () => <svg viewBox="0 0 200 200">
  <path className="ow-sea" d="M8 128H192A96 96 0 0 1 8 128Z" />
  <g className="ow-rings"><ellipse cx="100" cy="146" rx="62" ry="17" /><ellipse cx="100" cy="146" rx="34" ry="9" /></g>
  <path className="ow-drop" d="M100 38C100 38 78 68 78 86a22 22 0 0 0 44 0C122 68 100 38 100 38Z" />
</svg>
/** Under the hood: a lens passes over a closed box and shows the layers in it. */
const Lens = () => <>
  <svg viewBox="0 0 200 200"><rect className="ow-box" x="24" y="44" width="152" height="112" rx="4" /></svg>
  <svg viewBox="0 0 200 200" className="ow-within"><rect className="ow-open" x="24" y="44" width="152" height="112" rx="4" /><g className="ow-lines"><path className="a" d="M38 68H162" /><path className="b" d="M38 90H162" /><path className="c" d="M38 112H162" /><path className="d" d="M38 134H162" /></g></svg>
  <svg viewBox="0 0 200 200"><g className="ow-glass"><circle cx="100" cy="100" r="44" /><path d="M132 132L160 160" /></g></svg>
</>
/** Attack it: the thief's dart stops at the wall. What is behind the wall does not move. */
const Wall = () => <svg viewBox="0 0 200 200">
  <path className="ow-hers" d="M160 66C160 66 140 93 140 109a20 20 0 0 0 40 0C180 93 160 66 160 66Z" />
  <rect className="ow-wall" x="106" y="30" width="12" height="140" rx="3" />
  <path className="ow-dart" d="M36 100H92M76 84L94 100L76 116" />
</svg>
/** What changed: one lake, the shops around it, and one fin that passes. */
const Shops = () => <svg viewBox="0 0 200 200">
  <g className="ow-shops"><path d="M26 92V66L43 52L60 66V92Z" /><path d="M83 80V54L100 40L117 54V80Z" /><path d="M140 92V66L157 52L174 66V92Z" /></g>
  <ellipse className="ow-sea" cx="100" cy="134" rx="94" ry="42" />
  <path className="ow-fin" d="M82 138C90 134 98 122 101 108C110 118 115 129 116 138Z" />
</svg>
/** The start: a person above the water, and the agent that reflects them. */
const Person = () => <svg viewBox="0 0 200 200">
  <path className="ow-sea" d="M4 104H196A96 96 0 0 1 4 104Z" />
  <g className="ow-her"><circle cx="100" cy="42" r="18" /><path d="M68 100C68 78 82 66 100 66S132 78 132 100Z" /></g>
  <g className="ow-agent"><circle cx="100" cy="166" r="18" /><path d="M68 108C68 130 82 142 100 142S132 130 132 108Z" /></g>
</svg>

const steps: Record<From, { ask: string; to: string; go: string; picture: ReactNode }> = {
  story: { ask: 'What happens when Ana buys a shirt?', to: '#/shop', go: 'Go to the shop', picture: <Drop /> },
  shop: { ask: 'What just happened inside that order?', to: '#/layers', go: 'Look under the hood', picture: <Lens /> },
  layers: { ask: 'What would a thief get out of it?', to: '#/attack', go: 'Attack it', picture: <Wall /> },
  attack: { ask: 'So what changes for Ana, the shop and the court?', to: '#/impact', go: 'See what changed', picture: <Shops /> },
  impact: { ask: 'Do you want to see it once more, from the start?', to: '#/', go: 'Back to the start', picture: <Person /> },
}
const inGuide = new URLSearchParams(location.search).has('stage') // the judges' guide leads from page to page by itself

export function Onward({ from }: { from: From }) {
  const [box, seen] = useInView<HTMLElement>('-15%'), { ask, to, go, picture } = steps[from]
  if (inGuide) return null
  return (
    <section className="onward" ref={box} data-from={from} data-on={seen || undefined} aria-label="Where to go next">
      <div className="ow-picture" aria-hidden="true">{picture}</div>
      <div className="ow-words">
        <h2>{ask}</h2>
        <p><a className="btn fact" href={to}>{go}<svg width="20" height="14" viewBox="0 0 20 14" aria-hidden="true"><path d="M1 7H18M12 1L18 7L12 13" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg></a>{from === 'impact' && <a className="btn plain" href="#/judge">For judges</a>}</p>
      </div>
    </section>
  )
}
