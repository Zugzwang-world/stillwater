// Ana's AI is her reflection. Three things it can do, and three it has no way to do.
import { useState } from 'react'
import { Mirror, Person } from '../art.tsx'
import { COUNTER, House, HouseShade } from '../House.tsx'
import { anaTools } from '../../../server/ana.ts'
import type { Room, RoomProps } from '../Layers.tsx'
import { OneFish } from '../World.tsx'
import { Back, Line, Rings, useArrival } from './parts.tsx'

const seat = (w: number, h: number, tall: boolean) => (tall ? { x: w * 0.6, y: h * 0.33, k: 1 } : { x: w * 0.5, y: h * 0.41, k: 1.8 })
type Act = { key: string; can: boolean; words: string; then: string }
const said: Record<string, [string, string]> = {
  ask_shop: ['Ask the shop', 'Words go to the shop, and words come back.'],
  place_order: ['Bring an order', 'The offer goes to Ana. She sees the price and decides.'],
  send_delivery_details: ['Have it delivered', 'Her vault tells the shop where. The AI only hears “done”.'],
}
const acts: Act[] = [
  ...anaTools.map((t) => ({ key: t.name, can: true, words: said[t.name][0], then: said[t.name][1] })),
  { key: 'read', can: false, words: 'Read the vault', then: 'It reaches for the facts, and there is nothing to hold.' },
  { key: 'rule', can: false, words: 'Change a rule', then: 'Only Ana changes a rule, on her own screen.' },
  { key: 'pay', can: false, words: 'Pay', then: 'Only Ana approves a payment.' },
]

function View({ w, h, tall, on }: RoomProps) {
  const [act, setAct] = useState<Act | null>(null)
  const [round, setRound] = useState(0)
  const press = (a: Act) => { setAct(a); setRound((r) => r + 1) }
  useArrival(on, () => { const t = setTimeout(() => press(acts[0]), 500); return () => clearTimeout(t) })
  const at = seat(w, h, tall)
  const hand = { x: at.x + 17 * at.k, y: at.y + 130 * at.k } // the phone in her reflection's hand
  const shop = tall ? { x: w - 50, y: at.y, k: 0.4 } : { x: w * 0.85, y: at.y, k: 1.15 }
  const deep = tall ? { x: w * 0.6, y: h * 0.572 } : { x: w * 0.5, y: h * 0.88 }
  const to: Record<string, [number, number]> = {
    ask_shop: [shop.x - 20 * shop.k, shop.y - 60 * shop.k], place_order: [at.x + 30 * at.k, at.y - 142 * at.k], send_delivery_details: [deep.x, deep.y - 16],
    read: [deep.x, deep.y], rule: [at.x - 70 * at.k, at.y + 6], pay: [at.x + 80 * at.k, at.y + 6],
  }
  const goal = act && to[act.key]
  const apart = (i: number) => (i ? 1 : -1) * (tall ? 44 : 80) * (act?.key === 'read' ? 2.1 : 1) // it reaches between the facts, and the facts are not there for it
  const door = [shop.x + COUNTER[0] * shop.k, shop.y + COUNTER[1] * shop.k]
  const list = (can: boolean) => (
    <div className="r-acts" data-can={can || undefined} style={tall ? { [can ? 'left' : 'right']: 22, top: h * 0.664, width: (w - 56) / 2 } : { [can ? 'left' : 'right']: 80, top: at.y + 64, width: 280 }}>
      <p>{can ? 'It can' : 'It cannot'}</p>
      {acts.filter((a) => a.can === can).map((a) => <button key={a.key} type="button" aria-pressed={act?.key === a.key} onClick={() => press(a)}>{a.words}</button>)}
    </div>
  )
  return (
    <>
      <svg className="room-svg" viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
        <Back w={w} h={h} line={at.y} />
        <g transform={`translate(${shop.x} ${shop.y}) scale(${shop.k})`}><g opacity=".35"><Mirror depth={tall ? 60 : 30}><HouseShade /></Mirror></g><House /></g>
        <rect x={at.x - 90 * at.k} y={at.y - 15 * at.k} width={170 * at.k} height={9 * at.k} fill="var(--ink)" />
        <g transform={`translate(${at.x} ${at.y}) scale(${at.k})`}><Mirror depth={172} squash={1}><Person ai /></Mirror><g transform="translate(0 -12)"><Person /></g></g>
        <Line w={w} y={at.y} />
        {(['name', 'address'] as const).map((n, i) => (
          <g key={n + (act?.key === 'send_delivery_details' ? round : '')} className={act?.key === 'send_delivery_details' ? 'r-leap' : 'swim'} style={{ '--i': i, '--dx': `${door[0] - deep.x - apart(i)}px`, '--dy': `${door[1] - deep.y}px` } as never}>
            <g className="r-fish" style={{ transform: `translate(${deep.x + apart(i)}px, ${deep.y}px)` }}><OneFish name={n} w={tall ? 66 : 112} /></g>
          </g>
        ))}
        {act && goal && <g key={round} className={act.can ? 'r-reach' : 'r-miss'} style={{ '--x0': `${hand.x}px`, '--y0': `${hand.y}px`, '--x1': `${goal[0]}px`, '--y1': `${goal[1]}px` } as never}>
          <g transform={`scale(${tall ? 0.62 : 1})`}><path d="M-34 -26 H34 V16 H-6 L-20 32 V16 H-34 Z" fill="var(--agent)" stroke="var(--paper)" strokeWidth="3" /><path d="M-20 -13 H20 M-20 -1 H8" stroke="var(--paper)" strokeWidth="4.5" /></g>
        </g>}
        {act && !act.can && goal && <g className="r-late" key={`m${round}`}><Rings x={goal[0]} y={goal[1]} r={tall ? 60 : 110} color="var(--on-water-soft)" n={2} /></g>}
      </svg>
      {list(true)}{list(false)}
      <p className="r-caption" key={round} aria-live="polite" style={tall ? { left: 22, right: 22, top: h * 0.589 } : { left: 80, top: h * 0.76, width: 430 }}>{act?.then}</p>
    </>
  )
}
export const Agent: Room = { seat, from: (p) => p.ana, View }
