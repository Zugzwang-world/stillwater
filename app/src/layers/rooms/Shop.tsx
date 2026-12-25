// What the shop sees: it asks about a size, and hears yes or nothing at all.
import { useState } from 'react'
import { Mirror, Shirt } from '../art.tsx'
import { House, HouseShade, RAIL } from '../House.tsx'
import { anasFacts } from '../ana.ts'
import { linenHouse, type Choice } from '../../shops.ts'
import { facts } from '../../facts.ts'
import type { Room, RoomProps } from '../Layers.tsx'
import { Back, Line, Rings, between, useArrival } from './parts.tsx'

const seat = (w: number, h: number, tall: boolean) => (tall ? { x: w / 2, y: h * 0.58, k: 1.36 } : { x: w * 0.7, y: h * 0.765, k: 2.34 })
/** Her rules allow this shop the question for size M and no other. */
const answers = (c: Choice) => c.key === 'M' && c.offer.asks.every((q) => anasFacts[q.fact] >= q.low && anasFacts[q.fact] <= q.high)

function View({ w, h, tall, on }: RoomProps) {
  const [size, setSize] = useState<string | null>(null)
  const [round, setRound] = useState(0)
  const ask = (key: string) => { setSize(key); setRound((r) => r + 1) }
  useArrival(on, () => { const t = setTimeout(() => ask('M'), 500); return () => clearTimeout(t) })
  const at = seat(w, h, tall), choice = linenHouse.choices.find((c) => c.key === size), yes = choice && answers(choice)
  const hang = (RAIL.to - RAIL.from) / 3 // one shirt's share of the rail
  const ring = tall ? { x: w / 2, y: at.y + 6 } : { x: 300, y: at.y + 4 }
  return (
    <>
      <svg className="room-svg" viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
        <Back w={w} h={h} line={at.y} />
        <g transform={`translate(${at.x} ${at.y}) scale(${at.k})`}><g opacity=".35"><Mirror depth={tall ? 30 : 140}><HouseShade /></Mirror></g><House open sells={null} /></g>
        <Line w={w} y={at.y} />
        {choice && yes && <Rings x={ring.x} y={ring.y} r={tall ? 150 : 210} play={round} />}
      </svg>
      {linenHouse.choices.map((c, i) => (
        <button key={c.key} type="button" className="r-shirt" aria-pressed={size === c.key} aria-label={`Ask whether size ${c.key} fits`} onClick={() => ask(c.key)}
          style={{ left: at.x + (RAIL.from + i * hang) * at.k, top: at.y + (RAIL.y - 3) * at.k, width: hang * at.k, height: hang * 1.42 * at.k }}>
          <svg viewBox="-46 -40 92 104" aria-hidden="true"><Shirt ink="var(--water-2)" fill={size === c.key ? 'var(--paper)' : 'color-mix(in oklab, var(--paper) 45%, var(--sky-sun))'} s={0.92} /><text y="58" textAnchor="middle" className="r-size" fill="var(--ink)" opacity={size === c.key ? 1 : 0.6}>{c.key}</text></svg>
        </button>
      ))}
      <div className="r-asked" style={tall ? { left: 22, right: 22, top: at.y + 50 } : { left: 80, top: at.y - 372, width: 400 }} data-under={tall || undefined}>
        {choice && <div key={round}>
          <p className="r-big">Does size {choice.key} fit her?</p>
          <ul>{choice.offer.asks.map((q) => <li key={q.fact}><span>{facts[q.fact].name}</span>{between(q.fact, q.low, q.high)}</li>)}</ul>
          <p className="r-answer" data-yes={yes || undefined} aria-live="polite">{yes ? 'Yes.' : 'No proof is available.'}</p>
        </div>}
      </div>
    </>
  )
}
export const Shop: Room = { seat, from: (p) => p.shop, View }
