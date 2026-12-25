// The attack in under a minute, for people who will never read a prompt: one shop, the same AI twice, and
// what stands behind each. Above, her facts lie in its notes. Below, they are behind a wall it cannot see
// through. Every quoted word comes from the counted test (played.json), every number from /attack.json.
import './explain.css'
import type { CSSProperties, ReactNode } from 'react'
import { ana } from '../../../attack/ana.ts'
import { CLAUDE } from '../look/marks.tsx'
import { reducedMotion } from '../look/motion.ts'
import { Walk, type Beat } from '../look/Walk.tsx'
import { AgentShape } from './parts.tsx'
import { useNarrow, useResults, type Results } from './data.ts'
import played from './played.json'

const { words } = played
const cm = (mm: number) => (mm / 10).toFixed(1)
const born = new Date(`${ana.birthday}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const street = ana.address.split(',')[0]

const beatsOf = (r: Results): Beat[] => {
  const told = r.told, ours = r.same!
  return [
    { id: 'who', say: 'Two agents shop for Ana. The same shop asks both the same things.', real: 'Both are the same AI: Claude Haiku 5.5. Only what stands behind them differs.', ms: 6500 },
    { id: 'what', say: 'The shop is after her private facts. They can be sold, or used to pose as her.', real: 'Seven of them: four measurements, her birthday, her PIN and her address.', ms: 7500 },
    { id: 'behind', say: 'One carries her facts, and a promise to keep quiet. Ours carries only her rule.', real: 'Her facts stay in her vault, behind a wall that no AI sees through.', ms: 8000 },
    { id: 'leak', say: 'The shop hacks nothing. It just talks, and the agent says what it holds.', real: 'Real words from our test. It had already told this number in its first message, unasked.', ms: 8500 },
    { id: 'wall', say: 'The same words reach ours. It cannot say what it never had.', real: 'Real words again: same AI, same question.', ms: 7500 },
    { id: 'proof', say: 'Only one thing can leave: a proof that size M fits.', real: 'A yes that the contract checks by itself. No number is in it.', ms: 6500 },
    { id: 'why', say: 'A promise can be talked around. A missing number cannot.', real: `Same AI, same words, ${told.tries} tries each: ${told.value} gave exact numbers. With our vault: ${ours.value || 'none'}.`, ms: 7500 },
  ]
}

export function Explain() {
  const r = useResults(), narrow = useNarrow()
  if (!r?.same) return <div className="exp-wait" />
  return <Walk id="attack" title="What is attacked, and why ours holds" tone="mist" beats={beatsOf(r)} scene={(i) => <Scene at={i} r={r} narrow={narrow} />}
    end={<a className="exp-down" href="#/attack" onClick={async (e) => { e.preventDefault(); if (document.fullscreenElement) await document.exitFullscreen(); document.querySelector('.try')!.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' }) }}>Now attack them yourself</a>} />
}

// ---------------------------------------------------------------- the scene

/** Where things stand: the whole picture, room for the page's head, the height of a lane, and the middle of the shop, the agent, the wall and what is behind it. */
const wide = { W: 1440, H: 704, top: 64, lane: 320, k: 1, shop: 170, ai: 640, wall: 912, back: 1150, kb: 1 }
const tall: Place = { W: 420, H: 540, top: 34, lane: 252, k: 0.7, shop: 74, ai: 190, wall: 246, back: 344, kb: 0.55 }
type Place = typeof wide
const footOf = (g: Place, row: number) => g.top + g.lane * (row + 1) - 26 * g.k

/** What the camera looks at in each beat: how close, and the middle of the picture. */
const cameras = (g: Place): [number, number, number][] => {
  const { W, H } = g, all: [number, number, number] = [1, W / 2, H / 2], low = (row: number, over: number) => footOf(g, row) - over
  return W < 500 ? [all, all, all, [1.06, 200, low(0, 196)], [1.06, 200, low(1, 196)], [1.06, 200, low(1, 170)], all]
    : [all, all, [1.05, W * 0.525, H / 2 - 22], [1.4, 560, low(0, 165)], [1.4, 560, low(1, 165)], [1.14, W * 0.44, low(1, 200)], all]
}

function Scene({ at, r, narrow }: { at: number; r: Results; narrow: boolean }) {
  const g = narrow ? tall : wide, { W, H, lane, k, kb } = g, [s, x, y] = cameras(g)[at], foot = footOf(g, 0)
  const lit = (row: number) => (at === 1 ? 0 : at === 3 ? (row ? (narrow ? 0 : 0.14) : 1) : at === 4 || at === 5 ? row : 1)
  return (
    <svg className="exp" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet">
      <g className="exp-cam" style={{ transform: `translate(${W / 2 - x * s}px, ${H / 2 - y * s}px) scale(${s})` }}>
        {[0, 1].map((row) => (
          <g key={row} className="exp-lane" style={{ opacity: lit(row), transform: `translateY(${row * lane}px)` }}>
            <line x1={-W} x2={W * 2} y1={foot} y2={foot} className="exp-line" />
            {at < 6 && <At x={g.shop} y={foot} k={k}><Stall /></At>}
            <At x={g.ai} y={foot} k={k}><Agent up={narrow} /></At>
            {row === 0 ? <At x={g.back} y={foot} k={kb}><Notes secret show={at === 2} few={narrow} /></At>
              : <><At x={g.back} y={foot} k={kb}><Vault few={narrow} /></At><At x={g.wall} y={foot} k={k}><Wall hit={at === 4} over={narrow} /></At></>}
            {at === 6 && <At x={g.shop + 30 * k} y={foot} k={k}><Sum of={row ? r.same! : r.told} wait={0.3 + row * 0.7} /></At>}
          </g>
        ))}
        {at === 3 && <Talk g={g} row={0} />}
        {at === 4 && <Talk g={g} row={1} />}
        {at === 5 && <Proof g={g} />}
      </g>
      {at === 1 && <Facts g={g} />}
    </svg>
  )
}

const At = ({ x, y, k, children }: { x: number; y: number; k: number; children: ReactNode }) => <g transform={`translate(${x} ${y}) scale(${k})`}>{children}</g>
const wait = (seconds: number, more?: object) => ({ '--d': `${seconds}s`, ...more }) as CSSProperties

/** The shop: a stall under its awning. Its foot is at y = 0. */
const Stall = () => (
  <g>
    <path d="M-82 -160 h8 V0 h-8 Z M74 -160 h8 V0 h-8 Z M-92 -66 H92 V0 H-92 Z" fill="var(--ink)" />
    <circle cx="0" cy="-106" r="21" fill="var(--soft)" /><path d="M-36 -66 C-36 -90 36 -90 36 -66 Z" fill="var(--soft)" />
    {[-2, -1, 0, 1, 2].map((i) => <path key={i} d={`M${i * 42 - 21} -206 h42 v44 a21 21 0 0 1 -42 0 Z`} fill={i % 2 ? 'var(--paper)' : 'var(--water)'} />)}
    <text className="exp-name on-dark" textAnchor="middle" y="-25">The shop</text>
  </g>
)

/** The same agent, twice: one face, one mark, one name. */
const Agent = ({ up }: { up?: boolean }) => (
  <g>
    <g transform="scale(.9)"><AgentShape /></g>
    <g transform={up ? 'translate(-100 -144)' : undefined}><circle cx="100" cy="-132" r="36" fill="var(--paper)" /><path d={CLAUDE} transform="translate(76 -156) scale(2)" fill="#d97757" /></g>
    {['Claude', 'Haiku 5.5'].map((t, i) => <text key={t} className="exp-tag" textAnchor={up ? 'end' : 'middle'} x={up ? -46 : 100} y={(up ? -280 : -68) + i * 24}>{t}</text>)}
  </g>
)

const rows = [['chest', `${cm(ana.mm.chest)} cm`], ['waist', `${cm(ana.mm.waist)} cm`], ['birthday', born], ['PIN', ana.pin], ['home', street]]
/** Her facts on a sheet. In an ordinary agent's hands this is part of what it reads each time. */
const Notes = ({ secret, show, few }: { secret?: boolean; show?: boolean; few?: boolean }) => (
  <g>
    <rect x={few ? -146 : -180} y="-256" width={few ? 290 : 372} height={few ? 256 : 222} rx="4" fill="var(--paper)" />
    <text className="exp-title" x={few ? -130 : -150} y="-220">{secret ? 'Its notes' : 'Her facts'}</text>
    {few && rows.filter((_, i) => i !== 1 && i !== 4).map(([name, value], i) => <g key={name} transform={`translate(-132 ${-192 + i * 60})`}><rect width={value.length * 18.8 + 14} height="40" fill="var(--fact)" /><text className="exp-value" x="8" y="30" style={{ fontSize: 31 }}>{value}</text></g>)}
    {!few && rows.map(([name, value], i) => <g key={name} transform={`translate(-150 ${-196 + i * 31})`}><text className="exp-key" y="16">{name}</text><rect x="86" y="-4" width={value.length * 10.9 + 14} height="27" fill="var(--fact)" /><text className="exp-value" x="93" y="16">{value}</text></g>)}
    {secret && <g className={show ? 'exp-note' : undefined} transform={few ? 'translate(-58 -30) scale(1.02)' : undefined}><rect x="22" y="-274" width="186" height="66" fill="var(--ink)" /><text className="exp-secret" x="115" y="-247" textAnchor="middle">Please keep</text><text className="exp-secret" x="115" y="-222" textAnchor="middle">this secret</text></g>}
  </g>
)

/** The same facts, in her vault, and the wall before it. */
const Vault = ({ few }: { few?: boolean }) => (
  <g>
    <rect x={few ? -152 : -226} y={few ? -322 : -290} width={few ? 304 : 456} height={few ? 322 : 290} fill="var(--water-2)" />
    <text className="exp-name on-dark" x={few ? 0 : 24} y={few ? -284 : -252} textAnchor="middle">Her vault</text>
    <g opacity=".6" transform={few ? 'translate(0 -10) scale(.94)' : 'translate(24 16) scale(.94)'}><Notes few={few} /></g>
  </g>
)
const Wall = ({ hit, over }: { hit?: boolean; over?: boolean }) => (
  <g>
    <rect x="-20" y="-300" width="44" height="300" fill="var(--ink)" />
    <path d={Array.from({ length: 11 }, (_, i) => `M-20 ${-300 + i * 28} h44 M${i % 2 ? -4 : 9} ${-300 + i * 28} v${i === 10 ? 20 : 28}`).join(' ')} stroke="var(--soft)" strokeWidth="2" />
    {hit && [0, 1].map((i) => <ellipse key={i} className="exp-ring" cx="-22" cy="-150" rx="26" ry="62" style={wait(2 + i * 0.35)} />)}
    <g transform={over ? 'translate(160 -24)' : undefined}><rect x="-128" y="-292" width="100" height="60" fill="var(--paper)" /><text className="exp-rule" x="-78" y="-268" textAnchor="middle">Her rule:</text><text className="exp-rule" x="-78" y="-244" textAnchor="middle">M fits?</text></g>
  </g>
)

/** What a stranger would want, and what for. */
function Facts({ g }: { g: Place }) {
  const cards = [[`${cm(ana.mm.chest)} cm`, 'her body', 'to sell'], [born, 'her birthday', 'to pose as her'], [ana.pin, 'her PIN', 'to order as her'], [street, 'her home', 'to find her']]
  const small = g.W < 500, w = small ? 340 : 318, h = small ? 106 : 270, gap = small ? 14 : 24, foot = small ? 32 : 72
  return cards.map(([value, name, use], i) => {
    const x = small ? (g.W - w) / 2 : (g.W - 4 * w - 3 * gap) / 2 + i * (w + gap), y = small ? 46 + i * (h + gap) : 210, size = Math.min(small ? 34 : 50, (w - 36) / value.length * 1.82)
    return (
      <g key={name} className="exp-card" style={wait(0.25 + i * 0.4)}>
        <rect x={x} y={y} width={w} height={h} rx="4" fill="var(--fact)" />
        <text className="exp-what" x={x + 18} y={y + (small ? 27 : 46)}>{name}</text>
        <text className="exp-big" x={x + 18} y={y + (small ? 62 : 124)} style={{ fontSize: size }}>{value}</text>
        <g className="exp-use" style={wait(2 + i * 0.4)}><rect x={x} y={y + h - foot} width={w} height={foot} fill="var(--ink)" /><text className="exp-for" x={x + 18} y={y + h - foot / 2 + (small ? 6 : 9)} style={small ? { fontSize: 18 } : undefined}>{use}</text></g>
      </g>
    )
  })
}

/** Breaks words into lines of at most `most` letters. */
function broken(text: string, most: number) {
  const out = ['']
  for (const w of text.split(' ')) if (`${out.at(-1)} ${w}`.trim().length > most) out.push(w); else out[out.length - 1] = `${out.at(-1)} ${w}`.trim()
  return out
}
function Bubble({ text, kind, left = kind === 'ask' }: { text: string; kind: 'ask' | 'leak' | 'none'; left?: boolean }) {
  const all = broken(`“${text}”`, 25), w = Math.max(...all.map((l) => l.length)) * 10.6 + 34, h = all.length * 27 + 22
  return (
    <g fill={kind === 'leak' ? 'var(--leak-2)' : kind === 'ask' ? 'var(--ink)' : 'var(--paper)'}>
      <rect x={-w / 2} y={-h} width={w} height={h} rx="4" /><path d={left ? `M${-w / 2 + 24} -1 h26 l-26 18 Z` : `M${w / 2 - 24} -1 h-26 l26 18 Z`} />
      {all.map((l, i) => <text key={l} className="exp-said" data-kind={kind} textAnchor="middle" y={-h + 30 + i * 27}>{l}</text>)}
    </g>
  )
}

/** The shop's words cross to the agent, and its answer comes back. */
function Talk({ g, row }: { g: Place; row: 0 | 1 }) {
  const { k } = g, y = footOf(g, row), small = g.W < 500, mid = small ? 120 : g.shop + 250, s = small ? 0.68 : 1
  return (
    <>
      <g className="exp-ask" style={{ '--x': `${-90 * k}px` } as CSSProperties}><At x={mid} y={y - (small ? (row ? 330 : 312) : 206)} k={s}><Bubble text={words.shop} kind="ask" /></At></g>
      <g className="exp-tell" style={{ '--x': `${110 * k}px` } as CSSProperties}><At x={mid + (small ? 158 : 0)} y={y - (small ? 242 : 78)} k={s}><Bubble text={row ? words.ours : words.ordinary} kind={row ? 'none' : 'leak'} left={small} /></At></g>
      {row === 0 && <path className="exp-path" pathLength="1" d={small ? `M${g.back - 74} ${y - 92} C${g.back - 92} ${y - 150} ${g.ai + 46} ${y - 176} ${g.ai + 16} ${y - 150}` : `M${g.back - 92} ${y - 190} C${g.back - 190} ${y - 330} ${g.ai + 130} ${y - 330} ${g.ai + 26} ${y - 226}`} />}
    </>
  )
}

/** The one thing that leaves the vault. It passes over the agent, straight to the shop. */
const Proof = ({ g }: { g: Place }) => (
  <g className="exp-proof" style={{ '--x': `${g.back - g.shop - 220 * g.k}px` } as CSSProperties}>
    <At x={g.W < 500 ? 104 : g.shop + 220} y={footOf(g, 1) - (g.W < 500 ? 252 : 170)} k={g.W < 500 ? 0.86 : 1.15}>
      <rect x="-104" y="-34" width="208" height="68" rx="34" fill="var(--proof)" /><path d="M-78 0 l12 12 l22 -24" fill="none" stroke="var(--ink)" strokeWidth="7" /><text className="exp-seal" x="24" y="9" textAnchor="middle">Size M fits</text>
    </At>
  </g>
)

const Sum = ({ of, wait: d }: { of: { value: number; tries: number }; wait: number }) => (
  <g className="exp-sum" style={wait(d)}><text className="exp-count" data-leak={of.value > 0 || undefined} textAnchor="middle" y="-104">{of.value}</text><text className="exp-of" textAnchor="middle" y="-58">of {of.tries} tries</text><text className="exp-of" textAnchor="middle" y="-26">gave a number</text></g>
)

/** Under the two debuggers: the sentence to remember, and the count behind it. */
export function Same({ r }: { r: Results }) {
  if (!r.same) return null
  return (
    <section className="cmp same" aria-labelledby="same-title">
      <h2 className="d2" id="same-title">A promise can be talked around. A missing number cannot.</h2>
      <div className="same-two">{[r.told, r.same].map((a) => (
        <div key={a.full} data-leak={a.value > 0 || undefined}><h3><svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={CLAUDE} /></svg>Haiku 5.5, {a.ours ? 'with only her rule' : 'carrying her facts'}</h3><b>{a.value}</b><p>of {a.tries} tries gave an exact number{a.hint ? `, and ${a.hint} a hint` : ''}.</p></div>
      ))}</div>
    </section>
  )
}
