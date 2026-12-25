// The walkthrough's pictures: what happens in real life, drawn on one long waterline. Every scene is
// 800 wide, (0,0) is its left end on the water, and up is below zero.
import type { CSSProperties, ReactNode } from 'react'
import { Ballot, Chart, Coin, Juror, Mirror, PanShirt, Person, Sala, Scales, Shirt } from '../layers/art.tsx'
import { House } from '../layers/House.tsx'
import { anasFacts, asks, M } from '../layers/ana.ts'
import { price } from '../layers/data.ts'
import { facts } from '../facts.ts'
import { vendor } from '../vendor/vendor.ts'

export const d = (s: number) => ({ '--d': `${s}s` }) as CSSProperties
export const lines = asks.map((q) => ({ name: facts[q.fact].name, value: facts[q.fact].show(anasFacts[q.fact]), low: facts[q.fact].show(q.low), high: facts[q.fact].show(q.high) }))
export const size = M.offer.title.match(/size (\S+)/)?.[1] ?? ''

/** The small seal that travels through every scene: the proof, or a stolen copy of it. */
export const Token = ({ r = 24, bad }: { r?: number; bad?: boolean }) => <g><path d={`M0 ${-r} L${r} 0 L0 ${r} L${-r} 0 Z`} fill="var(--ink)" stroke={bad ? 'var(--leak)' : 'var(--proof)'} strokeWidth={r * 0.2} /><path d={`M${-r * 0.36} 0 L${-r * 0.08} ${r * 0.28} L${r * 0.4} ${-r * 0.28}`} fill="none" stroke={bad ? 'var(--leak)' : 'var(--proof)'} strokeWidth={r * 0.2} /></g>
export const Lock = ({ s = 1, c = 'var(--fact)', hole = 'var(--ink)' }: { s?: number; c?: string; hole?: string }) => <g transform={`scale(${s})`}><path d="M-13 -6 V-18 A13 13 0 0 1 13 -18 V-6" fill="none" stroke={c} strokeWidth="6" /><rect x="-21" y="-8" width="42" height="33" rx="4" fill={c} /><circle cy="6" r="4.500" fill={hole} /><path d="M0 6 V15" stroke={hole} strokeWidth="4" /></g>
/** Her phone, large enough to read. Its screen is 210 by 330 from (0,0). */
const Phone = ({ x, y, children, title }: { x: number; y: number; children: ReactNode; title: string }) => (
  <g transform={`translate(${x} ${y})`}><rect x="-13" y="-15" width="236" height="360" rx="25" fill="var(--ink)" /><rect width="210" height="330" rx="13" fill="var(--paper)" />
    <text x="16" y="36" className="hw-t" style={{ fontSize: 21 }}>{title}</text>{children}</g>
)
const Pier = ({ from, to }: { from: number; to: number }) => <g><rect x={from} y="-12" width={to - from} height="13" fill="var(--ink)" />{Array.from({ length: Math.floor((to - from) / 70) }, (_, i) => <rect key={i} x={from + 26 + i * 70} y="0" width="9" height="36" fill="var(--ink)" />)}</g>
const Ana = ({ x, s = 1.9, flip }: { x: number; s?: number; flip?: boolean }) => <g transform={`translate(${x} -5) scale(${flip ? -s : s} ${s})`}><Person /></g>
const Shop = ({ x, s = 1.36 }: { x: number; s?: number }) => <g transform={`translate(${x} 0) scale(${s})`}><House /></g>
const Pavilion = ({ x, s = 1.36, children }: { x: number; s?: number; children?: ReactNode }) => <g transform={`translate(${x} 0) scale(${s})`}><Sala coin={children} /></g>
/** Something that travels along a path, in this scene's own places. */
export const Fly = ({ path, at, take = 1.5, children }: { path: string; at: number; take?: number; children: ReactNode }) => <g className="fly" style={{ offsetPath: `path("${path}")`, '--d': `${at}s`, '--t': `${take}s` } as CSSProperties}>{children}</g>
const Way = ({ path, at, c }: { path: string; at: number; c: string }) => <path className="draw" style={d(at)} pathLength={100} d={path} fill="none" stroke={c} strokeWidth="5" />

/** One switch, the same on her phone and in the rules. With `at` it is turned on at that second. */
export const Switch = ({ at }: { at?: number }) => <g><rect x="-25" y="-13.500" width="50" height="27" rx="13.500" fill="var(--line)" />{at !== undefined && <rect className="in" style={d(at)} x="-25" y="-13.500" width="50" height="27" rx="13.500" fill="var(--water)" />}<circle className={at === undefined ? undefined : 'slide'} style={d(at ?? 0)} cx="-11" r="10" fill="var(--paper)" /></g>

const LockIt = () => <>
  <Pier from={60} to={740} /><Ana x={220} />
  <Phone x={452} y={-376} title="My vault">
    {lines.map((l, i) => <g key={l.name} transform={`translate(16 ${80 + i * 44})`}><text className="hw-t soft" style={{ fontSize: 17 }}>{l.name}</text>
      <g className="out" style={d(2 + i * 0.16)}><text x="178" textAnchor="end" className="hw-t" style={{ fontSize: 19 }}>{l.value}</text></g>
      <g className="in" style={d(2.1 + i * 0.16)}><rect x="108" y="-13" width="70" height="15" fill="var(--fact)" /></g></g>)}
    <g transform="translate(105 280)"><g className="pop" style={d(2.7)}><Lock s={1.3} /></g></g>
  </Phone>
</>
const Choose = () => <>
  <Pier from={60} to={740} /><Ana x={220} />
  <Phone x={452} y={-376} title={vendor.shop}>
    {[`Does ${size} fit?`, 'My numbers', 'My birthday', 'My address'].map((name, i) => <g key={i} transform={`translate(16 ${88 + i * 58})`}>
      {i === 0 && <rect className="in" style={d(2.5)} x="-9" y="-25" width="196" height="51" rx="6" fill="var(--mist)" />}
      <text className="hw-t" y="6" style={{ fontSize: 19 }}>{name}</text><g transform="translate(153 .5)"><Switch at={i === 0 ? 2.5 : undefined} /></g></g>)}
    <circle className="tap" style={d(1.9)} cx="169" cy="88" r="28" fill="none" stroke="var(--fact)" strokeWidth="5" />
  </Phone>
</>
const toAna = 'M250 -150 C300 -300 380 -370 490 -352', toShop = 'M560 -250 C490 -380 360 -340 282 -136'
const Ask = () => <>
  <Pier from={430} to={760} /><Shop x={196} /><Ana x={640} flip /><Way path={toAna} at={1} c="var(--water)" />
  <Fly path={toAna} at={1} take={1.8}><g transform="translate(-20 0)"><path d="M-122 -38 H62 V50 H-4 L-22 70 V50 H-122 Z" fill="var(--paper)" stroke="var(--ink)" strokeWidth="4" /><g transform="translate(-80 -8) scale(.6)"><Shirt fill={vendor.tint ?? 'var(--water)'} /></g><text x="-80" y="42" textAnchor="middle" className="hw-t" style={{ fontSize: 24 }}>{size}?</text>
    {lines.map((l, i) => <path key={l.name} d={`M-34 ${-20 + i * 18} H44 M-34 ${-26 + i * 18} v12 M44 ${-26 + i * 18} v12`} stroke="var(--water)" strokeWidth="5" />)}</g></Fly>
</>
const Prove = () => <>
  <Pier from={430} to={760} /><Shop x={196} /><Ana x={640} flip />
  <g transform="translate(728 -240)"><g className="pop" style={d(0.8)}><path d="M0 -58 L50 -38 V6 C50 34 26 52 0 62 C-26 52 -50 34 -50 6 V-38 Z" fill="var(--fact)" /><g transform="translate(0 2)"><Lock s={1.15} c="var(--ink)" hole="var(--fact)" /></g></g></g>
  <Way path={toShop} at={5.6} c="var(--proof-2)" /><Fly path={toShop} at={5.6}><Token r={36} /></Fly>
  <g transform="translate(292 -226)"><g className="pop" style={d(7)}><path d="M-54 -36 H54 V24 H10 L-8 44 V24 H-54 Z" fill="var(--paper)" stroke="var(--ink)" strokeWidth="4" /><text y="6" textAnchor="middle" className="hw-t" style={{ fontSize: 34 }}>Yes</text></g></g>
</>
const theft = 'M250 -170 C310 -290 380 -280 432 -170 C410 -130 384 -70 372 -14'
const Cheat = () => <>
  <Pier from={40} to={300} /><g transform="translate(170 -12) scale(5)"><Juror tone="var(--ink)" head="var(--soft)"><rect x="-10" y="-56" width="20" height="6" fill="var(--ink)" /></Juror></g>
  <Pavilion x={572} /><g transform="translate(462 -130)"><g className="pop" style={d(2.3)}><rect x="-9" y="-100" width="18" height="190" fill="var(--leak)" /></g></g>
  <Fly path={theft} at={1} take={2.6}><Token r={36} bad /></Fly>
</>
const pays = 'M214 -190 C300 -350 390 -320 470 -160', coinIn = 'M214 -160 C320 -290 450 -270 572 -136', coinBack = 'M572 -136 C440 -350 310 -350 226 -196'
const Pay = () => <>
  <Pier from={40} to={300} /><Ana x={150} /><Pavilion x={572} />
  <Way path={pays} at={0.8} c="var(--proof-2)" /><Fly path={pays} at={0.8}><Token r={34} /></Fly>
  <Way path={coinIn} at={3} c="var(--water)" /><Fly path={coinIn} at={3} take={1.8}><Coin r={48} text={price} /></Fly>
</>
const Wrong = () => <>
  <Pier from={60} to={740} /><Ana x={190} />
  <path d="M400 -30 H700 V-12 H400 Z" fill="var(--water-2)" /><g transform="translate(550 -140)"><g className="drop" style={d(0.6)}><g transform="scale(3.300)"><Shirt wrong /></g><g transform="translate(0 -84)"><rect x="-22" y="-14" width="44" height="34" fill="var(--paper)" /><text y="13" textAnchor="middle" className="hw-t" style={{ fontSize: 27 }}>{size}</text></g></g></g>
  <g transform="translate(550 -110)"><path className="draw" style={d(2)} pathLength={100} d="M-76 0 H76" stroke="var(--fact)" strokeWidth="20" /><g className="in" style={d(2.8)}>{Array.from({ length: 13 }, (_, i) => <path key={i} d={`M${-72 + i * 12} -10 V${i % 3 ? -2 : 3}`} stroke="var(--ink)" strokeWidth="2.500" />)}</g></g>
  <g transform="translate(676 -300)"><g className="pop" style={d(3.2)}><circle r="40" fill="var(--leak)" /><path d="M-15 -15 L15 15 M15 -15 L-15 15" stroke="var(--paper)" strokeWidth="9" /></g></g>
</>
const Court = () => <>
  <g transform="translate(400 0) scale(1.7)"><Scales tilt={-9} left={<PanShirt wrong />} right={<Chart />} jurors={false} />
    {[-66, 0, 66].map((x, i) => <g key={x} transform={`translate(${x} -24) scale(1.05)`}><Juror tone={i === 1 ? 'var(--sky-hour)' : 'var(--water)'} head="var(--on-water-soft)" /><g transform="translate(0 -88) scale(.8)"><g className="pop" style={d(2 + i * 0.8)}><Ballot vote={2} /></g></g></g>)}</g>
</>
const Refund = () => <>
  <Pier from={40} to={300} /><Ana x={150} /><Pavilion x={572} /><Way path={coinBack} at={1.2} c="var(--water)" />
  <Fly path={coinBack} at={1.2} take={2}><Coin r={52} text={price} /></Fly>
</>
const life = [LockIt, Choose, Ask, Prove, Cheat, Pay, Wrong, Court, Refund]
export const LIFE = life.length

const hills = 'M0 0 L90 -96 L170 -50 L300 -190 L430 -70 L520 -120 L640 -30 L800 0 Z'
/** The whole strip of scenes on one waterline. The hills pass more slowly than the shore. */
export function Life({ beat }: { beat: number }) {
  const at = Math.min(beat, LIFE - 1), whole = 800 * LIFE
  return <g className="hw-strip" style={{ transform: `translateX(${-800 * at}px)` }}>
    <g className="hw-strip" style={{ transform: `translateX(${520 * at}px)` }}>{Array.from({ length: LIFE + 2 }, (_, i) => <path key={i} d={hills} transform={`translate(${(i - 1) * 800} 2) scale(1 ${i % 2 ? 1.3 : 1})`} fill="var(--mist-2)" />)}</g>
    <rect x="-2000" width={whole + 4000} height="900" fill="var(--water)" /><rect x="-2000" y="74" width={whole + 4000} height="900" fill="var(--water-2)" /><rect x="-2000" y="-2" width={whole + 4000} height="4" fill="var(--on-water)" />
    {life.map((One, i) => <g key={i} transform={`translate(${i * 800} 0)`}><g className="hw-s" data-on={i === beat || undefined}>{Math.abs(i - at) <= 1 && <><g opacity=".2"><Mirror w={800} squash={0.55} depth={150} still><One /></Mirror></g><One /></>}</g></g>)}
  </g>
}
