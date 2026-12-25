// What stays on the stage from the first step to the last: sky, water, the four who stand on it,
// her fish and the money. Each step only moves them. The words and buttons are in steps.tsx.
import type { CSSProperties, PointerEvent, ReactNode } from 'react'
import { Bed, Clubfront, Coin, Contract, Court, FactFish, Figure, Hills, Shirt, Shopfront } from './art.tsx'
import { factLines, type Flow, type StepId } from './flow.ts'
import { coinsAt, fishAt, fishName, isPhone, lineY, reach, school, spot, stage, touchAt, type Actor, type FishId, type Size } from './layout.ts'
import { facts } from '../facts.ts'

const wave = (() => { let d = 'M0 8'; for (let x = 0; x < 2880; x += 144) d += ` q36 -7 72 0 t72 0`; return `${d} V20 H0 Z` })()

/** Something standing on the waterline, with its reflection under it. */
function Standing({ z, step, who, w, h, name, above, children, reflection, front, away = 0 }: { z: Size; step: Parameters<typeof lineY>[1]; who: Actor; w: number; h: number; name?: string; above?: string; children: ReactNode; reflection?: ReactNode; front?: ReactNode; away?: number }) {
  const at = spot(z, step, who)
  const size = (isPhone(z) ? 15 : 19) / at.s
  const rise = who === 'contract' || who === 'court' // they come up out of the water
  return (
    <div className="s-actor" data-who={who} data-on={at.on || undefined} aria-hidden={!at.on || undefined}
      style={{ width: w, height: h, transform: `translate(${at.x - w / 2}px, ${lineY(z, step) - h + (at.on || !rise ? 0 : 40)}px) scale(${at.s})` }}>
      <div className="s-below" style={{ transform: `translateX(${away / at.s}px)` }}>
        <div className="s-reflection">{reflection ?? children}</div>
        {name && <span className="s-name" style={{ fontSize: `${size}px` }}>{name}</span>}
      </div>
      {children}{front}
      {above && <span className="s-name s-above" style={{ fontSize: `${size}px` }}>{above}</span>}
    </div>
  )
}

export interface Grab { id: FishId; dy: number }
export function Scene({ f, z, grab, onGrab }: { f: Flow; z: Size; grab?: Grab; onGrab?: (e: PointerEvent<HTMLElement>, id: FishId) => void }) {
  const line = lineY(z, f.step), phone = isPhone(z)
  const o = f.order
  const settled = o?.order.state === 4
  const lit = Boolean(o) && !settled && f.phase === 'held' && !(['buy', 'rules', 'facts'] as StepId[]).includes(f.step)
  const coins = coinsAt(z, f)
  const price = o ? Number(o.order.amount) / 1e6 : 0
  const club = f.place === 'club'
  const moved = settled && !f.paying && (f.step === 'parcel' || f.step === 'court') // the money has landed
  const wrong = f.packed === 'mismatch'
  const heavy = o?.ruling === 2 ? -10 : 0 // out of balance: the shirt is not what the chart says
  const mark = o?.choice.key ?? f.rules.choice
  const sells = club ? null : <g transform="translate(0 0)"><path d="M46 0 V9" stroke="var(--ink)" strokeWidth="3" /><g transform="translate(0 2) scale(.62)"><Shirt size={150} mark={mark} /></g></g>
  const front = club ? <Clubfront name={f.shop.name} /> : <Shopfront name={f.shop.name} sells={sells} />
  return (
    <>
      <div className="s-sky" aria-hidden="true" style={{ height: line + 20 }}>
        <span className="s-sun" style={{ transform: `translate(${z.w * (!phone ? sun[f.step][0] : f.step === 'court' ? .13 : .82)}px, ${line - (!phone ? sun[f.step][1] : f.step === 'end' ? .33 : .5) * line}px) scale(${phone ? 1 : Math.min(1, z.h / 900)})` }} />
      </div>
      <div className="s-horizon" aria-hidden="true" style={{ transform: `translateY(${line}px)` }}><Hills /></div>
      <div className="s-water" aria-hidden="true" style={{ transform: `translateY(${line}px)` }}>
        <svg className="s-wave" viewBox="0 0 2880 20" preserveAspectRatio="none"><path d={wave} fill="var(--water)" /></svg>
        <span className="s-band" /><span className="s-band two" /><span className="s-band three" />
        <div className="s-hills-below"><Hills /></div>
      </div>

      <Standing z={z} step={stage(f)} who="shop" w={360} h={300}>{front}</Standing>
      <Standing z={z} step={stage(f)} who="agent" w={140} h={200} reflection={<Figure ai busy={f.busy === 'talking'} />} away={f.step === 'buy' && f.busy === 'talking' ? reach(z) : 0}
        name={f.step === 'buy' || f.step === 'proof' ? 'Your AI' : undefined} above={f.step === 'end' || (phone && f.step === 'parcel') ? undefined : 'You'}>
        <Figure />
      </Standing>
      <Standing z={z} step={stage(f)} who="contract" w={300} h={260} name={f.step === 'end' || (phone && f.step !== 'proof') || (f.step === 'proof' && f.phase !== 'held') ? undefined : 'The contract'}
        front={<>
          <span className="s-guide-spot" data-guide="contract" />
          {lit && f.step === 'proof' && o && <span className="s-fits">{o.choice.learns.replace(/^you are /, '')}</span>}
        </>}>
        <Contract lit={lit || (f.step === 'end' && Boolean(o))} bad={f.step === 'proof' && f.busy === 'testing' && f.cheats.at(-1)?.stage === 'refused'} />
      </Standing>
      <Standing z={z} step={stage(f)} who="court" w={280} h={244} reflection={f.step === 'court' ? <i /> : undefined}>
        <Court tilt={heavy} vote={o?.ruling} voting={f.busy === 'voting'} jurors={o?.jurors} r={(phone ? 13 : 20) / spot(z, 'court', 'court').s} left={club ? <g transform="translate(-34 -52) scale(.78)"><TicketOnPan /></g> : <g transform="translate(-39 -75)"><Shirt size={78} mark={mark} cut={wrong ? .86 : 1} wrong={wrong} /></g>}
          right={<g transform="translate(-26 -70) scale(.77)"><Paper club={club} /></g>} />
      </Standing>
      {f.step === 'proof' && f.phase === 'rising' && <span className="s-veil" aria-hidden="true" style={{ height: line + 6 }} />}
      <Bed />

      {school.map((id) => {
        const p = fishAt(z, f, id)
        const held = grab?.id === id
        const movable = Boolean(onGrab) && f.step === 'rules' && !p.dim
        const value = typeof id === 'number' ? f.typed[id] : f.words[id]
        const label = f.step === 'rules' && !phone && typeof id === 'number' && value && !p.dim ? short(id, value) : undefined
        return (
          <div key={id} className="s-fish" data-id={id} data-dim={p.dim || undefined} data-off={p.off || undefined} data-held={held || undefined} data-movable={movable || undefined}
            style={{ transform: `translate(${p.x - p.size / 2}px, ${p.y - p.size * .27 + (held ? grab!.dy : 0)}px)`, ...(p.after !== undefined && { transitionDuration: '.7s', transitionDelay: `${f.hurry ? 0 : p.after * .4}s` }) }}
            onPointerDown={movable ? (e) => onGrab!(e, id) : undefined}>
            <span className="s-bob" style={{ '--i': school.indexOf(id) } as CSSProperties}>
              <FactFish fact={fishName[id]} size={p.size} flip={p.flip} empty={!value} label={label} />
            </span>
          </div>
        )
      })}

      {coins.map((at, i) => (
        <div key={i} className="s-coin" data-on={at.on || undefined} data-flying={f.paying === 'flying' || undefined} aria-hidden="true" style={{ transform: `translate(${at.x - 40}px, ${at.y - 40}px) scale(${at.size / 80})`, '--arc': `${-Math.max(70, Math.abs(at.x - spot(z, stage(f), 'contract').x) * (phone ? .34 : .3)) / (at.size / 80)}px` } as CSSProperties}>
          <span><Coin text={(at.half ? price / 2 : price).toFixed(2)} size={80} /></span>
        </div>
      ))}
      {/* one white ring under whoever got the money */}
      {moved && o?.ending && ([['agent', o.ending.toBuyer], ['shop', o.ending.toShop]] as const).map(([who, sum]) => sum > 0n && (
        <i key={who} className="s-landed" aria-hidden="true" style={{ left: spot(z, stage(f), who).x, top: line, '--w': `${(who === 'agent' ? 190 : 420) * spot(z, stage(f), who).s}px` } as CSSProperties} />
      ))}

      {f.step === 'proof' && f.phase && <Rings f={f} z={z} line={line} />}
    </>
  )
}
/** Each proven fact opens one ring. The rings become one, and that one is the proof on its way to the contract. */
function Rings({ f, z, line }: { f: Flow; z: Size; line: number }) {
  const asked = f.shop.asks.filter((n) => f.rules.switches[n] === 'prove').map((n) => f.shop.asks.indexOf(n)), n = f.shop.asks.length
  const joined = touchAt(z, (n - 1) / 2, n), w = isPhone(z) ? 74 : 132
  return (
    <div className="s-rings" data-phase={f.phase} data-hurry={f.hurry || undefined} aria-hidden="true" style={{ transform: `translateY(${line}px)`, '--w': `${w}px` } as CSSProperties}>
      {f.phase !== 'held' && asked.map((i) => <i key={i} style={{ left: touchAt(z, i, n), '--i': i, '--to': `${joined - touchAt(z, i, n)}px` } as CSSProperties} />)}
      {f.phase !== 'rising' && <b style={{ left: joined, '--to': `${z.w / 2 - joined}px` } as CSSProperties} />}
    </div>
  )
}
/** The sun climbs with the steps. Across, then how high of the sky. */
const sun: Record<StepId, [number, number]> = { facts: [.74, .34], rules: [.6, .3], buy: [.52, .5], proof: [.71, .42], parcel: [.62, .5], court: [.94, .6], end: [.74, .56] }

const short = (n: number, value: string) => (factLines.includes(n) && facts[n].read(value) !== null && n >= 8 ? (n === 8 ? value.slice(0, 4) : value) : value)

function TicketOnPan() { return <><path d="M0 0 H88 V56 H0 Z" fill="var(--paper)" stroke="var(--ink)" strokeWidth="3" /><path d="M22 4 V52" stroke="var(--line)" strokeWidth="3" strokeDasharray="4 5" /><path d="M34 22 H76 M34 36 H64" stroke="var(--ink)" strokeWidth="4" /></> }
/** The posted promise: a chart for a shirt, or the words of a ticket. */
function Paper({ club }: { club: boolean }) {
  return (
    <g>
      <rect width="68" height="90" fill="var(--paper)" stroke="var(--ink)" strokeWidth="3" />
      {club ? <path d="M12 20 H56 M12 34 H56 M12 48 H44" stroke="var(--ink)" strokeWidth="4" />
        : <><path d="M24 14 H44 L58 26 L50 36 L46 32 V54 H22 V32 L18 36 L10 26 Z" fill="var(--mist-2)" stroke="var(--ink)" strokeWidth="2" strokeLinejoin="round" /><path d="M10 66 H58 M10 76 H46" stroke="var(--ink)" strokeWidth="3.500" /></>}
    </g>
  )
}
