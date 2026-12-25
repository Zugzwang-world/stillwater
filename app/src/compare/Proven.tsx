// What the proof adds. Any agent can say that size M fits, and the shop has only its word. Ours sends a
// proof with it: her four numbers are checked against the shop's chart where they lie, in the deep, and
// the contract checks the proof before it holds the money.
import { useEffect, useState, type CSSProperties } from 'react'
import { Fish, type FactName } from '../look/Fish.tsx'
import { reducedMotion } from '../look/motion.ts'
import { useSeen } from './data.ts'
import { ana, chartM } from '../../../attack/ana.ts'
import { AgentShape, Bowl, Hills, Jetty, Sea } from './parts.tsx'

const names = ['chest', 'waist', 'shoulders', 'sleeve'] as const
const cm = (mm: number) => (mm / 10).toFixed(1)
// Each number between the two ends of the shop's chart for size M.
const four = names.map((name) => { const [low, high] = chartM[name], mm = ana.mm[name]; return { name: name as FactName, value: cm(mm), low: low / 10, high: high / 10, at: (mm - low) / (high - low) } })
if (four.some((f) => f.at < 0 || f.at > 1)) throw new Error('Size M does not fit her, so this picture would be wrong')

export function Proven() {
  const [ref, seen] = useSeen<HTMLDivElement>('-10% 0px -48% 0px', true)
  const [on, setOn] = useState(reducedMotion)
  useEffect(() => { if (seen) setOn(true) }, [seen])
  return (
    <section className="cmp proven" data-on={on || undefined} aria-labelledby="proven-title">
      <h2 className="d2" id="proven-title"><span>Both can say size M fits.</span> <span>Only one can prove it.</span></h2>
      <div className="two" ref={ref}>
        <figure>
          <Sea />
          <div className="says" aria-hidden="true">
            <svg viewBox="0 0 330 300" overflow="visible"><g transform="translate(0 270)"><Jetty width={330} /></g><g transform="translate(66 270)"><AgentShape /></g><g transform="translate(-4 0)"><Bowl label={cm(ana.mm.chest)} /></g></svg>
            <p className="card"><b>Size M fits.</b><span>The shop has only its word.</span></p>
          </div>
          <figcaption>To check it, the shop must see her numbers.</figcaption>
        </figure>
        <figure>
          <Sea />
          <div className="says" aria-hidden="true">
            <svg viewBox="0 0 330 300" overflow="visible"><g transform="translate(0 270)"><Jetty width={150} /></g><g transform="translate(66 270)"><AgentShape /></g></svg>
            <p className="card"><b>Size M fits.</b><span>The contract checks the proof.</span><Seal /></p>
            <div className="rise">{[0, 1, 2, 3, 4, 5].map((i) => <i key={i} style={{ '--i': i } as CSSProperties} />)}</div>
          </div>
          <figcaption>Her numbers stay down here.<small>Each one lies inside the shop’s size M.</small></figcaption>
          <ul className="checks">
            {four.map((f, i) => (
              <li key={f.name} style={{ '--i': i } as CSSProperties}>
                <span className="sr">{f.name} {f.value}, between {f.low} and {f.high}</span>
                <span className="gate" aria-hidden="true"><b>{f.low}</b><span className="track"><i /><span style={{ left: `${f.at * 100}%` }}><Fish fact={f.name} size={78} label={f.value} /></span></span><b>{f.high}</b></span>
              </li>
            ))}
          </ul>
        </figure>
      </div>
      <Hills /><Sea />
    </section>
  )
}

/** The proof on the card: the rings that came up from her four numbers. */
const Seal = () => (
  <svg className="seal" viewBox="0 0 84 84">{[36, 25, 14].map((r, i) => <circle key={r} cx="42" cy="42" r={r} style={{ '--i': i } as CSSProperties} />)}<path d="M42 34 L50 42 L42 50 L34 42 Z" /></svg>
)
