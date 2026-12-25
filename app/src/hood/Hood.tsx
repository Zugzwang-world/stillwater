// Under the hood: the diagram, one real order going through it, and beside it the real thing of every
// stage: the code at work, the values, the proof and the transaction. Nothing here is typed by hand.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Item, Proof, Tx, Call } from '../chain/feed.ts'
import { DISPUTE_RESOLVER, EVIDENCE_MODULE, USDC } from '../../../practice/clients.ts'
import { numbers, REPO } from '../layers/data.ts'
import { Curve, onCurve, point } from './Curve.tsx'
import { BOX, boxes, edges, H, lanes, stages, W, type BoxId, type EdgeId, type Passage } from './map.ts'
import { find } from './source.ts'
import './hood.css'

interface RunStage { id: string; title: string; ms?: number; items: Item[]; values: Record<string, string>; privateInputs?: Record<string, string>; addresses?: Record<string, string> }
type RunOrder = (onStage: (stage: RunStage, next: () => void) => void) => Promise<unknown>
const runner = import.meta.glob<{ runOrder: RunOrder }>('../chain/run.ts')
const tabs = ['Code', 'Data', 'Proof', 'Transaction'] as const
type Tab = (typeof tabs)[number]
const opens: Record<string, Tab> = { root: 'Data', prove: 'Proof', cheat: 'Transaction', pay: 'Transaction', verify: 'Code', pack: 'Transaction', arrive: 'Data', case: 'Transaction', votes: 'Data', refund: 'Transaction' }
const HOLD = 3200
const known: Partial<Record<BoxId, string>> = { usdc: USDC, resolver: DISPUTE_RESOLVER, evidence: EVIDENCE_MODULE }
const addressOf: Partial<Record<BoxId, string>> = { deal: 'deal', list: 'list', verifier: 'verifier', core: 'core', usdc: 'usdc', resolver: 'resolver', evidence: 'evidence' }
const short = (v: string, n = 20) => (v.length > n * 2 + 3 ? `${v.slice(0, n)}…${v.slice(-n)}` : v)
const hex = (v: string) => (/^\d{12,}$/.test(v) ? `0x${BigInt(v).toString(16)}` : v)

function Code({ list }: { list: Passage[] }) {
  return <div className="h-code">{list.map((p) => { const f = find(p); return f && (
    <figure key={p.file + p.from}>
      <figcaption><a href={`${REPO}${f.path}#L${f.first}-L${f.first + f.lines.length - 1}`} target="_blank" rel="noreferrer">{f.path}</a><span>lines {f.first} to {f.first + f.lines.length - 1}</span></figcaption>
      <pre tabIndex={0} aria-label={f.path}>{f.lines.map((l, i) => <code key={i} data-hot={l.hot || undefined} data-note={l.note || undefined}><i>{f.first + i}</i>{l.text || ' '}{'\n'}</code>)}</pre>
    </figure>) })}</div>
}
const Row = ({ k, v, mark }: { k: string; v: string; mark?: 'private' | 'good' | 'bad' }) => <div data-mark={mark}><dt>{k}</dt><dd title={v}>{short(hex(v))}</dd></div>

function Data({ run }: { run?: RunStage }) {
  if (!run) return <Empty />
  const calls = run.items.filter((i): i is Call => i.kind === 'call'), hidden = Object.entries(run.privateInputs ?? {})
  return <div className="h-cols">
    {hidden.length > 0 && <section><h3>Private inputs, they stay in her browser</h3><dl>{hidden.map(([k, v]) => <Row key={k} k={k} v={String(v)} mark="private" />)}</dl></section>}
    <section><h3>Values of this run</h3><dl>{Object.entries(run.values).map(([k, v]) => <Row key={k} k={k} v={String(v)} />)}</dl></section>
    {calls.length > 0 && <section><h3>Calls that send nothing</h3><dl>{calls.map((c) => <Row key={c.id} k={`${c.contract}.${c.fn}()`} v={c.ok ? c.result ?? 'ok' : `revert ${c.error ?? ''}`} mark={c.ok ? undefined : 'bad'} />)}</dl></section>}
  </div>
}
const Empty = () => <p className="h-empty">Run one order. This tab fills with the values of that run.</p>

function ProofView({ proof }: { proof?: Proof }) {
  const good = useMemo(() => { try { return proof?.ok ? onCurve(point(proof.a.map(String))) && onCurve(point(proof.c.map(String))) : null } catch { return null } }, [proof])
  return <div className="h-proof">
    <section>
      <h3>The equation the contract checks</h3>
      <p className="h-eq">e(<b>A</b>, <b>B</b>) = e(α, β) · e(<b>IC</b>, γ) · e(<b>C</b>, δ)</p>
      <p className="h-eq h-small">IC = IC₀ + tag·IC₁ + list·IC₂ + shop·IC₃ + question·IC₄ + order·IC₅</p>
      <dl><Row k="curve" v={numbers.circuit.curve} /><Row k="constraints" v={(proof?.constraints ?? numbers.circuit.constraints).toLocaleString('en')} />
        {proof && <Row k="time to prove" v={`${Math.round(proof.ms)} ms`} />}
        {good !== null && <Row k="A and C on the curve" v={good ? 'yes, checked here' : 'no'} mark={good ? 'good' : 'bad'} />}</dl>
    </section>
    <section><h3>{proof ? 'The proof of this run' : 'The proof'}</h3>
      {proof ? <dl>{proof.a.length > 0 && <Row k="A in G1" v={proof.a.map(String).map(hex).join(' ')} />}<Row k="B in G2" v={proof.b.flat().map(String).map(hex).join(' ')} /><Row k="C in G1" v={proof.c.map(String).map(hex).join(' ')} />{proof.publicSignals.map((s) => <Row key={s.name} k={`public ${s.name}`} v={s.value} />)}</dl> : <Empty />}
    </section>
    <Curve />
  </div>
}
function Transaction({ run }: { run?: RunStage }) {
  if (!run) return <Empty />
  const items = run.items.filter((i): i is Tx | Call => i.kind === 'tx' || (i.kind === 'call' && !i.ok))
  if (!items.length) return <p className="h-empty">No transaction in this stage.</p>
  return <div className="h-cols">{items.map((t) => <section key={t.id}>
    <h3 data-bad={!t.ok || undefined}>{t.contract}.{t.fn}(){!t.ok && <b> reverts: {t.error}</b>}</h3>
    <dl>
      {t.kind === 'tx' && <><Row k="hash" v={t.hash} /><Row k="block" v={t.block.toLocaleString('en')} /><Row k="gas used" v={t.gas.toLocaleString('en')} mark="good" /></>}
      <Row k="from" v={`${t.fromName} ${t.from ?? ''}`} /><Row k="to" v={`${t.toName} ${t.to ?? ''}`} />
      {t.args.map((a, i) => <Row key={i} k={`${a.type} ${a.name}`} v={a.value} />)}
      {t.kind === 'tx' && t.events.map((e, i) => <Row key={`e${i}`} k={`event ${e.name}`} v={e.args.map((a) => `${a.name} ${short(a.value, 8)}`).join(', ')} mark="good" />)}
      <Row k="calldata" v={t.data} />
    </dl></section>)}</div>
}

export function Hood({ first }: { first?: BoxId }) {
  const [at, setAt] = useState(-1), [playing, setPlaying] = useState(false), [picked, setPicked] = useState<BoxId | null>(first ?? null)
  const [tab, setTab] = useState<Tab>('Code'), [runs, setRuns] = useState<Record<string, RunStage>>({}), [trouble, setTrouble] = useState(''), [over, setOver] = useState(false)
  const started = useRef(false), pane = useRef<HTMLDivElement>(null)
  const stage = at >= 0 ? stages[at] : null
  const start = useCallback(async () => {
    if (started.current) return
    started.current = true; setRuns({}); setTrouble('')
    const load = runner['../chain/run.ts']
    if (!load) return
    try { await (await load()).runOrder((s, next) => { setRuns((r) => ({ ...r, [s.id]: s })); next() }) }
    catch (e) { setTrouble(String((e as Error)?.message ?? e).split('\n')[0]) }
  }, [])
  const go = useCallback((i: number) => { if (i >= stages.length) { setOver(true); setPlaying(false); return } setAt(i); setPicked(null); setTab(opens[stages[i].id] ?? 'Code'); if (pane.current) pane.current.scrollTop = 0 }, [])
  const waits = Boolean(runner['../chain/run.ts']) && !trouble && stage && !runs[stage.id] && stage.id !== 'verify' && stage.id !== 'cheat'
  useEffect(() => { if (!playing || at < 0 || waits) return; const t = setTimeout(() => go(at + 1), HOLD); return () => clearTimeout(t) }, [playing, at, waits, go])
  const play = () => { if (playing) return setPlaying(false); if (over || at < 0) { started.current = false; setOver(false); go(0) } void start(); setPlaying(true) }
  const step = (by: number) => { setPlaying(false); setOver(false); void start(); go(Math.min(stages.length - 1, Math.max(0, at + by))) }

  const focus: BoxId = picked ?? stage?.at ?? 'deal', box = boxes[focus]
  const busy = new Map<EdgeId, { i: number; back?: boolean }>((picked ? [] : stage?.path ?? []).map((p, i) => [p.edge, { i, back: p.back }]))
  const run = stage && !picked ? runs[stage.id] ?? (stage.id === 'verify' ? runs.pay : undefined) : undefined
  const proof = Object.values(runs).flatMap((r) => r.items).findLast((i): i is Proof => i.kind === 'proof' && i.ok)
  const addresses = Object.assign({}, ...Object.values(runs).map((r) => r.addresses ?? {})) as Record<string, string>
  const address = addresses[addressOf[focus] ?? ''] ?? known[focus]
  return (
    <section className="hood" data-guide="hood" data-done={over || undefined}>
      <div className="h-bar">
        <div><h1>One order through the whole system</h1><p>Practice copy of Arbitrum One. Jurors are simulated.</p></div>
        <div className="h-play"><button type="button" onClick={() => step(-1)} disabled={at < 1}>Back</button>
          <button type="button" className="go" data-guide="hood-play" onClick={play}>{playing ? 'Pause' : at < 0 ? 'Run one order' : over ? 'Run again' : 'Play'}</button>
          <button type="button" onClick={() => step(1)} disabled={at >= stages.length - 1}>Next</button></div>
      </div>
      <ol className="h-steps">{stages.map((s, i) => <li key={s.id}><button type="button" aria-current={i === at ? 'step' : undefined} data-past={i < at || undefined} data-bad={s.id === 'cheat' || undefined} onClick={() => { setPlaying(false); setOver(false); void start(); go(i) }}>{s.name}</button></li>)}</ol>
      <div className="h-scroll" tabIndex={0} aria-label="Architecture diagram"><svg className="h-map" viewBox={`0 0 ${W} ${H}`}>
        <defs><marker id="h-tip" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 8 4 0 8Z" /></marker></defs>
        {lanes.map((l) => <g key={l.name} className="lane"><rect x={l.x - 9} y="1" width={BOX.w + 18} height={H - 2} rx="4" /><text x={l.x + 2} y="22">{l.name}</text></g>)}
        {(Object.entries(edges) as [EdgeId, (typeof edges)[EdgeId]][]).map(([id, e]) => { const on = busy.get(id), w = e.label.length * 6.35 + 10; return (
          <g key={id} className="edge" data-on={on ? '' : undefined} data-private={e.private || undefined} data-bad={(on && stage?.id === 'cheat') || undefined} style={on ? { '--i': on.i } as React.CSSProperties : undefined}>
            <path d={e.d} markerEnd="url(#h-tip)" />
            {on && <><path key={at} d={e.d} pathLength={100} className="flow" data-back={on.back || undefined} /><rect key={`p${at}`} className="load" x="-5" y="-5" width="10" height="10" style={{ offsetPath: `path("${e.d}")` }} data-back={on.back || undefined} /></>}
            <rect x={e.at[0] - w / 2} y={e.at[1] - 8} width={w} height="16" className="plate" /><text x={e.at[0]} y={e.at[1] + 3.5}>{e.label}</text>
          </g>) })}
        {(Object.entries(boxes) as [BoxId, (typeof boxes)[BoxId]][]).map(([id, b]) => (
          <g key={id} className="box" role="button" tabIndex={0} aria-label={`${b.name}: ${b.what}`} data-on={focus === id && (picked || stage) ? '' : undefined} data-bad={(focus === id && !picked && stage?.id === 'cheat') || undefined}
            onClick={() => { setPlaying(false); setPicked(id); setTab('Code') }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setPlaying(false); setPicked(id); setTab('Code') } }}>
            <rect x={b.x} y={b.y} width={BOX.w} height={BOX.h} rx="3" /><text x={b.x + 12} y={b.y + 26} className="name">{b.name}</text><text x={b.x + 12} y={b.y + 46}>{b.sub}</text>
          </g>))}
      </svg></div>
      <div className="h-look">
        <header><div aria-live="polite"><h2>{picked || !stage ? box.name : `${at + 1}. ${stage.name}`}</h2><p>{picked || !stage ? box.what : stage.line}</p>{address && <code>{address}</code>}{waits && playing && <small>Waiting for the chain</small>}{trouble && <small data-bad>{trouble}</small>}</div>
          <div role="tablist" className="h-tabs">{tabs.map((t) => <button type="button" role="tab" key={t} aria-selected={tab === t} onClick={() => { setTab(t); setPlaying(false) }}>{t}</button>)}</div></header>
        <div className="h-pane" role="tabpanel" ref={pane}>
          {tab === 'Code' ? <Code list={picked || !stage ? box.code : stage.code} /> : tab === 'Data' ? <Data run={run} /> : tab === 'Proof' ? <ProofView proof={proof} /> : <Transaction run={run} />}
        </div>
      </div>
    </section>
  )
}
