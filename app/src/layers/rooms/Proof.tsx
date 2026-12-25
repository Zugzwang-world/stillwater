// The real prover, in the visitor's browser. Each fact has to swim through the opening the shop asks
// about, and the opening has to be the one she allowed. All of them together, or nothing comes out.
import { useEffect, useMemo, useRef, useState } from 'react'
import * as snarkjs from 'snarkjs'
import { LINEN, RIVER, asks, anasFacts, entryOf, hex, inside, placeOnList, questionOf, vaultWith } from '../ana.ts'
import { NoProof, prove, type Answer } from '../../../../zk/prove.ts'
import { newSecret, proverInput, type Ask } from '../../../../zk/vault.ts'
import { facts } from '../../facts.ts'
import type { FactName } from '../../look/Fish.tsx'
import { reducedMotion } from '../../look/motion.ts'
import { Weave } from '../seal.tsx'
import { numbers } from '../data.ts'
import { vendor } from '../../vendor/vendor.ts'
import type { Room, RoomProps } from '../Layers.tsx'
import { OneFish } from '../World.tsx'
import { Back, Line, Pick, Rings, between } from './parts.tsx'

const names: FactName[] = ['chest', 'waist', 'shoulders', 'sleeve']
const shownNames = ['tag', 'list', 'shop', 'question', 'order'] // the order of the five public numbers
const lead = asks[0], LEAD = lead.fact // the measurement on the slider: the chest, when the shop's chart has it
const quarter = Math.round((lead.high - lead.low) / 4)
const narrow: Ask[] = asks.map((q) => (q === lead ? { ...q, low: q.low + quarter, high: q.high - quarter } : q))
const slide = { from: Math.min(lead.low, anasFacts[LEAD]) - 20, to: Math.max(lead.high, anasFacts[LEAD]) + 20 }
const files = { wasm: '/zk/answer.wasm', zkey: '/zk/answer.zkey' }
const order = BigInt(newSecret())
type Use = 'this' | 'shop' | 'order' | 'rule'
const uses: Record<Use, [string, string]> = {
  this: ['This order', 'Accepted. It fits this shop and this order.'], shop: ['Another shop', `Refused. It was made for ${vendor.shop}.`],
  order: ['Another order', 'Refused. It was made for one order.'], rule: ['After a new rule', 'Refused. The list has changed since.'],
}
const newRules = { 1: 'never', 2: 'prove', 3: 'prove', 4: 'prove' } as const
let key: Promise<unknown> | undefined
/** What the contract would say, asked of the same checker: the list first, then the proof itself. */
async function accepted(a: Answer, use: Use, chest: number) {
  if (use === 'rule') return placeOnList(vaultWith(chest, newRules, LEAD)).root === a.shown[1]
  const shown = [...a.shown]
  if (use === 'shop') shown[2] = BigInt(RIVER)
  if (use === 'order') shown[4] = BigInt(newSecret())
  key ??= fetch('/zk/answer.vk.json').then((r) => r.json())
  return snarkjs.groth16.verify(await key, shown.map(String), a.raw)
}

const lineOf = (h: number, tall: boolean) => h * (tall ? 0.29 : 0.37)
const seat = (w: number, h: number, tall: boolean) => (tall ? { x: w / 2, y: lineOf(h, tall) + 3, k: 0.44 } : { x: w * 0.68, y: lineOf(h, tall) + 5, k: 1.12 })

function View({ w, h, tall, on }: RoomProps) {
  const [chest, setChest] = useState(anasFacts[LEAD])
  const [ask, setAsk] = useState<'chart' | 'narrow'>('chart')
  const [state, setState] = useState<'idle' | 'working' | 'proof' | 'none' | 'broken'>('idle')
  const [answer, setAnswer] = useState<{ a: Answer; ms: number } | null>(null)
  const [use, setUse] = useState<Use>('this')
  const [verdict, setVerdict] = useState<boolean | null>(null)
  const [told, setTold] = useState(false) // the words come last, after the picture has shown it
  const run = useRef(0)
  const list = ask === 'chart' ? asks : narrow

  useEffect(() => {
    if (!on) return
    const mine = ++run.current
    setState('idle'); setAnswer(null); setVerdict(null); setUse('this'); setTold(false)
    const t = setTimeout(async () => {
      setState('working')
      try {
        const vault = vaultWith(chest, undefined, LEAD)
        const input = proverInput(vault, { shop: LINEN, question: questionOf(list), order }, placeOnList(vault))
        const started = performance.now()
        const a = await prove(input, files)
        if (mine !== run.current) return
        setAnswer({ a, ms: performance.now() - started }); setState('proof')
      } catch (error) { if (mine === run.current) setState(error instanceof NoProof ? 'none' : 'broken') }
    }, 420)
    return () => clearTimeout(t)
  }, [on, chest, ask]) // eslint-disable-line
  useEffect(() => { if (!answer) return; const t = setTimeout(() => setTold(true), reducedMotion() ? 0 : 2300); return () => clearTimeout(t) }, [answer])
  useEffect(() => {
    if (!answer) return
    let live = true
    accepted(answer.a, use, chest).then((ok) => { if (live) setVerdict(ok) })
    return () => { live = false }
  }, [answer, use, chest])

  const line = lineOf(h, tall), at = seat(w, h, tall)
  const unit = tall ? 44 : 88 // the width of an opening
  const aside = (4 - asks.length) / 2 // with fewer than four questions, they stand in the middle
  const x = (i: number) => (tall ? 51 + (i + aside) * ((w - 102) / 3) : w * 0.435 + (i + aside) * w * 0.163)
  const place = (q: Ask, v: number) => ((v - (q.low + q.high) / 2) / (q.high - q.low)) * unit
  const reef = tall ? h * 0.42 : h * 0.665, bed = tall ? h * 0.5 : h * 0.79
  const value = (q: Ask) => (q.fact === LEAD ? chest : anasFacts[q.fact])
  const good = state === 'proof', mouth = { x: at.x, y: at.y + 150 * at.k }
  const thick = tall ? 13 : 24
  const gaps = list.map((q, i) => { const c = asks[i]; return [x(i) + place(c, q.low), x(i) + place(c, q.high)] })
  const walls = [tall ? -20 : x(0) - 150, ...gaps.flat(), w + 20]
  const seconds = answer && (answer.ms / 1000).toFixed(answer.ms < 1000 ? 2 : 1)
  const rest = bed - (state === 'working' ? 12 : 0) // while the proof is made, the fish begin to rise
  const swim = (i: number) => (good ? `transform .58s var(--ease) ${i * 40}ms` : state === 'working' ? 'transform 1.6s var(--ease)' : 'transform .7s var(--ease)')
  const fail = list.some((q) => !inside(q, value(q)))
  // The three things the proof shows, as three rings on its way up. Each closes only when its own check holds, and answers at once.
  const hers = useMemo(() => entryOf(vaultWith(chest, undefined, LEAD)), [chest]), listed = useMemo(() => (use === 'rule' ? entryOf(vaultWith(chest, newRules, LEAD)) : hers), [use, hers, chest])
  const gates: [string, boolean, number][] = [['range', !fail, 0.92], ['rule', ask === 'chart', 0.58], ['list', use !== 'rule', 0.24]] // from the reef up to the surface
  const rise = mouth.y - at.y, woven = tall ? { r: 13, x: w - 78, gap: 48 } : { r: 40, x: at.x + 236, gap: 124 }
  return (
    <>
      <svg className="room-svg" viewBox={`0 0 ${w} ${h}`} aria-hidden="true" data-proof={state}>
        <Back w={w} h={h} line={line} />
        {gaps.map(([a, b], i) => <path key={i} className="r-stream" d={`M${(a + b) / 2} ${reef} C${(a + b) / 2} ${reef - (tall ? 40 : 70)} ${mouth.x} ${mouth.y + (tall ? 34 : 60)} ${mouth.x} ${mouth.y}`} fill="none" stroke="var(--proof)" strokeWidth={tall ? 4 : 7} pathLength={1} data-on={good || undefined} />)}
        {gates.map(([name, holds, depth], i) => {
          const rx = (tall ? 46 : 104) * (1 - 0.6 * depth), y = at.y + rise * depth
          return <g key={name} className="r-gate" data-holds={holds || undefined} data-on={(good && holds) || undefined} style={{ '--i': i } as never}>
            <ellipse cx={at.x} cy={y} rx={rx} ry={rx * 0.2} fill="none" strokeWidth={tall ? 3.5 : 6} pathLength={100} />
            <text x={at.x - rx - (tall ? 8 : 16)} y={y + (tall ? 4 : 6)} textAnchor="end" className="r-t2 on" style={{ fontSize: tall ? 14 : 17 }}>{name}</text>
          </g>
        })}
        <g className="r-same" data-same={hers === listed || undefined}>
          <path d={`M${at.x + (tall ? 46 : 104) * 0.86 + 8} ${at.y + rise * 0.24} H${woven.x - woven.r * 1.2} M${woven.x + woven.r * 1.2} ${at.y + rise * 0.24} H${woven.x + woven.gap - woven.r * 1.2}`} fill="none" strokeWidth={tall ? 2 : 4} pathLength={1} />
          {[[hers, 'hers'], [listed, 'the list']].map(([value, name], i) => <g key={i} transform={`translate(${woven.x + i * woven.gap} ${at.y + rise * 0.24})`}><Weave value={value as bigint} r={woven.r} n={4} />{!tall && <text y={woven.r + 30} textAnchor="middle" className="r-t2 on">{name as string}</text>}</g>)}
        </g>
        {Array.from({ length: walls.length / 2 }, (_, i) => <path key={i} className="r-wall" d={`M${walls[2 * i]} ${reef} H${walls[2 * i + 1]} L${walls[2 * i + 1] - (i < gaps.length ? 5 : 0)} ${reef + thick} H${walls[2 * i] + (i ? 5 : 0)} Z`} fill="var(--ink)" />)}
        {asks.map((c, i) => <path key={i} d={`M${x(i) + place(c, c.low)} ${reef - 10} v-7 H${x(i) + place(c, c.high)} v7`} fill="none" stroke="var(--fact)" strokeWidth={tall ? 2.5 : 4} opacity={gaps[i][0] === x(i) + place(c, c.low) ? 0 : 1} className="r-allowed" />)}
        {good && Array.from({ length: numbers.circuit.privateNumbers }, (_, i) => {
          const c = (gaps[i % gaps.length][0] + gaps[i % gaps.length][1]) / 2
          return <path key={`${run.current}-${i}`} className="r-private" d="M0 -7 L7 0 L0 7 L-7 0 Z" fill="var(--fact)" style={{ '--i': i, '--x0': `${c + ((i * 7) % 5 - 2) * (tall ? 7 : 14)}px`, '--y0': `${bed + 10}px`, '--x1': `${c}px`, '--y1': `${reef}px`, '--x2': `${mouth.x}px`, '--y2': `${mouth.y}px` } as never} />
        })}
        <Line w={w} y={line} />
        {good && <Rings x={at.x} y={at.y} r={tall ? 84 : 130} play={run.current} wait={1.5} />}
        {asks.map((q, i) => (
          <g key={q.fact} className="r-fish" style={{ transform: `translate(${x(i) + place(q, value(q))}px, ${good ? reef + thick / 2 + (tall ? 8 : 14) : rest}px) rotate(${good ? -90 : 0}deg) scale(${tall ? 0.42 : 0.72})`, transition: swim(i) }}><OneFish name={names[q.fact - 1]} /></g>
        ))}
        {shownNames.map((n, i) => {
          const px = tall ? 45 + i * ((w - 90) / 4) : at.x + (i - 2) * 142, py = line - (tall ? 44 : 78)
          return <g key={n} className="r-public" data-on={good || undefined} style={{ '--i': i, '--fx': `${at.x - 0.4 * px}px`, '--fy': `${line - 0.4 * py}px` } as never}><g transform={`translate(${px} ${py})`}>
            <path d="M0 -13 L13 0 L0 13 L-13 0 Z" transform={`scale(${tall ? 0.7 : 1})`} fill="var(--proof-2)" /><text y={tall ? 24 : 36} textAnchor="middle" className="r-t" style={{ fontSize: tall ? 14 : 18 }}>{n}</text>
            {!tall && answer && <text y="56" textAnchor="middle" className="r-t2">{hex(answer.a.shown[i]).slice(0, 4)}…{hex(answer.a.shown[i]).slice(-4)}</text>}
          </g></g>
        })}
        {asks.map((q, i) => <g key={q.fact} className="r-fish" style={{ transform: `translate(${x(i)}px, ${good ? reef + (tall ? 46 : 92) : rest + (tall ? 32 : 58)}px)`, transition: swim(i) }}><text textAnchor="middle" className="r-t on" style={{ fontSize: tall ? 14 : 19 }}>{facts[q.fact].name}</text>{!tall && <text y="24" textAnchor="middle" className="r-t2 on">{between(q.fact, list[i].low, list[i].high)}</text>}</g>)}
      </svg>
      <div className="r-panel" style={tall ? { left: 22, right: 22, top: h * 0.546 } : { left: 80, top: line + 44, width: 380 }}>
        <label className="r-slide"><span>Her {facts[LEAD].name.toLowerCase()}<b>{facts[LEAD].show(chest)}</b></span>
          <input type="range" min={slide.from} max={slide.to} value={chest} onChange={(e) => setChest(Number(e.target.value))} /></label>
        <Pick<'chart' | 'narrow'> label="What the shop asks" value={ask} onPick={setAsk} options={[['chart', `Asks ${between(LEAD, lead.low, lead.high)}`], ['narrow', `Asks ${between(LEAD, narrow[0].low, narrow[0].high)}`]]} />
        <p className="r-state" data-yes={told || undefined} aria-live="polite">
          {told ? `Proof made in your browser in ${seconds} s.` : state === 'none' ? (fail ? 'No proof. The shop is not told why.' : 'No proof. She never allowed that question.') : state === 'broken' ? 'The prover did not start in this browser.' : 'Making the proof.'}
        </p>
        <div className="r-use" data-on={told || undefined} inert={!told}>
          <Pick label="Use the proof for" value={use} onPick={(u) => { setVerdict(null); setUse(u) }} options={(Object.keys(uses) as Use[]).map((u) => [u, uses[u][0]])} />
          <p className="r-verdict" data-ok={verdict === true || undefined} aria-live="polite">{!told ? '' : verdict === null ? 'Checking.' : verdict === (use === 'this') ? uses[use][1] : 'Something is wrong with this check.'}</p>
        </div>
      </div>
    </>
  )
}
export const Proof: Room = { seat, from: (p) => ({ x: p.rise.x, y: p.rise.y, k: 1 }), View }
