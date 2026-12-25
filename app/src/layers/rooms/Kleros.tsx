// The visitor votes as three jurors. Votes stay sealed until all three are in, the most votes decide,
// a tie means that the jurors refuse to rule, and the contract moves the money by the ruling.
import { useEffect, useState, useRef } from 'react'
import { Chart, Coin, Juror, Mirror, PanShirt, Person, Scales } from '../art.tsx'
import { House } from '../House.tsx'
import { M, price } from '../data.ts'
import type { Room, RoomProps } from '../Layers.tsx'
import { OneFish } from '../World.tsx'
import { Back, Line, Pick, useArrival } from './parts.tsx'

type Vote = 0 | 1 | 2 // as in Deal.sol: refuses, the shop kept its promise, it did not
const words: Record<Vote, string> = { 1: 'It matches', 2: 'It does not', 0: 'Refuse' }
const rulings: Record<Vote, string> = { 1: `The shirt matches. The shop gets ${price} USDC.`, 2: `The shirt does not match. Ana gets ${price} USDC back.`, 0: 'No clear ruling. Each side gets half.' }
const [low, high] = M.offer.pledge.match(/chest (\d+) to (\d+) cm/)!.slice(1).map(Number)
const count = (votes: Vote[]): Vote => {
  const many = ([0, 1, 2] as Vote[]).map((v) => votes.filter((x) => x === v).length), most = Math.max(...many)
  return many.filter((m) => m === most).length > 1 ? 0 : (many.indexOf(most) as Vote)
}
const seat = (w: number, h: number, tall: boolean) => (tall ? { x: w / 2, y: h * 0.43, k: 0.86 } : { x: w * 0.6, y: h * 0.56, k: 1.66 })
const half = (Number(M.offer.price / 2n) / 1e6).toFixed(2)

function View({ w, h, tall, on }: RoomProps) {
  const [shirt, setShirt] = useState<'99' | '108'>('99')
  const [votes, setVotes] = useState<(Vote | null)[]>([null, null, null])
  const [opened, setOpened] = useState(false)
  const [round, setRound] = useState(0)
  const [apart, setApart] = useState(false)
  const all = votes.every((v) => v !== null)
  const cast = (i: number, v: Vote) => { setOpened(false); setVotes((old) => old.map((x, j) => (j === i ? v : x))) }
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const hush = () => { timers.current.forEach(clearTimeout); timers.current = [] }
  /** Three simulated jurors look at the shirt on the scales, and vote on what it measures. */
  const hear = (cm: '99' | '108', wait: number) => { hush(); timers.current = [0, 1, 2].map((i) => setTimeout(() => cast(i, Number(cm) >= low && Number(cm) <= high ? 1 : 2), wait + i * 420)) }
  const bring = (cm: '99' | '108') => { if (cm === shirt) return; setShirt(cm); setOpened(false); setVotes([null, null, null]); hear(cm, 1100) } // a new shirt is a new case
  useArrival(on, () => {
    const t = setTimeout(() => setApart(true), 250)
    if (!all) hear(shirt, 1500)
    return () => { clearTimeout(t); hush() }
  })
  useEffect(() => { if (!all || opened) return; const t = setTimeout(() => { setOpened(true); setRound((r) => r + 1) }, 850); return () => clearTimeout(t) }, [all, opened, votes])
  const at = seat(w, h, tall), fits = Number(shirt) >= low && Number(shirt) <= high
  const ruling = opened && all ? count(votes as Vote[]) : null
  const ana = tall ? { x: 34, y: at.y, k: 0.66 } : { x: w * 0.23, y: at.y, k: 1.12 }, shop = tall ? { x: w - 26, y: at.y, k: 0.42 } : { x: w * 0.905, y: at.y, k: 0.86 }
  const jx = (i: number) => at.x + (i - 1) * (tall ? 62 : 226), jy = at.y + (tall ? 6 : 10), js = tall ? 1 : 1.42
  const home = (i: number) => `translate(${at.x + (i - 1) * 46 * at.k}px, ${at.y - 24 * at.k}px) scale(${0.92 * at.k})`
  const below = Math.max(at.y + 246, h * 0.845) // under the ballots, where no juror looks
  const start: [number, number] = [at.x, at.y - 200 * at.k]
  const fly = (to: 'ana' | 'shop', text: string, small?: boolean) => {
    const goal = to === 'ana' ? (tall ? [ana.x + 6, ana.y - 205 * ana.k] : [ana.x + 106, ana.y - 132 * ana.k]) : [shop.x - (tall ? 12 : 20), shop.y - 262 * shop.k]
    return <g key={`${round}${to}`} className="r-pay" style={{ '--x0': `${start[0]}px`, '--y0': `${start[1]}px`, '--x1': `${goal[0]}px`, '--y1': `${goal[1]}px`, '--mx': `${(start[0] + goal[0]) / 2}px`, '--my': `${Math.min(start[1], goal[1]) - (tall ? 10 : 24)}px` } as never}><Coin r={(tall ? 24 : 46) * (small ? 0.8 : 1)} text={text} half={small} /></g>
  }
  return (
    <>
      <svg className="room-svg" viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
        <Back w={w} h={h} line={at.y} />
        <g transform={`translate(${at.x} ${at.y}) scale(${at.k})`} opacity=".5"><Mirror depth={26} w={170}><Scales plain jurors={false} /></Mirror></g>
        <rect x={-40} y={ana.y - 15 * ana.k} width={ana.x + 60 * ana.k + 40} height={9 * ana.k} fill="var(--ink)" />
        <g transform={`translate(${ana.x} ${ana.y - 12 * ana.k}) scale(${ana.k})`}><Person /></g>
        <g transform={`translate(${shop.x} ${shop.y}) scale(${shop.k})`}><House /></g>
        <g transform={`translate(${at.x} ${at.y}) scale(${at.k})`}><Scales jurors={false} tilt={fits ? 0 : -7} left={<PanShirt wrong={!fits} />} right={<Chart />} /></g>
        <Line w={w} y={at.y} />
        {!tall && <g className="swim"><g transform={`translate(${at.x - 196} ${below})`} opacity=".9"><OneFish name="chest" w={84} /></g></g>}
        {[0, 1, 2].map((i) => <g key={i} className="r-juror" style={{ transform: apart ? `translate(${jx(i)}px, ${jy}px) scale(${js})` : home(i), transitionDelay: `${i * 70}ms` }}>
          <ellipse cy="1" rx="34" ry="5" fill="var(--ink)" opacity={apart ? 1 : 0} />
          <Juror tone={['var(--sky-hour)', 'var(--water)', 'var(--sky-hour)'][i]} head="var(--on-water-soft)" />
          <g className="r-vote" data-in={votes[i] !== null || undefined} data-open={opened || undefined}>
            <path d="M0 -21 L21 0 L0 21 L-21 0 Z" fill={opened ? 'var(--paper)' : 'var(--water)'} stroke={opened ? 'none' : 'var(--paper)'} strokeWidth="4" />
            {!opened && <path d="M-7 0 V9 H7 V0 Z M-4 0 V-4 a4 4 0 0 1 8 0 V0" fill="var(--paper)" stroke="var(--paper)" strokeWidth="2.4" fillOpacity="0" />}
            {opened && <path d={votes[i] === 1 ? 'M-9 0 L-2 7 L10 -7' : votes[i] === 2 ? 'M-7 -7 L7 7 M7 -7 L-7 7' : 'M-8 0 H8'} stroke={votes[i] === 2 ? 'var(--leak)' : 'var(--proof-2)'} strokeWidth="5" fill="none" />}
          </g>
        </g>)}
        {ruling !== null && (ruling === 0 ? <>{fly('ana', half, true)}{fly('shop', half, true)}</> : fly(ruling === 1 ? 'shop' : 'ana', price))}
      </svg>
      {[0, 1, 2].map((i) => (
        <div key={i} className="r-ballot" role="radiogroup" aria-label={`Juror ${i + 1}`} data-on={apart || undefined} style={{ left: tall ? w / 6 + (i * w) / 3 + (1 - i) * 5 : jx(i), top: jy + (tall ? 18 : 30), width: tall ? w / 3 - 18 : 206 }}>
          {([1, 2, 0] as Vote[]).map((v) => <button key={v} type="button" role="radio" aria-checked={votes[i] === v} onClick={() => { hush(); cast(i, v) }}>{words[v]}</button>)}
        </div>
      ))}
      <div className="r-court" style={tall ? { left: 22, right: 22, top: h * 0.72 } : { left: 80, top: at.y + 48, width: 400 }}>
        <p className="r-big on" key={`${ruling}${round}`} aria-live="polite">{ruling === null ? (votes.some((v) => v !== null) ? 'The votes are sealed.' : 'Vote as all three jurors.') : rulings[ruling]}</p>
        <Pick<'99' | '108'> label="The delivered shirt" value={shirt} onPick={bring} options={[['99', 'It measures 99 cm'], ['108', 'It measures 108 cm']]} />
        <p className="r-note">The chart says {low} to {high} cm. {tall ? 'Simulated jurors.' : 'On the practice copy the jurors are simulated.'}</p>
      </div>
      {!tall && <p className="r-note r-below" style={{ left: at.x - 138, top: below - 13 }}>Her exact measurements stay below.</p>}
    </>
  )
}
export const Kleros: Room = { seat, from: (p) => p.scales, View }
