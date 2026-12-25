// Twelve lines fold into one seal. Change one number by a millimetre and the whole weave is another.
import { useEffect, useMemo, useRef, useState } from 'react'
import { reducedMotion } from '../../look/motion.ts'
import { anasFacts, hex, vaultWith } from '../ana.ts'
import { factsSeal } from '../../../../zk/vault.ts'
import { CHEST, facts } from '../../facts.ts'
import type { Room, RoomProps } from '../Layers.tsx'
import { shoal } from '../places.ts'
import { Weave } from '../seal.tsx'
import { OneFish, lineNames, slotOf } from '../World.tsx'
import { useArrival } from './parts.tsx'

const seat = (w: number, h: number, tall: boolean) => (tall ? { x: w / 2, y: h * 0.4, k: 0.84 } : { x: w * 0.66, y: h * 0.47, k: 1.62 })

function View({ w, h, tall, on }: RoomProps) {
  const [chest, setChest] = useState(anasFacts[CHEST])
  const [folded, setFolded] = useState(false)
  const seal = useMemo(() => factsSeal(vaultWith(chest)), [chest])
  const before = useRef(seal)
  const [mixing, setMixing] = useState<bigint | null>(null) // what the seal looks like while the number is worked in
  const [drops, setDrops] = useState(0)
  const mixes = useRef<ReturnType<typeof setTimeout>[]>([])
  useEffect(() => () => mixes.current.forEach(clearTimeout), [])
  const digits = hex(mixing ?? seal), last = hex(seal), old = hex(before.current)
  const changed = [...last].filter((d, i) => d !== old[i]).length
  const step = (by: number) => { before.current = seal; setChest(chest + by); setFolded(true)
    if (reducedMotion()) return
    mixes.current.forEach(clearTimeout); setDrops((d) => d + 1); setMixing(mixing ?? seal) // the old seal stands until the number arrives
    mixes.current = [1, 2, 3, 4, 0].map((n, i) => setTimeout(() => setMixing(n ? (seal * BigInt(7919 * n + chest)) % 2n ** 252n : null), 380 + i * 105)) }
  const touched = useRef(false)
  useArrival(on, () => { // the facts fold into the seal, then one millimetre changes, until somebody takes over
    if (touched.current) return
    const t = [setTimeout(() => { if (!touched.current) setFolded(true) }, 1100)]
    if (!reducedMotion() && chest === anasFacts[CHEST]) t.push(setTimeout(() => { if (!touched.current) step(1) }, 3900))
    return () => t.forEach(clearTimeout)
  })
  const at = seat(w, h, tall), r = tall ? 128 : 236
  const drop = tall ? [w / 2, h * 0.592 + 30, w / 2, at.y + r * 0.86] : [300, h * 0.36 + 40, at.x - r * 0.86, at.y]
  return (
    <>
      <svg className="room-svg" viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
        <rect x={-2 * w} y={-2 * h} width={w * 5} height={h * 5} fill="var(--deep)" />
        <path d={`M${at.x - r * 2.1 * (at.y + r * 1.72 + 2 * h) / (at.y + r * 1.72)} ${-2 * h} H${at.x + r * 2.1 * (at.y + r * 1.72 + 2 * h) / (at.y + r * 1.72)} L${at.x} ${at.y + r * 1.72} Z`} fill="var(--water-2)" />
        <g transform={`translate(${at.x} ${at.y})`}>
          <g className="r-seal" data-on={folded || undefined}><Weave value={mixing ?? seal} r={r} n={8} from={tall ? 'foot' : 'left'} /></g>
          <g transform={`scale(${at.k})`}>
            {lineNames.map((name, n) => {
              const [x, y] = shoal[slotOf[n]]
              return <g key={n} className="r-fold" style={{ transform: folded ? `translate(${x * 0.12}px, ${y * 0.12}px) scale(.12)` : `translate(${x}px, ${y}px)`, opacity: folded ? 0 : 1, transitionDelay: `${(folded ? slotOf[n] : 11 - slotOf[n]) * 42}ms` }}><OneFish name={name} w={112} className="swim" i={n} /></g>
            })}
          </g>
        </g>
        {drops > 0 && <g key={drops} className="r-drop" style={{ '--x0': `${drop[0]}px`, '--y0': `${drop[1]}px`, '--x1': `${drop[2]}px`, '--y1': `${drop[3]}px` } as never}><path d="M0 -34 L34 0 L0 34 L-34 0 Z" fill="var(--fact)" /><text y="6" textAnchor="middle" className="r-t" style={{ fontSize: 17 }}>{(chest / 10).toFixed(1)}</text></g>}
      </svg>
      <div className="r-vault" style={tall ? { left: 22, right: 22, top: h * 0.592 } : { left: 80, top: h * 0.36, width: 400 }}>
        <div className="r-stepper">
          <button type="button" aria-label="One millimetre less" onClick={() => { touched.current = true; step(-1) }}>−</button>
          <p aria-live="polite">Chest<b>{facts[CHEST].show(chest)}</b></p>
          <button type="button" aria-label="One millimetre more" onClick={() => { touched.current = true; step(1) }}>+</button>
        </div>
        <p className="r-hex" aria-label="The seal as a number">{[0, 1, 2, 3].map((row) => <span key={row}>{[...digits.slice(row * 16, row * 16 + 16)].map((d, i) => <i key={i + d} data-new={d !== old[row * 16 + i] || undefined}>{d}</i>)}</span>)}</p>
        <p className="r-note">{changed ? `One millimetre changed ${changed} of 64 digits.` : 'Change one millimetre and watch the seal.'}</p>
        <button type="button" className="r-link" onClick={() => { touched.current = true; setFolded(!folded) }}>{folded ? 'Look inside, as only she can' : 'Seal it'}</button>
      </div>
    </>
  )
}
export const Vault: Room = { seat, from: (p) => p.shoal, View }
