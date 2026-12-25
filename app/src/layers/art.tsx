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

const blend = (a: string, b: string, t: number) => `color-mix(in srgb, ${b} ${t * 100}%, ${a})`
const v = (name: string) => `var(--${name})`
/** Her clothes, and the agent's: the same figure as in the story, in the colours of the tokens. */
const dress = {
  ana: { hair: blend(v('ink'), v('bottom'), 0.25), shine: blend(v('ink'), v('sky-hour'), 0.5), skin: blend(v('sky-sun'), v('fact-2'), 0.42), skin2: blend(blend(v('sky-sun'), v('fact-2'), 0.62), v('agent-2'), 0.24), top: blend(v('paper'), v('mist'), 0.12), top2: blend(v('mist-2'), v('sky-hour'), 0.2), skirt: blend(v('water-2'), v('water'), 0.12), skirt2: blend(v('water-2'), v('deep'), 0.5), band: blend(v('sky-hour'), v('water'), 0.1), thread: blend(v('sky-hour'), v('mist'), 0.62), stripe: blend(v('water-2'), v('sky-hour'), 0.42), shawl: blend(v('sky-hour'), v('mist'), 0.5), shawl2: blend(v('sky-hour'), v('mist'), 0.2), flower: v('paper'), heart: v('sky-sun'), phone: v('ink') },
  agent: { hair: blend(v('agent-2'), v('deep'), 0.3), shine: blend(v('agent-2'), v('agent'), 0.4), skin: blend(v('agent'), v('paper'), 0.5), skin2: blend(v('agent'), v('paper'), 0.16), top: blend(v('agent'), v('paper'), 0.72), top2: blend(v('agent'), v('paper'), 0.4), skirt: blend(v('agent'), v('agent-2'), 0.06), skirt2: blend(v('agent'), v('agent-2'), 0.55), band: blend(v('agent-2'), v('agent'), 0.08), thread: blend(v('agent'), v('paper'), 0.5), stripe: blend(v('agent'), v('agent-2'), 0.4), shawl: blend(v('agent'), v('paper'), 0.3), shawl2: blend(v('agent'), v('agent-2'), 0.3), flower: v('paper'), heart: v('agent'), phone: v('on-water') },
}
const SKIRT = 'M76 4 C70 22 67 40 67 56 C67 92 58 130 60 160 C62 200 74 250 71 306 C92 313 122 313 145 304 C146 250 138 204 140 160 C141 118 150 84 146 50 C144 32 138 16 131 2 Z'
const stripes = [[58, 2], [64, 1], [112, 2], [118, 1], [166, 2], [172, 1], [216, 2], [222, 1]].map(([y, h]) => `M40 ${y} h130 v${h} h-130 Z`).join(' ')
const woven = Array.from({ length: 9 }, (_, i) => `M${64 + i * 11} 282 l5.5 -9 l5.5 9 l-5.5 9 Z M${69.5 + i * 11} 299 l2.8 -4 l2.8 4 l-2.8 4 Z`).join(' ') + ' M30 262 h150 v3 h-150 Z M30 305 h150 v2 h-150 Z'

/** Ana, and in the water her AI: the same outline in bougainvillea pink. Her feet stand on (0,-4), her hair
 *  ends at -170, and she looks to the right. */
export function Person({ ai, phone = true }: { ai?: boolean; phone?: boolean }) {
  const c = ai ? dress.agent : dress.ana, id = useId()
  return (
    <g transform="translate(0 -4) scale(-.3 .3)">
      <path d="M12 -44 C12 -30 11 -22 6 -16 C-1 -10 -10 -9 -14 -4 C-15 -2 -14 -.5 -11 -.5 L28 -.5 C32 -1 32 -8 31 -16 C30 -26 31 -36 31 -44 Z" fill={c.skin2} />
      <path d="M-30 -44 C-30 -30 -31 -22 -36 -16 C-43 -10 -52 -9 -56 -4 C-57 -2 -56 -.5 -53 -.5 L-14 -.5 C-10 -1 -10 -8 -11 -16 C-12 -26 -11 -36 -11 -44 Z" fill={c.skin} />
      <g transform="translate(-104 -332)">
        <clipPath id={id}><path d={SKIRT} /></clipPath>
        <g clipPath={`url(#${id})`}>
          <path d={SKIRT} fill={c.skirt} /><path d={stripes} fill={c.stripe} />
          <path d="M112 0 C104 40 116 90 106 150 C98 210 114 260 108 330 L180 330 L180 0 Z" fill={c.skirt2} />
          <path d="M30 262 h150 v60 h-150 Z" fill={c.band} /><path d={woven} fill={c.thread} />
        </g>
      </g>
      <g transform="translate(5 -444)">
        <path d="M14 0 C30 26 42 70 42 120 C42 170 50 214 46 254 L18 258 C24 214 14 172 16 122 C17 74 12 34 2 10 Z" fill={c.shawl} />
        <path d="M14 0 C30 26 42 70 42 120 C42 170 50 214 46 254 L34 256 C38 212 30 170 31 122 C32 76 24 30 8 5 Z" fill={c.shawl2} />
      </g>
      <g transform="translate(-104 -552)">
        <path d="M86 78 L112 76 C112 90 116 100 124 108 L104 128 L80 112 C86 104 88 92 86 78 Z" fill={c.skin2} />
        <path d="M86 80 L98 84 C99 96 97 108 92 118 L80 112 C86 104 88 92 86 80 Z" fill={c.skin} />
        <path d="M82 108 C74 120 67 134 67 148 C67 172 76 190 78 208 C78 220 74 230 71 238 L136 240 C134 226 128 214 130 200 C137 176 141 150 134 128 C131 117 127 110 122 105 C112 116 94 118 82 108 Z" fill={c.top} />
        <path d="M122 105 C127 110 131 117 134 128 C141 150 137 176 130 200 C128 214 134 226 136 240 L98 239 C104 214 112 196 110 172 C108 150 112 128 122 105 Z" fill={c.top2} />
        <g transform="rotate(-10 104 88)">
          <path d="M75 27 C69 34 67 40 67 45 C66 49 61 55 58.5 59 C58 61 62 62 63.5 63 C62.5 65 61.8 66.5 63 68 C62.5 69.5 62.6 71 64 72.5 C63 76 64 82 69 85 C76 88 86 88 93 83 L104 74 L104 30 Z" fill={c.skin} />
          <path d="M88 86 C98 80 104 70 104 58 L108 92 L88 104 Z" fill={c.skin2} />
          <path d="M71 33 C73 15 92 6 108 12 C126 19 133 38 128 56 C125 67 118 74 110 79 C105 74 102 67 102 60 C96 60 91 55 90 47 C86 44 78 42 71 33 Z" fill={c.hair} />
          <path d="M106 14 C102 0 114 -13 129 -11 C145 -9 152 6 146 20 C141 31 126 34 116 28 C110 25 107 20 106 14 Z" fill={c.hair} />
          <path d="M80 25 C92 16 106 18 114 28 M92 38 C102 34 112 38 118 48 M115 6 C119 -3 131 -4 137 4" fill="none" stroke={c.shine} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M97 56 C102 54 105 59 102 64 C100 67 97 65 97 62 Z" fill={c.skin} />
          <g transform="translate(118 27)" fill={c.flower}>{[0, 72, 144, 216, 288].map((r) => <path key={r} transform={`rotate(${r})`} d="M0 0 C-7.4 -4.2 -6 -12 .6 -13 C6.600 -11.400 5 -3.600 0 0 Z" />)}<circle r="3" fill={c.heart} /></g>
        </g>
      </g>
      <g transform="translate(-70 -448)">
        {phone && <path d="M14 14 C13 11 15 9 18 9 L32 13 C35 14 36 16 35 19 L26 52 C25 55 23 56 20 55 L7 51 C4 50 3 48 4 45 Z" fill={c.phone} />}
        <path d="M62 40 C64 62 68 78 74 90 C62 86 50 74 42 58 C38 50 34 44 28 42 C22 40 16 42 17 47 C18 51 22 52 24 56 C32 78 50 100 72 110 C82 114 92 110 93 99 C94 80 93 60 90 40 Z" fill={c.skin} />
        <path d="M80 40 C84 60 86 80 84 96 C80 104 70 102 58 94 C50 88 40 78 34 66 C42 84 56 102 72 110 C82 114 92 110 93 99 C94 80 93 60 90 40 Z" fill={c.skin2} />
        <path d="M60 16 C56 34 56 50 58 64 C70 70 84 69 95 64 C96 46 93 26 84 8 C76 2 66 6 60 16 Z" fill={c.top} />
        <path d="M84 8 C93 26 96 46 95 64 C90 67 85 68 80 68.5 C85 48 83 28 76 5 C79 5 82 6 84 8 Z" fill={c.top2} />
      </g>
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
