// Between the phones: what the technology does, folded to one line per step. The step she is at is open,
// and under every step are the proofs and transactions that happened in it. A tap opens the decoded details.
import { useState, type ReactNode } from 'react'
import { AI, ArbitrumMark, ClaudeMark, Mark, type MarkName } from '../../look/marks.tsx'
import { Term } from '../../look/Term.tsx'
import { stepsOf, type Flow, type StepId } from '../flow.ts'
import { isShirt } from '../words.ts'
import { fnOf, hashOf, isProof, isRefusal, isTx, plain, useFeed, type Item } from './live.ts'
import { useVoice } from '../../voice/voice.ts'
import { useTalk } from './talk.ts'

const named = (all?: { name: string; value: string }[]) => all?.map((a) => `${a.name} ${plain(a.value)}`).join('\n')
const rows = (i: Item): [string, unknown][] => isProof(i)
  ? [['public signals', named(i.publicSignals)], ['a', i.a], ['b', i.b], ['c', i.c], ['constraints', i.constraints]]
  : [['from', i.fromName ?? i.from], ['to', i.toName ?? i.to], ['hash', i.hash], ['block', i.block], ['gas', i.gas], ['arguments', named(i.args)], ['events', i.events?.map((e: any) => `${e.contract}.${e.name}`).join('\n')], ['refused with', i.error]]

/** A mark, one line, and a little more for the step that is open. */
function told(f: Flow): Record<StepId, [MarkName, string, ReactNode]> {
  const shirt = isShirt(f), moved = f.order?.order.state === 4
  return {
    ask: ['ana', 'A guard reads her words first', <>It cuts out the numbers, names and addresses it recognizes.</>],
    facts: ['browser', f.sealed || f.step !== 'facts' ? 'Her facts stay here, only a seal goes out' : 'Next: a seal over her facts', <>Only the <Term id="seal">seal</Term> goes on the chain, under one <Term id="root">root</Term>.</>],
    rules: ['stillwater', f.rulesSaved || f.step !== 'rules' ? 'Her rule is sealed too' : 'Next: seal her rule', <>Every <Term id="proof">proof</Term> has to obey it.</>],
    buy: ['claude', 'Two AIs talk, both are Claude', <span className="p-two"><span><AI of="ana" size={44} />hers</span><i aria-hidden="true" /><span><AI of="shop" size={44} />{f.shop.name}'s</span><em>Neither one has her {shirt ? 'numbers' : 'birthday'}.</em></span>],
    proof: ['arbitrum', 'Proof and payment, in one transaction', <><Term id="pay">payWithProof()</Term> checks the proof and takes the <Term id="usdc">USDC</Term>.</>],
    parcel: ['arbitrum', moved ? 'The contract held the money, then paid' : 'The contract holds the money', <>It is an <Term id="escrow">escrow</Term>: {moved ? 'it kept the money until the order was settled.' : 'it waits for her answer, or three days.'}</>],
    court: ['kleros', moved ? (f.order?.ruling === 0 ? 'No ruling, so each gets half' : 'Kleros ruled, the contract paid') : 'Kleros rules, the contract obeys', <>Her {shirt ? 'exact measurements never reach' : 'birthday never reaches'} the <Term id="juror">jurors</Term>. The <Term id="ruling">ruling</Term> moves the money.</>],
    end: ['arbitrum', 'The money has moved', <>Every step can be checked below.</>],
  }
}
/** In which step a thing happened: the one that was open when it came in. */
const when = new Map<string, StepId>()

export function Feed({ f }: { f: Flow }) {
  const all = useFeed(), [open, setOpen] = useState<Item>(), [wide, setWide] = useState(false), [more, setMore] = useState<StepId>()
  const shown = all.filter((i) => isProof(i) || isTx(i) || isRefusal(i)).slice(-60)
  for (const i of shown) if (!when.has(i.id)) when.set(i.id, f.step)
  const block = all.reduce((top, i) => Math.max(top, Number(i.block ?? 0)), 0)
  const deal = f.net?.deployment.addresses.deal, tale = told(f), steps = stepsOf(f.place)
  const past = steps.filter((s, n) => n < steps.indexOf(f.step) && (f.done.includes(s) || shown.some((i) => when.get(i.id) === s))).reverse()
  return (
    <section className="p-feed" data-guide="feed" data-wide={wide || undefined} aria-label="What the technology does">
      <button type="button" className="p-chain" data-guide="contract" aria-expanded={wide} onClick={() => setWide(!wide)}>
        {f.step === 'ask' ? <><Mark of="stillwater" size={18} /><b>What happens to her words</b></> : <><i aria-hidden="true" /><ArbitrumMark size={18} /><b>{f.practice ? 'Arbitrum One, practice copy' : 'Arbitrum One'}</b><span>{block ? `block ${block}` : f.net ? 'ready' : 'connecting'}</span></>}
      </button>
      {f.step === 'ask' ? <Way /> : <ol className="p-story" data-guide="story">
        {[f.step, ...past].map((s) => {
          const now = s === f.step, mine = shown.filter((i) => when.get(i.id) === s).reverse(), [mark, line, text] = tale[s], wideOpen = now || more === s
          return (
            <li key={s} data-now={now || undefined}>
              {now ? <h3><Mark of={mark} size={26} />{line}</h3>
                : <button type="button" className="p-past" aria-expanded={wideOpen} onClick={() => setMore(more === s ? undefined : s)}><Mark of={mark} size={18} /><b>{line}</b><span>{mine.length || ''}</span></button>}
              {wideOpen && <div className="p-more"><p>{text}</p></div>}
              {wideOpen && <ul aria-live={now ? 'polite' : undefined}>{mine.map((i) => <Row key={i.id} i={i} open={open?.id === i.id} toggle={() => setOpen(open?.id === i.id ? undefined : i)} />)}</ul>}
            </li>
          )
        })}
        {!shown.length && <li className="p-none">Every proof and transaction appears here.{deal && <code>Deal {hashOf(deal)}</code>}</li>}
      </ol>}
    </section>
  )
}
/** The way of her words, for somebody who only watches: what she says, what the guard keeps, what her AI hears. */
function Way() {
  const { lines, kept } = useTalk(), voice = useVoice(), last = lines.findLast((l) => l.who === 'ana')
  const live = voice.state === 'listening', said = live ? voice.heard : last?.text, caught = live ? [] : last?.pieces?.filter((p) => p.kind === 'fact') ?? []
  const cut = caught.length > 0 && kept?.line === last?.id || lines.some((l) => l.who === 'phone' && last && l.id > last.id), through = said && !live && (!caught.length || cut)
  // The panel follows her bubble: it does not show a sentence that she is still saying.
  const typed = live || !last ? 0 : last.text.split(/(?<=\s)/).length * last.ms / 1000, after = (s: number) => ({ animationDelay: `${s}s` })
  return (
    <div className="p-way" data-guide="story" key={live ? 'live' : last?.id}>
      <section><h3><Mark of="ana" size={26} />Ana says</h3>
        <p className={typed ? 'p-late' : undefined} style={after(typed)}>{said ? (live ? said : last!.pieces!.map((p, i) => (p.kind === 'fact' ? <mark key={i}>{p.said}</mark> : p.text))) : 'Whatever she likes, in her own words.'}</p></section>
      <section><h3><Mark of="stillwater" size={26} />The guard on her phone</h3>
        {cut ? <div className="p-kept">{caught.map((c, i) => c.kind === 'fact' && <em key={i} style={{ animationDelay: `${.2 + i * .12}s` }}>{c.name}</em>)}<b>{caught.length > 1 ? 'stay' : 'stays'} on her phone</b></div> : <p className={typed ? 'p-late' : undefined} style={after(typed + .2)}>{said && !live && !caught.length ? 'Nothing to cut out here. It may pass.' : 'It cuts out the numbers, names and addresses it recognizes.'}</p>}</section>
      <section data-wait={!through || undefined}><h3><ClaudeMark size={26} />Her AI hears</h3>
        <p style={after(caught.length ? .5 : typed + .5)}>{through ? last!.forAI!.split(/(\[[a-z ]*kept back\])/).map((t, i) => (i % 2 ? <i key={i}>{t.slice(1, -1)}</i> : t)) : 'Only what is left.'}</p></section>
    </div>
  )
}
function Row({ i, open, toggle }: { i: Item; open: boolean; toggle: () => void }) {
  const failed = isTx(i) && i.ok === false
  return (
    <li data-kind={isProof(i) ? (i.ok === false ? 'refused' : 'proof') : isTx(i) && !failed ? 'tx' : 'refused'}>
      <button type="button" aria-expanded={open} onClick={toggle}>
        <b>{isProof(i) ? (i.ok === false ? 'No proof' : 'Zero-knowledge proof') : `${i.contract}.${fnOf(i)}`}</b>
        <span>{isProof(i) ? (i.ok === false ? 'the vault cannot answer yes' : `${(Number(i.ms) / 1000).toFixed(1)} s, on this device`) : isTx(i) ? `${failed ? 'refused, ' : ''}block ${plain(i.block)}, ${Number(i.gas).toLocaleString('en')} gas` : `refused: ${i.error}`}</span>
        {isTx(i) && <code>{hashOf(i.hash)}</code>}
      </button>
      {open && <dl>{rows(i).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{typeof v === 'string' && v.includes('\n') ? v : plain(v)}</dd></div>)}</dl>}
    </li>
  )
}
