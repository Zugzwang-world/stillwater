// The contract holds the money where everybody can see it. The ten ways an order can end are the ones
// practice/endings.ts plays from start to finish on a practice copy of Arbitrum One.
import { useState } from 'react'
import { Coin, Mirror, Person, Sala, ShopHouse } from '../art.tsx'
import { M, price } from '../data.ts'
import type { Room, RoomProps } from '../Layers.tsx'
import { sealTones } from '../World.tsx'
import { Back, Line, useArrival } from './parts.tsx'

type To = 'ana' | 'shop' | 'split'
const endings: [string, To][] = [
  ['The shop never packs anything.', 'ana'],
  ["The shop's own packing record says size L.", 'ana'],
  ['The jurors say it does not match, and the shop accepts.', 'ana'],
  ['The same ruling, and nobody accepts or appeals.', 'ana'],
  ['The shop refunds before any ruling.', 'ana'],
  ['The jurors refuse to rule, and both sides accept.', 'split'],
  ['The shirt matches, and Ana says it arrived.', 'shop'],
  ['The shirt matches, and Ana forgets to say so.', 'shop'],
  ['The shirt is a true M, and Ana dislikes the fit.', 'shop'],
  ['Ana sealed a wrong number, and the shirt is right.', 'shop'],
]
const groups: [To, string][] = [['ana', 'Back to Ana'], ['split', 'Half each'], ['shop', 'To the shop']]
const half = (Number(M.offer.price / 2n) / 1e6).toFixed(2)
const seat = (w: number, h: number, tall: boolean) => (tall ? { x: w / 2, y: h * 0.58, k: 1 } : { x: w * 0.53, y: h * 0.58, k: 1.72 })

function View({ w, h, tall, on }: RoomProps) {
  const [pick, setPick] = useState<number | null>(null)
  const [round, setRound] = useState(0)
  const [auto, setAuto] = useState(true)
  const choose = (i: number) => { setPick(i); setRound((r) => r + 1) }
  useArrival(on, () => {
    if (!auto) return
    let i = 0
    const next = () => { choose([6, 1, 2, 5][i % 4]); i++ }
    const first = setTimeout(next, 700), loop = setInterval(() => { if (i < 4) next() }, 3400)
    return () => { clearTimeout(first); clearInterval(loop) }
  })
  const at = seat(w, h, tall), hall = { x: at.x, y: at.y - 92 * at.k }
  const ana = tall ? { x: 42, y: at.y, k: 0.78 } : { x: w * 0.245, y: at.y, k: 1.2 }, shop = tall ? { x: w - 34, y: at.y, k: 0.5 } : { x: w * 0.88, y: at.y, k: 1.12 }
  const end = pick === null ? null : endings[pick], r = tall ? 30 : 32 * at.k
  const goals: Record<'ana' | 'shop', [number, number]> = { ana: [ana.x + 20 * ana.k, ana.y - 210 * ana.k], shop: [shop.x - (tall ? 26 : 30), shop.y - 250 * shop.k] }
  const fly = (to: 'ana' | 'shop', text: string, small?: boolean) => (
    <g key={`${round}${to}`} className="r-pay" style={{ '--x0': `${hall.x}px`, '--y0': `${hall.y}px`, '--x1': `${goals[to][0]}px`, '--y1': `${goals[to][1]}px`, '--my': `${Math.min(hall.y, goals[to][1]) - (tall ? 70 : 150)}px`, '--mx': `${(hall.x + goals[to][0]) / 2}px` } as never}><Coin r={small ? r * 0.8 : r} text={text} half={small} /></g>
  )
  const Dots = ({ to }: { to: To }) => <>{endings.map(([words, where], i) => where === to && <button key={i} type="button" role="radio" aria-checked={pick === i} aria-label={words} className="r-dot" onClick={() => { setAuto(false); choose(i) }}><i /></button>)}</>
  return (
    <>
      <svg className="room-svg" viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
        <Back w={w} h={h} line={at.y} />
        <g transform={`translate(${at.x} ${at.y}) scale(${at.k})`}><Mirror depth={tall ? 26 : 30}><Sala plain /></Mirror></g>
        <rect x={-40} y={ana.y - 15 * ana.k} width={ana.x + 60 * ana.k + 40} height={9 * ana.k} fill="var(--ink)" />
        <g transform={`translate(${ana.x} ${ana.y - 12 * ana.k}) scale(${ana.k})`} className="r-glad" data-on={end && end[1] !== 'shop' ? '' : undefined}><Person /></g>
        <g transform={`translate(${shop.x} ${shop.y}) scale(${shop.k})`}><ShopHouse /></g>
        <g transform={`translate(${at.x} ${at.y}) scale(${at.k})`}><Sala seals={sealTones} coin={<path d="M0 -128 V-156" stroke="var(--ink)" strokeWidth="2.5" />} /></g>
        <Line w={w} y={at.y} />
        {end ? (end[1] === 'split' ? <>{fly('ana', half, true)}{fly('shop', half, true)}</> : fly(end[1], price)) : <g transform={`translate(${hall.x} ${hall.y})`}><Coin r={r} text={price} /></g>}
      </svg>
      <div className="r-ends" style={{ top: at.y + (tall ? 34 : 56) }}>
        <p className="r-big on" key={round} aria-live="polite">{end ? end[0] : 'The money waits here.'}</p>
        <div className="r-dots" role="radiogroup" aria-label="Ten ways an order can end">
          {groups.map(([to, words]) => <div key={to} data-on={end?.[1] === to || undefined}><div><Dots to={to} /></div><span>{words}</span></div>)}
        </div>
      </div>
    </>
  )
}
export const Contract: Room = { seat, from: (p) => p.sala, View }
