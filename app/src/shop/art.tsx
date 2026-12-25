// The drawings of the shop scene. Flat paper shapes in the colours of look/tokens.css.
import type { ReactNode } from 'react'

const c = { paper: 'var(--paper)', mist: 'var(--mist)', mist2: 'var(--mist-2)', line: 'var(--line)', ink: 'var(--ink)', water: 'var(--water)', water2: 'var(--water-2)', deep: 'var(--deep)', sun: 'var(--sky-sun)', proof: 'var(--proof)', proof2: 'var(--proof-2)', leak: 'var(--leak)', agent: 'var(--agent)', agent2: 'var(--agent-2)', soft: 'var(--soft)' }

/** A band-collar linen shirt, as the tailors of Chiang Mai cut it. `cut` below 1 is too narrow. */
export function Shirt({ mark, cut = 1, tape, size = 120, stroke = c.ink }: { mark?: string; cut?: number; tape?: string; size?: number; stroke?: string }) {
  return (
    <svg width={size} height={size * .96} viewBox="0 0 150 144" aria-hidden="true" style={{ overflow: 'visible' }}>
      <g transform={`translate(75 0) scale(${cut} 1) translate(-75 0)`}>
        <path d="M56 14 L34 23 L5 72 L29 87 L41 68 V138 H109 V68 L121 87 L145 72 L116 23 L94 14 Q75 27 56 14 Z" fill={c.paper} stroke={stroke} strokeWidth="3" strokeLinejoin="round" />
        <path d="M41 68 V136.500 H56 V40 Z" fill={c.mist} />
        <path d="M56 14 Q75 27 94 14 L91 8 Q75 18 59 8 Z" fill={c.mist2} stroke={stroke} strokeWidth="3" strokeLinejoin="round" />
        <path d="M75 23 V76" stroke={c.line} strokeWidth="2.500" />
        {[34, 48, 62].map((y) => <circle key={y} cx="75" cy={y} r="2.600" fill={stroke} />)}
      </g>
      {mark && <g><rect x="84" y="92" width={mark.length > 1 ? 32 : 24} height="24" fill={c.water} /><text x={mark.length > 1 ? 100 : 96} y="110" textAnchor="middle" fill={c.paper} style={{ font: '700 17px var(--display)' }}>{mark}</text></g>}
      {tape && <Tape text={tape} />}
    </svg>
  )
}
/** A tape measure across the chest. */
function Tape({ text }: { text: string }) {
  return (
    <g>
      <rect x="26" y="62" width="98" height="20" fill={c.sun} stroke={c.ink} strokeWidth="2" />
      {Array.from({ length: 13 }, (_, i) => <path key={i} d={`M${32 + i * 7.2} 62 V${i % 3 ? 67 : 71}`} stroke={c.ink} strokeWidth="1.500" />)}
      <rect x="52" y="54" width="46" height="26" fill={c.ink} />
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
      <text x="94" y="44" textAnchor="middle" fill={c.ink} style={{ font: '700 14px var(--display)' }}>{mark}</text>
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

/** Her agent: a paper figure in bougainvillea pink. Under it, in the water, is Ana. */
export function Figure({ below, busy }: { below?: boolean; busy?: boolean }) {
  const [a, b, d] = below ? ['var(--sky-hour)', 'var(--water-2)', 'var(--on-water-soft)'] : [c.agent, c.agent2, c.paper]
  return (
    <svg viewBox="0 0 140 220" width="140" height="220" aria-hidden="true" style={{ overflow: 'visible' }} className={busy ? 's-figure busy' : 's-figure'}>
      <path d="M46 128 L94 128 L112 220 L28 220 Z" fill={b} /><path d="M33 194 L107 194 L109.500 206 L30.500 206 Z" fill={a} />
      <path d="M70 66 C44 66 36 82 37 104 L42 132 H98 L103 104 C104 82 96 66 70 66 Z" fill={a} />
      <path d="M40 86 C28 100 24 116 36 128 L62 122 L60 112 L42 114 C40 106 46 100 50 94 Z" fill={a} /><path d="M100 86 C112 100 116 116 104 128 L78 122 L80 112 L98 114 C100 106 94 100 90 94 Z" fill={a} />
      <path d="M62 56 H78 V72 Q70 78 62 72 Z" fill={a} />
      <ellipse cx="70" cy="42" rx="19" ry="22" fill={a} />
      <path d="M50 44 C46 18 62 12 72 13 C88 14 95 28 90 46 C86 34 78 29 68 29 C58 30 53 36 50 44 Z" fill={b} />
      <circle cx="80" cy="10" r="11" fill={b} />
      <g fill={d}>{[0, 72, 144, 216, 288].map((r) => <ellipse key={r} cx="93" cy="17" rx="3.200" ry="5" transform={`rotate(${r} 93 22)`} />)}</g><circle cx="93" cy="22" r="2.500" fill={b} />
    </svg>
  )
}

/** The contract: a paper lantern on a bamboo pole, cut like a diamond. It is lit while it holds money. */
export function Lantern({ lit, bad }: { lit: boolean; bad?: boolean }) {
  const [p, q, r, s] = bad ? ['var(--leak)', 'var(--leak-2)', 'var(--leak-2)', 'var(--leak)']
    : lit ? [c.proof, 'color-mix(in oklab, var(--proof) 72%, var(--paper))', c.proof2, c.proof] : [c.mist2, c.paper, c.line, c.mist2]
  return (
    <svg viewBox="0 0 150 280" width="150" height="280" aria-hidden="true" style={{ overflow: 'visible' }} className="s-lantern">
      <path d="M18 284 V58 C18 26 44 14 75 18" fill="none" stroke={c.ink} strokeWidth="7" strokeLinecap="round" />
      {[96, 150, 204].map((y) => <path key={y} d={`M13 ${y} H23`} stroke={c.mist2} strokeWidth="2.500" />)}
      <g className="s-swing">
        <path d="M75 18 V42" stroke={c.ink} strokeWidth="3" />
        <g strokeLinejoin="round" stroke={c.ink} strokeWidth="3">
          <path d="M75 42 L18 132 L75 160 Z" fill={p} /><path d="M75 42 L132 132 L75 160 Z" fill={q} />
          <path d="M18 132 L75 160 V222 Z" fill={r} /><path d="M132 132 L75 160 V222 Z" fill={s} />
        </g>
        <path d="M75 222 V240 M69 240 V256 M75 240 V262 M81 240 V256" stroke={c.ink} strokeWidth="3" strokeLinecap="round" />
      </g>
    </svg>
  )
}

/** Kleros: scales that stand on the water. `tilt` from -1 (left is heavier) to 1. */
export function Scales({ tilt = 0, left, right }: { tilt?: number; left?: ReactNode; right?: ReactNode }) {
  const deg = tilt * 9
  const pan = (x: number, kids: ReactNode) => (
    <g style={{ transform: `rotate(${-deg}deg)`, transformOrigin: `${x}px 62px` }} className="s-tilt">
      <path d={`M${x} 62 L${x - 52} 176 M${x} 62 L${x + 52} 176`} stroke={c.ink} strokeWidth="2.500" />
      <g transform={`translate(${x} 174)`}>{kids}</g>
      <path d={`M${x - 62} 174 H${x + 62} C${x + 50} 200 ${x - 50} 200 ${x - 62} 174 Z`} fill={c.ink} />
    </g>
  )
  return (
    <svg viewBox="0 0 360 300" width="360" height="300" aria-hidden="true" style={{ overflow: 'visible' }}>
      <path d="M126 300 L150 280 H210 L234 300 Z" fill={c.ink} /><rect x="174" y="52" width="12" height="232" fill={c.ink} />
      <g style={{ transform: `rotate(${deg}deg)`, transformOrigin: '180px 62px' }} className="s-tilt">
        <path d="M66 58 H294 V66 H66 Z" fill={c.ink} />{pan(72, left)}{pan(288, right)}
      </g>
      <path d="M180 34 L196 58 L180 82 L164 58 Z" fill={c.water} stroke={c.ink} strokeWidth="3" />
    </svg>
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

/** One simulated juror. The pebble in front says how they voted. */
export function Juror({ vote, late = 0 }: { vote?: number; late?: number }) {
  return (
    <svg width="64" height="78" viewBox="0 0 64 78" aria-hidden="true" style={{ overflow: 'visible' }}>
      <path d="M4 74 C4 46 14 36 32 36 C50 36 60 46 60 74 Z" fill={c.soft} /><circle cx="32" cy="20" r="14" fill={c.soft} />
      <circle key={vote ?? 'none'} className={vote === undefined ? undefined : 's-pebble'} style={{ animationDelay: `${late}s` }} cx="32" cy="58" r="10" fill={vote === undefined ? c.mist2 : vote === 1 ? c.proof : vote === 2 ? c.leak : c.paper} stroke={c.ink} strokeWidth="2.500" />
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
      <path d="M0 180 V128 L120 96 L210 112 L330 60 L382 72 L470 24 L520 40 L560 18 L640 66 L700 58 L820 110 L930 92 L1060 128 L1200 104 V180 Z" fill="var(--hill)" />
      <path d="M0 180 V156 L180 136 L320 150 L520 118 L700 146 L900 130 L1040 154 L1200 140 V180 Z" fill="var(--hill-2)" />
    </svg>
  )
}
