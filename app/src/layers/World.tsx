// The whole architecture as one picture: a cross-section through still water in Chiang Mai. The
// mountain and its reflection make the diamond of the logo, and her facts swim inside the lower half.
import { memo, type ReactNode, type Ref } from 'react'
import { Fish, type FactName } from '../look/Fish.tsx'
import { Ballot, Coin, Chart, Mirror, PanShirt, Person, Rise, Sala, Scales, Shirt } from './art.tsx'
import { House, HouseShade } from './House.tsx'
import { price } from './data.ts'
import { curveOf, type Standing, type Step } from './order.ts'
import { shoal, wide, type Plan, type Spot, type View } from './places.ts'

const base = (s: Spot) => ({ transformOrigin: `${s.x}px ${s.y}px` })
export const at = (s: Spot, extra = '') => `translate(${s.x} ${s.y}) scale(${s.k}) ${extra}`
export const lineNames: (FactName | null)[] = ['chest', 'waist', 'shoulders', 'sleeve', null, null, null, 'birthday', 'PIN', null, null, null]
/** The order in the diamond puts her filled lines in the middle. */
export const slotOf = [3, 4, 5, 6, 0, 1, 2, 7, 8, 9, 10, 11]
export const sealTones = ['var(--on-water-soft)', 'var(--sky-hour)', 'var(--on-water-soft)', 'var(--proof)', 'var(--sky-hour)', 'var(--on-water-soft)', 'var(--sky-hour)', 'var(--on-water-soft)', 'var(--sky-hour)', 'var(--on-water-soft)', 'var(--sky-hour)']

const FAR = 2600
const wave = (y: number, a: number, l: number) => {
  let d = `M${-FAR} ${y}`
  for (let x = -FAR, i = 0; x < FAR * 1.4; x += l, i++) d += ` q${l / 2} ${i % 2 ? a : -a} ${l} 0`
  return `${d} V3000 H${-FAR} Z`
}

export function OneFish({ name, w = 120, className, i = 0 }: { name: FactName | null; w?: number; className?: string; i?: number }) {
  return (
    <g className={className} style={{ '--i': i } as never}><g transform={`translate(${-w / 2} ${-w * 0.267})`}>
      {name ? <Fish fact={name} size={w} /> // a line she has not filled in is only an outline
        : <path transform={`scale(${w / 120})`} d="M34 32 L70 4 L106 32 L70 60 Z M34 32 L14 17 L20 32 L14 47 Z M44 32 L70 12 L96 32 L70 52 Z" fill="none" stroke="var(--on-water-soft)" strokeWidth="2.4" strokeLinejoin="round" opacity=".55" />}
    </g></g>
  )
}

const house = (x: number, w: number, h: number, roof = 0) => `M${x} 0 V${-h} ${roof ? `L${x + w / 2} ${-h - roof} L${x + w} ${-h}` : `H${x + w}`} V0 Z`
const chedi = (x: number, s: number) => `M${x - 34 * s} 0 L${x - 30 * s} ${-16 * s} H${x - 24 * s} L${x - 20 * s} ${-34 * s} H${x - 15 * s} C${x - 15 * s} ${-58 * s} ${x - 5 * s} ${-60 * s} ${x - 3 * s} ${-78 * s} L${x} ${-120 * s} L${x + 3 * s} ${-78 * s} C${x + 5 * s} ${-60 * s} ${x + 15 * s} ${-58 * s} ${x + 15 * s} ${-34 * s} H${x + 20 * s} L${x + 24 * s} ${-16 * s} H${x + 30 * s} L${x + 34 * s} 0 Z`
const palm = (x: number, h: number) => `M${x - 2} 0 L${x + 3} ${-h} L${x + 6} ${-h} L${x + 5} 0 Z M${x + 4} ${-h} q-20 -16 -34 2 q18 -6 34 -2 q-8 -24 -28 -22 q18 4 28 22 q6 -26 26 -24 q-16 6 -26 24 q22 -14 34 6 q-16 -8 -34 -6 Z`

const trailOf = { word: 'var(--agent)', ask: 'var(--paper)', sealed: 'var(--proof)', proof: 'var(--proof)', coin: 'var(--paper)', wrong: 'var(--leak)', ruling: 'var(--paper)' } as const
const slices = [[0, 58], [66, 52], [126, 46], [180, 40], [228, 34], [270, 28], [306, 23], [337, 18], [362, 14]]

/** `data-far` is how much of the camera's way a thing goes along: the further off it is, the slower it passes. */
export const World = memo(function World({ plan, view, steps, traveller, trail, splash, coin, shirt, votes, checks, gate, fold, walked, glow }: { plan: Plan; view: View; steps: Step[]; traveller: Ref<SVGGElement>; trail: Ref<SVGPathElement>; splash: Ref<SVGGElement> } & Standing) {
  const { line, peak } = plan
  const isWide = plan === wide
  const X = (x: number) => (x - 24) * peak.k + peak.x
  const mount = `M${X(24)} ${line - 20.4 * peak.k} L${X(31)} ${line - 10.9 * peak.k} L${X(34.5)} ${line - 11.9 * peak.k} L${X(44)} ${line} H${X(4)} L${X(14.5)} ${line - 9.8 * peak.k} L${X(17.5)} ${line - 9 * peak.k} Z`
  const group = (s: Spot, children: ReactNode, cls = '') => <g transform={at(s)} className={cls}>{children}</g>
  const sun = isWide ? [1262, line - 128, 104] : [640, line - 300, 84]
  return (
    <svg className="world-svg" viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} preserveAspectRatio="none" aria-hidden="true">
      {/* the sky, from blue hour to first light, in flat bands */}
      <rect x={-FAR} y={-3000} width={FAR * 3} height={3000 + line} fill="var(--sky-hour)" />
      <g data-far=".5">
      {[[0.74, 'var(--l-sky-1)'], [0.56, 'var(--l-sky-2)'], [0.4, 'var(--l-sky-3)'], [0.22, 'var(--sky-first)']].map(([f, c], i) => (
        <path key={i} d={`M${-FAR} ${line - 460 * (f as number)} q${FAR * 0.75} ${-46 + i * 14} ${FAR * 1.5} 0 t${FAR * 1.5} 0 V${line} H${-FAR} Z`} fill={c as string} />
      ))}
      <circle cx={sun[0]} cy={sun[1]} r={sun[2]} fill="var(--sky-sun)" />
      </g>
      <path data-far=".3" d={`M${peak.x - 1500} ${line} L${peak.x - 900} ${line - 150} L${peak.x - 640} ${line - 96} L${peak.x - 430} ${line - 190} L${peak.x - 120} ${line} Z M${peak.x + 60} ${line} L${peak.x + 420} ${line - 120} L${peak.x + 560} ${line - 84} L${peak.x + 820} ${line - 168} L${peak.x + 1500} ${line} Z`} fill="var(--l-far)" />
      <g data-far=".15"><path d={mount} fill="var(--water)" />
      <path d={`M${X(24)} ${line - 20.4 * peak.k} L${X(31)} ${line - 10.9 * peak.k} L${X(27.5)} ${line - 7 * peak.k} L${X(30)} ${line - 3 * peak.k} L${X(26)} ${line} H${X(44)} L${X(34.5)} ${line - 11.9 * peak.k} L${X(31)} ${line - 10.9 * peak.k} Z`} fill="var(--water-2)" /></g>
      <g data-far=".07"><g transform={`translate(0 ${line})`} fill="var(--l-city)">
        {(isWide ? [[-420, 70, 96], [-342, 54, 60, 26], [-280, 88, 130], [-186, 60, 74], [-120, 74, 104, 30], [-40, 56, 70], [22, 46, 92], [330, 58, 74, 24], [392, 44, 50], [440, 60, 88], [506, 46, 40, 20], [1180, 60, 44, 22], [1244, 46, 70], [1296, 62, 96], [1500, 60, 70, 26], [1566, 52, 108], [1624, 80, 64], [1710, 66, 120, 30], [1782, 90, 84]]
          : [[300, 46, 46, 18], [350, 40, 66], [560, 44, 60], [608, 54, 38, 18], [740, 60, 80], [806, 70, 54, 22]]).map(([x, w, h, r]) => <path key={x} d={house(x, w, h, r)} />)}
        <path d={chedi(isWide ? 566 : 330, isWide ? 1.1 : 0.9)} /><path d={palm(isWide ? 1530 : 566, 84)} /><path d={palm(isWide ? 356 : 590, isWide ? 104 : 70)} />
      </g></g>

      {/* the water */}
      <path d={wave(line, 0, 200)} fill="var(--water)" />
      <path data-far="-.12" d={wave(line + (isWide ? 178 : 210), 16, 260)} fill="var(--water-2)" />
      <path data-far="-.22" d={wave(line + (isWide ? 340 : 420), 18, 320)} fill="var(--deep)" />
      <path data-far="-.34" d={wave(line + (isWide ? 474 : 600), 14, 380)} fill="var(--bottom)" />
      <g className="slices">{slices.map(([y, h], i) => {
        const half = (yy: number) => 360 * (1 - yy / 392)
        return <path key={i} data-far={0.15 + (i % 2 ? 0.05 : 0.015) + i * 0.012} className="slice" style={{ '--i': i } as never} opacity={0.96 - i * 0.05} d={`M${peak.x - half(y)} ${line + 12 + y} H${peak.x + half(y)} L${peak.x + half(y + h)} ${line + 12 + y + h} H${peak.x - half(y + h)} Z`} fill="var(--l-mirror)" />
      })}</g>
      <g data-far=".5" fill="var(--sky-sun)" opacity=".55">{[14, 32, 54, 80].map((y, i) => <rect key={y} className="slice" style={{ '--i': i } as never} x={sun[0] - 84 + i * 14} y={line + y} width={168 - i * 28} height={8 - i} rx="1" />)}</g>

      {/* the bank */}
      {isWide ? <path d={`M${-FAR} ${line - 22} H44 L62 ${line + 40} L20 ${line + 130} L70 ${line + 240} L-10 ${line + 380} L60 3000 H${-FAR} Z`} fill="var(--ink)" />
        : <path d={`M${-FAR} 604 H286 L262 640 L176 664 L160 760 L60 ${line + 60} L34 ${line + 220} L-20 ${line + 420} L30 3000 H${-FAR} Z`} fill="var(--l-bank)" />}

      {isWide && <g transform={at(plan.shop)} opacity=".35"><Mirror depth={140}><HouseShade /></Mirror></g>}
      {group(plan.sala, <Mirror><Sala plain /></Mirror>)}
      {group(plan.scales, <Mirror w={170}><Scales plain /></Mirror>)}

      <g className="place" data-place="shop" style={base(plan.shop)}>{group(plan.shop, <House />)}</g>
      <path d={`M${isWide ? 316 : -60} ${line - 16} H${plan.ana.x + 52} V${line - 6} H${isWide ? 316 : -60} Z`} fill="var(--ink)" />
      {[24, 44].map((d) => <rect key={d} x={plan.ana.x + d} y={line - 10} width="7" height="34" fill="var(--ink)" />)}
      <g className="place" data-place="agent" style={base(plan.ana)}>
        <g transform={at(plan.ana)}><Mirror depth={172} squash={1}><Person ai /></Mirror></g>
        <g transform={at(plan.ana, 'translate(0 -12)')}><Person /></g>
      </g>
      <g className="place" data-place="contract" style={base(plan.sala)}>{group(plan.sala, <Sala seals={sealTones} coin={<g transform="translate(0 -92)"><path d="M0 -36 V-64" stroke="var(--ink)" strokeWidth="2.5" /><g className="world-coin" data-on={coin || undefined}><Coin text={price} r={32} /></g></g>} />)}
        <g transform={at(plan.sala)}>{[-62, 0, 62].map((x, i) => <path key={x} className="world-check" data-on={checks > i || undefined} d="M0 -9 L9 0 L0 9 L-9 0 Z" transform={`translate(${x} -139)`} />)}</g></g>
      <g className="place" data-place="kleros" style={base(plan.scales)}>{group(plan.scales, <Scales tilt={shirt ? -7 : 5} left={shirt && <PanShirt wrong={shirt === 'wrong'} />} right={<Chart />} />)}
        <g transform={at(plan.scales)}>{[0, 1, 2].map((i) => <g key={i} transform={`translate(${(i - 1) * 46} -112) scale(.72)`}><g className="world-vote" data-on={votes > i || undefined}><Ballot vote={2} /></g></g>)}</g></g>

      {/* her facts */}
      <g className="place" data-place="vault" style={base(plan.shoal)}><g transform={at(plan.shoal)} className="world-shoal" data-fold={fold || undefined}>
        {lineNames.map((name, n) => { const [x, y] = shoal[slotOf[n]]; return <g key={n} className="world-fish" style={{ '--x': `${x}px`, '--y': `${y}px`, '--i': n } as never}><OneFish name={name} w={112} className="swim" i={n} /></g> })}
      </g></g>
      <g className="place" data-place="proof" style={base(plan.rise)}><g transform={at(plan.rise)}><Rise h={plan.rise.h} /></g></g>
      <g className="place" data-place="rules" style={base(plan.touch)}>
        <g transform={at({ ...plan.touch, y: line + 3, k: 1 })}><ellipse rx="66" ry="10" fill="none" stroke="var(--on-water)" strokeWidth="3" className="touch-ring" /><ellipse rx="36" ry="5.4" fill="none" stroke="var(--on-water)" strokeWidth="2.4" className="touch-ring" /></g>
        <g transform={at(plan.touch, 'rotate(-34)')}><OneFish name="chest" /></g>
        <path d={`M${plan.leap.x + 62} ${line + 2} Q${plan.leap.x + 26} ${line - 176} ${plan.leap.x - 62} ${line - 40}`} fill="none" stroke="var(--on-water)" strokeWidth="2.5" strokeDasharray="2 9" strokeLinecap="round" />
        <g transform={at(plan.leap, 'rotate(-158) scale(1 -1)')}><OneFish name="name" className="leaper" /></g>
      </g>
      <path d={wave(line, 3, 90).replace(/ V3000.*$/, '')} fill="none" stroke="var(--on-water)" strokeWidth="2.5" opacity=".85" className="topline" />
      <g className="route" data-glow={glow || undefined}>{steps.flatMap((s) => s.legs).map((l, i) => <g key={i} data-on={i < walked || undefined} style={{ '--i': i, stroke: trailOf[l.token] } as never}><path d={curveOf(l)} pathLength={1} /><path d={curveOf(l)} pathLength={1} /></g>)}</g>
      <g className="world-gate" data-now={gate || undefined} transform={`translate(${plan.touch.x} ${line - 4})`}><circle r="54" pathLength={100} /></g>
      <g ref={splash} className="splash"><ellipse rx="60" ry="9" /><ellipse rx="34" ry="5" /></g>
      <path ref={trail} className="trail" fill="none" stroke="var(--paper)" strokeWidth="3.5" strokeLinecap="round" pathLength={1} />
      <g ref={traveller} className="traveller" style={{ opacity: 0 }}>
        <g data-token="word"><path d="M-30 -24 H30 V14 H-6 L-18 28 V14 H-30 Z" fill="var(--paper)" /><path d="M-18 -12 H18 M-18 -1 H8" stroke="var(--agent)" strokeWidth="4" /></g>
        <g data-token="ask"><path d="M-34 -22 H34 V22 H-34 Z" fill="var(--paper)" /><path d="M-22 -8 H22 M-22 6 H4" stroke="var(--ink)" strokeWidth="4" /><circle cx="17" cy="7" r="6" fill="none" stroke="var(--water)" strokeWidth="4" /></g>
        <g data-token="proof"><circle r="26" fill="none" stroke="var(--proof)" strokeWidth="6" /><path d="M0 -13 L13 0 L0 13 L-13 0 Z" fill="var(--proof)" /></g>
        <g data-token="coin"><Coin text={price} r={30} /></g>
        <g data-token="sealed"><path d="M0 -40 L40 0 L0 40 L-40 0 Z" fill="var(--ink)" stroke="var(--on-water)" strokeWidth="4" /><OneFish name="chest" w={56} /></g>
        <g data-token="wrong"><circle r="38" fill="var(--sky-first)" /><g transform="scale(.8)"><Shirt wrong /></g></g>
        <g data-token="ruling"><path d="M0 -30 L30 0 L0 30 L-30 0 Z" fill="var(--paper)" /><path d="M-12 0 L-3 10 L13 -9" fill="none" stroke="var(--ink)" strokeWidth="6" /></g>
      </g>
    </svg>
  )
})
