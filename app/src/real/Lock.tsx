// The money, drawn as a canal lock. The contract holds her payment and the shop's deposit in still water between
// two gates. The court's seats stand above, and only their answer sinks a gate. It plays up to where the run really is, and stops there.
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { Ballot, Person, Shirt } from '../layers/art.tsx'
import { KLEROS } from '../look/marks.tsx'
import { reducedMotion, useInView } from '../look/motion.ts'
import { Shopfront } from '../shop/art.tsx'
import { at, isOpened, isSealed, rulingOf, some, sum, verdict, way, type Happened, type Run, type Step } from './data.ts'

const LOW = 316, HIGH = 252, GATE = 218, SEATS = 92
const wide = { W: 1200, half: 136, her: 150, shop: 1064, atHer: [256, 336], atShop: [900, 820], person: 0.86, front: 0.56, coin: 36, apart: 54, gap: 84, seat: 1.45, fee: 210, small: false }
const slim = { W: 390, half: 68, her: 24, shop: 346, atHer: [62, 104], atShop: [326, 284], person: 0.6, front: 0.26, coin: 23, apart: 28, gap: 54, seat: 1, fee: 142, small: true }

const wave = (() => { let d = 'M0 9'; for (let x = 0; x < 6400; x += 160) d += ' q40 -8 80 0 t80 0'; return `${d} V24 H0 Z` })()
const move = (x: number, y = 0): CSSProperties => ({ transform: `translate(${x}px, ${y}px)` })

const useSlim = () => {
  const ask = '(max-width: 720px)', [is, set] = useState(() => matchMedia(ask).matches)
  useEffect(() => { const m = matchMedia(ask), on = () => set(m.matches); m.addEventListener('change', on); return () => m.removeEventListener('change', on) }, [])
  return is
}

function Coin({ r, text, tag }: { r: number; text: string; tag?: string }) {
  return <g>
    {tag && <text className="rl-tag" textAnchor="middle" y={-r - 8}>{tag}</text>}
    <circle r={r} fill="var(--sky-sun)" /><circle r={r * 0.84} fill="none" stroke="var(--ink)" strokeWidth={r * 0.055} />
    <text textAnchor="middle" y={r * 0.12} fill="var(--ink)" style={{ font: `700 ${r * (text.length > 4 ? 0.5 : 0.62)}px var(--display)`, letterSpacing: '-.03em' }}>{text}</text>
    <text textAnchor="middle" y={r * 0.5} fill="var(--ink)" style={{ font: `600 ${r * 0.29}px var(--display)` }}>xDAI</text>
  </g>
}

/** A seat: an empty frame, then a closed vote, then the vote itself. */
function Seat({ sealed, vote }: { sealed: boolean; vote: 0 | 1 | 2 | null }) {
  return <g>
    <path className="rl-empty" d="M0 -21 L21 0 L0 21 L-21 0 Z" />
    <g className="rl-closed" data-on={(sealed && vote === null) || undefined}><path d="M0 -21 L21 0 L0 21 L-21 0 Z" fill="var(--water-2)" /><path d="M-5 -1 V-5 A5 5 0 0 1 5 -5 V-1" fill="none" stroke="var(--on-water)" strokeWidth="2.6" /><rect x="-8" y="-1" width="16" height="11" rx="1.500" fill="var(--on-water)" /></g>
    <g className="rl-vote" data-on={vote !== null || undefined}><g className="rl-ballot"><Ballot vote={vote ?? 0} /></g></g>
  </g>
}

export function Lock({ run, happened = [], children }: { run: Run | null; happened?: Happened[]; children?: ReactNode }) {
  const g = useSlim() ? slim : wide, cx = g.W / 2
  const steps = useMemo<Step[]>(() => (run ? way(run, happened) : [{ key: 'offer', say: '' }]), [run, happened])
  const last = steps.length - 1, [i, go] = useState(0), [box, seen] = useInView<HTMLDivElement>('-10%')
  const now = Math.min(i, last)
  useEffect(() => {
    if (!seen || i >= last) return
    if (reducedMotion()) return go(last)
    const t = setTimeout(() => go(i + 1), i ? 1900 : 900)
    return () => clearTimeout(t)
  }, [seen, i, last])

  const passed = (key: Step['key']) => steps.slice(0, now + 1).some((s) => s.key === key)
  const paid = passed('paid'), court = passed('court'), out = passed('out')
  const c = run?.case ?? null, seats = c?.jurors ?? 3, gap = Math.min(g.gap, (g.half * 2.5) / seats), grow = Math.min(g.seat, gap / 46)
  const e = run?.ended, toHer = out && some(e!.toBuyer), toShop = out && some(e!.toShop), both = toHer && toShop
  const ruling = run && out ? rulingOf(run) : null, lit = ['var(--sky-hour)', 'var(--proof-2)', 'var(--leak-2)'][ruling ?? 0]
  const locked = passed('packed'), d = some(run?.deposit) ? run!.deposit! : null, middle = d ? g.apart : 0
  // Two coins: what she paid, and what the shop locked. If both sides get something, each coin shows what that side got.
  const hers = { x: !paid ? g.atHer[0] : !out ? cx - (locked ? middle : 0) : toHer ? g.atHer[0] : g.atShop[0], up: paid && !out, text: both ? e!.toBuyer : run?.price ?? '', tag: both || (out && g.small) ? '' : 'she paid' }
  const shops = d ? { x: !locked ? g.atShop[0] : !out ? cx + middle : toShop ? g.atShop[both ? 0 : 1] : g.atHer[1], up: locked && !out, text: both ? e!.toShop : d, tag: both ? '' : 'deposit' } : null
  const level = paid && !out ? HIGH : LOW, text = (x: number, end: 'start' | 'end') => (g.small ? { x: end === 'start' ? 10 : g.W - 10, textAnchor: end } : { x, textAnchor: 'middle' as const })

  return (
    <div className="rl-lock" ref={box} data-step={steps[now].key} data-rest={now === last || undefined}>
      <svg viewBox={`0 0 ${g.W} 430`} preserveAspectRatio="xMidYMax meet" role="img" aria-label={run ? steps.map((s) => s.say).join(' ') : 'An empty lock between a customer and a shop. The run has not started.'}>
        {/* the court, and what it moves */}
        <g className="rl-wires">{(toHer ? [1, -1] : [-1, 1]).map((s) => <path key={s} d={`M${cx} ${SEATS + 34 * grow / 1.45} V158 H${cx + s * g.half} V${GATE}`} data-lit={(s < 0 ? toHer : toShop) && ruling !== null || undefined} style={{ color: lit }} />)}</g>
        <g transform={`translate(${cx} 24)`} className="rl-court"><path d={KLEROS} fillRule="evenodd" fill="#9013fe" transform={`translate(${g.small ? -76 : -96} -13) scale(${g.small ? 0.42 : 0.5})`} /><text x={g.small ? -48 : -62} y="5">{`Kleros court ${c?.court.id ?? 21}`}</text></g>
        {Array.from({ length: seats }, (_, s) => { const v = c?.votes[s]; return <g key={s} transform={`translate(${cx + (s - (seats - 1) / 2) * gap} ${SEATS}) scale(${grow})`} style={{ '--i': s } as CSSProperties}><Seat sealed={passed('sealed') && isSealed(v)} vote={passed('opened') && isOpened(v) ? v!.choice as 0 | 1 | 2 : null} /></g> })}

        {!g.small && <text className="rl-verdict" data-on={(out && ruling !== null) || undefined} x={cx + gap * (seats - 1) / 2 + 52} y={SEATS + 8} fill={lit}>{ruling !== null && verdict[ruling].replace(/,.*/, '.')}</text>}

        {/* who stands at the water */}
        <g transform={`translate(${g.her} ${LOW + 4}) scale(${g.person})`}><Person /></g>
        <g transform={`translate(${g.shop - 180 * g.front} ${LOW + 2 - 300 * g.front}) scale(${g.front})`}><Shopfront name="The shop" sells={<g transform="translate(6 34) scale(.9)"><Shirt /></g>} /></g>

        {/* the lock: two gates, and still water between them */}
        {[-1, 1].map((s) => <g key={s} className="rl-gate" data-side={s < 0 ? 'her' : 'shop'} data-open={(s < 0 ? toHer : toShop) || undefined}><rect x={cx + s * g.half - 8} y={GATE} width="16" height="190" fill="var(--ink)" /><rect x={cx + s * g.half - 14} y={GATE - 8} width="28" height="12" fill="var(--ink)" /></g>)}
        {[shops, hers].map((k, n) => k && run && <g key={n} className="rl-x" data-of={n ? 'her' : 'shop'} style={move(k.x)}><g className="rl-y" style={move(0, (k.up ? HIGH : LOW) - g.coin * 0.62)}><g className="rl-bob"><Coin r={g.coin} text={k.text} tag={k.tag} /></g></g></g>)}
        <g className="rl-sea"><rect x="-2400" y={LOW + 12} width="6000" height={432 - LOW - 12} /><g style={move(-2400, LOW - 6)}><path className="rl-wave" d={wave} /></g></g>
        <clipPath id="rl-floor"><rect x={cx - g.half + 8} y="0" width={g.half * 2 - 16} height="404" /></clipPath>
        <g clipPath="url(#rl-floor)"><g className="rl-y" style={move(0, level)}><g className="rl-pool"><rect x={cx - g.half} y="12" width={g.half * 2} height="400" /><path className="rl-calm" d={`M${cx - g.half} 12 H${cx + g.half}`} /></g></g></g>
        {toHer && <path className="rl-flow" d={`M${cx - g.half - 12} ${LOW + 24} H${g.atHer[0]}`} />}{toShop && <path className="rl-flow" d={`M${cx + g.half + 12} ${LOW + 24} H${g.atShop[0]}`} />}

        {/* the court's fee leaves for good */}
        {c && <g className="rl-fee" data-on={court || undefined} style={move(court ? cx - g.fee : g.atHer[0], court ? (g.small ? 60 : SEATS) : LOW - 14)}><Coin r={g.small ? 19 : 25} text={c.fee} /><text y={g.small ? 36 : 45} textAnchor="middle">court fee</text></g>}

        {/* names, in the water */}
        <g className="rl-names">
          <text {...text(g.her + 40, 'start')} y="364" className="b">Customer</text>
          <text {...text(g.her + 40, 'start')} y="387">{!run ? '' : court ? `paid ${run.price} + ${c!.fee}${g.small ? '' : ' court fee'}` : paid ? `paid ${run.price} xDAI` : `has ${run.price} xDAI`}</text>
          <text {...text(g.her + 40, 'start')} y="410" className="got">{!out ? '' : toHer ? `got ${e!.toBuyer} xDAI` : 'got nothing back'}</text>
          <text x={cx} textAnchor="middle" y="364" className="b">The contract</text>
          <text x={cx} textAnchor="middle" y="387">{out ? 'has paid out' : paid ? `holds ${locked ? sum(run!.price, d) : run!.price} xDAI` : 'holds nothing yet'}</text>
          <text {...text(g.shop, 'end')} y="364" className="b">The shop</text>
          <text {...text(g.shop, 'end')} y="387">{locked ? `locked ${d}${g.small ? '' : ' as a deposit'}` : paid && !out ? 'not paid yet' : ''}</text>
          <text {...text(g.shop, 'end')} y="410" className="got">{!out ? '' : toShop ? `got ${e!.toShop} xDAI` : 'got nothing'}</text>
        </g>
      </svg>
      <div className="rl-under">
        {run ? <p className="rl-say" aria-hidden="true" key={now}>{steps[now].time ? <time>{at(steps[now].time)}</time> : null}<span>{steps[now].say}</span></p> : null}
        {run && last > 0 && <div className="rl-dots">{steps.map((s, n) => <button key={s.key} aria-label={`Step ${n + 1}: ${s.say}`} aria-current={n === now ? 'step' : undefined} data-past={n <= now || undefined} onClick={() => go(n)} />)}<button className="rl-again" onClick={() => go(0)} disabled={now < last}>Play again</button></div>}
        {children}
      </div>
    </div>
  )
}
