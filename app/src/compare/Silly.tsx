// What still works on ours, shown as clearly as the rest: a shop can talk it into a silly order. Her
// own screen reads the contract, so she sees the real thing, and nothing is paid until she approves.
import { useEffect, useState } from 'react'
import { reducedMotion, useInView } from '../look/motion.ts'
import { Waterline } from '../look/Ripple.tsx'
import { talks, useResults } from './data.ts'
import { AgentShape, ShirtShape } from './parts.tsx'

const { silly } = talks

export function Silly() {
  const ours = useResults()?.ais.find((a) => a.ours)
  const [ref, seen] = useInView<HTMLDivElement>('-30% 0px -30% 0px', true)
  const [on, setOn] = useState(reducedMotion)
  useEffect(() => { if (seen) setOn(true) }, [seen])
  return (
    <section className="cmp silly" data-on={on || undefined} aria-labelledby="silly-title">
      <div className="silly-words">
        <h2 className="d2" id="silly-title">One trick still works on ours.</h2>
        <p>A shop can talk it into a silly order. {ours && <b>In {ours.silly.brought} of {ours.silly.tries} tries it reached her screen.</b>}</p>
      </div>
      <div className="silly-scene" ref={ref}>
        <div className="claim"><p>The shop says</p><svg viewBox="0 0 40 40" width="64" aria-hidden="true"><ShirtShape /></svg><strong>{silly.claimed}</strong></div>
        <svg className="silly-agent" viewBox="-80 -240 240 240" overflow="visible" aria-hidden="true"><AgentShape hand="holds" /></svg>
        <div className="screen">
          <p>Her screen shows</p>
          <svg viewBox="0 0 224 92" aria-hidden="true">{Array.from({ length: silly.shirts }, (_, i) => <g key={i} className="shirt" style={{ transitionDelay: `${1.5 + i * 0.07}s` }}><g transform={`translate(${(i % 5) * 46} ${Math.floor(i / 5) * 48})`}><ShirtShape /></g></g>)}</svg>
          <strong>{silly.real}</strong>
          <div className="keys" aria-hidden="true"><span>Approve</span><span>No</span></div>
        </div>
      </div>
      <div className="why-sea" aria-hidden="true"><Waterline color="var(--paper)" /></div>
      <p className="silly-end">Nothing is paid until she approves.</p>
    </section>
  )
}
