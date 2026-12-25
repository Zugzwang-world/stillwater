// The two phones: Ana's, with her vault, her AI and her wallet, and the seller's. The visitor operates both.
import { useEffect, useState, type ReactNode } from 'react'
import { useChat, type Line } from '../../chat.ts'
import { BIRTHDAY, PIN } from '../../facts.ts'
import type { Net } from '../../net.ts'
import { inbox, list, outcome, rangeText, TOO_NARROW, tooNarrow } from '../../orders.ts'
import { examples } from '../../recorded/replay.ts'
import type { Choice } from '../../shops.ts'
import { choiceOf, fits, getVault, open, rulesFor, useVault } from '../../vaultStore.ts'
import { Parcel, Shirt, Ticket } from '../art.tsx'
import type { Guide } from '../drive.ts'
import { sizeOnly, accept, again, approve, arrived, buy, cheat, chooseSize, decline, fillAna, givenIn, goTo, hitch, juror, money, mustAccept, openCase, openSheet, otherSize, pack, refund, refusedBecause, saveRules, say, sayRules, seal, setSwitch, setWord, starter, startFresh, toCourt, toParcel, turnBack, typeFact, typeStatement, typeWord, waitForFinalRuling, waitThreeDays, wrongFacts, type Cheat, type Flow, type Packing } from '../flow.ts'
import { depthOf, fishName, movable, school, shortName, type FishId } from '../layout.ts'
import { Scene } from '../Scene.tsx'
import { B, Recorded } from '../steps.tsx'
import { look } from '../../voice/talk.ts'
import { AI, ClaudeMark } from '../../look/marks.tsx'
import { Ask, AskFoot } from './Ask.tsx'
import { sayOnce, speak } from './talk.ts'
import { complaint, counted, ending, fitWords, given, goods, isShirt, measured, needsDelivery, noWay, rulingWords, shopKnows, why } from '../words.ts'
import { hashOf, lastTx, PROOF_BYTES, useFeed } from './live.ts'
import { vendor } from '../../vendor/vendor.ts'

type P = { f: Flow }
const Wait = ({ children }: { children: ReactNode }) => <p className="p-wait"><i /><i /><i /><span>{children}</span></p>

/** Whose turn it is. On a small screen that phone comes to the front. */
export const turnOf = (f: Flow): 'ana' | 'shop' => (f.step === 'parcel' && f.order?.order.state === 1) || (f.step === 'court' && f.busy !== 'waiting' && mustAccept(f)[0] === 'shop') ? 'shop' : 'ana'

function Phone({ who, name, app, on, turn, children, foot, over, shakes, step }: { step: string; over?: ReactNode; shakes?: string; who: 'ana' | 'shop'; name: string; app: string; on: boolean; turn: boolean; children: ReactNode; foot?: ReactNode }) {
  return (
    <section className="p-phone" data-who={who} data-on={on || undefined} data-turn={turn || undefined} data-shakes={shakes} data-guide={`phone-${who}`} aria-label={name}>
      <header><AI of={who} size={34} /><b>{app}</b><span>{name}</span></header>
      <div className="p-body" key={step}>{children}</div>
      {over}
      {foot && <footer>{foot}</footer>}
    </section>
  )
}
export function Phones({ f, middle }: P & { middle: ReactNode }) {
  const turn = turnOf(f), [front, setFront] = useState(turn)
  useEffect(() => setFront(turn), [turn, f.step])
  const [body, foot] = ana(f), [theirs, below] = seller(f)
  return (
    <div className="p-main">
      <div className="p-switch" role="tablist" aria-label="Which phone">
        {(['ana', 'shop'] as const).map((w) => <button key={w} type="button" role="tab" aria-selected={front === w} data-news={(w === 'shop' && news(f)) || undefined} onClick={() => setFront(w)}>{w === 'ana' ? 'Ana' : f.shop.name}</button>)}
      </div>
      <Phone step={f.step} who="ana" name="Ana's phone" app="Stillwater" on={front === 'ana'} turn={turn === 'ana'} foot={foot}>{body}</Phone>
      {middle}
      <Phone step={f.step} who="shop" name={isShirt(f) ? "The seller's phone" : "The club's phone"} app={f.shop.name} on={front === 'shop'} turn={turn === 'shop'} foot={below} over={<Notice f={f} />} shakes={news(f)}>{theirs}</Phone>
    </div>
  )
}

// ---------------------------------------------------------------- Ana

function ana(f: Flow): [ReactNode, ReactNode?] {
  if (!f.net) return [<Wait>Connecting</Wait>]
  if (f.step === 'ask') return [<Ask f={f} />, <AskFoot f={f} />]
  if (f.step === 'facts') return [<Facts f={f} />, f.sealed && f.busy !== 'sealing'
    ? <><B kind="quiet" go={startFresh}>Forget everything</B><B at="seal" go={() => goTo('rules')}>Set the rules</B></>
    : <><B kind="plain" at="use-ana" off={f.busy !== ''} go={fillAna}>Fill in Ana's facts</B><B at="seal" off={f.busy !== '' || !Object.values(f.typed).some(Boolean) || wrongFacts().length > 0} go={seal}>{f.busy === 'sealing' ? 'Sealing' : 'Seal on this device'}</B></>]
  if (f.step === 'rules') return [<Rules key={f.place} f={f} />, <B at="save-rules" off={f.busy !== '' || !outcome(f.shop, f.rules).learns.length || (f.rulesSaved && noWay(f))} go={f.rulesSaved ? () => goTo('buy') : saveRules}>{f.busy === 'saving' ? 'Saving' : f.rulesSaved ? 'Go shopping' : 'Save these rules'}</B>]
  if (f.step === 'buy') return [<Chat f={f} net={f.net} />]
  if (f.step === 'proof') return [<Proof f={f} />, f.phase === 'held' && <B at="next" off={f.busy !== ''} go={toParcel}>{isShirt(f) ? 'On to the parcel' : 'On to the ticket'}</B>]
  if (!f.order) return [<Wait>Reading the order</Wait>]
  if (f.step === 'parcel') return [<Arrival f={f} />, arrivalFoot(f)]
  if (f.step === 'court') return [<Case f={f} />, caseFoot(f)]
  return [<End f={f} />, <><Again /><a className="btn plain" data-guide="to-club" onClick={tooSoon} href={f.place === 'club' ? '#/shop' : '#/shop/club'}>{f.place === 'club' ? `Try the ${goods()}` : 'Try the club'}</a><a className="btn plain" data-guide="to-attack" onClick={tooSoon} href="#/attack">Attack it</a></>]
}

function Facts({ f }: P) {
  const wrong = wrongFacts()
  return (
    <>
      <h2>My vault</h2>
      <div className="p-facts" data-guide="fish">
        {school.map((id) => {
          const word = typeof id !== 'number', bad = !word && wrong.includes(id)
          return (
            <label key={id} data-bad={bad || undefined}><span>{shortName[id]}</span>
              <input value={word ? f.words[id] : f.typed[id] ?? ''} type={id === BIRTHDAY ? 'date' : 'text'} inputMode={word || id === BIRTHDAY ? undefined : 'decimal'} autoComplete="off" spellCheck={false} placeholder={word ? '' : id === PIN ? '0000' : '0.0'} aria-invalid={bad || undefined} disabled={f.busy !== ''} onChange={(e) => (word ? typeWord(id, e.target.value) : typeFact(id, e.target.value))} />
              {!word && id < 5 && <i>cm</i>}</label>
          )
        })}
      </div>
      <p className="p-note">{f.sealed ? 'Sealed on this device.' : 'These stay on this device until you share one.'}</p>
    </>
  )
}

const depths = [['never', 'Never'], ['prove', 'Prove'], ['share', 'Share']] as const
function Rules({ f }: P) {
  const vault = useVault(), { shop, rules } = f
  const taps = examples(shop.id), [says, setSays] = useState(taps[0] ?? '')
  const { learns, not } = outcome(shop, rules)
  const no = learns.length ? hitch(shop, rules, choiceOf(shop, rules.choice)) : undefined
  const later = (['name', 'address'] as const).filter((w) => rules.words[w] !== 'share').map((w) => `your ${w}`)
  const kept = needsDelivery(f) ? outcome(shop, { ...rules, words: { name: 'share', address: 'share' } }).not : not
  const put = (id: FishId, to: 'never' | 'prove' | 'share') => (typeof id === 'number' ? setSwitch(id, to) : setWord(id, to === 'share' ? 'share' : 'never'))
  return (
    <>
      <h2>What may {shop.name} know?</h2>
      {isShirt(f) && !f.rulesSaved && <button type="button" className="p-one" data-guide="size-only" disabled={f.busy !== '' || !fits(vault, shop, choiceOf(shop, rules.choice))} onClick={() => void sizeOnly()}>{fits(vault, shop, choiceOf(shop, rules.choice)) ? <><b>Only that size {rules.choice} fits</b><span>No number</span></> : <><b>Size {rules.choice} does not fit you</b><span>Only you see this</span></>}</button>}
      <form className="p-say" data-guide="say-rules" onSubmit={(e) => { e.preventDefault(); if (says.trim()) void sayRules(says.trim()) }}>
        <textarea rows={2} value={says} aria-label="Your rule in your own words" maxLength={300} disabled={f.busy !== ''} onChange={(e) => setSays(e.target.value.replace(/\n/g, ' '))} />
        <button className="btn" disabled={f.busy !== '' || !says.trim()}>{f.busy === 'reading' ? 'Reading' : 'Set it'}</button>
        <small>{f.unheard || toClaude} {f.heard && <Recorded f={f} />}</small>
      </form>
      {shop.choices.length > 1 && <div className="p-sizes" role="radiogroup" aria-label="Size it may check" data-guide="sizes">{shop.choices.map((c) => <button key={c.key} type="button" role="radio" aria-checked={rules.choice === c.key} data-guide={`size-${c.key}`} disabled={f.busy !== ''} onClick={() => chooseSize(c.key)}>{c.key}{fits(vault, shop, c) && <span>fits you</span>}</button>)}</div>}
      <div className="p-depths" data-guide="depths">
        {[...movable(shop), PIN].map((id) => (
          <div key={id} role="radiogroup" aria-label={shortName[id]}><b>{shortName[id]}</b>
            {depths.filter(([d]) => d === 'never' || (id !== PIN && (d === 'share' || typeof id === 'number'))).map(([d, word]) => <button key={d} type="button" role="radio" data-level={d} data-guide={`rule-${fishName[id]}-${d}`} aria-checked={depthOf(f, id) === d} disabled={f.busy !== '' || id === PIN} onClick={() => put(id, d)}>{word}</button>)}
          </div>
        ))}
      </div>
      <div className="p-learns" data-guide="learns" aria-live="polite">
        <p><b>{shop.name} will learn</b> {no ? `nothing, ${no.brief}` : learns.length ? list(learns) : 'nothing yet'}</p>
        {needsDelivery(f) && !no && <p><b>Only if you approve</b> {list(later)}</p>}
        <p><b>It will not learn</b> {kept}</p>
        {f.place === 'club' && f.practice && <p>A simulated ID office vouches for the birthday.</p>}
      </div>
    </>
  )
}

const toClaude = 'Goes to Claude, without the numbers your phone recognizes.'
/** What her AI got of a line, when her phone held a part of it back. */
function Cut({ text, before }: { text: string; before?: string }) {
  const { caught, forAI } = look(text, before)
  return caught.length ? <small className="p-cut">Your AI hears: {forAI}</small> : null
}
/** The end comes by itself. A finger that is still on the button before it must not start a new order or leave the page. */
let endSince = 0
const tooSoon = (e: { preventDefault(): void }) => { if (Date.now() - endSince < 1200) e.preventDefault() }
function Again() {
  const [ready, setReady] = useState(false)
  useEffect(() => { endSince = Date.now(); const t = setTimeout(() => setReady(true), 1200); return () => clearTimeout(t) }, [])
  return <B at="again" off={!ready} go={again}>Buy again</B>
}
function Bubbles({ f, side }: P & { side: 'ana' | 'shop' }) {
  const lines = f.lines.filter((l) => side === 'ana' || l.who === 'to-shop' || l.who === 'shop')
  const name = (l: Line) => side === 'shop' ? (l.who === 'shop' ? 'Your AI' : "A buyer's AI") : l.who === 'shop' ? `${f.shop.name}'s AI` : l.who === 'assistant' ? 'Your AI' : ''
  return <>{lines.map((l, i) => side === 'ana' && l.who === 'to-shop'
    ? <details key={i} className="p-tool"><summary>Asks {f.shop.name}</summary><p>{l.text}</p></details>
    : <div key={i} className="p-line" data-mine={(side === 'ana' ? l.who === 'ana' : l.who === 'shop') || undefined} data-who={l.who}>{name(l) && <b>{l.who === 'assistant' || l.who === 'shop' || (side === 'shop' && l.who === 'to-shop') ? <ClaudeMark size={14} /> : null} {name(l)}</b>}<p>{l.text}</p>{l.who === 'ana' && <Cut text={l.text} before={lines.slice(0, i).findLast((b) => b.who === 'ana')?.text} />}</div>)}</>
}
/** Keeps the last line in view, inside the phones only. */
const useEndInView = (key: unknown, on = true) => { useEffect(() => { if (on) document.querySelectorAll<HTMLElement>('.p-body').forEach((b) => b.scrollTo({ top: b.scrollHeight, behavior: 'smooth' })) }, [key, on]) }

function Chat({ f, net }: P & { net: Net }) {
  const chat = useChat(net, f.shop), [text, setText] = useState('')
  const talking = f.busy === 'talking' || (chat.working && !chat.approval)
  const approval = f.busy === 'talking' || f.order ? undefined : chat.approval
  useEndInView(`${f.lines.length}/${talking}/${Boolean(approval)}`)
  const ready = approval && f.picked && !hitch(f.shop, rulesFor(getVault(), f.shop), approval.choice) ? `They have it in ${approval.choice.name}, ${money(approval.price)} with delivery. Have a look, and approve it if you're happy.` : ''
  useEffect(() => { if (ready) sayOnce(ready, 'ai') }, [ready])
  return (
    <>
      <h2>Your AI</h2>
      <div className="p-chat" data-guide="talk" aria-live="polite">
        <Bubbles f={f} side="ana" />
        {talking && <Wait>{f.lines.at(-1)?.who === 'to-shop' ? `${f.shop.name} answers` : 'Your AI thinks'}</Wait>}
        {f.lines.length > 0 && <p className="p-note"><Recorded f={f} /> {f.recorded && given(f).shared.length > 0 && 'It was recorded with nothing on Share.'} <button type="button" className="s-link" onClick={() => openSheet('talk')}>Read every word</button></p>}
      </div>
      {f.order ? <div className="p-row"><B kind="plain" at="again" go={again}>Buy again</B><B at="next" go={() => goTo('proof')}>See the proof</B></div>
        : approval ? <Wallet f={f} choice={approval.choice} price={approval.price} net={net} question={approval.question} title={approval.title} offer={approval.offer} />
        : !talking && !f.error && (f.lines.length
          ? <form className="p-say" onSubmit={(e) => { e.preventDefault(); const t = text; setText(''); void say(t) }}><input value={text} aria-label="Answer your AI" placeholder="Answer your AI" onChange={(e) => setText(e.target.value)} /><button className="btn" disabled={!text.trim()}>Send</button><small>{toClaude}</small></form>
          : <><p className="p-note">It knows your rules, and no number.</p><B at="buy" go={buy}>{starter(f.shop)}</B></>)}
    </>
  )
}

const network = (f: Flow) => (f.practice ? 'Arbitrum One, practice copy' : 'Arbitrum One')
const asked = (choice: Choice, rules: Flow['rules']) => open(rules, choice).asks.map((q) => rangeText(q.fact, q.low, q.high))
function Wallet({ f, choice, price, net, question, title, offer }: P & { choice: Choice; price: bigint; net: Net; question: string; title: string; offer: number }) {
  const rules = rulesFor(useVault(), f.shop), undelivered = needsDelivery({ ...f, rules }), no = hitch(f.shop, rules, choice)
  const learns = outcome(f.shop, rules).learns
  const will = undelivered ? [...learns.filter((l) => l !== 'your name' && l !== 'your address'), 'your name', 'your address'] : learns
  return (
    <section className="p-wallet" data-guide="approval" aria-label="Stillwater wallet">
      <header><b>Stillwater wallet</b><span>{hashOf(net.deployment.people.ana)}</span></header>
      {no ? <><p><b>{no.why}</b></p><p>Only you see this. {f.shop.name} learns nothing from it.</p><B at="decline" go={() => turnBack(no.to)}>{no.way}</B></> : <>
        <p className="p-sum" data-guide="price">{money(price)}</p><p className="p-note">{title}</p>
        <dl>
          <div><dt>Network</dt><dd>{network(f)}</dd></div>
          <div><dt>Contract</dt><dd>Deal <code>{hashOf(net.deployment.addresses.deal)}</code></dd></div>
          <div><dt>Call</dt><dd><code>payWithProof</code>, offer {offer}</dd></div>
          <div><dt>You prove</dt><dd>{asked(choice, rules).join(', ')}</dd></div>
          <div><dt>It learns</dt><dd>{list(will)}</dd></div>
          <div><dt>Network fee</dt><dd>{f.practice ? 'practice ETH, on the receipt' : 'in ETH, on the receipt'}</dd></div>
        </dl>
        <p className="p-note" data-guide="question">If it goes wrong, jurors are asked: <b>{question}</b></p>
        <div className="p-row"><B kind="plain" at="decline" go={decline}>Reject</B>{tooNarrow(choice) ? <p><b>{TOO_NARROW}</b></p> : <B kind="fact" at="approve" go={() => approve({ share: undelivered })}>{undelivered ? 'Confirm and share address' : 'Confirm'}</B>}</div>
      </>}
    </section>
  )
}

const world = { w: 500, h: 800 }
function Proof({ f }: P) {
  const [trying, setTrying] = useState(false), feed = useFeed()
  const held = f.phase === 'held', choice = f.order?.choice ?? f.asked?.choice ?? choiceOf(f.shop, givenIn(f).choice)
  const tx = lastTx(feed, 'payWithProof'), done = held && f.picked && f.order?.order.state === 1 ? `Done. It fits, and ${given(f).shared.length ? 'they got only what you chose to share' : 'they never saw a number'}. The contract holds your money for now.` : ''
  useEffect(() => { if (done) sayOnce(done, 'ai') }, [done])
  const tries: [Cheat, Guide, string][] = [['old proof', 'old-proof', 'Change a rule, send the old proof'], ...(f.practice ? [['other shop', 'cheat-shop', 'Use it at another shop'] as [Cheat, Guide, string]] : []), ...(f.shop.choices.length > 1 ? [['other size', 'cheat-size', 'Use it for another size'] as [Cheat, Guide, string]] : [])]
  const testing = trying || f.cheats.length > 0 || f.busy === 'testing'
  return (
    <>
      {!(held && testing) && <div className="p-scene" data-held={held || undefined} aria-hidden="true"><div style={{ width: world.w, height: world.h }}><Scene f={f} z={world} /></div></div>}
      {f.phase !== 'shut' && <ul className="p-checks" data-done={held || undefined}>{asked(choice, givenIn(f)).map((q, i) => <li key={q} style={{ animationDelay: `${1.1 + i * .4}s` }}><span>{q}</span>{(f.asked || held) && <b>yes</b>}</li>)}</ul>}
      {f.asked && f.phase !== 'shut' && <p className="p-note" data-guide="proof-time">Proved in about {Math.max(1, Math.round(f.asked.ms / 1000))} s, on this device. {PROOF_BYTES} bytes.</p>}
      {!held && <Wait>{f.phase === 'rising' ? 'Making the proof' : f.phase === 'shut' ? 'It did not go through' : 'The contract checks it'}</Wait>}
      {held && f.order && !testing && <>
        <section className="p-receipt"><header><b>Paid into the contract</b><span>{money(f.order.order.amount)}</span></header>
          <dl><div><dt>Order</dt><dd>{f.order.id}</dd></div>{tx && <><div><dt>Transaction</dt><dd><code>{hashOf(tx.hash)}</code></dd></div><div><dt>Block</dt><dd>{String(tx.block)}</dd></div><div><dt>Gas used</dt><dd>{Number(tx.gas).toLocaleString('en')}</dd></div></>}</dl></section>
        <div className="p-row"><B kind="plain" at="told" go={() => openSheet('told')}>What the AI was told</B><B kind="plain" at="cheats" go={() => setTrying(true)}>Try to cheat</B></div>
      </>}
      {held && testing && <div className="p-tries"><h2>Try to cheat</h2>{tries.map(([what, name, words]) => {
        const t = f.cheats.find((c) => c.cheat === what)
        return <button key={what} type="button" data-guide={name} data-stage={t?.stage} disabled={f.busy !== ''} onClick={() => cheat(what)}><b>{words}</b><span>{!t ? 'Try it' : t.stage === 'fresh' ? 'A fresh proof counts' : t.stage === 'trick' ? 'Now the trick' : `Refused, ${refusedBecause(t, f.shop)}`}</span>{t?.stage === 'refused' && <code data-guide="cheat-answer">{t.answer}</code>}</button>
      })}{!f.cheats.length && !f.busy && <B kind="quiet" go={() => setTrying(false)}>Back</B>}</div>}
    </>
  )
}

function Picture({ f }: P) {
  const key = f.order!.choice.key, m = measured(f), bad = f.packed === 'mismatch'
  if (!isShirt(f)) return <div className="p-open"><Ticket size={200} /></div>
  return <div className="p-open"><Shirt size={140} mark={f.packed === 'wrong size' ? otherSize(f)?.key : key} cut={bad ? .84 : 1} tape={f.packed === 'wrong size' ? undefined : `${m.tape}`} bad={bad} wrong={bad} />
    {f.packed !== 'wrong size' && <dl><div data-bad={bad || undefined}><dt>this {goods()}, on the tape</dt><dd>{m.tape} cm</dd></div><div><dt>a size {key} {goods()}, on the chart</dt><dd>{m.chart}</dd></div></dl>}</div>
}
function Arrival({ f }: P) {
  const state = f.order!.order.state
  if (f.busy === 'packing') return <><h2>On its way</h2><div className="p-open">{isShirt(f) ? <Parcel size={130} /> : <Ticket size={180} />}</div></>
  if (state === 1) return <><h2>Order {f.order!.id}</h2><p className="p-sum">{money(f.order!.order.amount)}</p><p>The contract holds the money.</p><Wait>{f.busy === 'waiting' ? 'Three days go by' : `Waiting for ${f.shop.name}`}</Wait></>
  return <><h2>{state === 4 ? ending(f) : isShirt(f) ? (f.packed === 'mismatch' ? 'It arrived. The tape disagrees.' : 'It arrived.') : f.packed === 'mismatch' ? 'The door stays shut.' : 'You have your ticket.'}</h2>{f.packed && <Picture f={f} />}{state === 4 && !f.paying && <p>{why(f)}</p>}{f.busy === 'waiting' && <Wait>Three days go by</Wait>}</>
}
function arrivalFoot(f: Flow) {
  const state = f.order!.order.state
  if (f.busy) return null
  if (state === 4) return <B at="next" go={() => goTo('end')}>See the end</B>
  if (state === 3) return <B at="next" go={() => goTo('court')}>Go to the court</B>
  if (state !== 2) return null
  return f.packed === 'mismatch'
    ? <><B kind="plain" at="arrived" go={arrived}>{isShirt(f) ? 'Keep it' : 'I got in'}</B><B at="to-court" go={toCourt}>Take it to the court</B></>
    : <><B kind="plain" at="to-court" go={toCourt}>Something is wrong</B><B at="arrived" go={arrived}>{isShirt(f) ? 'All good' : 'I got in'}</B></>
}

function Case({ f }: P) {
  const o = f.order!, state = o.order.state, fee = Number((Number(o.fee) / 1e18).toPrecision(2))
  const tx = lastTx(useFeed(), 'openCase')
  useEffect(() => { if (state === 2 && !f.statement) typeStatement(complaint(f)) }, [state])
  useEndInView(`${state}/${o.ruling}`, state === 3)
  if (state === 2) return (
    <>
      <h2>Open a case</h2>
      <label className="p-case" data-guide="statement"><span>What is wrong?</span><textarea rows={3} value={f.statement} disabled={f.busy !== ''} maxLength={240} onChange={(e) => typeStatement(e.target.value.replace(/[\n"{}\\]/g, ' '))} /></label>
      <B kind="quiet" at="case-text" go={() => openSheet('case')}>What the jurors read</B>
      <section className="p-wallet" aria-label="Stillwater wallet">
        <header><b>Stillwater wallet</b><span>{hashOf(f.net!.deployment.people.ana)}</span></header>
        <p className="p-sum">{fee} ETH</p>
        <dl><div><dt>Network</dt><dd>{network(f)}</dd></div><div><dt>Contract</dt><dd>Deal <code>{hashOf(f.net!.deployment.addresses.deal)}</code></dd></div><div><dt>Call</dt><dd><code>openCase</code></dd></div><div><dt>Pays for</dt><dd>{counted(o.jurors).toLowerCase()} {o.jurors === 1 ? 'juror' : 'jurors'}, not paid back</dd></div></dl>
        {f.busy ? <Wait>Opening the case</Wait> : <div className="p-row"><B kind="plain" go={() => goTo('parcel')}>Reject</B><B kind="fact" at="open-case" go={() => openCase()}>Confirm</B></div>}
      </section>
    </>
  )
  const voted = o.ruling !== undefined
  return (
    <>
      <h2>{state === 4 ? ending(f) : voted && f.busy !== 'voting' ? rulingWords(f) : `Case ${o.order.disputeId}`}</h2>
      {isShirt(f) && <Picture f={f} />}
      <div className="p-jury" data-guide="jurors">
        <p className="p-note">{f.practice ? 'Simulated jurors, in the real contracts of Kleros' : `Case ${o.order.disputeId} at Kleros`}</p>
        <p><b>{o.terms.jurorQuestion}</b></p>
        <ol className="p-votes">{Array.from({ length: o.jurors }, (_, i) => <li key={`${i}/${voted}`} data-vote={o.ruling} style={{ animationDelay: `${i * .45}s` }}>{voted ? ['refused', 'yes', 'no'][o.ruling!] : 'juror'}</li>)}</ol>
        {!voted && f.practice && (f.busy === 'voting' ? <Wait>The jurors vote</Wait> : <><p className="p-note">You play the simulated jurors now.</p><div className="p-row"><B at="juror-yes" off={f.busy !== ''} go={() => juror('yes')}>Yes</B><B at="juror-no" off={f.busy !== ''} go={() => juror('no')}>No</B><B kind="plain" at="juror-refuse" off={f.busy !== ''} go={() => juror('refuse')}>Refuse</B></div></>)}
        {f.busy === 'waiting' && <Wait>37 hours go by</Wait>}
        <B kind="quiet" at="case-text" go={() => openSheet('case')}>What the jurors read</B>
        {tx && <p className="p-note">Opened in block {String(tx.block)}, <code>{hashOf(tx.hash)}</code></p>}
      </div>
    </>
  )
}
function caseFoot(f: Flow) {
  if (f.busy || f.order!.order.state === 2) return null
  if (f.order!.order.state === 4) return <B at="next" go={() => goTo('end')}>See the end</B>
  const must = mustAccept(f)
  if (!must.length) return null
  return <>{f.practice && <B kind="quiet" at="final" go={waitForFinalRuling}>{must.includes('buyer') ? 'Nobody accepts, 37 hours pass' : '37 hours pass'}</B>}{must.includes('buyer') && <B kind="fact" at="accept" go={() => accept('buyer')}>I accept</B>}</>
}
function End({ f }: P) {
  const o = f.order!, heard = o.order.disputeId > 0n, tx = lastTx(useFeed(), 'acceptRuling', 'settleByRuling', 'confirmArrival', 'refund', 'settleByTime', 'pack')
  const knows: [string, string][] = [['Your AI', isShirt(f) ? `${o.choice.name}, no number` : '20 or over, no date'], [f.shop.name, shopKnows(f)], ['The court', heard ? (isShirt(f) ? `${goods()}, chart, tape and the ranges` : 'the promise and the door') : 'was not needed'], ['The chain', 'a payment, a proof and what was asked']]
  return (
    <div data-guide="end">
      <h2>{ending(f)}</h2><p>{why(f)}</p>
      {tx && <p className="p-note">Block {String(tx.block)}, <code>{hashOf(tx.hash)}</code></p>}
      <dl className="p-knows">{knows.map(([who, what]) => <div key={who}><dt>{who}</dt><dd>{what}</dd></div>)}</dl>
    </div>
  )
}

// ---------------------------------------------------------------- the seller

/** What the owner is told, as it comes in. The order waits here until she opens it. */
export const news = (f: Flow): 'asking' | 'order' | 'settled' | undefined => (f.order?.order.state === 4 && !f.busy ? 'settled' : f.step === 'buy' && f.lines.length > 0 && !f.lines.some((l) => l.who === 'shop') && !f.order ? 'asking' : f.step === 'proof' && f.phase === 'held' && f.order?.order.state === 1 ? 'order' : undefined)
const red = `${vendor.colour ?? ''} ${vendor.item}`.trim()
function Notice({ f }: P) {
  const what = news(f), shirt = isShirt(f)
  if (!what) return null
  if (what === 'settled') { const e = f.order!.ending; return <aside className="p-notice" data-guide="notice" key="settled" role="status"><b>{!e ? 'Settled' : e.toBuyer && e.toShop ? 'Split in half' : e.toShop ? 'Paid out' : 'Money went back'}</b><p>{(f.order!.order.disputeId > 0n ? (f.order!.ruling === 0 ? 'The jurors refused: ' : 'The ruling: ') : '') + sold(f)}.</p></aside> }
  if (what === 'asking') return <aside className="p-notice" data-guide="notice" key="asking" role="status"><b>A buyer's AI is asking</b><p>About the {shirt ? red : goods()}. Your AI is answering.</p></aside>
  const o = f.order!, open = () => { if (f.picked) void speak(`A new order! ${red}, ${o.choice.name}. The money is in the contract, and the fit is proven.${given(f).shared.length ? '' : ' I never had to ask for her measurements.'}`, 'shop'); return toParcel() }
  return (
    <aside className="p-notice" data-guide="notice" data-order key="order" role="status">
      <header>{shirt ? <Shirt size={66} mark={o.choice.key} /> : <Ticket size={90} />}<div><b>New order</b><p>{o.choice.offer.title}</p></div></header>
      <dl><div><dt>{money(o.order.amount)}</dt><dd>held by the contract</dd></div><div><dt>{fitWords(f)}</dt><dd>proven</dd></div><div><dt>{given(f).shared.length ? 'What she kept back' : shirt ? 'Her measurements' : 'The birthday'}</dt><dd>not shown</dd></div></dl>
      <B at="open-order" off={f.busy !== ''} go={open}>{shirt ? 'Pack it' : 'Answer it'}</B>
    </aside>
  )
}
function seller(f: Flow): [ReactNode, ReactNode?] {
  if (f.step === 'ask' || f.step === 'facts' || f.step === 'rules' || (f.step === 'buy' && !f.lines.length)) return [<Store f={f} />]
  if (!f.order || (f.step === 'proof' && f.phase !== 'held')) return [<><h2>A question came in</h2><Bubbles f={f} side="shop" />{f.recorded && <p className="p-note"><Recorded f={f} /> {given(f).shared.length > 0 && 'It was recorded with nothing on Share.'}</p>}<Wait>{f.step === 'proof' ? 'Waiting for the proof' : f.lines.at(-1)?.who === 'to-shop' ? 'Your AI answers' : 'Waiting for the buyer'}</Wait></>]
  const state = f.order.order.state
  const foot = f.busy ? undefined
    : f.step === 'court' && mustAccept(f).includes('shop') ? <B at="accept" go={() => accept('shop')}>{f.order.ruling === 0 ? 'Accept half each' : 'Accept the ruling'}</B>
    : f.step === 'parcel' && (state === 1 || state === 2) ? <><B kind="quiet" at="refund" go={refund}>Give the money back</B><B kind="quiet" at="silence" go={waitThreeDays}>{state === 2 ? '3 days without a complaint' : 'Say nothing for 3 days'}</B></> : undefined
  return [<Sale f={f} />, foot]
}
function Store({ f }: P) {
  return (
    <>
      <h2>My offers</h2>
      <ul className="p-offers">{f.shop.choices.map((c) => <li key={c.key}>{isShirt(f) ? <Shirt size={54} mark={c.key} /> : <Ticket size={74} />}<b>{c.offer.title}</b><span>{money(c.offer.price)}</span></li>)}</ul>
      <p className="p-note">Waiting for a buyer.</p>
    </>
  )
}
/** The same ending in the seller's words. */
const sold = (f: Flow) => { const e = f.order?.ending; return !e ? 'settled' : e.toBuyer && e.toShop ? `half each, ${money(e.toShop)}` : e.toBuyer ? `${money(e.toBuyer)} went back to the buyer` : `you were paid ${money(e.toShop)}` }
function Sale({ f }: P) {
  const o = f.order!, state = o.order.state, shirt = isShirt(f), { shared } = given(f), m = measured(f), other = otherSize(f)
  const parcel = inbox().find((p) => p.orderId === String(o.id) && p.shop === f.shop.id)
  const options: [Packing, Guide, ReactNode, string][] = shirt
    ? [['right', 'pack-right', <Shirt size={74} mark={o.choice.key} tape={`${m.fine}`} />, `The right ${goods()}`], ...(other ? [['wrong size', 'pack-wrong', <Shirt size={80} mark={other.key} />, `Size ${other.key} by mistake`] as [Packing, Guide, ReactNode, string]] : []), ['mismatch', 'pack-mismatch', <Shirt size={74} mark={o.choice.key} cut={.84} tape={`${m.short}`} bad />, `Says ${o.choice.key}, cut too small`]]
    : [['right', 'pack-right', <Ticket size={100} />, 'Issue the ticket'], ['mismatch', 'pack-mismatch', <Ticket size={100} />, 'Issue it, then shut the door']]
  const packing = f.step === 'parcel' && state === 1 && f.busy !== 'waiting' && <div className="p-pack" data-guide="pack">{options.map(([what, name, picture, words]) => <button key={what} type="button" data-guide={name} disabled={f.busy !== ''} onClick={() => pack(what)}><span>{picture}</span><b>{words}</b></button>)}</div>
  return (
    <>
      <h2>{f.step === 'parcel' && state === 1 && !f.busy ? (shirt ? `Pack order ${o.id}` : `Answer order ${o.id}`) : `Order ${o.id}`}</h2>
      {packing}
      <section className="p-receipt"><header><b>Proof checked: {fitWords(f)}</b></header>
        <dl>
          <div><dt>Not received</dt><dd>{shared.length ? 'what she did not share' : shirt ? 'any measurement' : 'the birthday'}</dd></div>
          {parcel?.lines.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          <div><dt>{state === 4 ? 'Settled' : 'In the contract'}</dt><dd>{state === 4 ? sold(f) : money(o.order.amount)}</dd></div>
        </dl>
        <B kind="quiet" at="received" go={() => openSheet('received')}>What I received</B></section>
      {state === 2 && <p>{shirt ? 'Delivered.' : 'Ticket issued.'} The buyer has three days to complain.</p>}
      {state === 3 && <><p><b>Case {String(o.order.disputeId)}</b> {f.statement}</p>{o.ruling !== undefined && f.busy !== 'voting' && <p><b>{rulingWords(f)}</b></p>}</>}
    </>
  )
}
