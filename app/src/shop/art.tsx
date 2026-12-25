// The drawings of the shop scene. Flat paper shapes in the colours of look/tokens.css.
import { useEffect, useState, type ReactNode } from 'react'
import { Juror as Robe, Person, Sala, Scales as Beam } from '../layers/art.tsx'
import { Fish, type FactName } from '../look/Fish.tsx'

const c = { paper: 'var(--paper)', mist: 'var(--mist)', mist2: 'var(--mist-2)', line: 'var(--line)', ink: 'var(--ink)', water: 'var(--water)', water2: 'var(--water-2)', deep: 'var(--deep)', sun: 'var(--sky-sun)', proof: 'var(--proof)', proof2: 'var(--proof-2)', leak: 'var(--leak)', agent: 'var(--agent)', agent2: 'var(--agent-2)', soft: 'var(--soft)' }

/** A band-collar linen shirt, as the tailors of Chiang Mai cut it. `cut` below 1 is too narrow, and one
 *  that is known to be `wrong` is red wherever it hangs. */
export function Shirt({ mark, cut = 1, tape, bad, wrong, size = 120, stroke = c.ink }: { mark?: string; cut?: number; tape?: string; bad?: boolean; wrong?: boolean; size?: number; stroke?: string }) {
  const [cloth, fold, collar] = wrong ? [c.leak, 'color-mix(in oklab, var(--leak) 84%, var(--ink))', 'color-mix(in oklab, var(--leak) 70%, var(--ink))'] : [c.paper, c.mist, c.mist2]
  return (
    <svg width={size} height={size * .96} viewBox="0 0 150 144" aria-hidden="true" style={{ overflow: 'visible' }}>
      <g transform={`translate(75 0) scale(${cut} 1) translate(-75 0)`}>
        <path d="M56 14 L34 23 L5 72 L29 87 L41 68 V138 H109 V68 L121 87 L145 72 L116 23 L94 14 Q75 27 56 14 Z" fill={cloth} stroke={stroke} strokeWidth="3" strokeLinejoin="round" />
        <path d="M41 68 V136.500 H56 V40 Z" fill={fold} />
        <path d="M56 14 Q75 27 94 14 L91 8 Q75 18 59 8 Z" fill={collar} stroke={stroke} strokeWidth="3" strokeLinejoin="round" />
        <path d="M75 23 V76" stroke={c.line} strokeWidth="2.500" />
        {[34, 48, 62].map((y) => <circle key={y} cx="75" cy={y} r="2.600" fill={stroke} />)}
      </g>
      {mark && <g><rect x="84" y="92" width={mark.length > 1 ? 32 : 24} height="24" fill={c.water} /><text x={mark.length > 1 ? 100 : 96} y="110" textAnchor="middle" fill={c.paper} style={{ font: '700 17px var(--display)' }}>{mark}</text></g>}
      {tape && <Tape text={tape} bad={bad && !wrong} />}
    </svg>
  )
}
/** A tape measure across the chest. */
function Tape({ text, bad }: { text: string; bad?: boolean }) {
  return (
    <g>
      <rect x="26" y="62" width="98" height="20" fill={c.sun} stroke={c.ink} strokeWidth="2" />
      {Array.from({ length: 13 }, (_, i) => <path key={i} d={`M${32 + i * 7.2} 62 V${i % 3 ? 67 : 71}`} stroke={c.ink} strokeWidth="1.500" />)}
      <rect x="52" y="54" width="46" height="27" fill={bad ? c.leak : c.ink} />
      <text x="75" y="73" textAnchor="middle" fill={c.paper} style={{ font: '700 17px var(--display)' }}>{text}</text>
    </g>
  )
}

export function Ticket({ size = 120, mark = 'Sunday night' }: { size?: number; mark?: string }) {
  return (
    <svg width={size} height={size * .62} viewBox="0 0 150 93" aria-hidden="true" style={{ overflow: 'visible' }}>
      <path d="M6 10 H144 V36 A11 11 0 0 0 144 58 V84 H6 V58 A11 11 0 0 0 6 36 Z" fill={c.paper} stroke={c.ink} strokeWidth="3" strokeLinejoin="round" />
      <path d="M44 14 V80" stroke={c.line} strokeWidth="3" strokeDasharray="5 6" />
      <circle cx="26" cy="47" r="8" fill={c.water} />
      <text x="92" y="44" textAnchor="middle" fill={c.ink} style={{ letterSpacing: '-.02em', font: '700 13px var(--display)' }}>{mark}</text>
      <text x="94" y="63" textAnchor="middle" fill={c.soft} style={{ font: '500 13px var(--display)' }}>one entry</text>
    </svg>
  )
}

/** An open-fronted wooden shop on stilts, with a crossed Lanna gable. */
export function Shopfront({ name, sells }: { name: string; sells: ReactNode }) {
  const small = Math.min(21, 230 / Math.max(6, name.length) * 1.25)
  return (
    <svg viewBox="0 0 360 300" width="360" height="300" aria-hidden="true" style={{ overflow: 'visible' }}>
      {[44, 132, 222, 310].map((x) => <rect key={x} x={x} y="262" width="8" height="44" fill={c.water2} />)}
      <rect x="44" y="112" width="272" height="140" fill={c.sun} />
      <rect x="44" y="112" width="272" height="34" fill={c.ink} opacity=".12" />
      <path d="M62 148 H226" stroke={c.ink} strokeWidth="3.500" strokeLinecap="round" />
      <g transform="translate(96 148)">{sells}</g>
      <g transform="translate(66 148) scale(.62)">
        <path d="M14 0 V6" stroke={c.ink} strokeWidth="3" /><path d="M-4 12 L14 5 L32 12 L30 98 H-2 Z" fill={c.water} />
      </g>
      <g transform="translate(196 148) scale(.62)">
        <path d="M14 0 V6" stroke={c.ink} strokeWidth="3" /><path d="M-4 12 L14 5 L32 12 L30 110 H-2 Z" fill={c.mist2} />
      </g>
      {/* whoever answers for the shop */}
      <path d="M248 206 C248 184 257 176 271 176 C285 176 294 184 294 206 Z" fill={c.water} />
      <circle cx="271" cy="160" r="13.500" fill={c.water2} />
      <rect x="232" y="206" width="78" height="46" fill={c.water2} /><rect x="226" y="201" width="90" height="8" fill={c.ink} />
      <rect x="240" y="190" width="26" height="5" fill={c.paper} /><rect x="238" y="195.500" width="30" height="5" fill={c.mist2} />
      <rect x="34" y="112" width="12" height="142" fill={c.water2} /><rect x="314" y="112" width="12" height="142" fill={c.water2} />
      <rect x="10" y="250" width="340" height="14" fill={c.ink} />
      <path d="M18 250 L22 226 H42 L46 250 Z" fill={c.water} /><path d="M32 228 C14 216 12 198 18 190 C28 200 32 212 32 228 C32 206 40 194 50 190 C54 206 46 220 32 228 Z" fill={c.proof2} />
      <path d="M-10 124 L172 24 H188 L370 124 L356 128 L180 40 L4 128 Z" fill={c.ink} />
      <path d="M24 118 L180 40 L336 118 Z" fill={c.water} />
      <path d="M188 30 L160 -8 C158 -14 164 -18 168 -14 L198 24 Z" fill={c.ink} /><path d="M172 30 L200 -8 C202 -14 196 -18 192 -14 L162 24 Z" fill={c.ink} />
      <rect x="96" y="78" width="168" height="34" fill={c.paper} />
      <text x="180" y="102" textAnchor="middle" fill={c.ink} style={{ font: `700 ${small}px var(--display)`, letterSpacing: '-.02em' }}>{name}</text>
      <g>{Array.from({ length: 11 }, (_, i) => <path key={i} d={`M${26 + i * 28} 118 h28 v12 a14 9 0 0 1 -28 0 Z`} fill={i % 2 ? c.paper : c.mist2} />)}</g>
    </svg>
  )
}

/** River Club: the same pier at night, a round door and a string of lamps. */
export function Clubfront({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 360 300" width="360" height="300" aria-hidden="true" style={{ overflow: 'visible' }}>
      {[44, 132, 222, 310].map((x) => <rect key={x} x={x} y="262" width="8" height="44" fill={c.deep} />)}
      <path d="M34 252 V104 H326 V252 Z" fill={c.water2} />
      <path d="M112 252 V178 A68 68 0 0 1 248 178 V252 Z" fill={c.sun} />
      <path d="M180 252 V112 A68 68 0 0 1 248 178 V252 Z" fill={c.paper} opacity=".5" />
      <path d="M200 252 C200 226 206 214 220 214 C234 214 240 226 240 252 Z" fill={c.deep} /><circle cx="220" cy="200" r="13" fill={c.deep} />
      <rect x="10" y="250" width="340" height="14" fill={c.deep} />
      <path d="M14 104 L60 60 H300 L346 104 Z" fill={c.deep} />
      <rect x="96" y="66" width="168" height="34" fill={c.paper} />
      <text x="180" y="90" textAnchor="middle" fill={c.ink} style={{ font: '700 21px var(--display)', letterSpacing: '-.02em' }}>{name}</text>
      <path d="M14 108 C80 150 120 146 180 122 C240 146 280 150 346 108" fill="none" stroke={c.deep} strokeWidth="3" />
      {[[40, 124], [76, 138], [112, 140], [148, 133], [212, 133], [248, 140], [284, 138], [320, 124]].map(([x, y], i) => <circle key={i} className="s-lamp" style={{ animationDelay: `${i * .3}s` }} cx={x} cy={y + 6} r="7" fill={c.sun} />)}
    </svg>
  )
}

/** Ana on her short pier. In the water under it is her agent: the same person, as a reflection. */
export function Figure({ ai, busy }: { ai?: boolean; busy?: boolean }) {
  return (
    <svg viewBox="-60 -172 120 172" width="140" height="200" aria-hidden="true" style={{ overflow: 'visible' }}>
      {!ai && <path d="M-32 -6 V4 M32 -6 V4" stroke={c.water2} strokeWidth="6" />}
      <g className={busy ? 's-figure busy' : 's-figure'} transform={ai ? undefined : 'translate(0 -10)'}><Person ai={ai} /></g>
      {!ai && <rect x="-44" y="-14" width="88" height="9" fill={c.ink} />}
    </svg>
  )
}

/** The contract: an open pavilion on the water. Everybody can see in. The lantern in it is lit while it
 *  holds money, and what was proven stands on the eave. */
export function Contract({ lit, bad }: { lit: boolean; bad?: boolean }) {
  const [p, q, r, t] = lit ? [c.proof, 'color-mix(in oklab, var(--proof) 66%, var(--paper))', c.proof2, 'color-mix(in oklab, var(--proof) 78%, var(--proof-2))'] : [c.mist2, c.paper, c.line, c.mist2]
  return (
    <svg viewBox="-150 -256 300 260" width="300" height="260" aria-hidden="true" style={{ overflow: 'visible' }} className="s-contract" data-lit={lit || undefined} data-bad={bad || undefined}>
      <rect className="s-glow" x="-96" y="-126" width="192" height="94" fill={c.proof} />
      <Sala />
      <path className="s-eave" d="M-146 -124 L-88 -168 H88 L146 -124 L126 -122 H-126 Z" fill={bad ? c.leak : c.proof} />
      <g className="s-swing">
        <path d="M0 -124 V-116 M0 -42 V-37" stroke={c.ink} strokeWidth="2.500" />
        <g strokeLinejoin="round" stroke={c.ink} strokeWidth="2.200">
          <path d="M0 -117 L-31 -80 L0 -69 Z" fill={p} /><path d="M0 -117 L31 -80 L0 -69 Z" fill={q} />
          <path d="M-31 -80 L0 -69 V-41 Z" fill={r} /><path d="M31 -80 L0 -69 V-41 Z" fill={t} />
        </g>
      </g>
    </svg>
  )
}

/** Kleros: scales that stand on the water, with as many jurors at the foot as the contract asks for. The
 *  votes fall one by one, and each one moves the beam a part of its way. `r` is half the width of a vote. */
export function Court({ tilt = 0, left, right, vote, voting, r = 14, jurors = 3 }: { tilt?: number; left?: ReactNode; right?: ReactNode; vote?: number; voting?: boolean; r?: number; jurors?: number }) {
  const [cast, setCast] = useState(vote === undefined ? 0 : 9)
  useEffect(() => {
    if (vote === undefined) return setCast(0)
    const falls = Array.from({ length: jurors }, (_, i) => i + 1).map((n) => setTimeout(() => setCast((was) => Math.max(was, n)), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : (n - 1) * VOTE_MS))
    return () => falls.forEach(clearTimeout)
  }, [vote, jurors])
  const seats = Array.from({ length: Math.min(jurors, 3) }, (_, i) => (i - (Math.min(jurors, 3) - 1) / 2) * 46)
  return (
    <svg viewBox="-140 -240 280 244" width="280" height="244" aria-hidden="true" style={{ overflow: 'visible' }} className="s-court" data-voting={voting && !cast || undefined}>
      <Beam tilt={tilt * Math.min(1, cast / jurors)} left={left} right={right} jurors={false} />
      {seats.map((x, i) => (
        <g key={x} transform={`translate(${x} -24)`}><g className="s-robe" style={{ animationDelay: `${i * .22}s` }}>
          <Robe tone={['var(--water)', 'var(--sky-hour)', 'var(--water)'][i]} head="var(--l-celadon)" />
          {vote !== undefined && i < cast && <g className="s-vote" transform="translate(0 -8)"><g><Vote vote={vote} r={r} /></g></g>}
        </g></g>
      ))}
    </svg>
  )
}
export const VOTE_MS = 450
/** One vote: a white diamond with a red cross, a jade tick, or a line for a juror who will not say. */
const Vote = ({ vote, r }: { vote: number; r: number }) => (
  <g transform={`scale(${r / 20})`} strokeLinecap="square" fill="none">
    <path d="M0 -20 L20 0 L0 20 L-20 0 Z" fill={c.paper} stroke={c.ink} strokeWidth="2.500" strokeLinejoin="round" />
    {vote === 1 ? <path d="M-6.500 0.500 L-1.500 5.500 L7 -4.500" stroke={c.proof2} strokeWidth="4.500" /> : vote === 2 ? <path d="M-5 -5 L5 5 M5 -5 L-5 5" stroke={c.leak} strokeWidth="4.500" /> : <path d="M-6 0 H6" stroke={c.ink} strokeWidth="4" />}
  </g>
)

/** A fact that is not there yet: the outline of a fish. When it is typed in, the fish lights up. */
export function FactFish({ fact, size, flip, label, empty }: { fact: FactName; size: number; flip?: boolean; label?: string; empty: boolean }) {
  return (
    <span className="s-fact" data-empty={empty || undefined} style={{ width: size, height: size * 64 / 120 }}>
      <svg width={size} height={size * 64 / 120} viewBox="0 0 120 64" aria-hidden="true" style={{ transform: flip ? 'scaleX(-1)' : undefined }}>
        <g fill="none" stroke="var(--on-water-soft)" strokeWidth="2" strokeLinejoin="round">
          <path d="M27 32 L70 1.500 L113 32 L70 62.500 Z M32 32 L8 12 L16 32 L8 52 Z" fill="color-mix(in oklab, var(--water) 60%, var(--on-water-soft))" />
          <path d="M48.500 17 L91.500 47 M59 9.500 L102 39.500 M38 24.500 L81 54.500 M48.500 47 L91.500 17 M59 54.500 L102 24.500 M38 39.500 L81 9.500" opacity=".45" />
        </g>
        <circle cx="99" cy="30" r="3" fill="var(--on-water)" />
      </svg>
      <Fish fact={fact} size={size} flip={flip} label={label} />
    </span>
  )
}

export function Parcel({ size = 90 }: { size?: number }) {
  return (
    <svg width={size} height={size * .82} viewBox="0 0 110 90" aria-hidden="true" style={{ overflow: 'visible' }}>
      <path d="M4 26 L55 8 L106 26 V80 H4 Z" fill={c.sun} /><path d="M4 26 L55 40 L106 26 L55 8 Z" fill={c.paper} opacity=".45" />
      <path d="M4 26 H106 V80 H4 Z M4 26 L55 8 L106 26" fill="none" stroke={c.ink} strokeWidth="3" strokeLinejoin="round" />
      <path d="M55 26 V80 M4 54 H106" stroke={c.water} strokeWidth="4" />
    </svg>
  )
}

export function Coin({ text, size = 74 }: { text: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" aria-hidden="true">
      <circle cx="40" cy="40" r="37" fill={c.water} stroke={c.paper} strokeWidth="4" /><circle cx="40" cy="40" r="30" fill="none" stroke={c.paper} strokeWidth="1.500" opacity=".6" />
      <text x="40" y="43" textAnchor="middle" fill={c.paper} style={{ font: '700 20px var(--display)', letterSpacing: '-.03em' }}>{text}</text>
      <text x="40" y="57" textAnchor="middle" fill={c.paper} style={{ font: '500 11px var(--display)' }}>USDC</text>
    </svg>
  )
}

/** The guide: a dragonfly. It hovers over what comes next. */
export function Dragonfly({ size = 46 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 60 60" aria-hidden="true" style={{ overflow: 'visible' }}>
      <g className="s-wings" fill={c.paper} stroke={c.ink} strokeWidth="1.800">
        <path d="M32 24 C20 4 6 2 4 8 C2 15 18 24 32 27 Z" /><path d="M32 24 C44 4 56 2 58 8 C60 15 46 24 32 27 Z" />
        <path d="M31 29 C18 26 6 30 7 36 C9 42 24 36 32 31 Z" /><path d="M33 29 C46 26 57 30 56 36 C54 42 40 36 32 31 Z" />
      </g>
      <path d="M32 20 V54" stroke={c.proof2} strokeWidth="5" strokeLinecap="round" /><path d="M32 30 V52" stroke={c.proof} strokeWidth="2" strokeDasharray="3 4" />
      <circle cx="32" cy="17" r="6.500" fill={c.proof2} />
    </svg>
  )
}

/** Doi Suthep on the horizon. */
export function Hills() {
  return (
    <svg className="s-hills" viewBox="0 0 1200 180" aria-hidden="true">
      <path d="M0 180 V130 L110 98 L190 112 L292 48 L338 58 L398 20 L446 34 L520 86 L596 102 L690 130 L800 128 L890 94 L968 108 L1066 82 L1200 118 V180 Z" fill="var(--hill)" />
      <path d="M0 180 V150 L170 138 L330 152 L520 128 L700 152 L880 142 L1040 156 L1200 140 V180 Z" fill="var(--hill-2)" />
    </svg>
  )
}

/** The river bed: reeds and stones, so that the deep is a place. */
export function Bed() {
  const reed = (x: number, h: number, lean: number, i: number) => <path key={x} className="s-reed" style={{ '--i': i } as object} d={`M${x - 7} 140 C${x - 5} ${140 - h * .5} ${x + lean * .4} ${140 - h * .8} ${x + lean} ${140 - h} C${x + lean * .7} ${140 - h * .6} ${x + 7} ${140 - h * .4} ${x + 7} 140 Z`} />
  return (
    <svg className="s-bed" viewBox="0 0 1440 140" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      {[[40, 104, 18], [66, 74, -14], [98, 52, 12], [548, 58, -12], [574, 88, 16], [604, 46, 10], [926, 64, -16], [950, 98, 12], [1336, 60, -12], [1362, 112, 14], [1396, 78, 20]].map(([x, h, l], i) => reed(x, h, l, i))}
      <path d="M0 140 V118 L90 104 L210 122 L330 128 L420 112 L500 126 L700 132 L820 116 L900 128 L1100 134 L1230 114 L1330 124 L1440 108 V140 Z" className="s-stones" />
    </svg>
  )
}
