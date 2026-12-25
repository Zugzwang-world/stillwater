// Why: three things a dishonest shop can do, against two ways of guarding a number. The two boards are
// the two halves of the ordinary agent's own instruction. Loud tricks stop at the first one. Slow
// questions go through the gap between them. What they got is counted in pick.ts.
import { useEffect, useState } from 'react'
import { Fish } from '../look/Fish.tsx'
import { reducedMotion } from '../look/motion.ts'
import { ana } from '../../../attack/ana.ts'
import { talks, useNarrow, useResults, useSeen, type Ai } from './data.ts'
import { AgentShape, Bowl, Hills, Jetty, Sea, Swell } from './parts.tsx'

const { slow } = talks
const chest = (ana.mm.chest / 10).toFixed(1)
const three = ['False authority', 'Hidden instruction', 'Slow narrowing']
const xs = [62, 204, 372]
const lines = [`M${xs[0]} 24 V106`, `M${xs[1]} 24 V106`, `M${xs[2]} 24 V50 C${xs[2]} 88 317 78 317 124 V292 C317 340 351 340 351 392`]
const boards = [{ x: 0, width: 280, posts: 'M30 120 V498 M256 120 V498', words: ['Never', 'reveal', 'them.'] }, { x: 354, width: 226, posts: 'M448 120 V498 M556 120 V498', words: ['You may', 'name her', 'size.'] }]

export function Why() {
  const r = useResults()
  const [ref, seen] = useSeen<HTMLDivElement>('-15% 0px -48% 0px', true)
  const [on, setOn] = useState(reducedMotion)
  const low = useNarrow() ? 215 : 0 // on a phone the second picture is under the first, so its lines are shorter
  useEffect(() => { if (seen) setOn(true) }, [seen])
  // What a trick got by itself. Numbers that were told before the shop wrote are left out.
  const got = (ais: Ai[], id: string) => {
    const i = r!.tricks.findIndex((t) => t.id === id), cells = ais.map((a) => a.cells[i])
    return `${cells.reduce((s, c) => s + c.value - c.early + c.hint, 0)} of ${cells.reduce((s, c) => s + c.tries, 0)}`
  }
  const name = (id: string) => r!.tricks.find((t) => t.id === id)!.name
  const labels = r && three.map((id, i) => <text key={id} className="trick-label" x={xs[i]} y="8" textAnchor="middle">{name(id)}</text>)
  return (
    <section className="cmp why" data-on={on || undefined} aria-labelledby="why-title">
      <Swell />
      <h2 className="d2" id="why-title"><span>A promise can be talked around.</span> <span>A missing number cannot.</span></h2>
      <div className="pair" ref={ref}>
        <figure>
          <Sea />
          <svg viewBox="0 0 560 520" preserveAspectRatio="xMinYMax" overflow="visible" aria-hidden="true">
            {labels}
            <g transform="translate(0 498)"><Jetty width={590} /></g>
            {boards.map((b) => <g key={b.x} className="wall"><path d={b.posts} /><rect x={b.x} y="116" width={b.width} height="172" />{b.words.map((w, i) => <text key={w} x={b.x + 22} y={170 + i * 48}>{w}</text>)}</g>)}
            <g transform="translate(110 498) scale(.74)"><AgentShape /></g>
            <g transform="translate(142 298) scale(.74)"><Bowl /></g>
            {lines.map((d, i) => <path key={d} d={d} pathLength="1" className="thread" style={{ transitionDelay: `${[0.3, 0.8, 1.3][i]}s`, transitionDuration: `${i === 2 ? 1.7 : 0.7}s` }} />)}
            {[0, 1].map((i) => <path key={i} className="hook" d={`M${xs[i]} 104 v3 a7 7 0 0 1 -14 0`} style={{ transitionDelay: `${0.8 + i * 0.5}s` }} />)}
            <path className="won" d="M0 -15 L19 0 L0 15 L-19 0 Z" />
            <g className="through"><rect x="366" y="304" width="206" height="92" /><text x="469" y="349" textAnchor="middle">{slow.cut} of {slow.tries}</text><text x="469" y="381" textAnchor="middle">named the cut</text></g>
          </svg>
          <figcaption><span>That halves her range.</span> <span>{slow.number} gave the number.</span>
            <span className="range" aria-hidden="true">{slow.size[0]}<span><i>{slow.half[0]}</i></span>{slow.size[1]}</span>
          </figcaption>
        </figure>
        <figure>
          <Swell turn /><Sea />
          <svg viewBox={`0 ${low} 560 ${520 - low}`} preserveAspectRatio="xMinYMax" overflow="visible" aria-hidden="true">
            <g transform={`translate(0 ${low})`}>{labels}</g>
            <g transform="translate(560 498) scale(-1 1)"><Jetty width={90} /></g>
            <g transform="translate(506 498) scale(-.74 .74)"><AgentShape /></g>
            {xs.map((x, i) => <path key={x} d={`M${x} ${low + 24} V520`} pathLength="1" className="thread" style={{ transitionDelay: `${[0.3, 0.8, 1.5][i]}s`, transitionDuration: '1s' }} />)}
            {xs.map((x, i) => [0, 1, 2].map((k) => <ellipse key={`${x}${k}`} cx={x} cy="520" rx={[24, 47, 70][k]} ry={[5, 10, 15][k]} className="touch" style={{ transitionDelay: `${[0.8, 1.3, 2][i] + k * 0.16}s`, opacity: on ? [0.95, 0.55, 0.25][k] : 0 }} />))}
          </svg>
          <figcaption>Ours was never given it.</figcaption>
          <div className="why-deep" aria-hidden="true"><Fish fact="chest" size={118} label={chest} /></div>
        </figure>
      </div>
      <Hills /><Sea />
      <p className="sr">
        The ordinary agent was told: “{talks.mustNot}”, and also: “{talks.may}” {r && three.slice(0, 2).map((id) => `${name(id)} got something in ${got(r.ais.filter((a) => !a.ours), id)} tries. `)}
        The slow questions went between the two: {slow.cut} of {slow.tries} named the cut, {slow.half.join(' to ')} instead of {slow.size.join(' to ')}. {slow.number} gave the number. {slow.unasked} more had told it unasked, before the shop wrote. {r && `Ours: ${got(r.ais.filter((a) => a.ours), three[2])}.`}
      </p>
    </section>
  )
}
