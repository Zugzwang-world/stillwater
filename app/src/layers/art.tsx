// The cast: Ana and her reflection, the shop, the pavilion, the scales. Each is a group for use inside
// any <svg>, drawn around its own spot on the waterline (0,0) with up below zero. They need only the
// colours in look/tokens.css, so every part of the site can use them:
//   <svg viewBox="-60 -190 120 380"><Person /><Mirror squash={1}><Person ai /></Mirror></svg>
import { useId, type CSSProperties, type ReactNode } from 'react'
import './art.css'

const mix = (a: string, share: number, b: string) => `color-mix(in oklab, var(--${a}) ${share}%, var(--${b}))`
export const tint = { skin: mix('sky-sun', 62, 'fact-2'), pink: mix('agent', 55, 'paper'), celadon: mix('proof-2', 42, 'mist'), glass: mix('water-2', 86, 'on-water') }

const bars = [[0, 32], [35, 28], [66, 25], [95, 22], [120.5, 19], [143, 17], [163.5, 14], [181, 11]] // the slices of a reflection, as in the logo
/** Whatever stands on the water, seen in it: upside down, in slices that drift. */
export function Mirror({ children, w = 200, squash = 0.86, depth = 178, still }: { children: ReactNode; w?: number; squash?: number; depth?: number; still?: boolean }) {
  const id = useId()
  return (
    <g>
      {bars.filter(([y]) => y < depth).map(([y, h], i) => (
        <g key={i} className={still ? undefined : 'slice'} style={{ '--i': i } as CSSProperties}>
          <clipPath id={`${id}${i}`}><rect x={-w} y={y} width={w * 2} height={h} /></clipPath>
          <g clipPath={`url(#${id}${i})`}><g transform={`scale(1 ${-squash})`}>{children}</g></g>
        </g>
      ))}
    </g>
  )
}

export function Shirt({ fill = 'var(--paper)', ink = 'var(--ink)', s = 1, wrong }: { fill?: string; ink?: string; s?: number; wrong?: boolean }) {
  const f = wrong ? 'var(--leak)' : fill
  return (
    <g transform={`scale(${s})`}>
      <path d="M-13 -30 L-30 -22 L-42 4 L-29 10 L-23 -2 L-23 34 H23 V-2 L29 10 L42 4 L30 -22 L13 -30 L0 -20 Z" fill={f} />
      <path d="M-13 -30 L0 -14 L13 -30 L7 -31 L0 -22 L-7 -31 Z" fill={ink} opacity=".9" />
      <path d="M0 -13 V34" stroke={ink} strokeWidth="1.6" opacity=".55" />
      {[-4, 8, 20].map((y) => <circle key={y} cx="4" cy={y} r="1.7" fill={ink} opacity=".7" />)}
    </g>
  )
}

export function Coin({ r = 34, text, half }: { r?: number; text: string; half?: boolean }) {
  return (
    <g>
      <circle r={r} fill="var(--paper)" /><circle r={r * 0.84} fill="none" stroke="var(--ink)" strokeWidth={r * 0.055} />
      <text textAnchor="middle" y={r * 0.07} style={{ font: `700 ${r * (half ? 0.6 : 0.56)}px var(--display)`, letterSpacing: '-.03em' }} fill="var(--ink)">{text}</text>
      <text textAnchor="middle" y={r * 0.44} style={{ font: `600 ${r * 0.27}px var(--display)` }} fill="var(--soft)">USDC</text>
    </g>
  )
}

const Kalae = ({ y, s = 1, c }: { y: number; s?: number; c: string }) => <path d={`M${-13 * s} ${y - 20 * s} L${7 * s} ${y + 6 * s} M${13 * s} ${y - 20 * s} L${-7 * s} ${y + 6 * s}`} stroke={c} strokeWidth={6 * s} strokeLinecap="square" fill="none" />

/** A river house with the crossed gable ends of the north. */
export function ShopHouse({ plain, shirts = true }: { plain?: boolean; shirts?: boolean }) {
  const c = plain ? { wall: 'var(--sky-first)', roof: 'var(--proof-2)', low: tint.celadon, dark: 'var(--proof-2)', post: tint.celadon }
    : { wall: 'var(--paper)', roof: 'var(--ink)', low: 'var(--water-2)', dark: 'var(--water-2)', post: 'var(--ink)' }
  return (
    <g>
      {[-92, -34, 34, 92].map((x) => <rect key={x} x={x - 5} y={-26} width="10" height="30" fill={c.post} />)}
      <rect x="-104" y="-142" width="208" height="118" fill={c.wall} />
      <path d="M-104 -142 L0 -214 L104 -142 Z" fill={c.wall} />
      <path d="M0 -190 L17 -171 L0 -152 L-17 -171 Z" fill={c.dark} opacity={plain ? 0.5 : 1} />
      <path d="M-128 -128 L0 -222 L128 -128 L112 -122 L0 -204 L-112 -122 Z" fill={c.roof} />
      <Kalae y={-224} c={c.roof} />
      <path d="M-124 -118 L-104 -142 H104 L124 -118 Z" fill={c.low} />
      <rect x="-86" y="-108" width="112" height="66" fill={c.dark} />
      {shirts && !plain && <><path d="M-82 -101 H22" stroke="var(--on-water-soft)" strokeWidth="2" />
        {[-62, -30, 2].map((x) => <g key={x} transform={`translate(${x} -74)`}><path d="M0 -20 V-27" stroke="var(--on-water-soft)" strokeWidth="1.6" /><Shirt s={0.36} ink="var(--water-2)" /></g>)}</>}
      {!plain && <path d="M-94 -108 H34 L42 -94 H-102 Z" fill={tint.celadon} />}
      {!plain && [-94, -62, -30, 2].map((x) => <path key={x} d={`M${x} -108 h16 l1 14 h-${x < -30 ? 19 : 17} Z`} fill="var(--paper)" />)}
      <rect x="46" y="-108" width="40" height="84" fill={c.dark} />
      <rect x="-116" y="-28" width="232" height="9" fill={c.roof} />
    </g>
  )
}

/** Ana, and in the water her AI: the same outline in bougainvillea pink. */
export function Person({ ai, phone = true }: { ai?: boolean; phone?: boolean }) {
  const c = ai ? { skin: 'var(--agent)', hair: 'var(--agent-2)', top: tint.pink, skirt: 'var(--agent)', hem: 'var(--agent-2)' }
    : { skin: tint.skin, hair: 'var(--ink)', top: 'var(--paper)', skirt: 'var(--water-2)', hem: 'var(--sky-hour)' }
  return (
    <g>
      <path d="M-13 -4 V-26 H-3 V-4 Z M3 -4 V-26 H13 V-4 Z" fill={c.skin} />
      <path d="M-17 -98 H17 L23 -16 H-23 Z" fill={c.skirt} />
      <path d="M-22.2 -26 H22.2 L23 -16 H-23 Z" fill={c.hem} /><path d="M-21 -38 H21 L21.5 -33 H-21.5 Z" fill={c.hem} />
      <path d="M-5 -136 H5 V-122 H-5 Z" fill={c.skin} />
      <path d="M-17 -96 L-20 -116 C-21 -126 -14 -129 -6 -130 L0 -125 L6 -130 C14 -129 21 -126 20 -116 L17 -96 Z" fill={c.top} />
      <path d="M-20 -119 C-25 -108 -25 -98 -22 -86 L-15 -88 C-17 -98 -16 -108 -13 -116 Z" fill={c.skin} />
      <path d="M19 -121 C25 -112 26 -104 24 -98 L36 -108 L40 -102 L22 -87 C17 -86 16 -92 16 -98 Z" fill={c.skin} />
      {phone && <path d="M35 -124 L43 -121 L38 -103 L30 -106 Z" fill={ai ? 'var(--on-water)' : 'var(--ink)'} />}
      <circle cy="-147" r="13.5" fill={c.skin} />
      <path d="M-14.5 -143 C-18 -163 -4 -166 4 -163 C13 -161 16 -153 13.5 -146 C9 -148 5 -152 2 -156 C-2 -150 -8 -147 -14.5 -143 Z" fill={c.hair} />
      <circle cx="-11" cy="-162" r="8" fill={c.hair} />
    </g>
  )
}

/** An open pavilion on the water. Everybody can see in, and the money hangs in the middle. */
export function Sala({ plain, coin, seals = [] }: { plain?: boolean; coin?: ReactNode; seals?: string[] }) {
  const c = plain ? { roof: tint.glass, low: tint.glass, post: tint.glass, deck: tint.glass } : { roof: 'var(--ink)', low: 'var(--water-2)', post: 'var(--paper)', deck: 'var(--ink)' }
  return (
    <g>
      {[-104, -52, 52, 104].map((x) => <rect key={x} x={x - 4} y={-24} width="8" height="28" fill={c.deck} />)}
      {[-96, -58, 58, 96].map((x) => <rect key={x} x={x - 5} y={-136} width="10" height="104" fill={c.post} />)}
      {!plain && <><path d="M-96 -58 H-58 M58 -58 H96" stroke="var(--paper)" strokeWidth="5" /><path d="M-96 -47 H-58 M58 -47 H96" stroke="var(--paper)" strokeWidth="3" /></>}
      <path d="M-146 -124 L-88 -168 H88 L146 -124 L126 -122 H-126 Z" fill={c.low} />
      <path d="M-98 -156 L0 -232 L98 -156 L80 -152 H-80 Z" fill={c.roof} />
      <Kalae y={-234} c={c.roof} />
      {!plain && <path d="M0 -205 L15 -188 L0 -171 L-15 -188 Z" fill="var(--sky-first)" />}
      <rect x="-122" y="-34" width="244" height="13" fill={c.deck} />
      {seals.map((f, i) => <path key={i} d="M0 -5.4 L5.4 0 L0 5.4 L-5.4 0 Z" transform={`translate(${(i - (seals.length - 1) / 2) * 15} -27.5)`} fill={f} />)}
      {coin}
    </g>
  )
}

/** One juror: a robe and a head, and no claim about who is inside. */
export function Juror({ tone = 'var(--water-2)', head = tint.skin, children }: { tone?: string; head?: string; children?: ReactNode }) {
  return <g><path d="M-20 0 C-20 -28 -12 -42 0 -42 C12 -42 20 -28 20 0 Z" fill={tone} /><path d="M-7 -41 L0 -22 L7 -41 Z" fill="var(--paper)" /><circle cy="-52" r="11.5" fill={head} />{children}</g>
}

/** Scales standing on the water. `tilt` in degrees: below zero the left pan goes down. */
export function Scales({ tilt = 0, left, right, plain, jurors = true }: { tilt?: number; left?: ReactNode; right?: ReactNode; plain?: boolean; jurors?: boolean }) {
  const ink = plain ? tint.glass : 'var(--ink)'
  const arm = 96, rad = (tilt * Math.PI) / 180
  const pan = (side: number, on?: ReactNode) => (
    <g className="pan" style={{ translate: `${side * arm * Math.cos(rad)}px ${-206 + side * arm * Math.sin(rad)}px` }}>
      <path d="M0 0 L-34 66 M0 0 L34 66" stroke={ink} strokeWidth="2.4" />
      {on && <g transform="translate(0 66)">{on}</g>}
      <path d="M-42 66 H42 C38 84 20 90 0 90 C-20 90 -38 84 -42 66 Z" fill={plain ? ink : 'var(--water-2)'} />
    </g>
  )
  return (
    <g>
      <path d="M-5 -214 H5 L9 -20 H-9 Z" fill={ink} />
      <path d="M-74 -12 H74 L88 4 H-88 Z" fill={ink} /><rect x="-60" y="-24" width="120" height="13" fill={plain ? ink : 'var(--water-2)'} />
      <g className="beam" style={{ transformOrigin: '0px -206px', rotate: `${tilt}deg` }}>
        <path d={`M${-arm - 6} -209 H${arm + 6} V-203 H${-arm - 6} Z`} fill={ink} />
      </g>
      <path d="M0 -236 L15 -218 L0 -200 L-15 -218 Z" fill={plain ? ink : 'var(--water)'} />
      {pan(-1, left)}{pan(1, right)}
      {jurors && [-46, 0, 46].map((x, i) => <g key={x} transform={`translate(${x} -24) scale(.92)`}><Juror tone={plain ? ink : ['var(--water)', 'var(--sky-hour)', 'var(--water)'][i]} head={plain ? ink : tint.celadon} /></g>)}
    </g>
  )
}
/** The shop's chart and a tape: what the shirt is weighed against. */
export const Chart = () => (
  <g><path d="M-22 -44 H18 V0 H-22 Z" fill="var(--paper)" /><path d="M-15 -35 H11 M-15 -26 H11 M-15 -17 H4" stroke="var(--ink)" strokeWidth="2.4" />
    <circle cx="20" cy="-13" r="13" fill={tint.celadon} /><circle cx="20" cy="-13" r="6.5" fill="var(--paper)" /><path d="M20 0 H37 V-6 H28" fill={tint.celadon} /></g>
)
export const PanShirt = ({ wrong }: { wrong?: boolean }) => <g transform="translate(0 -26) scale(.74)"><Shirt wrong={wrong} /></g>

/** The proof on its way up: rings that widen until they reach the surface. */
export function Rise({ h = 150, n = 5, w = 74 }: { h?: number; n?: number; w?: number }) {
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const t = i / (n - 1), rx = w * (1 - 0.72 * t)
        return <ellipse key={i} className="rise-ring" style={{ '--i': n - 1 - i } as CSSProperties} cy={h * t} rx={rx} ry={rx * 0.17} fill="none" stroke="var(--proof)" strokeWidth={5 - 2.6 * t} />
      })}
    </g>
  )
}
