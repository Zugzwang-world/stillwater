// Under the hood: the diagram, one real order going through it, and one inspector with the real thing
// of every step. It opens calm: the few lines that matter and a sentence, the rest one press away.
import { Onward } from '../look/Onward.tsx'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Item, Proof, Tx, Call } from '../chain/feed.ts'
import { numbers, REPO } from '../layers/data.ts'
import { Term } from '../look/Term.tsx'
import { Curve, onCurve, point } from './Curve.tsx'
import { Diagram } from './Diagram.tsx'
import { PROOF_BYTES } from './lens.tsx'
import { BOX, boxes, H, stages, W, type BoxId, type Passage } from './map.ts'
import type { Order, Runs } from './order.ts'
import { find, whole } from './source.ts'
import type { Stage as RunStage } from '../chain/run.ts'
import './hood.css'

const tabs = ['Code', 'Data', 'Proof', 'Transaction'] as const
type Tab = (typeof tabs)[number]
const opens: Record<string, Tab> = { prove: 'Proof', verify: 'Proof', cheat: 'Transaction', pay: 'Transaction', case: 'Transaction', refund: 'Transaction' }
const HOLD = 3600
const addressOf: Partial<Record<BoxId, string>> = { deal: 'deal', list: 'list', verifier: 'verifier', core: 'core', usdc: 'usdc', resolver: 'resolver', evidence: 'evidence' }
const short = (v: string, n = 14) => (v.length > n * 2 + 3 ? `${v.slice(0, n)}…${v.slice(-n)}` : v)
const hex = (v: string) => (/^\d{12,}$/.test(v) ? `0x${BigInt(v).toString(16)}` : v)
type TermId = Parameters<typeof Term>[0]['id']

function Lines({ p, all }: { p: Passage; all: boolean }) {
  const f = all ? whole(p) : find(p), box = useRef<HTMLPreElement>(null)
  useEffect(() => { const hot = all && box.current?.querySelector<HTMLElement>('[data-hot]'); if (hot) box.current!.scrollTop = hot.offsetTop - box.current!.offsetTop - 60 }, [all, p])
  if (!f) return null
  const first = all ? find(p)?.first ?? 1 : f.first, last = first + p.lines - 1
  return <figure><figcaption><a href={`${REPO}${f.path}#L${first}${last > first ? `-L${last}` : ''}`} target="_blank" rel="noreferrer">{f.path}</a>, {last > first ? `lines ${first} to ${last}` : `line ${first}`}</figcaption>
    <pre ref={box} data-all={all || undefined} tabIndex={0} aria-label={f.path}>{f.lines.map((l, i) => <code key={i} data-hot={l.hot || undefined} data-note={l.note || undefined}><i>{f.first + i}</i>{l.text || ' '}{'\n'}</code>)}</pre></figure>
}
function Code({ list }: { list: Passage[] }) {
  const [all, setAll] = useState(false), [more, setMore] = useState(false)
  return <div className="h-code">{(all || !more ? list.slice(0, 1) : list).map((p) => <div key={p.file + p.from} className="h-lines"><p>{p.say}</p><Lines p={p} all={all} /></div>)}
    <p className="h-more"><button type="button" onClick={() => setAll(!all)}>{all ? 'Only the lines that matter' : 'Show the whole file'}</button>{list.length > 1 && !more && !all && <button type="button" onClick={() => setMore(true)}>One more passage</button>}</p></div>
}
type Mark = 'private' | 'good' | 'bad'
const Row = ({ k, v, mark }: { k: string; v: string; mark?: Mark }) => <div data-mark={mark}><dt>{k}</dt><dd title={v}>{k.startsWith('event ') ? v : short(hex(v))}</dd></div>
const Empty = ({ busy }: { busy?: boolean }) => <p className="h-empty">{busy ? 'Running on the practice chain.' : 'Run one order. This tab fills with its real values.'}</p>

function Data({ run, busy }: { run?: RunStage; busy: boolean }) {
  if (!run) return <Empty busy={busy} />
  const calls = run.items.filter((i): i is Call => i.kind === 'call'), hidden = Object.entries(run.privateInputs ?? {})
  return <div className="h-cols">
    {hidden.length > 0 && <section><h3>Stays in this browser</h3><dl>{hidden.map(([k, v]) => <Row key={k} k={k} v={v} mark="private" />)}</dl></section>}
    <section><h3>Values of this run</h3><dl>{Object.entries(run.values).map(([k, v]) => <Row key={k} k={k} v={v} />)}</dl></section>
    {calls.length > 0 && <section><h3>Questions to the contract</h3><dl>{calls.map((c) => <Row key={c.id} k={`${c.fn}()`} v={c.ok ? c.result ?? 'ok' : `refused: ${c.error ?? ''}`} mark={c.ok ? undefined : 'bad'} />)}</dl></section>}
  </div>
}
function ProofView({ proof, accepted }: { proof?: Proof; accepted: boolean }) {
  const good = useMemo(() => { try { return proof?.ok ? onCurve(point(proof.a)) && onCurve(point(proof.c)) : null } catch { return null } }, [proof])
  return <div className="h-proof">
    <section>
      <h3>The contract works out both sides. If they match, the proof is valid.</h3>
      <div className="h-scale" data-even={accepted || undefined}><div><b>e(A, B)</b><span>her proof</span></div><i>{'='}</i><div><b>e(α, β) · e(IC, γ) · e(C, δ)</b><span>her C, the five public values in IC, fixed points</span></div></div>
      <p className="h-terms"><Term id="equation">the equation</Term><Term id="pairing">e, the pairing</Term><Term id="abc">A, B, C</Term><Term id="ic">IC</Term><Term id="fixed">α, β, γ, δ</Term><Term id="curve">BLS12-381</Term></p>
      <dl><Row k="size" v={`${PROOF_BYTES} bytes, whatever is proven`} /><Row k="constraints" v={(proof?.constraints ?? numbers.circuit.constraints).toLocaleString('en')} />{proof && <Row k="time to prove" v={`${Math.round(proof.ms)} ms in this browser`} />}{good !== null && <Row k="A and C on the curve" v={good ? 'yes, checked here' : 'no'} mark={good ? 'good' : 'bad'} />}</dl>
      {proof && <details><summary>The points and public values of this proof</summary><dl>{([['A.x', proof.a[0]], ['A.y', proof.a[1]], ['B.x', proof.b[0]?.join(' ')], ['B.y', proof.b[1]?.join(' ')], ['C.x', proof.c[0]], ['C.y', proof.c[1]]] as [string, string][]).map(([k, v]) => <Row key={k} k={k} v={String(v).split(' ').map(hex).map((p) => short(p, 12)).join(', ')} />)}{proof.publicSignals.map((s) => <Row key={s.name} k={`public ${s.name}`} v={s.value} />)}</dl></details>}
    </section><Curve /></div>
}
function Transaction({ run, busy }: { run?: RunStage; busy: boolean }) {
  if (!run) return <Empty busy={busy} />
  const items = run.items.filter((i: Item): i is Tx | Call => i.kind === 'tx' || (i.kind === 'call' && !i.ok))
  if (!items.length) return <p className="h-empty">{run.id === 'root' ? 'It happened inside join(), one step earlier.' : 'This step sends nothing to the chain.'}</p>
  return <div className="h-cols">{items.slice(0, 4).map((t) => <section key={t.id}>
    <h3>{t.contract}.{t.fn}(){!t.ok && <b> refused: {t.error}</b>}</h3>
    <dl>{t.kind === 'tx' && <><Row k="hash" v={t.hash} /><Row k="block" v={t.block.toLocaleString('en')} /><Row k="gas" v={t.gas.toLocaleString('en')} />{t.events.slice(-1).map((e) => <Row key={e.name} k={`event ${e.name}`} v={e.args.map((a) => `${a.name} ${short(a.value, 6)}`).join(', ')} mark="good" />)}</>}
      {t.kind === 'call' && <><Row k="sent by" v="us, playing the cheat" /><Row k="result" v="nothing written, no money moved" /></>}</dl>
    <details><summary>Arguments and call data</summary><dl><Row k="from" v={`${t.fromName} ${t.from ?? ''}`} /><Row k="to" v={`${t.toName} ${t.to ?? ''}`} />{t.args.map((a, i) => <Row key={i} k={`${a.type} ${a.name}`} v={a.value} />)}<Row k="call data" v={t.data} /></dl></details>
  </section>)}</div>
}

export function Hood({ first, order }: { first?: BoxId; order: Order }) {
  const { runs, addresses, trouble, busy, start } = order
  const [at, setAt] = useState(-1), [playing, setPlaying] = useState(false), [picked, setPicked] = useState<BoxId | null>(first ?? null), [tab, setTab] = useState<Tab>('Code'), [over, setOver] = useState(false)
  const row = useRef<HTMLOListElement>(null), scroller = useRef<HTMLDivElement>(null), root = useRef<HTMLElement>(null)
  const stage = at >= 0 ? stages[at] : null, runOf = (all: Runs) => stage && all[stage.id === 'verify' ? 'pay' : stage.id]
  const go = useCallback((i: number) => { if (i >= stages.length) { setOver(true); setPlaying(false); return } setAt(i); setPicked(null); setTab(opens[stages[i].id] ?? 'Code') }, [])
  const run = !picked ? runOf(runs) ?? undefined : undefined, waits = Boolean(stage) && busy && !run
  useEffect(() => { if (trouble) setPlaying(false) }, [trouble])
  useEffect(() => { if (!playing || at < 0 || waits || trouble) return; const t = setTimeout(() => go(at + 1), HOLD); return () => clearTimeout(t) }, [playing, at, waits, trouble, go])
  const play = () => { if (playing) return setPlaying(false); const anew = over || Boolean(trouble); if (anew || at < 0) { setOver(false); go(0) } void start(anew); setPlaying(true) }
  const jump = (i: number) => { setPlaying(false); setOver(false); void start(); go(Math.min(stages.length - 1, Math.max(0, i))) }
  const pick = (id: BoxId) => { setPlaying(false); setPicked(id); setTab('Code') }

  const focus: BoxId = picked ?? stage?.at ?? 'deal', box = boxes[focus], plain = picked || !stage, bad = !picked && stage?.id === 'cheat'
  useEffect(() => { // on a phone the diagram follows the box at work
    const s = scroller.current; if (!s || s.scrollWidth <= s.clientWidth + 4) return
    s.scrollTo({ left: ((box.x + BOX.w / 2) / W) * s.scrollWidth - s.clientWidth / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [box])
  useEffect(() => { if (first) { setPicked(first); setTab('Code'); root.current?.scrollIntoView() } }, [first])
  useEffect(() => { const o = row.current, li = o?.children[at]; if (o && li && o.scrollWidth > o.clientWidth) o.scrollBy({ left: li.getBoundingClientRect().left - o.getBoundingClientRect().left - (o.clientWidth - li.clientWidth) / 2 }) }, [at])
  const proof = runs.prove?.items.find((i): i is Proof => i.kind === 'proof' && i.ok), address = addresses[addressOf[focus] ?? '']
  return (
    <section className="hood" ref={root} data-guide="hood" data-done={over || undefined}>
      <div className="h-bar"><div><h2>The 13 steps of one order</h2><p>The same order, now in real code. Practice copy of Arbitrum One, simulated jurors.</p></div>
        <div className="h-play"><button type="button" onClick={() => jump(at - 1)} disabled={at < 1}>Back</button>
          <button type="button" className="go" data-guide="hood-play" onClick={play}>{playing ? 'Pause' : at < 0 ? 'Run one order' : over || trouble ? 'Run again' : 'Play'}</button>
          <button type="button" onClick={() => jump(at + 1)} disabled={at >= stages.length - 1}>Next</button></div></div>
      <ol className="h-steps" ref={row}>{stages.map((s, i) => <li key={s.id}><button type="button" aria-current={i === at ? 'step' : undefined} data-past={i < at || undefined} data-bad={s.id === 'cheat' || undefined} onClick={() => jump(i)}>{s.short}<small>{s.tech}</small></button></li>)}</ol>
      <div className="h-scroll" ref={scroller} tabIndex={0} aria-label="Architecture diagram"><svg className="h-map" viewBox={`0 0 ${W} ${H}`}><Diagram on={picked || stage ? focus : null} bad={bad} busy={picked ? [] : stage?.path} turn={at} pick={pick} /></svg></div>
      <div className="h-look" onClickCapture={() => setPlaying(false)}>
        <header><div aria-live="polite"><h3>{plain ? box.name : stage.name}</h3><p>{plain ? box.what : stage.line}</p>{!plain && <p className="h-terms">{stage.terms.map((t) => <Term key={t} id={t as TermId} />)}</p>}{plain && address && <code>{address}</code>}{trouble && <code data-bad>{trouble}</code>}</div>
          <div role="tablist" className="h-tabs">{tabs.map((t) => <button type="button" role="tab" key={t} aria-selected={tab === t} onClick={() => { setTab(t); setPlaying(false) }}>{t}</button>)}</div></header>
        <div className="h-pane" role="tabpanel" key={`${focus}${at}${tab}`}>
          {tab === 'Code' ? <Code list={plain ? box.code : stage.code} /> : tab === 'Data' ? <Data run={run} busy={waits} /> : tab === 'Proof' ? <ProofView proof={proof} accepted={Boolean(runs.pay)} /> : <Transaction run={run} busy={waits} />}
        </div>
      </div>
      <Onward from="layers" />
    </section>
  )
}
