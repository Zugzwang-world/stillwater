// The words and the controls of each step. They sit on the scene, and call the actions in flow.ts.
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import { useChat, type Line } from '../chat.ts'
import { BIRTHDAY, PIN } from '../facts.ts'
import type { Net } from '../net.ts'
import { list, outcome, rangeText, TOO_NARROW, tooNarrow } from '../orders.ts'
import { examples } from '../recorded/replay.ts'
import { shops, type Choice } from '../shops.ts'
import { choiceOf, fits, open, rulesFor, useVault } from '../vaultStore.ts'
import { Parcel, Shirt, Ticket } from './art.tsx'
import type { Guide } from './drive.ts'
import {
  accept, again, approve, arrived, buy, cheat, chooseSize, decline, fillAna, goTo, hitch, juror, money, mustAccept, openCase, openSheet, otherSize, pack, refund, refusedBecause, saveRules, say, sayRules,
  seal, setSwitch, setWord, starter, startFresh, toCourt, toParcel, turnBack, typeFact, typeStatement, typeWord, waitForFinalRuling, waitThreeDays, wrongFacts, type Cheat, type Flow, type Packing,
} from './flow.ts'
import { column, depthOf, depths, factCell, fishName, floor, isPhone, lineY, movable, reach, school, shortName, side, spot, tall, type FishId, type Size } from './layout.ts'
import { askedWords, complaint, counted, ending, goods, isShirt, measured, needsDelivery, shopKnows, title, why } from './words.ts'

export function B({ go, at, kind = '', off, children }: { go: () => unknown; at?: Guide; kind?: string; off?: boolean; children: ReactNode }) {
  return <button type="button" className={kind === 'quiet' ? 's-quiet' : `btn ${kind}`} data-guide={at} disabled={off} onClick={() => void go()}>{children}</button>
}
const at = (x: number, y: number) => ({ transform: `translate(${x}px, ${y}px)` })
interface P { f: Flow; z: Size }

export function Title({ f, z }: P) {
  const text = f.step === 'rules' && isPhone(z) ? `Rules for ${f.shop.name}.` : title(f)
  // A button that was pressed is gone with its step. The title takes the focus then, so that a keyboard goes on from here.
  const ref = useRef<HTMLHeadingElement>(null), was = useRef(f.step)
  useEffect(() => {
    if (was.current === f.step) return
    was.current = f.step
    if (document.hasFocus() && document.activeElement === document.body) ref.current?.focus({ preventScroll: true })
  }, [f.step])
  return <h1 key={text} ref={ref} tabIndex={-1} className="d2 s-title">{text}</h1>
}
export const Recorded = ({ f }: { f: Flow }) => (f.recorded ? <span className="s-mark">Recorded</span> : null)

// ---------------------------------------------------------------- 1 facts

function Facts({ f, z }: P) {
  const wrong = wrongFacts()
  const phone = isPhone(z)
  return (
    <div className="s-tags" data-guide="fish">
      {school.map((id, i) => {
        const cell = factCell(z, i)
        const word = typeof id !== 'number'
        const bad = !word && wrong.includes(id)
        return (
          <label key={id} className="s-tag" data-bad={bad || undefined} data-empty={!(word ? f.words[id] : f.typed[id]) || undefined} style={{ ...at(cell.x, cell.y + cell.size * .27 + (phone ? 2 : 8)), '--cell': `${cell.cell - (phone ? 10 : 22)}px` } as object}>
            <span>{phone && id === BIRTHDAY ? 'Born' : shortName[id]}</span>
            <input value={word ? f.words[id] : f.typed[id] ?? ''} type={id === BIRTHDAY ? 'date' : 'text'} inputMode={word || id === BIRTHDAY ? undefined : 'decimal'} autoComplete="off" spellCheck={false}
              placeholder={word ? '' : id === PIN ? '0000' : '0.0'} aria-invalid={bad || undefined} disabled={f.busy !== ''}
              onChange={(e) => (word ? typeWord(id, e.target.value) : typeFact(id, e.target.value))} />
            {!word && id < 5 && <i>cm</i>}
          </label>
        )
      })}
    </div>
  )
}
function FactsDock({ f }: { f: Flow }) {
  const empty = !Object.values(f.typed).some(Boolean)
  if (f.sealed && f.busy !== 'sealing') return <><B kind="quiet" go={startFresh}>Forget everything</B><B kind="light" at="seal" go={() => goTo('rules')}>Set the rules</B></>
  return (
    <>
      <B kind={empty ? 'fact' : 'plain'} at="use-ana" off={f.busy !== ''} go={fillAna}>Use Ana</B>
      <B kind="light" at="seal" off={f.busy !== '' || empty || wrongFacts().length > 0} go={seal}>{f.busy === 'sealing' ? 'Sealing' : 'Seal on this device'}</B>
    </>
  )
}

// ---------------------------------------------------------------- 2 rules

const levels = [['share', 'Share', 'the exact value'], ['prove', 'Prove', 'only that it fits'], ['never', 'Never', 'no answer']] as const
function Rules({ f, z }: P) {
  const vault = useVault()
  const { shop, rules } = f
  const taps = examples(shop.id)
  const [says, setSays] = useState(taps[0] ?? '')
  const d = depths(z), phone = isPhone(z)
  const { learns, not } = outcome(shop, rules)
  const send = (words: string) => { setSays(words); if (words.trim()) void sayRules(words.trim()) }
  const ids: FishId[] = [...movable(shop), PIN]
  const set = (id: FishId, to: 'never' | 'prove' | 'share') => (typeof id === 'number' ? setSwitch(id, to) : setWord(id, to === 'share' ? 'share' : 'never'))
  const kept = needsDelivery(f) ? outcome(shop, { ...rules, words: { name: 'share', address: 'share' } }).not : not
  const others = phone && shop.asks.some((n) => rules.switches[n] === 'share') && shop.asks.length > 1 // there is less room
  const later = (['name', 'address'] as const).filter((w) => rules.words[w] !== 'share').map((w) => `your ${w}`)
  const gap = phone ? tall(z, 68, 74) : 96
  const no = learns.length ? hitch(shop, rules, choiceOf(shop, rules.choice)) : undefined // only she sees it
  const line = lineY(z, 'rules')
  return (
    <>
      <form className="s-say" data-guide="say-rules" onSubmit={(e: FormEvent) => { e.preventDefault(); send(says) }}>
        <textarea rows={phone && z.h >= 700 ? 2 : 1} value={says} aria-label="Your rule in your own words" maxLength={300} onChange={(e) => setSays(e.target.value.replace(/\n/g, ' '))} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (!f.busy) send(says) } }} disabled={f.busy !== ''} />
        <button className="btn" disabled={f.busy !== '' || !says.trim()}>{f.busy === 'reading' ? 'Reading' : 'Set it'}</button>
        {f.heard && <Recorded f={f} />}
        <small className="s-goes" role="status">{f.unheard ? (phone ? 'The live AI is not answering.' : f.unheard) : (phone ? 'What you type here goes to Claude.' : 'Facts belong beneath the water. What you type here goes to Claude.')}</small>
        {!phone && taps.filter((t) => t !== says).slice(0, 1).map((t) => <button key={t} type="button" className="s-quiet" disabled={f.busy !== ''} onClick={() => send(t)}>{t}</button>)}
      </form>

      {shop.choices.length > 1 && (
        <div className="s-sizes" role="radiogroup" aria-label="Size it may check" data-guide="sizes" style={phone ? { top: tall(z, 186, 206) } : { left: z.w * .67, width: z.w * .3, top: line + 34 }}>
          {shop.choices.map((c, i) => (
            <button key={c.key} type="button" role="radio" data-guide={`size-${c.key}`} aria-checked={rules.choice === c.key} aria-label={`${c.name}${fits(vault, shop, c) ? ', fits you' : ''}`} tabIndex={rules.choice === c.key ? 0 : -1} disabled={f.busy !== ''}
              onClick={() => chooseSize(c.key)} onKeyDown={(e) => arrows(e, shop.choices.length, i, (n) => chooseSize(shop.choices[n].key))}>
              <Shirt size={(phone ? 38 : 60) + i * 5} mark={c.key} /><span>{fits(vault, shop, c) ? 'fits you' : ' '}</span>
            </button>
          ))}
        </div>
      )}

      <div data-guide="depths">
        {levels.map(([key, name, what]) => <p key={key} className="s-level" data-level={key} style={at(phone ? 12 : side(z), d[key] - (phone ? tall(z, 35, 42) : 13))}><b>{name}</b> <span>{what}</span></p>)}
        {ids.map((id) => {
          const { x, w } = column(z, shop, id)
          const now = depthOf(f, id)
          const can = id === PIN ? (['never'] as const) : typeof id === 'number' ? (['share', 'prove', 'never'] as const) : (['share', 'never'] as const)
          return (
            <div key={id} role="radiogroup" aria-label={shortName[id]} className="s-column">
              {can.map((level, i) => (
                <button key={level} type="button" role="radio" data-guide={`rule-${fishName[id]}-${level}`} aria-checked={now === level} aria-label={level[0].toUpperCase() + level.slice(1)} tabIndex={now === level ? 0 : -1} data-level={level} disabled={f.busy !== ''}
                  style={{ ...at(x - w / 2, d[level] - gap / 2), width: w, height: gap }} onClick={() => set(id, level)} onKeyDown={(e) => arrows(e, can.length, i, (n) => set(id, can[n]))}><i /></button>
              ))}
              <span className="s-under" data-level={now} aria-hidden="true" style={at(x, d[now] + (phone ? 18 : 34))}>{shortName[id]}</span>
              {now === 'prove' && <span className="s-touch" aria-hidden="true" style={at(x, line)}><i /></span>}
            </div>
          )
        })}
      </div>

      <div className="s-learns" data-guide="learns" aria-live="polite" style={phone ? { top: floor(z) - tall(z, 60, 74) } : { left: z.w * .67, width: z.w * .3, top: line + 164 }}>
        <p><b>{shop.name} will learn</b> {no ? `nothing, ${no.brief}` : learns.length ? list(learns) : 'nothing yet'}</p>
        {needsDelivery(f) && !no && <p><b>Only if you approve</b> {list(later)}</p>}
        <p><b>It will not learn</b> {others ? 'your other numbers and your PIN' : kept}</p>
        {f.place === 'club' && f.practice && <p className="s-small">A simulated ID office vouches for the birthday.</p>}
      </div>
    </>
  )
}
/** Arrow keys inside a radio group, as a keyboard user expects. */
function arrows(e: KeyboardEvent<HTMLButtonElement>, n: number, i: number, go: (n: number) => void) {
  const by = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0
  if (!by) return
  e.preventDefault()
  const to = Math.min(n - 1, Math.max(0, i + by))
  const all = e.currentTarget.parentElement!.querySelectorAll<HTMLElement>('[role=radio]')
  go(to)
  requestAnimationFrame(() => all[to]?.focus())
}
const RulesDock = ({ f }: { f: Flow }) => {
  const nothing = !outcome(f.shop, f.rules).learns.length
  return <B kind="light" at="save-rules" off={f.busy !== '' || nothing} go={f.rulesSaved ? () => goTo('buy') : saveRules}>{f.busy === 'saving' ? 'Saving' : f.rulesSaved ? 'Go shopping' : 'Save these rules'}</B>
}

// ---------------------------------------------------------------- 3 buy

/** "chest 94 to 102, waist 78 to 86 cm": what the proof will answer with yes. */
const asksWords = (choice: Choice, rules: Flow['rules']) => {
  const asks = open(rules, choice).asks.map((q) => rangeText(q.fact, q.low, q.high))
  return asks.map((words, i) => (i < asks.length - 1 ? words.replace(/ cm$/, '') : words)).join(', ')
}
/** The first sentence, short enough to read at a glance. */
export const short = (text: string) => {
  const first = text.split(/(?<=[.?!])\s+(?=[A-Z])/)[0]
  if (first.length <= 96) return first
  const clause = first.slice(0, 96).lastIndexOf(', ') // where a person would stop
  return `${clause > 40 ? first.slice(0, clause) : first.slice(0, 92).replace(/[\s,]+\S*$/, '')} …`
}
const isAgents = (l?: Line) => l?.who === 'assistant' || l?.who === 'to-shop'
function Buy({ f, z, net }: P & { net: Net }) {
  const chat = useChat(net, f.shop)
  const lines = f.lines
  const last = lines.at(-1)
  const line = lineY(z, 'buy'), phone = isPhone(z)
  const a = spot(z, 'buy', 'agent'), s = spot(z, 'buy', 'shop')
  const her = a.x + (f.busy === 'talking' ? reach(z) : 0) // her agent, in the water
  const talking = f.busy === 'talking' || (chat.working && !chat.approval)
  const hers = [...lines].reverse().find(isAgents)
  const theirs = [...lines].reverse().find((l) => l.who === 'shop')
  const shopNext = talking && last?.who === 'to-shop'
  const approval = f.busy === 'talking' ? undefined : chat.approval // the talk is read before the price
  const rules = rulesFor(useVault(), f.shop) // the saved ones, which her vault goes by
  const undelivered = needsDelivery({ ...f, rules })
  const learns = outcome(f.shop, rules).learns
  const no = approval && hitch(f.shop, rules, approval.choice)
  const will = undelivered ? [...learns.filter((l) => l !== 'your name' && l !== 'your address'), 'your name', 'your address'] : learns
  return (
    <>
      <div className="s-talk" data-guide="talk" aria-live="polite">
        {!approval && (hers || talking) && <Bubble who="agent" x={her + 44 * a.s} y={line + 196 * a.s} w={phone ? z.w - 14 - her - 44 * a.s : 340} text={hers?.text} wait={talking && !shopNext && !(last && isAgents(last))} />}
        {!(phone && approval) && (theirs || shopNext) && <Bubble who="shop" right x={phone ? z.w - 16 : Math.min(z.w - side(z), s.x + 190)} y={line - (phone ? 338 : 330) * s.s} w={phone ? z.w * .86 : 360} text={theirs?.text} wait={shopNext} />}
        {talking && lines.length > 0 && <span key={lines.length} className="s-note" data-back={!shopNext || undefined} style={{ '--from': `${a.x + reach(z) + 20}px`, '--to': `${s.x - 190 * s.s}px`, '--y': `${line - 20}px` } as object} aria-hidden="true" />}
        {lines.length > 0 && !approval && <p className="s-all" style={{ top: phone ? line + 204 * a.s : line + 30 }}><button type="button" className="s-quiet" onClick={() => openSheet('talk')}>Read every word</button> <Recorded f={f} /></p>}
      </div>
      {approval && (
        <section className="s-approve" data-guide="approval" aria-label="Your approval">
          <div className="s-what">{isShirt(f) ? <Shirt size={92} mark={approval.choice.key} /> : <Ticket size={104} />}<div><h2 className="d3">{approval.title}</h2><p className="s-price" data-guide="price">{money(approval.price)}</p></div></div>
          {no ? <>
            <p className="s-hitch"><b>{no.why}</b></p>
            <p>Only you see this. {f.shop.name} learns nothing from it.</p>
            <div className="s-row"><B kind="fact" at="decline" go={() => turnBack(no.to)}>{no.way}</B></div>
          </> : <>
          <p>{f.shop.name} will learn <b>{list(will)}</b>.</p>
          <p className="s-if s-asks">It asks {isShirt(f) ? 'about your body' : 'one thing'}: {asksWords(approval.choice, rules)}.</p>
          <p className="s-if" data-guide="question">If it goes wrong, jurors are asked: <b>{approval.question}</b></p>
          <div className="s-row">
            {tooNarrow(approval.choice) ? <p className="s-narrow"><b>{TOO_NARROW}</b></p> : <B kind="fact" at="approve" go={() => approve({ share: undelivered })}>{undelivered ? 'Share my address and pay' : 'Approve and pay'}</B>}
            <B kind="plain" at="decline" go={decline}>No</B>
          </div>
          </>}
          <p className="s-small">Read from the contract. {f.practice ? 'Practice money.' : 'Real money.'} <button type="button" className="s-link" onClick={() => openSheet('talk')}>Read every word</button> <Recorded f={f} /></p>
        </section>
      )}
    </>
  )
}
function Bubble({ who, x, y, w, text, wait, right }: { who: string; x: number; y: number; w: number; text?: string; wait?: boolean; right?: boolean }) {
  return (
    <div className="s-bubble" data-who={who} data-right={right || undefined} style={{ ...at(x, y), width: w }}>
      <div key={wait ? 'wait' : text}>{wait || !text ? <span className="s-dots" role="img" aria-label="Thinking"><i /><i /><i /></span> : <p>{short(text)}</p>}</div>
    </div>
  )
}
function BuyDock({ f, net }: { f: Flow; net: Net }) {
  const chat = useChat(net, f.shop)
  const [text, setText] = useState('')
  if (f.order) return <><B kind="quiet" at="again" go={again}>Buy again</B><B kind="light" at="next" go={() => goTo('proof')}>See the proof</B></>
  if (chat.approval && f.busy !== 'talking') return null
  if (chat.working || f.busy === 'talking') return <p className="s-wait">{f.lines.at(-1)?.who === 'to-shop' ? 'The shop answers' : 'Your AI thinks'}</p>
  if (f.error) return null
  if (f.lines.length) return ( // it asked something back
    <form className="s-say s-reply" onSubmit={(e) => { e.preventDefault(); const t = text; setText(''); void say(t) }}>
      <input value={text} aria-label="Answer your AI" placeholder="Answer your AI" onChange={(e) => setText(e.target.value)} /><button className="btn light" disabled={!text.trim()}>Send</button>
      <small className="s-goes">Facts belong beneath the water. What you type here goes to Claude.</small>
    </form>
  )
  return <B kind="light" at="buy" go={buy}>{starter(f.shop)}</B>
}

// ---------------------------------------------------------------- 4 proof

function Proof({ f, z }: P) {
  const [trying, setTrying] = useState(false)
  const line = lineY(z, 'proof'), phone = isPhone(z)
  const held = f.phase === 'held'
  const top = phone ? { top: line + tall(z, 72, 122) } : { top: line + tall(z, 134, 168) }
  return (
    <>
      {f.asked && held && !(phone && (trying || f.cheats.length > 0)) && <p className="s-time" data-guide="proof-time" style={{ top: line + (phone ? tall(z, 42, 84) : tall(z, 88, 112)) }}>Proved in {(f.asked.ms / 1000).toFixed(1)} s, on this device</p>}
      {held && (trying || f.cheats.length > 0 || f.busy === 'testing' ? <Cheats f={f} top={phone ? { bottom: 150 } : top} back={() => setTrying(false)} /> : (
        <div className="s-doors" style={top}>
          <B kind="plain" at="received" go={() => openSheet('received')}>What the {isShirt(f) ? 'shop' : 'club'} received</B>
          <B kind="plain" at="told" go={() => openSheet('told')}>What the AI was told</B>
          <B kind="plain" at="cheats" go={() => setTrying(true)}>Try to cheat</B>
        </div>
      ))}
    </>
  )
}
/** The three tricks, each with what the contract really answered. */
function Cheats({ f, top, back }: { f: Flow; top: { top?: number; bottom?: number }; back: () => void }) {
  const all: [Cheat, Guide, string][] = [['old proof', 'old-proof', 'Change a rule, send the old proof'], ...(f.practice ? [['other shop', 'cheat-shop', 'Use it at another shop'] as [Cheat, Guide, string]] : []),
    ...(f.shop.choices.length > 1 ? [['other size', 'cheat-size', 'Use it for another size'] as [Cheat, Guide, string]] : [])]
  return (
    <div className="s-cheats" style={top} aria-live="polite">
      {all.map(([what, name, words]) => {
        const tried = f.cheats.find((c) => c.cheat === what)
        return (
          <button key={what} type="button" data-guide={name} data-stage={tried?.stage} disabled={f.busy !== ''} onClick={() => cheat(what)}>
            <b>{words}</b>
            <span>{!tried ? 'Try it' : tried.stage === 'fresh' ? 'A fresh proof counts' : tried.stage === 'trick' ? 'Now the trick' : <><i>Refused</i>, {refusedBecause(tried, f.shop)}</>}</span>
            {tried?.stage === 'refused' && <code data-guide="cheat-answer">{tried.answer}</code>}
          </button>
        )
      })}
      {!f.cheats.length && !f.busy && <B kind="quiet" go={back}>Back</B>}
    </div>
  )
}
const ProofDock = ({ f }: { f: Flow }) => f.phase !== 'held' ? <p className="s-wait" data-proof={f.phase === 'rising' || undefined}>{f.phase === 'rising' ? 'Making the proof' : f.phase === 'shut' ? 'It did not go through' : 'The contract checks it'}</p>
  : <>
    {f.cheats.length > 0 && <><B kind="quiet" at="received" go={() => openSheet('received')}>What the {isShirt(f) ? 'shop' : 'club'} received</B><B kind="quiet" at="told" go={() => openSheet('told')}>What the AI was told</B></>}
    <B kind="light" at="next" off={f.busy !== ''} go={toParcel}>{isShirt(f) ? 'On to the parcel' : 'On to the ticket'}</B>
  </>

// ---------------------------------------------------------------- 5 parcel

function ParcelStep({ f, z }: P) {
  const line = lineY(z, 'parcel'), phone = isPhone(z)
  const o = f.order!
  const key = o.choice.key, wrong = otherSize(f)
  const m = measured(f)
  const state = o.order.state
  const big = phone ? 84 : 150
  const moving = f.busy === 'packing'
  if (state === 1 && !moving && f.busy !== 'waiting') {
    const options: [Packing, Guide, ReactNode, string][] = isShirt(f)
      ? [['right', 'pack-right', <Shirt size={big} mark={key} tape={`${m.fine}`} />, `The right ${goods()}`],
        ...(wrong ? [['wrong size', 'pack-wrong', <Shirt size={big * 1.1} mark={wrong.key} />, `Size ${wrong.key} by mistake`] as [Packing, Guide, ReactNode, string]] : []),
        ['mismatch', 'pack-mismatch', <Shirt size={big} mark={key} cut={.84} tape={`${m.short}`} bad />, `Says ${key}, cut too small`]]
      : [['right', 'pack-right', <Ticket size={big * 1.1} />, 'Issue the ticket'], ['mismatch', 'pack-mismatch', <Ticket size={big * 1.1} />, 'Issue it, then shut the door']]
    return (
      <>
        <div className="s-pack" data-guide="pack" style={{ top: line - (phone ? 96 : 168) }}>
          {options.map(([what, name, picture, words]) => (
            <button key={what} type="button" data-guide={name} disabled={f.busy !== ''} onClick={() => pack(what)}><span>{picture}</span><b>{words}</b></button>
          ))}
        </div>
        <p className="s-else" style={{ top: line + (phone ? 104 : tall(z, 112, 140)) }}>
          <B kind="quiet" at="refund" off={f.busy !== ''} go={refund}>Give the money back</B>
          <B kind="quiet" at="silence" off={f.busy !== ''} go={waitThreeDays}>Say nothing for 3 days</B>
        </p>
      </>
    )
  }
  const picture = isShirt(f) ? <Shirt size={phone ? 150 : 230} mark={f.packed === 'wrong size' ? wrong?.key : key} cut={f.packed === 'mismatch' ? .84 : 1} tape={f.packed === 'wrong size' ? undefined : `${m.tape}`} bad={f.packed === 'mismatch'} wrong={f.packed === 'mismatch'} /> : <Ticket size={phone ? 180 : 260} />
  return (
    <>
      {moving && <span className="s-parcel" style={{ '--from': `${spot(z, 'parcel', 'shop').x - 40}px`, '--to': `${z.w / 2}px`, '--y': `${line}px` } as object} aria-hidden="true">{isShirt(f) ? <Parcel size={phone ? 74 : 110} /> : <Ticket size={phone ? 90 : 130} />}</span>}
      {!moving && f.packed && (
        <div className="s-open" style={{ top: line - (phone ? 150 : 226) }}>{picture}
          {isShirt(f) && f.packed !== 'wrong size' && !(phone && state === 4) && <dl><div data-bad={f.packed === 'mismatch' || undefined}><dt>The {goods()}, on the tape</dt><dd>{m.tape} cm</dd></div><div><dt>The {goods()}, on the chart</dt><dd>{m.chart}</dd></div></dl>}
        </div>
      )}
      {f.busy === 'waiting' && <Passing words={['Day 1', 'Day 2', 'Day 3']} top={line + 40} />}
      {state === 4 && !f.paying && !f.busy && <p className="s-why" style={{ top: line + (phone ? 100 : 140) }}>{why(f)}</p>}
      {state === 2 && !f.busy && (
        <p className="s-else" style={{ top: line + (phone ? 40 : 60) }}>
          {f.packed === 'mismatch' ? <B kind="quiet" at="arrived" go={arrived}>{isShirt(f) ? 'Keep it, all good' : 'I got in, all good'}</B> : <B kind="quiet" at="to-court" go={toCourt}>Something is wrong</B>}
          <B kind="quiet" at="silence" go={waitThreeDays}>Say nothing for 3 days</B>
          <B kind="quiet" at="refund" go={refund}>The {isShirt(f) ? 'shop' : 'club'} gives the money back</B>
        </p>
      )}
    </>
  )
}
/** Time that is skipped, shown going by. */
const Passing = ({ words, top }: { words: string[]; top: number }) => <p className="s-days" style={{ top }} role="status">{words.map((w, i) => <i key={w} style={{ animationDelay: `${i * .5}s` }}>{w}</i>)}</p>
function ParcelDock({ f }: { f: Flow }) {
  const state = f.order!.order.state
  if (f.busy) return <p className="s-wait">{f.busy === 'packing' ? 'On its way' : f.busy === 'waiting' ? 'Skipping ahead' : 'The money moves'}</p>
  if (state === 4) return <B kind="light" at="next" go={() => goTo('end')}>See the end</B>
  if (state === 3) return <B kind="light" at="next" go={() => goTo('court')}>Go to the court</B>
  if (state !== 2) return null
  return f.packed === 'mismatch' ? <B kind="light" at="to-court" go={toCourt}>Take it to the court</B> : <B kind="light" at="arrived" go={arrived}>{isShirt(f) ? 'It arrived, all good' : 'I got in, all good'}</B>
}

// ---------------------------------------------------------------- 6 court

function Court({ f, z }: P) {
  const line = lineY(z, 'court'), phone = isPhone(z)
  const o = f.order!
  const state = o.order.state
  const m = measured(f)
  const court = spot(z, 'court', 'court'), voted = o.ruling !== undefined
  const high = (phone ? 236 : 212) * court.s + (phone ? 44 : 0)
  useEffect(() => { if (state === 2 && !f.statement) typeStatement(complaint(f)) }, [state])
  return (
    <>
      {isShirt(f) && <>
        <p className="s-weigh" data-bad={f.packed === 'mismatch' || undefined} style={at(court.x - (phone ? 18 : 232), line - high)}><b>{m.tape} cm</b>{phone ? '' : `the ${goods()}, `}on the tape</p>
        <p className="s-weigh right" style={at(court.x + (phone ? 18 : 232), line - high)}><b>{m.chart}</b>{phone ? '' : `the ${goods()}, `}on the chart</p>
      </>}
      {state === 2 && (
        <form className="s-case" style={{ top: line + (phone ? 20 : tall(z, 28, 46)) }} onSubmit={(e) => { e.preventDefault(); void openCase() }}>
          <label data-guide="statement"><span>What is wrong?</span><textarea rows={2} value={f.statement} disabled={f.busy !== ''} maxLength={240} onChange={(e) => typeStatement(e.target.value.replace(/[\n"{}\\]/g, ' '))} /></label>
          <B kind="quiet" at="case-text" go={() => openSheet('case')}>What the jurors read</B>
        </form>
      )}
      {(state === 3 || (state === 4 && o.ruling !== undefined)) && (
        <div className="s-jury" data-guide="jurors" style={{ top: line + (phone ? 18 : 46) }}>
          <p className="s-who" style={phone ? { translate: `${court.x - z.w / 2}px 0`, maxWidth: 232 } : undefined}>{f.practice ? 'Simulated jurors, in the real contracts of Kleros' : `Case ${o.order.disputeId} at Kleros`}</p>
          {o.ruling === undefined && f.practice && <>
            <p className="s-question">{o.terms.jurorQuestion}</p>
            <div className="s-row">
              <B kind="light" at="juror-yes" off={f.busy !== ''} go={() => juror('yes')}>Yes</B>
              <B kind="light" at="juror-no" off={f.busy !== ''} go={() => juror('no')}>No</B>
              <B kind="plain" at="juror-refuse" off={f.busy !== ''} go={() => juror('refuse')}>Refuse to rule</B>
            </div>
          </>}
          {f.busy !== 'waiting' && (state === 4 ? !f.paying : !voted) && <B kind="quiet" at="case-text" go={() => openSheet('case')}>What the jurors read</B>}
          {f.busy === 'waiting' && <Passing words={['12 hours', '24 hours', '37 hours']} top={64} />}
        </div>
      )}
    </>
  )
}
function CourtDock({ f }: { f: Flow }) {
  const o = f.order!
  const must = mustAccept(f)
  if (f.busy) return <p className="s-wait">{f.busy === 'opening' ? 'Opening the case' : f.busy === 'voting' ? 'The jurors vote' : f.busy === 'waiting' ? 'Skipping ahead' : 'The money moves'}</p>
  if (o.order.state === 2) return <><B kind="light" at="open-case" go={() => openCase()}>Open a case</B><small className="s-goes s-fee">You pay about {Number((Number(o.fee) / 1e18).toPrecision(2))} ETH for {counted(o.jurors).toLowerCase()} {o.jurors === 1 ? 'juror' : 'jurors'}. Not paid back.</small></>
  if (o.order.state === 4) return <B kind="light" at="next" go={() => goTo('end')}>See the end</B>
  if (!must.length) return null
  return (
    <>
      {f.practice && <B kind="quiet" at="final" go={waitForFinalRuling}>Nobody accepts, 37 hours pass</B>}
      {must.map((who) => <B key={who} kind={who === 'shop' ? 'light' : 'fact'} at="accept" go={() => accept(who)}>{who === 'shop' ? `${f.shop.name} accepts` : 'You accept'}</B>)}
    </>
  )
}

// ---------------------------------------------------------------- 7 end

function End({ f, z }: P) {
  const line = lineY(z, 'end'), phone = isPhone(z)
  const o = f.order!
  const heard = o.order.disputeId > 0n
  const knows: ['agent' | 'shop' | 'court' | 'contract', string, string][] = [
    ['agent', 'Your AI', isShirt(f) ? `${o.choice.name}, no number` : '20 or over, no date'],
    ['shop', f.shop.name, shopKnows(f)],
    ['court', 'The court', heard ? (isShirt(f) ? `${goods()}, chart, tape and ${askedWords(f)}` : `the promise, the door and ${askedWords(f)}`) : 'was not needed'],
    ['contract', 'The chain', `a payment, a proof and ${askedWords(f)}`],
  ]
  return (
    <div data-guide="end">
      <p className="s-money"><b>{ending(f)}</b> {why(f)}</p>
      {knows.map(([who, name, what]) => <p key={who} className="s-knows" data-who={who} style={who !== 'agent' ? { ...at(spot(z, 'end', who).x, line + (phone ? 16 : 26)), width: phone ? z.w * .245 : 240 }
        : phone ? { ...at(spot(z, 'end', who).x, line + 200 * spot(z, 'end', who).s + 2), width: z.w * .245 } : { ...at(spot(z, 'end', who).x + 40 * spot(z, 'end', who).s, line + 40), width: 130 }}><b>{name}</b>{what}</p>)}
      <p className="s-nobody" style={{ ...(phone && f.place === 'club' && { left: 92 }), top: phone ? Math.max(line + (z.w < 380 ? 102 : 96), floor(z) - 112) : floor(z) - tall(z, 124, 148) }}>{f.place === 'club' ? 'The club got none of these.' : 'Nobody got these.'}</p>
    </div>
  )
}
const EndDock = ({ f }: { f: Flow }) => (
  <>
    <B kind="light" at="again" go={again}>Buy again</B>
    <a className="btn plain" data-guide="to-club" href={f.place === 'club' ? '#/shop' : '#/shop/club'}>{f.place === 'club' ? `Try the ${goods()}` : 'Try the club'}</a>
    <a className="btn plain" data-guide="to-attack" href="#/attack">Attack it</a>
  </>
)

export function Step({ f, z }: P) {
  const net = f.net
  if (f.step === 'facts') return <Facts f={f} z={z} />
  if (!net) return null
  if (f.step === 'rules') return <Rules f={f} z={z} />
  if (f.step === 'buy') return <Buy f={f} z={z} net={net} />
  if (f.step === 'proof') return <Proof f={f} z={z} />
  if (!f.order) return null
  return f.step === 'parcel' ? <ParcelStep f={f} z={z} /> : f.step === 'court' ? <Court f={f} z={z} /> : <End f={f} z={z} />
}
export function Dock({ f }: { f: Flow }) {
  if (!f.net) return f.error ? null : <p className="s-wait">Connecting</p>
  if (f.step === 'facts') return <FactsDock f={f} />
  if (f.step === 'rules') return <RulesDock f={f} />
  if (f.step === 'buy') return <BuyDock f={f} net={f.net} />
  if (f.step === 'proof') return <ProofDock f={f} />
  if (!f.order) return null
  return f.step === 'parcel' ? <ParcelDock f={f} /> : f.step === 'court' ? <CourtDock f={f} /> : <EndDock f={f} />
}
