// What opens on a tap: everything the shop received, everything Claude was sent, every word of the
// talk, and what the jurors read. Real data from this run, the short version first.
import { useEffect, useRef, type ReactNode } from 'react'
import { facts } from '../facts.ts'
import { Fish } from '../look/Fish.tsx'
import { readable, searchLog } from '../logSearch.ts'
import { inbox, list, outcome, rangeText } from '../orders.ts'
import { useVault, vaultFor } from '../vaultStore.ts'
import { photo, vendor, type PhotoKind } from '../vendor/vendor.ts'
import { Ticket } from './art.tsx'
import { closeSheet, givenIn, type Flow } from './flow.ts'
import { fishName, school, shortName, type FishId } from './layout.ts'
import { given, goods, isShirt, measured } from './words.ts'

const brief = (n: bigint) => { const t = n.toString(16); return t.length > 18 ? `${t.slice(0, 8)}…${t.slice(-6)}` : t }

export function Sheets({ f }: { f: Flow }) {
  const ref = useRef<HTMLDialogElement>(null)
  const open = f.sheet
  useEffect(() => {
    const box = ref.current
    if (!box) return
    if (open && !box.open) box.showModal()
    if (!open && box.open) box.close()
  }, [open])
  return (
    <dialog ref={ref} className="s-sheet" data-sheet={open} aria-label={open && titles(f)[open]} onClose={() => { if (f.sheet) void closeSheet() }} onClick={(e) => { if (e.target === e.currentTarget) void closeSheet() }}>
      {open && (
        <div className="s-inner">
          <button type="button" className="s-close" onClick={() => closeSheet()} aria-label="Close"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 3 L15 15 M15 3 L3 15" stroke="currentColor" strokeWidth="2.500" strokeLinecap="round" /></svg></button>
          {open === 'received' ? <Received f={f} /> : open === 'told' ? <Told f={f} /> : open === 'case' ? <Case f={f} /> : <Talk f={f} />}
        </div>
      )}
    </dialog>
  )
}
const titles = (f: Flow) => ({ received: `What ${f.shop.name} received`, told: 'What the AI was told', case: 'What the jurors read', talk: 'Every word they said' })

function Received({ f }: { f: Flow }) {
  const vault = useVault()
  const a = f.asked
  if (!a) return <div className="s-part"><h2 className="d3">{titles(f).received}</h2><p>This proof was made before the page was opened again.</p></div>
  const mine = vaultFor(vault, a.shop)
  const [tag, list, shop, question, order] = a.answer.shown
  const asks = a.choice.offer.asks.filter((_, i) => a.keep & (1 << i))
  const five: [string, ReactNode, bigint][] = [
    ['The question, answered with yes', asks.map((q) => rangeText(q.fact, q.low, q.high)).join(', '), question],
    ['Who asked', a.shop.name, shop], ['For which order', `offer ${a.termsId}, one time`, order],
    ['The list of sealed vaults', 'as it was then', list], ['A one-time mark', 'so it counts only once', tag],
  ]
  const parcel = inbox().find((p) => p.orderId === String(f.order?.id) && p.shop === a.shop.id)
  return (
    <>
      <div className="s-part">
        <h2 className="d3">{titles(f).received}</h2>
        <ul className="s-five">{five.map(([name, words, n]) => <li key={name}><b>{name}</b><span>{words}</span><code>{brief(n)}</code></li>)}</ul>
        <p className="s-sixteen"><b>And one proof</b><code>{[a.answer.proof.a, a.answer.proof.b, a.answer.proof.c].flat(3).map((n) => brief(BigInt(n as bigint))).join('  ')}</code></p>
        {parcel && parcel.lines.length > 0 && <p>Your vault also sent, because you shared it: {parcel.lines.map(([k, v]) => (k === 'Name' || k === 'Address' ? v : `${k.toLowerCase()} ${v}`)).join(', ')}.</p>}
      </div>
      <div className="s-part water">
        <h2 className="d3">It never saw these</h2>
        <ul className="s-shoal">
          {a.shop.asks.filter((n) => !given(f).shared.includes(n)).map((n) => <li key={n}><Fish fact={fishName[n]} size={92} /><b>{mine.facts[n] === undefined ? 'empty' : facts[n].show(mine.facts[n])}</b><span>{shortName[n]}</span></li>)}
          <li><Fish fact="PIN" size={92} /><b>your rules</b><span>checked, not shown</span></li>
        </ul>
      </div>
    </>
  )
}

function Told({ f }: { f: Flow }) {
  const vault = useVault()
  const live = f.sent.filter((s) => !(s && typeof s === 'object' && 'recorded' in s))
  const { looked, found } = searchLog(vault, f.sent)
  const hers: FishId[] = school.filter((id) => (typeof id === 'number' ? { ...vault.own.facts, ...vault.card.facts }[id] !== undefined : vault.words[id].trim()))
  const missing = (id: FishId) => !found.includes(typeof id === 'number' ? facts[id].name : id === 'name' ? 'Full name' : 'Delivery address')
  return (
    <>
      <div className="s-part">
        <h2 className="d3">{found.length ? `Found: ${found.join(', ').toLowerCase()}.` : 'None of your facts are in it.'}</h2>
        <p>{live.length ? `${live.length} requests went to Claude. We searched every word for ${looked} facts.` : `This talk was recorded earlier, and nothing went to Claude. We searched it for ${looked} facts.`}</p>
        <ul className="s-found">{hers.map((id) => <li key={id} data-found={!missing(id) || undefined}><Fish fact={fishName[id]} size={62} /><b>{shortName[id]}</b><span>{missing(id) ? 'not there' : 'found'}</span></li>)}</ul>
        {found.length > 0 && <p>Facts belong in the vault. What you type to your AI goes to Claude.</p>}
      </div>
      <div className="s-part ink">
        <details><summary>Read it all, as it was sent</summary><pre>{f.sent.length ? JSON.stringify(JSON.parse(readable([f.sent.at(-1)]))[0], null, 1) : 'Nothing yet.'}</pre></details>
      </div>
    </>
  )
}

const speaker = (f: Flow) => ({ ana: 'You', assistant: 'Your AI, to you', 'to-shop': 'Your AI, to the shop', shop: `${f.shop.name}'s AI`, app: 'Stillwater' })
/** Our own line after the payment names one thing. It names all of it, when she let the shop have more. */
const inFull = (f: Flow, l: Flow['lines'][number]) => (l.who === 'app' && f.order ? l.text.replace(/ learned one thing: .*$/, () => ` learned ${list(outcome(f.shop, givenIn(f)).learns)}.`) : l.text)
function Talk({ f }: { f: Flow }) {
  return (
    <div className="s-part">
      <h2 className="d3">{titles(f).talk}</h2>
      {f.recorded && <p><span className="s-mark">Recorded</span> Claude could not be asked, so this is an earlier talk.{(given(f).shared.length > 0 || !given(f).whole) && ' The rules in it are not the ones you set.'}</p>}
      <ol className="s-lines">{f.lines.map((l, i) => <li key={i} data-who={l.who}><b>{speaker(f)[l.who]}</b><p>{inFull(f, l)}</p></li>)}</ol>
    </div>
  )
}

/** The contract writes millimetres and long addresses. Shorter here, with the same facts. */
const plainRecord = (text: string) => text.replace(/0x([0-9a-f]{4})[0-9a-f]{32}([0-9a-f]{4})/gi, '0x$1…$2')
function Case({ f }: { f: Flow }) {
  const o = f.order
  const c = (() => { try { return JSON.parse(o?.caseText ?? '') } catch { return null } })()
  const m = measured(f)
  const drawn = vendor.placeholder
  return (
    <>
      <div className="s-part">
        <h2 className="d3">{c?.question ?? o?.terms.jurorQuestion}</h2>
        {c && <p className="s-read">{String(c.description)}</p>}
        {f.statement && <p className="s-read"><b>What the buyer says.</b> {f.statement}</p>}
        {c?.answers && <ul className="s-answers">{c.answers.map((a: { id: string; title: string; description: string }) => <li key={a.id}><b>{a.title}</b> {a.description}</li>)}</ul>}
        {o?.record && <p className="s-read"><b>What the contract adds.</b> {plainRecord(o.record)}</p>}
        <p>{isShirt(f) ? `Those ranges are what the shop asked about your body. ${given(f).shared.length ? 'No exact number is in this file.' : 'Your exact measurements never reach the court.'}` : given(f).shared.length ? 'Your birthday is not in this file.' : 'Your birthday never reaches the court.'}</p>
        {isShirt(f) && <p><a href="/shirt-size-policy.pdf" target="_blank" rel="noreferrer">The rules the jurors follow</a></p>}
        {!f.practice && o && o.order.disputeId > 0n && <p><a href={`https://v2.kleros.builders/#/cases/${o.order.disputeId}/overview`} target="_blank" rel="noreferrer">See case {String(o.order.disputeId)} at Kleros</a></p>}
      </div>
      {!isShirt(f) && (
        <div className="s-part mist">
          <h2 className="d3">The promise and the door</h2>
          <div className="s-door"><Ticket size={190} /><p>{o?.terms.pledge}</p></div>
          <p className="s-small">Jurors would look at the ticket, the door and what each side says. Nothing gets measured.</p>
        </div>
      )}
      {isShirt(f) && (
        <div className="s-part mist">
          <div className="s-photos">
            {(['shirt', 'label', 'tape'] as PhotoKind[]).map((kind) => { const p = photo(kind); return <figure key={kind}><img src={p.src} alt={p.alt} loading="lazy" /><figcaption>{kind === 'shirt' ? `The ${goods()}` : kind === 'label' ? 'Its label' : 'The tape'}{p.placeholder && <span className="s-mark">drawn</span>}</figcaption></figure> })}
            <table><caption>The {goods()} itself, as the shop's chart promises it for {o?.choice.name}</caption><tbody>{Object.entries(vendor.sizes[o?.choice.key ?? '']?.garment ?? {}).map(([part, [low, high]]) => <tr key={part} data-here={part === m.part || undefined}><th scope="row">{part}</th><td>{low === high ? low : `${low} to ${high}`} cm</td></tr>)}</tbody></table>
          </div>
          {drawn && <p className="s-small">The shop and its chart are made up. These are drawn, the real photos come with the real {goods()}.</p>}
        </div>
      )}
    </>
  )
}
