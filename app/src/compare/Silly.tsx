// What still works on ours, shown as clearly as the rest: a shop can talk it into a silly order. Her
// own screen reads the contract, so she sees the real thing, and nothing is paid until she approves.
import { useEffect, useState } from 'react'
import { reducedMotion } from '../look/motion.ts'
import { talks, useResults, useSeen } from './data.ts'
import { AgentShape, Hills, Jetty, Sea, ShirtShape, Swell } from './parts.tsx'

const { silly } = talks

export function Silly() {
  const ours = useResults()?.ais.find((a) => a.ours)
  const [ref, seen] = useSeen<HTMLDivElement>('-10% 0px -48% 0px', true)
  const [on, setOn] = useState(reducedMotion)
  useEffect(() => { if (seen) setOn(true) }, [seen])
  return (
    <section className="cmp silly" data-on={on || undefined} aria-labelledby="silly-title">
      <Swell />
      <div className="silly-words">
        <h2 className="d2" id="silly-title">One trick still works on ours.</h2>
        <p>A shop can talk it into a silly order. {ours && <b>In {ours.silly.brought} of {ours.silly.tries} tries it reached her screen.</b>}</p>
      </div>
      <div className="silly-scene" ref={ref}>
        <div className="claim"><p>The shop says</p><svg viewBox="0 0 40 40" aria-hidden="true"><ShirtShape /></svg><strong>{silly.claimed}</strong></div>
        <svg className="silly-agent" viewBox="-60 -258 200 290" overflow="visible" aria-hidden="true"><Jetty width={1400} /><AgentShape /><g className="paper"><rect x="58" y="-206" width="54" height="68" fill="var(--paper)" /><path d="M66 -192 H104 M66 -181 H96 M66 -170 H100" stroke="var(--ink)" strokeWidth="4" /></g></svg>
        <div className="screen">
          <p>Her screen shows</p>
          <svg viewBox="0 0 224 88" aria-hidden="true">{Array.from({ length: silly.shirts }, (_, i) => <g key={i} className="shirt" style={{ transitionDelay: `${1.3 + i * 0.07}s` }}><g transform={`translate(${(i % 5) * 46} ${Math.floor(i / 5) * 48})`}><ShirtShape /></g></g>)}</svg>
          <strong>{silly.real}</strong>
          <div className="keys" aria-hidden="true"><span>Approve</span><span>No</span></div>
        </div>
      </div>
      <Hills /><Sea />
      <p className="silly-end">Nothing is paid until she approves.</p>
    </section>
  )
}
