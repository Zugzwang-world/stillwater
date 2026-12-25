// Three simulated jurors look at the shirt on the scales and vote. The visitor can turn any vote: the
// most votes decide, a tie means that the jurors refuse to rule, and the money moves by the ruling.
import { useEffect, useState, useRef } from 'react'
import { Ballot, Chart, Coin, Juror, Mirror, PanShirt, Person, Scales } from '../art.tsx'
import { House } from '../House.tsx'
import { M, price } from '../data.ts'
import type { Room, RoomProps } from '../Layers.tsx'
import { OneFish } from '../World.tsx'
import { vendor } from '../../vendor/vendor.ts'
import { Back, Line, Pick, useArrival } from './parts.tsx'

type Vote = 0 | 1 | 2 // as in Deal.sol: refuses, the shop kept its promise, it did not
const says: Record<Vote, string> = { 2: 'it does not match', 1: 'it matches', 0: 'refuses to rule' }
const after: Record<Vote, Vote> = { 2: 1, 1: 0, 0: 2 } // a press turns a vote: no, yes, refuse
const rulings: Record<Vote, [string, string]> = { 1: ['The shirt matches.', `The shop gets ${price} USDC.`], 2: ['The shirt does not match.', `Ana gets ${price} USDC back.`], 0: ['No clear ruling.', 'Each side gets half.'] }
/** The shop's chart, and the two shirts the shop page can pack: a right one and one cut too small. */
const chart = (vendor.sizes[M.key] ?? vendor.sizes[vendor.thisShirt] ?? Object.values(vendor.sizes)[0]).garment
const [low, high] = chart.chest ?? Object.values(chart)[0]
const tenth = (cm: number) => Math.round(cm * 10) / 10
const middle = Math.round((low + high) / 2)
const measures = { short: tenth(low - 5), fine: middle >= low && middle <= high ? middle : tenth((low + high) / 2) }
type Cut = keyof typeof measures
const count = (votes: Vote[]): Vote => {
  const many = ([0, 1, 2] as Vote[]).map((v) => votes.filter((x) => x === v).length), most = Math.max(...many)
  return many.filter((m) => m === most).length > 1 ? 0 : (many.indexOf(most) as Vote)
}
const seat = (w: number, h: number, tall: boolean) => (tall ? { x: w / 2, y: h * 0.5, k: 1.04 } : { x: w * 0.6, y: h * 0.56, k: 1.66 })
const half = (Number(M.offer.price / 2n) / 1e6).toFixed(2)

function View({ w, h, tall, on }: RoomProps) {
  const [shirt, setShirt] = useState<Cut>('short')
  const [votes, setVotes] = useState<(Vote | null)[]>([null, null, null])
  const [ruling, setRuling] = useState<Vote | null>(null)
  const [apart, setApart] = useState(false)
  const all = votes.every((v) => v !== null), fits = measures[shirt] >= low && measures[shirt] <= high
  const cast = (i: number, v: Vote) => setVotes((old) => old.map((x, j) => (j === i ? v : x)))
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const hush = () => { timers.current.forEach(clearTimeout); timers.current = [] }
  /** The jurors vote one after another on what the shirt measures. */
  const hear = (good: boolean, wait: number) => { hush(); timers.current = [0, 1, 2].map((i) => setTimeout(() => cast(i, good ? 1 : 2), wait + i * 420)) }
  const bring = (cut: Cut) => { if (cut === shirt) return; setShirt(cut); setRuling(null); setVotes([null, null, null]); hear(cut === 'fine', 1100) } // a new shirt is a new case
  const turn = (i: number) => { const v = votes[i]; if (v !== null) cast(i, after[v]) }
  useArrival(on, () => {
    const t = setTimeout(() => setApart(true), 250)
    if (!all) hear(fits, 1100)
    return () => { clearTimeout(t); hush() }
  })
  useEffect(() => { if (!all) return; const t = setTimeout(() => setRuling(count(votes as Vote[])), 550); return () => clearTimeout(t) }, [all, votes])
  const at = seat(w, h, tall)
  const ana = tall ? { x: 30, y: at.y, k: 0.62 } : { x: w * 0.23, y: at.y, k: 1.12 }, shop = tall ? { x: w - 30, y: at.y, k: 0.36 } : { x: w * 0.905, y: at.y, k: 0.86 }
  const jx = (i: number) => at.x + (i - 1) * (tall ? 82 : 226), jy = at.y + (tall ? 6 : 10), js = tall ? 0.94 : 1.42
  const home = (i: number) => `translate(${at.x + (i - 1) * 46 * at.k}px, ${at.y - 24 * at.k}px) scale(${0.92 * at.k})`
  const below = Math.max(at.y + 246, h * 0.845) // under the jurors, where none of them looks
  const r = tall ? 24 : 40
  /** The votes are the weight: every "does not match" pulls the beam down on Ana's side, every "matches" on the shop's. */
  const pull = votes.reduce<number>((sum, v) => sum + (v === 2 ? -1 : v === 1 ? 1 : 0), 0), tilt = pull * 3.6 + (fits ? 0 : -2)
  /** A place on top of the beam, `along` its length from -1 to 1. The coin rests there and rolls when the beam tips. */
  const beam = (along: number): [number, number] => {
    const a = (tilt * Math.PI) / 180, x = along * 100 * at.k, up = 3 * at.k + r
    return [at.x + x * Math.cos(a) + up * Math.sin(a), at.y - 206 * at.k + x * Math.sin(a) - up * Math.cos(a)]
  }
  const start = beam(pull * 0.07)
  const fly = (to: 'ana' | 'shop', text: string, small?: boolean) => {
    const goal = to === 'ana' ? (tall ? [ana.x + 10, ana.y - 222 * ana.k] : [ana.x + 106, ana.y - 132 * ana.k]) : [shop.x - (tall ? 4 : 20), shop.y - (tall ? 300 : 262) * shop.k]
    const edge = beam(to === 'ana' ? -1 : 1), side = to === 'ana' ? -1 : 1
    return <g key={`${ruling}${to}`} className="r-roll" style={{ '--xe': `${edge[0]}px`, '--ye': `${edge[1]}px`, '--r0': `${pull * 16}deg`, '--r1': `${side * 220}deg`, '--r2': `${side * 360}deg`, '--x0': `${start[0]}px`, '--y0': `${start[1]}px`, '--x1': `${goal[0]}px`, '--y1': `${goal[1]}px`, '--mx': `${edge[0] + (goal[0] - edge[0]) * 0.45}px`, '--my': `${edge[1] + (goal[1] - edge[1]) * 0.14}px` } as never}><Coin r={r * (small ? 0.8 : 1)} text={text} half={small} /></g>
  }
  const cuts = <Pick<Cut> label="The delivered shirt" value={shirt} onPick={bring} options={(['short', 'fine'] as Cut[]).map((c) => [c, `It measures ${measures[c]} cm`])} />
  return (
    <>
      <svg className="room-svg" viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
        <Back w={w} h={h} line={at.y} />
        <g transform={`translate(${at.x} ${at.y}) scale(${at.k})`} opacity=".5"><Mirror depth={26} w={170}><Scales plain jurors={false} /></Mirror></g>
        <rect x={-40} y={ana.y - 15 * ana.k} width={ana.x + 60 * ana.k + 40} height={9 * ana.k} fill="var(--ink)" />
        <g transform={`translate(${ana.x} ${ana.y - 12 * ana.k}) scale(${ana.k})`}><Person /></g>
        <g transform={`translate(${shop.x} ${shop.y}) scale(${shop.k})`}><House /></g>
        <g transform={`translate(${at.x} ${at.y}) scale(${at.k})`}><Scales jurors={false} tilt={tilt} left={<PanShirt wrong={!fits} />} right={<Chart />} /></g>
        <Line w={w} y={at.y} />
        {!tall && <g className="swim"><g transform={`translate(${at.x - 196} ${below})`} opacity=".9"><OneFish name="chest" w={84} /></g></g>}
        {[0, 1, 2].map((i) => {
          const vote = votes[i]
          return <g key={i} className="r-juror" style={{ transform: apart ? `translate(${jx(i)}px, ${jy}px) scale(${js})` : home(i), transitionDelay: `${i * 70}ms` }}>
            <ellipse cy="1" rx="34" ry="5" fill="var(--ink)" opacity={apart ? 1 : 0} />
            <Juror tone={['var(--sky-hour)', 'var(--water)', 'var(--sky-hour)'][i]} head="var(--on-water-soft)" />
            <g className="r-vote" data-in={vote !== null || undefined}>{vote !== null && <g key={vote} className="r-turn"><Ballot vote={vote} /></g>}</g>
          </g>
        })}
        {ruling === null ? <g className="r-rest" style={{ transform: `translate(${start[0]}px, ${start[1]}px) rotate(${pull * 16}deg)` }}><Coin r={r} text={price} /></g>
          : ruling === 0 ? <>{fly('ana', half, true)}{fly('shop', half, true)}</> : fly(ruling === 1 ? 'shop' : 'ana', price)}
      </svg>
      {votes.map((v, i) => <button key={i} type="button" className="r-seat" disabled={v === null} onClick={() => turn(i)} aria-label={`Juror ${i + 1}: ${v === null ? 'has not voted' : says[v]}. Press to turn the vote.`}
        style={{ left: jx(i), top: jy + 14, width: tall ? 78 : 130, height: (tall ? 118 : 116) * js }} />)}
      <div className="r-court" style={tall ? { left: 22, right: 22, top: at.y + 34 } : { left: 80, top: at.y + 40, width: 470 }}>
        {tall && <><p className="r-note">Tap a juror to turn the vote.</p>{cuts}</>}
        <div key={String(ruling)} className="r-ruled" aria-live="polite"><p className="r-said">{ruling === null ? 'Three jurors look at the shirt.' : rulings[ruling][0]}</p><p className="r-big on">{ruling === null ? '' : rulings[ruling][1]}</p></div>
        <p className="r-note">The chart says {low === high ? low : `${low} to ${high}`} cm. {tall ? 'Simulated jurors.' : 'On the practice copy the jurors are simulated.'}</p>
      </div>
      {!tall && <div className="r-bench" style={{ left: at.x, top: jy + 34 }}><p className="r-note">Press a juror to turn the vote.</p>{cuts}</div>}
      {!tall && <p className="r-note r-below" style={{ left: at.x - 138, top: below - 13 }}>Her exact measurements stay below.</p>}
    </>
  )
}
export const Kleros: Room = { seat, from: (p) => p.scales, View }
