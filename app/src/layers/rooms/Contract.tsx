// The contract holds the money where everybody can see it. The ten ways an order can end are the ones
// practice/endings.ts plays from start to finish on a practice copy of Arbitrum One.
import { useRef, useState } from 'react'
import { reducedMotion } from '../../look/motion.ts'
import { Coin, Mirror, Person, Sala } from '../art.tsx'
import { House } from '../House.tsx'
import { M, price } from '../data.ts'
import { linenHouse } from '../../shops.ts'
import type { Room, RoomProps } from '../Layers.tsx'
import { sealTones } from '../World.tsx'
import { Back, Line, useArrival } from './parts.tsx'

type To = 'ana' | 'shop' | 'split'
const sizes = linenHouse.choices.map((c) => c.key), here = sizes.indexOf(M.key)
const other = sizes[here + 1] ?? sizes[here - 1] // the size a careless shop packs
const endings: [string, To][] = [
  ['The shop never packs anything.', 'ana'],
  [`The shop's own packing record says ${other ? `size ${other}` : 'another size'}.`, 'ana'],
  ['The jurors say it does not match, and the shop accepts.', 'ana'],
  ['The same ruling, and nobody accepts or appeals.', 'ana'],
  ['The shop refunds before any ruling.', 'ana'],
  ['The jurors refuse to rule, and both sides accept.', 'split'],
  ['The shirt matches, and Ana says it arrived.', 'shop'],
  ['The shirt matches, and Ana forgets to say so.', 'shop'],
  [`The shirt is a true ${M.key}, and Ana dislikes the fit.`, 'shop'],
  ['Ana sealed a wrong number, and the shirt is right.', 'shop'],
]
const groups: [To, string][] = [['ana', 'Back to Ana'], ['split', 'Half each'], ['shop', 'To the shop']]
const steps = ['The proof arrives.', 'The tag is unused.', 'The list is current.', 'The proof is valid.', 'The money waits here.'] // the order of the checks in Deal.sol
const half = (Number(M.offer.price / 2n) / 1e6).toFixed(2)
const seat = (w: number, h: number, tall: boolean) => (tall ? { x: w / 2, y: h * 0.58, k: 1 } : { x: w * 0.53, y: h * 0.645, k: 2.06 })

function View({ w, h, tall, on }: RoomProps) {
  const [pick, setPick] = useState<number | null>(null)
  const [round, setRound] = useState(0)
  const [auto, setAuto] = useState(true)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const [checked, setChecked] = useState(0) // how many of the three checks the proof has passed; 4 means that the money is in
  const choose = (i: number) => { setChecked(4); setPick(i); setRound((r) => r + 1) }
  useArrival(on, () => {
    if (!auto) return
    if (reducedMotion()) { setChecked(4); return }
    const t = checked === 4 ? [] : [1, 2, 3, 4].map((n) => setTimeout(() => setChecked(n), 500 + n * 780))
    const from = checked === 4 ? 700 : 6300
    ;[6, 1, 2, 5].forEach((e, i) => t.push(setTimeout(() => choose(e), from + i * 3400)))
    timers.current = t
    return () => t.forEach(clearTimeout)
  })
  const at = seat(w, h, tall), hall = { x: at.x, y: at.y - 92 * at.k }
  const ana = tall ? { x: 42, y: at.y, k: 0.78 } : { x: w * 0.225, y: at.y, k: 1.2 }, shop = tall ? { x: w - 34, y: at.y, k: 0.5 } : { x: w * 0.888, y: at.y, k: 1.06 }
  const end = pick === null ? null : endings[pick], r = tall ? 30 : 27 * at.k
  const goals: Record<'ana' | 'shop', [number, number]> = { ana: [ana.x + 20 * ana.k, ana.y - 210 * ana.k], shop: [shop.x - (tall ? 26 : 30), shop.y - 250 * shop.k] }
  const fly = (to: 'ana' | 'shop', text: string, small?: boolean) => (
    <g key={`${round}${to}`} className="r-pay" style={{ '--x0': `${hall.x}px`, '--y0': `${hall.y}px`, '--x1': `${goals[to][0]}px`, '--y1': `${goals[to][1]}px`, '--my': `${Math.min(hall.y, goals[to][1]) - (tall ? 70 : 150)}px`, '--mx': `${(hall.x + goals[to][0]) / 2}px` } as never}><Coin r={small ? r * 0.8 : r} text={text} half={small} /></g>
  )
  const Dots = ({ to }: { to: To }) => <>{endings.map(([words, where], i) => where === to && <button key={i} type="button" role="radio" aria-checked={pick === i} aria-label={words} className="r-dot" onClick={() => { timers.current.forEach(clearTimeout); setAuto(false); choose(i) }}><i /></button>)}</>
  return (
    <>
      <svg className="room-svg" viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
        <Back w={w} h={h} line={at.y} />
        <g transform={`translate(${at.x} ${at.y}) scale(${at.k})`}><Mirror depth={tall ? 26 : 30}><Sala plain /></Mirror></g>
        <rect x={-40} y={ana.y - 15 * ana.k} width={ana.x + 60 * ana.k + 40} height={9 * ana.k} fill="var(--ink)" />
        <g transform={`translate(${ana.x} ${ana.y - 12 * ana.k}) scale(${ana.k})`} className="r-glad" data-on={end && end[1] !== 'shop' ? '' : undefined}><Person /></g>
        <g transform={`translate(${shop.x} ${shop.y}) scale(${shop.k})`}><House /></g>
        <g transform={`translate(${at.x} ${at.y}) scale(${at.k})`}><Sala seals={sealTones} coin={<path d="M0 -128 V-156" stroke="var(--ink)" strokeWidth="2.5" />} /></g>
        {[-62, 0, 62].map((x, i) => <g key={x} transform={`translate(${at.x + x * at.k} ${at.y - 139 * at.k}) scale(${at.k})`}><path className="r-lamp" data-on={checked > i || undefined} d="M0 -9 L9 0 L0 9 L-9 0 Z" /></g>)}
        <Line w={w} y={at.y} />
        {end ? (end[1] === 'split' ? <>{fly('ana', half, true)}{fly('shop', half, true)}</> : fly(end[1], price)) : checked === 4 ? <g className="r-pay" style={{ '--x0': `${goals.ana[0]}px`, '--y0': `${goals.ana[1]}px`, '--x1': `${hall.x}px`, '--y1': `${hall.y}px`, '--mx': `${(goals.ana[0] + hall.x) / 2}px`, '--my': `${goals.ana[1] - (tall ? 50 : 60)}px` } as never}><Coin r={r} text={price} /></g>
          : <g transform={`translate(${goals.ana[0]} ${goals.ana[1]})`}><Coin r={r} text={price} /></g>}
        {on && checked < 4 && <g className="r-hand" data-done={checked === 3 || undefined} style={{ '--x0': `${at.x}px`, '--y0': `${at.y + (tall ? 90 : 170)}px`, '--x1': `${hall.x}px`, '--y1': `${hall.y}px` } as never}><g transform={`scale(${tall ? 0.8 : 1.5})`}><circle r="22" fill="none" stroke="var(--proof)" strokeWidth="5" /><path d="M0 -11 L11 0 L0 11 L-11 0 Z" fill="var(--proof)" /></g></g>}
      </svg>
      <div className="r-ends" style={{ top: at.y + (tall ? 34 : 74) }}>
        <p className="r-big on" key={`${round}-${checked}`} aria-live="polite">{end ? end[0] : steps[checked]}</p>
        <div className="r-dots" role="radiogroup" aria-label="Ten ways an order can end">
          {groups.map(([to, words]) => <div key={to} data-on={end?.[1] === to || undefined}><div><Dots to={to} /></div><span>{words}</span></div>)}
        </div>
      </div>
    </>
  )
}
export const Contract: Room = { seat, from: (p) => p.sala, View }
