// What happens on the chain, at the moment it happens. A tap opens the decoded details.
import { useState } from 'react'
import { fnOf, hashOf, isProof, isRefusal, isTx, plain, useFeed, type Item } from './live.ts'
import type { Flow } from '../flow.ts'

const named = (all?: { name: string; value: string }[]) => all?.map((a) => `${a.name} ${plain(a.value)}`).join('\n')
const rows = (i: Item): [string, unknown][] => isProof(i)
  ? [['public signals', named(i.publicSignals)], ['a', i.a], ['b', i.b], ['c', i.c], ['constraints', i.constraints]]
  : [['from', i.fromName ?? i.from], ['to', i.toName ?? i.to], ['hash', i.hash], ['block', i.block], ['gas', i.gas], ['arguments', named(i.args)], ['events', i.events?.map((e: any) => `${e.contract}.${e.name}`).join('\n')], ['refused with', i.error]]

export function Feed({ f }: { f: Flow }) {
  const all = useFeed(), [open, setOpen] = useState<Item>(), [wide, setWide] = useState(false)
  const shown = all.filter((i) => isProof(i) || isTx(i) || isRefusal(i)).slice(-40).reverse()
  const block = all.reduce((top, i) => Math.max(top, Number(i.block ?? 0)), 0)
  const deal = f.net?.deployment.addresses.deal
  return (
    <section className="p-feed" data-guide="feed" data-wide={wide || undefined} aria-label="Live from the chain">
      <button type="button" className="p-chain" data-guide="contract" aria-expanded={wide} onClick={() => setWide(!wide)}>
        <i aria-hidden="true" /><b>{f.practice ? 'Arbitrum One, practice copy' : 'Arbitrum One'}</b><span>{block ? `block ${block}` : f.net ? 'ready' : 'connecting'}</span>
      </button>
      <ol aria-live="polite">
        {!shown.length && <li className="p-none">Every proof and transaction appears here.{deal && <code>Deal {hashOf(deal)}</code>}</li>}
        {shown.map((i, n) => (
          <li key={`${i.hash ?? ''}${i.id ?? shown.length - n}`} data-kind={isProof(i) ? (i.ok === false ? 'refused' : 'proof') : isTx(i) ? 'tx' : 'refused'}>
            <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? undefined : i)}>
              <b>{isProof(i) ? (i.ok === false ? 'No proof' : 'Zero-knowledge proof') : `${i.contract}.${fnOf(i)}`}</b>
              <span>{isProof(i) ? (i.ok === false ? 'the vault cannot answer yes' : `${(Number(i.ms) / 1000).toFixed(1)} s, on this device`) : isTx(i) ? `block ${plain(i.block)}, ${Number(i.gas).toLocaleString('en')} gas` : `refused: ${i.error}`}</span>
              {isTx(i) && <code>{hashOf(i.hash)}</code>}
            </button>
            {open === i && <dl>{rows(i).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{typeof v === 'string' && v.includes('\n') ? v : plain(v)}</dd></div>)}</dl>}
          </li>
        ))}
      </ol>
    </section>
  )
}
