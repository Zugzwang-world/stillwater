// Her rules, one switch per fact. The depth of the fish is the switch. Every change makes a new seal,
// worked out here with the real hash, and a proof made under the old one bounces off.
import { useMemo, useRef, useState } from 'react'
import { reducedMotion } from '../../look/motion.ts'
import { entryOf, vaultWith } from '../ana.ts'
import type { Switch } from '../../../../zk/vault.ts'
import type { Room, RoomProps } from '../Layers.tsx'
import { vendor } from '../../vendor/vendor.ts'
import { Weave } from '../seal.tsx'
import { OneFish } from '../World.tsx'
import type { FactName } from '../../look/Fish.tsx'
import { Back, Line, Rings, useArrival } from './parts.tsx'

const names: FactName[] = ['chest', 'waist', 'shoulders', 'sleeve']
const levels: [Switch, string][] = [['share', 'Share'], ['prove', 'Prove'], ['never', 'Never']]
const lineOf = (h: number, tall: boolean) => h * (tall ? 0.36 : 0.44)
const col = (i: number, w: number, tall: boolean) => (tall ? 112 + i * ((w - 112 - 40) / 3) : w * 0.375 + i * 138)
const seat = (w: number, h: number, tall: boolean) => ({ x: col(0, w, tall), y: lineOf(h, tall) + (tall ? 24 : 40), k: tall ? 0.56 : 1.02 })
const start: Record<number, Switch> = { 1: 'prove', 2: 'prove', 3: 'prove', 4: 'prove' }

function View({ w, h, tall, on }: RoomProps) {
  const [rules, setRules] = useState(start)
  const seal = useMemo(() => entryOf(vaultWith(undefined, rules)), [rules])
  const [proven, setProven] = useState(start) // the rules the proof was made under
  const [round, setRound] = useState(0)
  const old = useMemo(() => entryOf(vaultWith(undefined, proven)) !== seal, [proven, seal])
  const touched = useRef(false)
  const move = (fact: number, to: Switch) => { if (rules[fact] !== to) { setRules({ ...rules, [fact]: to }); setRound(round + 1) } }
  useArrival(on, () => { // the room shows its one move, there and back, until somebody takes over
    if (touched.current || reducedMotion()) return
    const show = (to: Switch) => () => { if (!touched.current) { setRules({ ...start, 2: to }); setRound((r) => r + 1) } }
    const t = [setTimeout(show('never'), 1100), setTimeout(show('prove'), 5200)]
    return () => t.forEach(clearTimeout)
  })
  const line = lineOf(h, tall), k = seat(w, h, tall).k
  const depth: Record<Switch, number> = { share: line - (tall ? 62 : 96), prove: seat(w, h, tall).y, never: tall ? h * 0.565 : h * 0.79 }
  const turn: Record<Switch, number> = { share: -48, prove: -34, never: 0 }
  const S = tall ? { x: w * 0.7, y: h * 0.735, r: 60 } : { x: w * 0.86, y: h * 0.66, r: 118 }
  const spent = tall ? 'var(--on-water-soft)' : 'var(--sky-hour)' // a proof that no longer counts loses its colour, and its ring is broken
  const P = tall ? { x: w * 0.22, y: h * 0.735 } : { x: S.x, y: line - 104 }
  return (
    <>
      <svg className="room-svg" viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
        <Back w={w} h={h} line={line} />
        {names.map((n, i) => <path key={n} d={`M${col(i, w, tall)} ${depth.share} V${depth.never}`} stroke="var(--on-water-soft)" strokeWidth="2" strokeDasharray="1 9" strokeLinecap="round" opacity=".8" />)}
        {names.map((n, i) => rules[i + 1] === 'prove' && <Rings key={n} x={col(i, w, tall)} y={line + 2} r={tall ? 34 : 58} n={2} />)}
        <Line w={w} y={line} />
        {names.map((n, i) => <g key={n} className="r-fish" style={{ transform: `translate(${col(i, w, tall)}px, ${depth[rules[i + 1]]}px) rotate(${turn[rules[i + 1]]}deg) scale(${k})` }}><OneFish name={n} /></g>)}
        <g transform={`translate(${S.x} ${S.y})`}><Weave value={seal} r={S.r} n={6} /></g>
        <g transform={`translate(${P.x} ${P.y})`}><g key={old ? `old${round}` : 'new'} className={old ? 'r-bounce' : 'r-fits'} style={{ '--dx': `${S.x - P.x}px`, '--dy': `${S.y - P.y}px`, '--r': `${S.r}px` } as never} data-tall={tall || undefined}>
          <circle r={tall ? 24 : 40} fill="none" stroke={old ? spent : 'var(--proof)'} strokeWidth={tall ? 6 : 9} pathLength={12} strokeDasharray={old ? '3 1' : undefined} /><path d="M0 -16 L16 0 L0 16 L-16 0 Z" transform={`scale(${tall ? 0.7 : 1.1})`} fill={old ? spent : 'var(--proof)'} />
        </g></g>
      </svg>
      {levels.map(([key, words]) => <span key={key} className="r-level" data-air={key === 'share' || undefined} style={{ right: w - col(0, w, tall) + (tall ? 38 : 86), top: depth[key] }}>{words}</span>)}
      {names.map((n, i) => (
        <div key={n} role="radiogroup" aria-label={`Her ${n}, for ${vendor.shop}`}>
          {levels.map(([key, words]) => <button key={key} type="button" role="radio" aria-checked={rules[i + 1] === key} aria-label={words} className="r-stop"
            style={{ left: col(i, w, tall), top: depth[key], width: tall ? 66 : 124, height: tall ? 62 : 96 }} onClick={() => { touched.current = true; move(i + 1, key) }} />)}
          <span className="r-name" style={{ left: col(i, w, tall), top: depth.never + (tall ? 30 : 54) }}>{n}</span>
        </div>
      ))}
      <div className="r-caption" style={tall ? { left: 22, right: 22, top: h * 0.825, textAlign: 'center' } : { left: 80, top: h * 0.6, width: 300 }} aria-live="polite">
        {old ? <>A new seal. The old proof is refused. <button type="button" className="r-link" onClick={() => { touched.current = true; setProven(rules) }}>Make a new proof</button></> : 'Move a fish. Its depth is the rule.'}
      </div>
    </>
  )
}
export const Rules: Room = { seat, from: (p) => p.touch, View }
