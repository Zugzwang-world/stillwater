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
export const Token = ({ r = 24, bad }: { r?: number; bad?: boolean }) => <g><path d={`M0 ${-r} L${r} 0 L0 ${r} L${-r} 0 Z`} fill="var(--ink)" stroke={bad ? 'var(--leak)' : 'var(--proof)'} strokeWidth={r * 0.2} /><path d={bad ? `M${-r * 0.28} ${-r * 0.28} L${r * 0.28} ${r * 0.28} M${r * 0.28} ${-r * 0.28} L${-r * 0.28} ${r * 0.28}` : `M${-r * 0.36} 0 L${-r * 0.08} ${r * 0.28} L${r * 0.4} ${-r * 0.28}`} fill="none" stroke={bad ? 'var(--leak)' : 'var(--proof)'} strokeWidth={r * 0.2} /></g>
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
const toAna = 'M250 -150 C300 -300 380 -370 490 -352'
const Ask = () => <>
  <Pier from={430} to={760} /><Shop x={196} /><Ana x={640} flip /><Way path={toAna} at={1} c="var(--water)" />
  <Fly path={toAna} at={1} take={1.8}><g transform="translate(-20 0)"><path d="M-122 -38 H62 V50 H-4 L-22 70 V50 H-122 Z" fill="var(--paper)" stroke="var(--ink)" strokeWidth="4" /><g transform="translate(-80 -8) scale(.6)"><Shirt fill={vendor.tint ?? 'var(--water)'} /></g><text x="-80" y="42" textAnchor="middle" className="hw-t" style={{ fontSize: 24 }}>{size}?</text>
    {lines.map((l, i) => <path key={l.name} d={`M-34 ${-20 + i * 18} H44 M-34 ${-26 + i * 18} v12 M44 ${-26 + i * 18} v12`} stroke="var(--water)" strokeWidth="5" />)}</g></Fly>
</>
const fromPhone = 'M728 -330 C700 -410 360 -440 276 -150'
const Prove = () => <>
  <Pier from={430} to={790} /><Shop x={196} /><Ana x={620} flip />
  <g transform="translate(728 -240)"><rect x="-52" y="-98" width="104" height="196" rx="15" fill="var(--ink)" /><rect x="-43" y="-87" width="86" height="174" rx="8" fill="var(--paper)" />
    {lines.map((l, i) => <g key={l.name} transform={`translate(0 ${-70 + i * 26})`}><rect x="-33" y="-9" width="40" height="18" rx="2" fill="var(--fact)" /><g transform="translate(24 0)"><g className="pop" style={d(2.7 + i * 0.5)}><path d="M-9 0 L-3 7 L9 -8" fill="none" stroke="var(--proof-2)" strokeWidth="6" /></g></g></g>)}
    <g transform="translate(0 58)"><Lock s={0.85} /></g></g>
  <Way path={fromPhone} at={5.6} c="var(--proof-2)" /><g transform="translate(728 -330)"><g className="out" style={d(5.6)}><g className="pop" style={d(4.8)}><Token r={44} /></g></g></g><Fly path={fromPhone} at={5.6} take={1.7}><Token r={44} /></Fly>
  <g transform="translate(300 -262)"><g className="pop" style={d(7.2)}><path d="M-74 -46 H74 V32 H12 L-10 56 V32 H-74 Z" fill="var(--proof)" stroke="var(--ink)" strokeWidth="4" /><text y="9" textAnchor="middle" className="hw-t" style={{ fontSize: 48 }}>Yes</text></g></g>
</>
const carried = 'M250 -170 C290 -300 370 -300 428 -176', bounced = 'M428 -176 C360 -330 318 -200 334 -12'
const Cheat = () => <>
  <Pier from={40} to={300} /><g transform="translate(170 -12) scale(5)"><Juror tone="var(--ink)" head="var(--soft)"><rect x="-10" y="-56" width="20" height="6" fill="var(--ink)" /></Juror></g>
  <Pavilion x={606} s={1.18} />
  <g transform="translate(436 -196)"><path d="M-80 -118 H80 V84 H-80 Z" fill="var(--paper)" stroke="var(--ink)" strokeWidth="4" /><text y="-78" textAnchor="middle" className="hw-t" style={{ fontSize: 29 }}>Another</text><text y="-46" textAnchor="middle" className="hw-t" style={{ fontSize: 29 }}>order</text><rect x="-33" y="-20" width="66" height="66" fill="var(--ink)" />
    <g transform="translate(0 13)"><g className="pop" style={d(2.9)}><path d="M-26 -26 L26 26 M26 -26 L-26 26" stroke="var(--leak)" strokeWidth="13" /></g></g></g>
  <Fly path={carried} at={1} take={1.6}><g className="out" style={d(2.6)}><Token r={44} /></g></Fly><Fly path={bounced} at={2.7} take={1.6}><Token r={44} bad /></Fly>
</>
const yesIn = 'M150 -200 C190 -400 330 -400 360 -207', coinIn = 'M150 -170 C200 -300 310 -290 360 -88', coinBack = 'M572 -136 C440 -350 310 -350 226 -196'
const Pay = () => <>
  <Pier from={30} to={190} /><Ana x={104} /><Pavilion x={360} s={1.1} /><Shop x={662} s={0.9} />
  <Way path={yesIn} at={1} c="var(--proof-2)" /><Way path={coinIn} at={1} c="var(--water)" /><Fly path={coinIn} at={1} take={1.9}><Coin r={46} text={price} /></Fly><Fly path={yesIn} at={1} take={1.9}><Token r={36} /></Fly>
  <g transform="translate(662 -64)"><g className="pop" style={d(5.6)}><path d="M-68 -34 H68 V28 H-68 Z" fill="var(--paper)" stroke="var(--ink)" strokeWidth="4" /><text y="8" textAnchor="middle" className="hw-t" style={{ fontSize: 31 }}>Not yet</text></g></g>
</>
const Wrong = () => <>
  <Pier from={60} to={740} /><Ana x={190} /><path d="M400 -30 H700 V-12 H400 Z" fill="var(--water-2)" />
  <g transform="translate(550 -176)"><g className="drop" style={d(0.6)}><g transform="scale(3.300)"><Shirt fill={vendor.tint} /></g><g transform="translate(0 -84)"><rect x="-22" y="-14" width="44" height="34" fill="var(--paper)" /><text y="13" textAnchor="middle" className="hw-t" style={{ fontSize: 27 }}>{size}</text></g></g></g>
  <g className="in" style={d(1.7)}><rect x="430" y="-64" width="240" height="34" fill="var(--paper)" /><text x="550" y="-39" textAnchor="middle" className="hw-t" style={{ fontSize: 25 }}>{`${size} on the chart`}</text><path d="M432 -64 V-138 M668 -64 V-138" stroke="var(--ink)" strokeWidth="4" strokeDasharray="9 7" /></g>
  <g transform="translate(550 -112)"><path className="draw" style={d(2.4)} pathLength={100} d="M-76 0 H76" stroke="var(--fact)" strokeWidth="24" /><g className="in" style={d(3.2)}>{Array.from({ length: 13 }, (_, i) => <path key={i} d={`M${-72 + i * 12} -12 V${i % 3 ? -3 : 3}`} stroke="var(--ink)" strokeWidth="2.500" />)}</g>
    <g className="pop" style={d(3.6)}><path d="M-114 0 H-80 M80 0 H114" stroke="var(--leak)" strokeWidth="24" /></g></g>
  <g transform="translate(676 -300)"><g className="pop" style={d(4)}><circle r="40" fill="var(--leak)" /><path d="M-15 -15 L15 15 M15 -15 L-15 15" stroke="var(--paper)" strokeWidth="9" /></g></g>
</>
const Court = () => <>
  <g transform="translate(330 0) scale(1.7)"><Scales tilt={-9} left={<g transform="translate(0 -26) scale(.74)"><Shirt fill={vendor.tint} /></g>} right={<Chart />} jurors={false} />
    {[-66, 0, 66].map((x, i) => <g key={x} transform={`translate(${x} -24) scale(1.05)`}><Juror tone={i === 1 ? 'var(--sky-hour)' : 'var(--water)'} head="var(--on-water-soft)"><path d="M0 -64 V-73" stroke="var(--ink)" strokeWidth="2.500" /><circle cy="-74" r="3" fill="var(--ink)" /><rect x="-14" y="-65" width="28" height="23" rx="5" fill="var(--on-water-soft)" /><path d="M-6 -57 V-50 M6 -57 V-50" stroke="var(--ink)" strokeWidth="4" /></Juror><g transform="translate(0 -7) scale(.85)"><g className="pop" style={d(2 + i * 0.8)}><Ballot vote={2} /></g></g></g>)}</g>
  <text x="167" y="-436" textAnchor="middle" className="hw-t" style={{ fontSize: 27 }}>What arrived</text><text x="493" y="-436" textAnchor="middle" className="hw-t" style={{ fontSize: 27 }}>The shop's promise</text>
  <Pier from={590} to={790} /><path d="M576 -190 V0" stroke="var(--ink)" strokeWidth="4" strokeDasharray="10 8" />
  <g transform="translate(690 0)"><rect x="-66" y="-100" width="132" height="88" rx="4" fill="var(--water-2)" /><g transform="translate(0 -58)"><Lock s={1.35} /></g><text y="-150" textAnchor="middle" className="hw-t" style={{ fontSize: 27 }}>Ana's numbers</text><text y="-118" textAnchor="middle" className="hw-t" style={{ fontSize: 27 }}>stay outside</text></g>
</>
const ruled = 'M780 -470 C720 -450 600 -420 572 -256'
const Refund = () => <>
  <Pier from={40} to={300} /><Ana x={150} /><Pavilion x={572} />
  <Fly path={ruled} at={0.5} take={1.2}><g transform="scale(1.900)"><Ballot vote={2} /></g></Fly><g className="in" style={d(1.4)}><text x="628" y="-290" className="hw-t" style={{ fontSize: 28 }}>The ruling</text></g>
  <g transform="translate(572 -128)"><g className="out" style={d(2.6)}><Coin r={46} text={price} /></g></g>
  <g transform="translate(572 -70)"><g className="out" style={d(2)}><Lock s={1.3} c="var(--water)" hole="var(--paper)" /></g><g className="in" style={d(2)}><g transform="scale(1.300)"><path d="M-13 -6 V-30 A13 13 0 0 1 13 -30 V-24" fill="none" stroke="var(--proof-2)" strokeWidth="6" /><rect x="-21" y="-8" width="42" height="33" rx="4" fill="var(--proof-2)" /><circle cy="6" r="4.500" fill="var(--paper)" /><path d="M0 6 V15" stroke="var(--paper)" strokeWidth="4" /></g></g></g>
  <Way path={coinBack} at={2.6} c="var(--water)" /><Fly path={coinBack} at={2.6} take={2}><Coin r={52} text={price} /></Fly>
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
