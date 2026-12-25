// The feed as a list: one line for every transaction, proof and refusal, the newest on top. A tap
// opens what was decoded. Give it items to show only some of them, such as those of one stage.
import type { ReactNode } from 'react'
import { useFeed, type Item } from './feed.ts'
import './feed.css'

const short = (text: string) => (text.length > 14 ? `${text.slice(0, 8)}…${text.slice(-4)}` : text)
const Rows = ({ of }: { of: { name: string; value: string }[] }) => (
  <dl>{of.map(({ name, value }, i) => <div key={i}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
)
const Part = ({ title, children }: { title: string; children: ReactNode }) => <section><h4>{title}</h4>{children}</section>
/** The bytes of a proof as the contract gets it: every coordinate on BLS12-381 takes two words of 32. */
const PROOF_BYTES = (2 + 4 + 2) * 2 * 32

function Line({ item }: { item: Item }) {
  if (item.kind === 'proof') return <><code>{item.ok ? 'proof' : 'no proof'}</code><b>Groth16</b><span>{Math.round(item.ms)} ms{item.ok && `, ${PROOF_BYTES} bytes`}</span></>
  if (item.kind === 'call') return <><code>{item.ok ? 'read' : 'refused'}</code><b>{item.contract}.{item.fn}</b><span>{item.ok ? short(item.result ?? '') : item.error}</span></>
  return <><code>{short(item.hash)}</code><b>{item.contract}.{item.fn}</b><span>{item.ok ? `${item.gas.toLocaleString('en')} gas` : 'failed'}<i>block {String(item.block)}</i></span></>
}
function Inside({ item }: { item: Item }) {
  if (item.kind === 'proof') return <>
    <Part title={`Public signals, ${item.constraints.toLocaleString('en')} constraints`}><Rows of={item.publicSignals} /></Part>
    {item.ok && <Part title="Proof points"><Rows of={[...item.a.slice(0, 2).map((value, i) => ({ name: `a.${'xy'[i]}`, value })),
      ...item.b.slice(0, 2).flatMap((pair, i) => pair.map((value, j) => ({ name: `b.${'xy'[i]}[${j}]`, value }))), ...item.c.slice(0, 2).map((value, i) => ({ name: `c.${'xy'[i]}`, value }))]} /></Part>}
  </>
  const head = [{ name: 'from', value: `${item.fromName}${item.from ? ` ${item.from}` : ''}` }, { name: 'to', value: `${item.toName} ${item.to}` }]
  return <>
    <Part title={item.kind === 'tx' ? 'Transaction' : 'Call, nothing was sent'}><Rows of={item.kind === 'tx' ? [{ name: 'hash', value: item.hash }, ...head] : head} /></Part>
    {item.args.length > 0 && <Part title={`${item.fn}(…)`}><Rows of={item.args} /></Part>}
    {item.kind === 'call' && <Part title={item.ok ? 'Answer' : 'The contract refused'}><p>{item.ok ? item.result : item.error}</p></Part>}
    {item.kind === 'tx' && item.events.map((event, i) => <Part key={i} title={`${event.contract} emitted ${short(event.name)}`}><Rows of={event.args} /></Part>)}
  </>
}

export function FeedList({ items, reads = false, most = 30 }: { items?: Item[]; reads?: boolean; most?: number }) {
  const all = useFeed()
  const shown = (items ?? all).filter((item) => reads || item.kind !== 'call' || !item.ok).slice(-most).reverse()
  if (!shown.length) return <p className="feed-none">Nothing sent yet.</p>
  return (
    <ol className="feed">{shown.map((item) => (
      <li key={item.id} data-kind={item.kind} data-refused={item.ok ? undefined : ''}><details><summary><Line item={item} /></summary><Inside item={item} /></details></li>
    ))}</ol>
  )
}
