// The walkthrough: real life on the left, the one part that does it on the right, and below that part
// the whole diagram, small, with the same box lit. At the end the diagram takes the whole picture.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Walk, type Beat } from '../look/Walk.tsx'
import { price } from '../layers/data.ts'
import { Diagram, Sign } from './Diagram.tsx'
import { hexOf, parts, PROOF_BYTES, QUESTIONS, type Runs } from './lens.tsx'
import { BOX, boxes, type BoxId } from './map.ts'
import { Life, LIFE, size } from './scenes.tsx'
import './tour.css'

const marks = parts.reduce<Partial<Record<BoxId, number[]>>>((all, p, i) => ({ ...all, [p.box]: [...(all[p.box] ?? []), i + 1] }), {})
const plain = Object.fromEntries(parts.map((p) => [p.box, p.plain])) as Partial<Record<BoxId, string>>
export const word = ({ S: 'small', M: 'medium', L: 'large' } as Record<string, string>)[size] ?? `size ${size}`
const beatsFrom = (runs: Runs): Beat[] => {
  const proof = runs.prove?.items.find((i) => i.kind === 'proof')
  return [
    { id: 'lock', ms: 9500, say: 'Ana keeps her measurements in a vault on her phone.', real: runs.seal ? `Of her sizes, only a scrambled code is public: ${hexOf(runs.seal.values.factsSeal)}. A secret is mixed in, so nobody can turn it back.` : 'Of her sizes, only a scrambled code is public. A secret is mixed in, so nobody can turn it back.' },
    { id: 'choose', ms: 8500, say: `She decides what this shop may check: does ${word} fit?`, real: 'Her rule is sealed too. Every proof has to obey it.' },
    { id: 'ask', ms: 8500, say: `The shop asks: does ${word} fit her?`, real: `${['No', 'One', 'Two', 'Three', 'Four'][QUESTIONS] ?? QUESTIONS} ranges from its size chart, fixed in the contract before she buys.` },
    { id: 'prove', ms: 11000, say: 'Her phone answers yes. It gives no number.', real: `The contract can check this yes without seeing her sizes: a zero-knowledge proof, ${PROOF_BYTES} bytes${proof?.kind === 'proof' ? `, made here in ${(proof.ms / 1000).toFixed(1)} s` : ''}.` },
    { id: 'cheat', ms: 9000, say: 'Someone tries to use her yes for another order.', real: 'The proof is tied to one shop, one question and one order. Refused.' },
    { id: 'pay', ms: 10000, say: 'She approves. The contract holds the money, not the shop.', real: `Her yes and ${price} USDC, digital dollars, go in together, or not at all.` },
    { id: 'wrong', ms: 9000, say: `The label says ${size}. The tape says something else.`, real: 'No proof can look at a shirt. So Ana opens a case at Kleros, an online court.' },
    { id: 'court', ms: 9500, say: "The jurors compare the shirt with the shop's chart.", real: 'They see the four ranges, never her exact measurements. Practice run, simulated jurors.' },
    { id: 'refund', ms: 8000, say: 'It does not match, so Ana gets her money back.', real: 'The shop accepts the ruling, and the contract pays by it. Practice run, simulated jurors.' },
    { id: 'whole', ms: 7000, say: 'That was the whole journey.', real: 'Below is the same order in real code. Open any part.' },
  ]
}

function Scene({ at, runs }: { at: number; runs: Runs }) {
  const box = useRef<SVGSVGElement>(null), [tall, setTall] = useState(false)
  useEffect(() => { const o = new ResizeObserver(([e]) => setTall(e.contentRect.width < e.contentRect.height * 1.25)); o.observe(box.current!); return () => o.disconnect() }, [])
  const end = at >= LIFE, part = parts[Math.min(at, LIFE - 1)], b = boxes[part.box], Draw = part.draw
  const lens = tall ? { x: 92, y: 500, k: 0.88 } : { x: 860, y: 74, k: 1 }, map = tall ? { x: 50, y: 930, k: 700 / 1410 } : { x: 860, y: 544, k: 700 / 1410 }
  const now = end ? (tall ? { x: 20, y: 380, k: 1.15 } : { x: 40, y: 180, k: 1520 / 1410 }) : map
  const bx = map.x + b.x * map.k, by = map.y + b.y * map.k, bw = BOX.w * map.k, floor = lens.y + 430 * lens.k
  const [ox, oy] = part.from, sx = tall ? 50 + ox * 0.875 : ox, sy = tall ? 440 + oy * 0.875 : 575 + oy, link = tall ? `M${sx} ${sy} C${sx} ${sy + 90} ${lens.x + 308} ${lens.y - 110} ${lens.x + 308} ${lens.y}` : `M${sx} ${sy} C${sx + 90} ${sy} ${lens.x - 110} ${lens.y + 215} ${lens.x} ${lens.y + 215}`
  return <svg ref={box} className="hw" viewBox={tall ? '0 0 800 1130' : '0 0 1600 720'} data-end={end || undefined} data-tall={tall || undefined}>
    <defs><marker id="hw-tip" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 8 4 0 8Z" fill="var(--on-water-soft)" /></marker>
      <clipPath id="hw-half"><rect x="-2000" y="-2000" width={tall ? 5000 : 2800} height={tall ? 2478 : 5000} /></clipPath></defs>
    <rect x="-2000" y="-2000" width="6000" height="5000" fill="var(--bottom)" />
    <g className="hw-life" clipPath="url(#hw-half)"><rect x="-2000" y="-2000" width="6000" height="3000" fill="var(--mist)" /><g transform={tall ? 'translate(50 440) scale(.875)' : 'translate(0 575)'}><g className="hw-cam" data-cam={at % 2}><Life beat={at} /></g></g></g>
    {!end && <g className="hw-zoom" key={`z${at}`} data-bad={part.bad || undefined}><path d={`M${bx} ${by} L${lens.x} ${floor} H${lens.x + 700 * lens.k} L${bx + bw} ${by} Z`} fill="var(--water)" opacity=".3" /></g>}
    <g className="hw-pan"><g className="hw-map" style={{ transform: `translate(${now.x}px, ${now.y}px) scale(${now.k})` }}><Diagram on={end ? null : part.box} bad={part.bad} busy={end ? [] : part.edges.map((edge) => ({ edge }))} turn={at} marks={end ? marks : undefined} plain={end ? plain : undefined} tip="hw-map-tip" /></g></g>
    {!end && <g transform={`translate(${lens.x} ${lens.y}) scale(${lens.k})`}><g className="hw-lens" key={at} style={{ transformOrigin: `${(bx + bw / 2 - lens.x) / lens.k}px ${(by - lens.y) / lens.k}px` } as CSSProperties} data-bad={part.bad || undefined}>
      <rect width="700" height="430" rx="5" className="plate" /><Sign of={part.mark} x={40} y={28} size={36} /><text x="90" y="58" className="hw-l" style={{ fontSize: 36, fontWeight: 700 }}>{part.name}</text><text x="660" y="50" textAnchor="end" className="hw-l" style={{ fontSize: 23 }}>{part.plain}</text><text x="660" y="78" textAnchor="end" className="hw-m" style={{ fontSize: 18, fill: 'var(--on-water-soft)' }}>{part.sub}</text>
      <Draw runs={runs} /></g></g>}
    {!end && <g key={`l${at}`} className="hw-link" data-bad={part.bad || undefined}><path d={link} pathLength={100} /><circle cx={sx} cy={sy} r="9" /><circle r="9" className="hw-dot" style={{ offsetPath: `path("${link}")` }} /></g>}
  </svg>
}
export function Tour({ runs }: { runs: Runs }) {
  const beats = useMemo(() => beatsFrom(runs), [runs])
  return <Walk id="hood" title="One shirt, from question to refund" beats={beats} scene={(i) => <Scene at={i} runs={runs} />} end={<button type="button" className="walk-key" onClick={() => document.querySelector('.hood')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}>Now look inside</button>} />
}
