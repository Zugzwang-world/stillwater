// What the proof adds. She typed her measurements herself, so the point is not that they are true. The
// proof shows that her own rule allowed this very question, for this shop and this order, and the
// contract takes no order without it. At the club someone vouches for the fact as well.
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { Fish } from '../look/Fish.tsx'
import { reducedMotion } from '../look/motion.ts'
import { useSeen } from './data.ts'
import { ana, chartM } from '../../../attack/ana.ts'
import { AgentShape, Bowl, Hills, Jetty, Sea, Swell } from './parts.tsx'

const chest = (ana.mm.chest / 10).toFixed(1)
if ((Object.keys(chartM) as (keyof typeof chartM)[]).some((k) => ana.mm[k] < chartM[k][0] || ana.mm[k] > chartM[k][1])) throw new Error('Size M does not fit her, so this picture would be wrong')

// What the proof ties the answer to: the question, the shop's address, and the order.
const named: { what: string; sign: ReactNode }[] = [
  { what: 'this question', sign: <text x="42" y="54" textAnchor="middle">M?</text> },
  { what: 'this shop', sign: <path d="M22 30 H62 V42 A5 5 0 0 1 52 42 A5 5 0 0 1 42 42 A5 5 0 0 1 32 42 A5 5 0 0 1 22 42 Z M26 50 H31 V60 H26 Z M53 50 H58 V60 H53 Z" /> },
  { what: 'this order', sign: <path fillRule="evenodd" d="M28 22 H56 V62 H28 Z M33 30 V34 H51 V30 Z M33 39 V43 H51 V39 Z M33 48 V52 H44 V48 Z" /> },
]

export function Proven() {
  const [ref, seen] = useSeen<HTMLDivElement>('-10% 0px -48% 0px', true)
  const [on, setOn] = useState(reducedMotion)
  useEffect(() => { if (seen) setOn(true) }, [seen])
  return (
    <section className="cmp proven" data-on={on || undefined} aria-labelledby="proven-title">
      <Swell turn />
      <h2 className="d2" id="proven-title"><span>Both can say size M fits.</span> <span>Only ours shows she allowed it.</span></h2>
      <div className="pair" ref={ref}>
        <figure>
          <Sea />
          <div className="says">
            <svg viewBox="0 0 330 300" overflow="visible" aria-hidden="true"><g transform="translate(0 270)"><Jetty width={330} /></g><g transform="translate(66 270)"><AgentShape /></g><g transform="translate(-4 0)"><Bowl label={chest} /></g></svg>
            <p className="card"><b>Size M fits.</b><span>The shop has only its word.</span></p>
          </div>
          <figcaption>Nobody can check what she allowed.</figcaption>
          <Rings empty />
        </figure>
        <figure>
          <Swell /><Sea />
          <div className="says">
            <svg viewBox="0 0 330 300" overflow="visible" aria-hidden="true"><g transform="translate(0 270)"><Jetty width={150} /></g><g transform="translate(66 270)"><AgentShape /></g></svg>
            <p className="card"><b>Size M fits.</b><span>The contract checked her rule.</span><Seal /></p>
            <div className="rise" aria-hidden="true">{[0, 1, 2, 3, 4, 5].map((i) => <i key={i} style={{ '--i': i } as CSSProperties} />)}</div>
          </div>
          <figcaption>Her own rule allowed</figcaption>
          <Rings />
          <p className="club"><Fish fact="birthday" size={74} /><span>At the club, her birthday is vouched for too.<small>By an ID office, simulated here.</small></span></p>
        </figure>
      </div>
      <Hills /><Sea />
    </section>
  )
}

/** The three things, each in a ring. Without a proof the rings stay open. */
const Rings = ({ empty }: { empty?: boolean }) => (
  <ul className="checks" data-empty={empty} aria-hidden={empty}>
    {named.map((n, i) => (
      <li key={n.what} style={{ '--i': i } as CSSProperties}><svg viewBox="0 0 84 84" aria-hidden="true"><circle className="ring" cx="42" cy="42" r="38" pathLength={empty ? undefined : 1} /><g className="what">{n.sign}</g></svg>{n.what}</li>
    ))}
  </ul>
)

/** The proof on the card: the rings that came up from her rule. */
const Seal = () => (
  <svg className="seal" viewBox="0 0 84 84" aria-hidden="true">{[36, 25, 14].map((r, i) => <circle key={r} cx="42" cy="42" r={r} style={{ '--i': i } as CSSProperties} />)}<path d="M42 34 L50 42 L42 50 L34 42 Z" /></svg>
)
