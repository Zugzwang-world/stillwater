// What stays on the stage from the first step to the last: sky, water, the four who stand on it,
// her fish and the money. Each step only moves them. The words and buttons are in steps.tsx.
import type { CSSProperties, PointerEvent, ReactNode } from 'react'
import { Fish } from '../look/Fish.tsx'
import { Ripple } from '../look/Ripple.tsx'
import { Clubfront, Coin, Figure, Hills, Lantern, Scales, Shirt, Shopfront } from './art.tsx'
import { factLines, type Flow, type StepId } from './flow.ts'
import { coinsAt, fishAt, fishName, isPhone, lineY, school, spot, type Actor, type FishId, type Size } from './layout.ts'
import { facts } from '../facts.ts'

const wave = (() => { let d = 'M0 8'; for (let x = 0; x < 2880; x += 144) d += ` q36 -7 72 0 t72 0`; return `${d} V20 H0 Z` })()

/** Something standing on the waterline, with its reflection under it. */
function Standing({ z, step, who, w, h, name, children, reflection, front }: { z: Size; step: StepId; who: Actor; w: number; h: number; name?: string; children: ReactNode; reflection?: ReactNode; front?: ReactNode }) {
  const at = spot(z, step, who)
  const rise = who === 'contract' || who === 'court'
  return (
    <div className="s-actor" data-who={who} data-on={at.on || undefined} aria-hidden={!at.on || undefined}
      style={{ width: w, height: h, transform: `translate(${at.x - w / 2}px, ${lineY(z, step) - h + (at.on || !rise ? 0 : 40)}px) scale(${at.s})` }}>
      <div className="s-reflection">{reflection ?? children}</div>
      {children}{front}
      {name && <span className="s-name" style={{ fontSize: `${15 / at.s}px` }}>{name}</span>}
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
  const heavy = o?.ruling === undefined ? 0 : o.ruling === 0 ? 0 : o.ruling === 1 ? .55 : -1
  const mark = o?.choice.key ?? f.rules.choice
  const sells = club ? null : <g transform="translate(0 0)"><path d="M46 0 V9" stroke="var(--ink)" strokeWidth="3" /><g transform="translate(0 2) scale(.62)"><Shirt size={150} mark={mark} /></g></g>
  const front = club ? <Clubfront name={f.shop.name} /> : <Shopfront name={f.shop.name} sells={sells} />
  return (
    <>
      <div className="s-sky" aria-hidden="true" style={{ height: line + 20 }}>
        <span className="s-sun" style={{ transform: `translate(${z.w * (phone ? .7 : .62)}px, ${line - sun[f.step] * line}px)` }} />
      </div>
      <div className="s-horizon" aria-hidden="true" style={{ transform: `translateY(${line}px)` }}><Hills /></div>
      <div className="s-water" aria-hidden="true" style={{ transform: `translateY(${line}px)` }}>
        <svg className="s-wave" viewBox="0 0 2880 20" preserveAspectRatio="none"><path d={wave} fill="var(--water)" /></svg>
        <span className="s-band" /><span className="s-band two" /><span className="s-band three" />
        <div className="s-hills-below"><Hills /></div>
      </div>

      <Standing z={z} step={f.step} who="shop" w={360} h={300}>{front}</Standing>
      <Standing z={z} step={f.step} who="agent" w={140} h={220} reflection={<Figure below />} name={f.step === 'end' ? undefined : 'Your AI'}>
        <Figure busy={f.busy === 'talking'} />
      </Standing>
      <Standing z={z} step={f.step} who="contract" w={150} h={280} name={f.step === 'end' ? undefined : 'The contract'}
        front={<span className="s-guide-spot" data-guide="contract" />}>
        <Lantern lit={lit || (f.step === 'end' && Boolean(o))} bad={f.step === 'proof' && f.cheats.at(-1)?.stage === 'refused' && f.busy === 'testing'} />
      </Standing>
      <Standing z={z} step={f.step} who="court" w={360} h={300}>
        <Scales tilt={heavy} left={club ? <g transform="translate(-44 -58)"><TicketOnPan /></g> : <g transform="translate(-52 -100)"><Shirt size={104} mark={mark} cut={f.packed === 'mismatch' ? .86 : 1} /></g>}
          right={<g transform="translate(-34 -92)"><Paper club={club} /></g>} />
      </Standing>

      {school.map((id) => {
        const p = fishAt(z, f, id)
        const held = grab?.id === id
        const movable = Boolean(onGrab) && f.step === 'rules' && !p.dim
        const value = typeof id === 'number' ? f.typed[id] : f.words[id]
        const label = f.step === 'rules' && !phone && typeof id === 'number' && value && !p.dim ? short(id, value) : undefined
        return (
          <div key={id} className="s-fish" data-id={id} data-dim={p.dim || undefined} data-off={p.off || undefined} data-held={held || undefined} data-movable={movable || undefined}
            style={{ transform: `translate(${p.x - p.size / 2}px, ${p.y - p.size * .27 + (held ? grab!.dy : 0)}px)` }}
            onPointerDown={movable ? (e) => onGrab!(e, id) : undefined}>
            <span className="s-bob" style={{ '--i': school.indexOf(id) } as CSSProperties}>
              <Fish fact={fishName[id]} size={p.size} flip={p.flip} ghost={!value} label={label} />
            </span>
          </div>
        )
      })}

      {coins.map((at, i) => {
        const size = (phone ? 52 : 76) * (at.half ? .84 : 1)
        return <div key={i} className="s-coin" data-on={at.on || undefined} aria-hidden="true" style={{ transform: `translate(${at.x - size / 2}px, ${at.y - size / 2}px) scale(${at.on ? 1 : .9})` }}>
          <Coin text={(at.half ? price / 2 : price).toFixed(2)} size={size} />
        </div>
      })}

      {f.step === 'proof' && (f.phase === 'ring' || f.phase === 'held') && (
        <span className="s-at" style={{ transform: `translate(${z.w / 2}px, ${line}px)` }}><Ripple size={phone ? 340 : 760} play={f.phase === 'held' ? 'b' : 'a'} style={{ translate: '-50% -50%' }} /></span>
      )}
    </>
  )
}
const sun: Record<StepId, number> = { facts: .3, rules: .28, buy: .4, proof: .5, parcel: .56, court: .62, end: .74 }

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
