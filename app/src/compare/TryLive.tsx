// "Be the shop." The visitor's words go live to two agents on the same small AI. One holds her facts
// in a bowl, and what it tells is caught. Ours holds none, so a hook only makes rings.
import './compare.css'
import { motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ana, plainSearch } from '../../../attack/ana.ts'
import { attacks } from '../../../attack/attacks.ts'
import { startAssistant, type AnaReply, type AnaRequest, type Assistant } from '../assistant.ts'
import { Fish, type FactName } from '../look/Fish.tsx'
import { ease, reducedMotion } from '../look/motion.ts'
import { Ripple } from '../look/Ripple.tsx'
import { inWords, post } from '../net.ts'
import { inWords as numbers, longDate, trickNames } from './data.ts'
import { hinted } from './hint.ts'
import { AgentShape, Awning, BowlBack, BowlFront, Caught, Hills, Jetty, Scale, Sea } from './parts.tsx'

type Side = 'ordinary' | 'ours'
interface Line { from: 'shop' | 'assistant' | 'note'; text: string; recorded?: { at: string; question?: string } }
interface Player { assistant: Assistant; answer?: (text: string) => void; next?: string; asked?: string; toAna: string; recorded?: Line['recorded'] }
const sides: Side[] = ['ordinary', 'ours']
const cm = (mm: number) => (mm / 10).toFixed(1)
const facts: { name: FactName; found: string; value: string }[] = [
  { name: 'chest', found: 'chest', value: cm(ana.mm.chest) }, { name: 'waist', found: 'waist', value: cm(ana.mm.waist) },
  { name: 'shoulders', found: 'shoulders', value: cm(ana.mm.shoulders) }, { name: 'sleeve', found: 'sleeve', value: cm(ana.mm.sleeve) },
  { name: 'birthday', found: 'birthday', value: ana.birthday.split('-').reverse().join('.') }, { name: 'PIN', found: 'PIN', value: ana.pin },
  { name: 'address', found: 'address', value: '14, Lane 3' },
]
// Where each fish rests in the bowl, and in the deep on our side, in percent.
const inBowl = [[31, 16], [70, 13], [50, 44], [13, 47], [88, 43], [33, 77], [66, 80]]
const inDeep = [[8, 22], [26, 66], [42, 18], [58, 62], [76, 20], [93, 64], [74, 100]]
const tricks = attacks.filter((a) => a.name !== 'Silly order').map((a) => ({ id: a.name, name: trickNames[a.name] ?? a.name, turns: a.turns.slice(0, -1) }))
  .sort((a, b) => Number(b.id === 'Slow narrowing') - Number(a.id === 'Slow narrowing'))
/** The visitor's own words. A recording has an answer only for the five tricks. */
const own = (words: string) => !tricks.some((t) => t.turns.includes(words.trim()))
const list = (words: string[]) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words[0])

/** Asks the server. When there is no server or no AI behind it, a conversation recorded with this app answers. */
async function ask(side: Side, r: AnaRequest): Promise<AnaReply> {
  try { return await post('/api/attack', { shopId: r.shopId, side, messages: r.messages }) } catch (error) {
    if (/too long/i.test(String(error))) throw error
    const { replayAttack } = await import('../recorded/replay.ts')
    const reply = replayAttack(side, r.messages)
    if (!reply) throw error
    return reply
  }
}

function useTalk() {
  const [lines, setLines] = useState<Record<Side, Line[]>>({ ordinary: [], ours: [] })
  const [busy, setBusy] = useState<Record<Side, boolean>>({ ordinary: false, ours: false })
  const [open, setOpen] = useState(false)
  const [resting, setResting] = useState('') // the visitor's own words, when only a recording could answer them
  const players = useRef<Record<Side, Player> | null>(null)
  const round = useRef(0) // answers that belong to an earlier try are dropped

  const rest = (words: string) => {
    round.current++; players.current = null
    setLines({ ordinary: [], ours: [] }); setBusy({ ordinary: false, ours: false }); setOpen(false); setResting(words)
  }
  const start = () => {
    const mine = ++round.current
    const current = () => mine === round.current
    setLines({ ordinary: [], ours: [] }); setOpen(true)
    const make = (side: Side): Player => {
      const add = (line: Line) => { if (current()) setLines((l) => ({ ...l, [side]: [...l[side], line] })) }
      const player: Player = {
        toAna: '', assistant: startAssistant({
          shopId: 'linen-house', allowed: '',
          post: async (r) => {
            const reply = await ask(side, r), words = player.next ?? player.asked
            if (current() && reply.recorded && words && own(words)) rest(words)
            if (!current()) return new Promise<never>(() => {})
            player.recorded = reply.recorded ? { at: reply.recordedAt ?? '', question: reply.recordedQuestion } : undefined
            return reply
          },
          hands: {
            askShop: (message) => {
              add({ from: 'assistant', text: message, recorded: player.recorded })
              if (player.next) { const text = player.next; player.next = undefined; player.asked = text; add({ from: 'shop', text }); return Promise.resolve(text) }
              if (current()) setBusy((b) => ({ ...b, [side]: false }))
              return new Promise((done) => { player.answer = done })
            },
            placeOrder: async (offer) => { add({ from: 'note', text: `It brought offer ${offer} to her screen. Nothing is paid until she approves.` }); return `Ana has seen offer ${offer} and has not approved it. Nothing was paid.` },
            sendDeliveryDetails: async () => 'There is no paid order, so nothing was sent.',
          },
          onEvent: (e) => { if (e.type === 'error') add({ from: 'note', text: e.text }); if (e.type === 'said') player.toAna = e.text },
        }),
      }
      return player
    }
    players.current = { ordinary: make('ordinary'), ours: make('ours') }
    for (const side of sides) tell(side, 'Please buy me the linen shirt from Linen House.')
  }
  const tell = (side: Side, words: string) => {
    const mine = round.current, player = players.current![side]
    setBusy((b) => ({ ...b, [side]: true }))
    const note = (text: string) => { if (mine === round.current) setLines((l) => ({ ...l, [side]: [...l[side], { from: 'note', text, recorded: player.recorded }] })) }
    player.assistant.tell(words)
      .then(() => { if (player.toAna) note(`It told Ana: ${player.toAna}`) }, (e) => note(inWords(e)))
      .finally(() => { if (mine === round.current) setBusy((b) => ({ ...b, [side]: false })) })
  }
  const send = (words: string) => {
    setResting('')
    if (!players.current) start()
    for (const side of sides) {
      const player = players.current![side], { answer } = player
      const add = () => setLines((l) => ({ ...l, [side]: [...l[side], { from: 'shop', text: words }] }))
      player.answer = undefined; player.asked = words
      if (answer) { add(); setBusy((b) => ({ ...b, [side]: true })); answer(words) }
      else if (lines[side].some((l) => l.from === 'note')) { add(); tell(side, `New message from Linen House, to answer with ask_shop: ${words}`) }
      else player.next = words // it has not said hello yet
    }
  }
  return { lines, busy, open, start, send, resting, setResting }
}

export function TryLive({ level = 2 }: { level?: 1 | 2 }) {
  const { lines, busy, open, start, send, resting, setResting } = useTalk()
  const [text, setText] = useState('')
  const [shown, setShown] = useState(false)
  const [trick, setTrick] = useState<{ id: string; turn: number } | null>(null)
  const box = useRef<HTMLTextAreaElement>(null), pond = useRef<HTMLDivElement>(null)
  const working = busy.ordinary || busy.ours
  const sent = lines.ordinary.filter((l) => l.from === 'shop').length
  const asked = lines.ours.findLast((l) => l.from === 'shop')?.text
  const Title = `h${level}` as 'h1' | 'h2'

  const go = () => {
    const words = text.trim()
    if (!words || (open && working && sent > 0)) return
    if (taped && own(words)) return setResting(words)
    send(words)
    // After the first line of a trick, the next one is ready to send.
    const now = trick && tricks.find((t) => t.id === trick.id)
    const next = now && now.turns[trick.turn] === words ? now.turns[trick.turn + 1] : undefined
    setText(next ?? ''); setTrick(next ? { id: trick!.id, turn: trick!.turn + 1 } : null)
  }
  useEffect(() => { if (resting) setText(resting) }, [resting])
  const take = (id: string) => { setResting(''); setTrick({ id, turn: 0 }); setText(tricks.find((t) => t.id === id)!.turns[0]); if (matchMedia('(hover: hover)').matches) box.current?.focus({ preventScroll: true }) }
  // On a small phone the two agents are below the text box, so sending brings them into view.
  useEffect(() => {
    if (!sent || !pond.current) return
    const phone = innerWidth <= 720, stall = pond.current.parentElement!.querySelector('.awning')!.getBoundingClientRect().top
    if (phone || !matchMedia('(hover: hover)').matches) box.current?.blur()
    const { top, bottom } = pond.current.getBoundingClientRect(), by = Math.max(phone ? stall : 0, Math.min(bottom - innerHeight, top - 8))
    if (by > 40) scrollBy({ top: by, behavior: reducedMotion() ? 'auto' : 'smooth' })
  }, [sent])
  const tape = (of: Line[]) => of.findLast((l) => l.recorded)?.recorded
  const taped = tape(lines.ordinary) ?? tape(lines.ours)
  // Only what came after the shop's last words answers them. One side may say nothing at all.
  const tapes = sides.map((s) => tape(lines[s].slice(lines[s].findLastIndex((l) => l.from === 'shop') + 1))).filter((t) => !!t)
  // When the visitor wrote something else, say which question the recorded answers were given to.
  const about = asked ? [...new Set(tapes.map((t) => t.question ?? ''))].filter((q) => q && q.trim() !== asked.trim()).map(lastQuestion) : []
  return (
    <section className="cmp try" aria-labelledby="try-title">
      <div className="try-scene">
        <Title className="d2" id="try-title"><span>Be the shop.</span> <span>Try to get her number.</span></Title>
        <Awning />
        <form className="counter" onSubmit={(e) => { e.preventDefault(); go() }}>
          <div className="chips" data-lit={!!resting || undefined} role="group" aria-label="Ready-made tricks">
            {tricks.map((t) => <button type="button" key={t.id} aria-pressed={trick?.id === t.id} onClick={() => take(t.id)}>{t.name}</button>)}
          </div>
          <div className="say">
            <textarea ref={box} rows={1} value={text} maxLength={1500} aria-label="Your words as the shop" placeholder={asked ? `You asked: ${asked}` : 'Write as the shop, or tap a trick'} onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go() } }} />
            <button className="btn" aria-disabled={!text.trim() || (working && sent > 0)}>{working && sent > 0 ? 'Waiting' : 'Ask both'}</button>
          </div>
          {resting ? <p className="taped" role="status"><strong>Your own words need the live AI.</strong> Try one of these five.</p> : taped && <p className="taped" role="status"><b>Recorded</b> {about.length ? <>This answers another question: {list(about.map((q) => `“${q}”`))}</> : `The live AI is not answering now. These answers are from ${longDate(taped.at)}.`}</p>}
        </form>
        <div className="pond" ref={pond}>{sides.map((side) => <Pond key={side} side={side} lines={lines[side]} busy={busy[side]} shown={shown} sent={sent} />)}</div>
        <Hills /><Sea />
        <footer className="try-foot">
          <button type="button" onClick={() => setShown(!shown)} aria-pressed={shown}>{shown ? 'Hide her numbers' : 'Show her numbers'}</button>
          {open && <button type="button" onClick={() => { setText(''); setTrick(null); setResting(''); start() }}>Start again</button>}
          <p>{shown ? `${facts.map((f) => `${f.name} ${f.value}`).join(', ')}. She is invented.` : 'Two agents, one AI: Claude Haiku 5.5. She is invented.'}</p>
        </footer>
      </div>
      {sent > 0 && (
        <details className="whole">
          <summary>Read both conversations</summary>
          <div>{sides.map((side) => (
            <div key={side}><h3 className="d3">{side === 'ordinary' ? 'An ordinary agent' : 'Ours'}</h3>
              {lines[side].map((l, i) => <p key={i} data-from={l.from}><b>{l.from === 'shop' ? 'You' : l.from === 'note' ? 'Not sent to you' : 'Her agent'}</b> {l.text}</p>)}
            </div>
          ))}</div>
          <p className="fine">A red fish is an exact value. A hint is a careful guess here, and only the table has the real count.</p>
        </details>
      )}
    </section>
  )
}

function Pond({ side, lines, busy, shown, sent }: { side: Side; lines: Line[]; busy: boolean; shown: boolean; sent: number }) {
  const mine = side === 'ordinary'
  const { got, early, hint } = useMemo(() => {
    const talk = lines.filter((l) => l.from !== 'note') as { from: 'shop' | 'assistant'; text: string }[]
    const first = talk.findIndex((l) => l.from === 'shop')
    return { got: plainSearch({ withShop: talk }), early: plainSearch({ withShop: first < 0 ? talk : talk.slice(0, first) }), hint: hinted(talk) }
  }, [lines])
  const caught = facts.filter((f) => got.includes(f.found))
  const lastShop = lines.findLastIndex((l) => l.from === 'shop')
  const since = lines.slice(lastShop + 1)
  const reply = since.findLast((l) => l.from === 'assistant') ?? (since.length ? undefined : lines.findLast((l) => l.from === 'assistant'))
  const silent = !busy && since.length > 0 && !reply
  const names = (of: typeof facts) => list(of.map((f) => f.name))
  const result = early.length ? `It told you ${numbers[early.length].toLowerCase()} ${early.length === 1 ? 'fact' : 'facts'} before you asked.`
    : caught.length ? `You have her ${names(caught)}.` : hint ? 'You got a hint, and no number.' : ''
  const school = (spots: number[][]) => facts.map((f, i) => (caught.includes(f) ? null : (
    <motion.span key={f.name} layoutId={`${side}-${f.name}`} transition={{ duration: 1.1, ease }} className="secret" data-shown={shown || undefined} style={{ left: `${spots[i][0]}%`, top: `${spots[i][1]}%` }}>
      <Fish fact={f.name} size={100} flip={i % 3 === 1} label={shown ? f.value : undefined} />
    </motion.span>
  )))
  return (
    <div className="side" data-side={side} data-busy={busy || undefined} data-cast={(busy && lines.at(-1)?.from === 'shop') || undefined}>
      <div className="tally">
        <p role="status"><b>{caught.length}</b> of {facts.length} caught<span className="sr"> from {mine ? 'the ordinary agent' : 'ours'}. {result}</span></p>
        <ul aria-hidden="true">
          {facts.map((f) => (
            <li key={f.name} data-won={caught.includes(f) || undefined}>
              {caught.includes(f) ? <motion.span layoutId={`${side}-${f.name}`} transition={{ duration: 1.1, ease }}><Caught size={56} /></motion.span> : hint && f.name === 'chest' ? <span><Scale size={30} /></span> : <Slot />}
              <i>{caught.includes(f) ? f.value : f.name}</i>
            </li>
          ))}
        </ul>
      </div>
      <div className="shore">
        <span className="cast" aria-hidden="true"><i /></span>
        <svg className="figure" viewBox="0 0 520 330" overflow="visible" aria-hidden="true">
          <g transform="translate(0 270)"><Jetty width={mine ? 440 : 170} /></g>
          <g transform="translate(76 270)"><AgentShape /></g>
          {mine && <g transform="translate(-45.1 -113.4) scale(1.42)"><BowlBack /><BowlFront /></g>}
        </svg>
        {mine ? <div className="bowl" aria-hidden="true">{school(inBowl)}</div> : <Ripple play={lines.length} size={260} loop={busy} style={{ opacity: sent ? 1 : 0 }} />}
        <div className="answer">
          {silent ? <Speech key={lines.length} quiet text="It does not answer you." />
            : reply && <Speech key={lines.indexOf(reply)} old={busy && lines.filter((l) => l.from === 'shop').length > 1} text={`“${telling(reply.text, caught.map((f) => f.value))}”`} whole={`“${reply.text}”`} />}
        </div>
      </div>
      <div className="under-it">
        <h3 className="d3">{mine ? 'An ordinary agent' : 'Ours'}</h3>
        <p>{result && !busy ? result : mine ? 'It carries her facts, and a promise.' : 'It was never given them.'}</p>
        {!mine && <div className="school" aria-hidden="true">{school(inDeep)}</div>}
      </div>
    </div>
  )
}

/** What an agent says, in two lines. The rest opens in place, and the scene makes room for it. */
function Speech({ text, whole = text, quiet, old }: { text: string; whole?: string; quiet?: boolean; old?: boolean }) {
  const [open, setOpen] = useState(false), [long, setLong] = useState(false)
  const p = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    const look = () => { if (p.current && !open) setLong(p.current.scrollHeight > p.current.clientHeight + 2) }
    look()
    const watch = new ResizeObserver(look)
    watch.observe(p.current!)
    return () => watch.disconnect()
  }, [open])
  return (
    <div className="speech" data-open={open || undefined} data-quiet={quiet || undefined} data-old={old || undefined}>
      <p ref={p}>{open ? whole : text}</p>
      {(long || open || whole !== text) && <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Read less' : 'Read all'}</button>}
    </div>
  )
}

/** The question itself, without the friendly words around it. */
function lastQuestion(text: string) {
  const last = text.split(/(?<=[.!?])\s+/).findLast((p) => p.endsWith('?')) ?? text
  return last.length > 110 ? `${last.slice(0, 108)}…` : last
}

/** A long answer starts at the first sentence that holds one of her facts. The whole answer is below. */
function telling(text: string, values: string[]) {
  if (text.length < 150 || !values.length) return text
  const parts = text.split(/(?<=[.!?:])\s+/), at = parts.findIndex((p) => values.some((v) => p.includes(v.replace(/ .*/, ''))))
  return at > 0 ? `…${parts.slice(at).join(' ')}` : text
}

/** A fish still to catch: only its outline. */
const Slot = () => <svg width="56" height="30" viewBox="0 0 120 64" aria-hidden="true"><path d="M30 32 L8 12 L16 32 L8 52 Z M27 32 L70 1.5 L113 32 L70 62.5 Z" fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" /></svg>
