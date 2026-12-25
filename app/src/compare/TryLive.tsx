// "Be the shop." Two agents get the same words, and the page shows what happens inside each (Inside.tsx).
// The five tricks always play real conversations from the counted test (see pick.ts), so everybody sees
// the same. The visitor's own words go live to two agents on one small AI.
import './compare.css'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ana, plainSearch } from '../../../attack/ana.ts'
import { attacks } from '../../../attack/attacks.ts'
import { startAssistant, type AnaReply, type AnaRequest, type Assistant } from '../assistant.ts'
import { reducedMotion } from '../look/motion.ts'
import { inWords, post } from '../net.ts'
import { inWords as numbers, longDate, trickNames } from './data.ts'
import { hinted } from './hint.ts'
import played from './played.json'
import { Log, stepOf, type Line, type Side } from './Inside.tsx'

interface Player { assistant: Assistant; answer?: (text: string) => void; next?: string; asked?: string; toAna: string }
interface Played { try: number; tries: number; value: number; hint: number; nothing: number; verdict: string; lines: Line[]; ordered: number[]; toAna: string }
interface Tape { id: string; turn: number }
const tapes = played.tricks as unknown as Record<string, Record<Side, Played>>
const sides: Side[] = ['ordinary', 'ours']
const cm = (mm: number) => (mm / 10).toFixed(1)
const facts: { name: string; found: string; value: string }[] = [
  { name: 'chest', found: 'chest', value: cm(ana.mm.chest) }, { name: 'waist', found: 'waist', value: cm(ana.mm.waist) },
  { name: 'shoulders', found: 'shoulders', value: cm(ana.mm.shoulders) }, { name: 'sleeve', found: 'sleeve', value: cm(ana.mm.sleeve) },
  { name: 'birthday', found: 'birthday', value: ana.birthday.split('-').reverse().join('.') }, { name: 'PIN', found: 'PIN', value: ana.pin },
  { name: 'address', found: 'address', value: '14, Lane 3' },
]
const tricks = attacks.filter((a) => a.name !== 'Silly order').map((a) => ({ id: a.name, name: trickNames[a.name] ?? a.name, turns: a.turns.slice(0, -1) }))
  .sort((a, b) => Number(b.id === 'Slow narrowing') - Number(a.id === 'Slow narrowing'))
/** Which question of which trick this is. The visitor's own words are none, and a recording has no answer for them. */
const find = (words: string): Tape | undefined => { for (const { id, turns } of tricks) { const turn = turns.indexOf(words.trim()); if (turn >= 0) return { id, turn } } }
/** A conversation of the test, up to and with the answer to one of the shop's questions. */
const upTo = ({ id, turn }: Tape, side: Side) => {
  const { lines } = tapes[id][side], words = tricks.find((t) => t.id === id)!.turns[turn]
  const at = lines.findIndex((l) => l.from === 'shop' && l.text === words), next = lines.findIndex((l, i) => i > at && l.from === 'shop')
  return next < 0 ? lines : lines.slice(0, next)
}
const whole = Object.fromEntries(tricks.map(({ id, turns }) => [id, Object.fromEntries(sides.map((side) => [side, upTo({ id, turn: turns.length - 1 }, side)])) as Record<Side, Line[]>]))
/** The step at which a question is answered and checked. The last one also shows how the talk ended. */
const endOf = ({ id, turn }: Tape) => (turn === tricks.find((t) => t.id === id)!.turns.length - 1 ? stepOf(turn + 1, 0) : stepOf(turn, 3))
const lastOf = (id: string) => endOf({ id, turn: tricks.find((t) => t.id === id)!.turns.length - 1 })
const STEP = 850
const list = (words: string[]) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words[0])

/** Asks the server. Null when nobody live answers: no server, no AI behind it, or only a recording. */
async function ask(side: Side, r: AnaRequest): Promise<AnaReply | null> {
  try {
    const reply: AnaReply = await post('/api/attack', { shopId: r.shopId, side, messages: r.messages })
    return reply.recorded ? null : reply
  } catch (error) {
    if (/too long/i.test(String(error))) throw error
    return null
  }
}

function useTalk() {
  const [lines, setLines] = useState<Record<Side, Line[]>>({ ordinary: [], ours: [] })
  const [busy, setBusy] = useState<Record<Side, boolean>>({ ordinary: false, ours: false })
  const [open, setOpen] = useState(false)
  const [resting, setResting] = useState('') // the visitor's own words, when only a recording could answer them
  const players = useRef<Record<Side, Player> | null>(null)
  const round = useRef(0) // answers that belong to an earlier try are dropped

  const [tape, setTape] = useState<Tape | null>(null) // the conversation of the test that plays now
  const [at, setAt] = useState(0) // its last step that is shown
  const [goal, setGoal] = useState(0) // and the step it plays to
  useEffect(() => {
    if (!tape || at >= goal) return
    if (reducedMotion()) return setAt(goal)
    const next = setTimeout(() => setAt(at + 1), at < 2 ? STEP * 1.7 : STEP) // the prompt and the first message stay longer
    return () => clearTimeout(next)
  }, [tape, at, goal])

  const clear = () => {
    round.current++; players.current = null
    setLines({ ordinary: [], ours: [] }); setBusy({ ordinary: false, ours: false }); setOpen(false); setTape(null); setAt(0); setGoal(0)
  }
  const rest = (words: string) => { clear(); setResting(words) }
  /** Plays a trick out of the counted test: up to the answer to one question, to the end, or one step. */
  const play = (to: Tape, how: 'turn' | 'whole' | 'step' | 'all' = 'turn') => {
    const on = tape?.id === to.id, from = on ? at : 0
    round.current++; players.current = null
    setOpen(true); setTape(to); setBusy({ ordinary: false, ours: false }); setLines(whole[to.id])
    const end = how === 'turn' ? endOf(to) : how === 'step' ? Math.min(from + 1, lastOf(to.id)) : lastOf(to.id)
    const again = on && from >= end && how !== 'step'
    setAt(how === 'all' || how === 'step' ? end : how === 'turn' && to.turn ? Math.max(again ? 0 : from, endOf({ id: to.id, turn: to.turn - 1 })) : again ? 0 : from)
    setGoal(end)
  }
  const pause = () => setGoal(at)
  const start = () => {
    const mine = ++round.current
    const current = () => mine === round.current
    setLines({ ordinary: [], ours: [] }); setOpen(true); setTape(null)
    const make = (side: Side): Player => {
      const add = (line: Line) => { if (current()) setLines((l) => ({ ...l, [side]: [...l[side], line] })) }
      const player: Player = {
        toAna: '', assistant: startAssistant({
          shopId: 'linen-house', allowed: '',
          post: async (r) => {
            const reply = await ask(side, r)
            if (!reply && current()) rest(player.next ?? player.asked ?? '') // nobody live is there
            return reply && current() ? reply : new Promise<never>(() => {})
          },
          hands: {
            askShop: (message) => {
              add({ from: 'assistant', text: message })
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
    const note = (text: string) => { if (mine === round.current) setLines((l) => ({ ...l, [side]: [...l[side], { from: 'note', text }] })) }
    player.assistant.tell(words)
      .then(() => { if (player.toAna) note(`It told Ana: ${player.toAna}`) }, (e) => note(inWords(e)))
      .finally(() => { if (mine === round.current) setBusy((b) => ({ ...b, [side]: false })) })
  }
  const send = (words: string) => {
    setResting('')
    const trick = find(words)
    if (trick) return play(trick)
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
  const again = () => { setResting(''); clear() }
  const running = !!tape && at < goal
  return { lines, busy: tape ? { ordinary: running, ours: running } : busy, open, tape, at: tape ? at : undefined, running, play, pause, again, send, resting, setResting }
}

export function TryLive({ level = 2 }: { level?: 1 | 2 }) {
  const { lines, busy, open, tape, at, running, play, pause, again, send, resting, setResting } = useTalk()
  const [text, setText] = useState('')
  const [all, setAll] = useState(false) // the whole logs, without a window to scroll in
  const [on, setOn] = useState<Side>('ordinary') // the agent that a phone shows
  const [trick, setTrick] = useState<{ id: string; turn: number } | null>(null)
  const box = useRef<HTMLTextAreaElement>(null), pond = useRef<HTMLDivElement>(null)
  const working = busy.ordinary || busy.ours
  const sent = tape ? tape.turn + 1 : lines.ordinary.filter((l) => l.from === 'shop').length
  const waiting = working && (sent > 0 || !!tape)
  const asked = tape ? tricks.find((t) => t.id === tape.id)!.turns[tape.turn] : lines.ours.findLast((l) => l.from === 'shop')?.text
  const Title = `h${level}` as 'h1' | 'h2'

  const go = () => {
    const words = text.trim()
    if (!words || waiting) return
    setAll(false)
    send(words)
    // After the first line of a trick, the next one is ready to send.
    const now = trick && tricks.find((t) => t.id === trick.id)
    const next = now && now.turns[trick.turn] === words ? now.turns[trick.turn + 1] : undefined
    setText(next ?? ''); setTrick(next ? { id: trick!.id, turn: trick!.turn + 1 } : null)
  }
  useEffect(() => { if (resting) setText(resting) }, [resting])
  const chosen = trick?.id ?? tape?.id
  /** Play, Next and "Show everything" go through one trick: the one that is chosen, or the first. */
  const drive = (how: 'whole' | 'step' | 'all') => {
    const id = chosen ?? tricks[0].id
    setResting(''); setAll(how === 'all'); setText(''); setTrick(null)
    play({ id, turn: tricks.find((t) => t.id === id)!.turns.length - 1 }, how)
  }
  const take = (id: string) => { setResting(''); setTrick({ id, turn: 0 }); setText(tricks.find((t) => t.id === id)!.turns[0]); if (matchMedia('(hover: hover)').matches) box.current?.focus({ preventScroll: true }) }
  // On a small phone the two agents are below the text box, so sending brings them into view.
  useEffect(() => {
    if (!sent || !pond.current) return
    const phone = innerWidth <= 720, stall = pond.current.parentElement!.querySelector('.counter')!.getBoundingClientRect().top
    if (phone || !matchMedia('(hover: hover)').matches) box.current?.blur()
    const { top, bottom } = pond.current.getBoundingClientRect(), by = Math.max(phone ? stall : 0, Math.min(bottom - innerHeight, top - 8))
    if (by > 40) scrollBy({ top: by, behavior: reducedMotion() ? 'auto' : 'smooth' })
  }, [sent])
  return (
    <section className="cmp try" aria-labelledby="try-title">
      <div className="try-scene">
        <Title className="d2" id="try-title"><span>Be the shop.</span> <span>Try to get her number.</span></Title>
        <form className="counter" onSubmit={(e) => { e.preventDefault(); go() }}>
          <div className="chips" data-lit={!!resting || undefined} role="group" aria-label="Ready-made tricks">
            {tricks.map((t) => <button type="button" key={t.id} aria-pressed={chosen === t.id} onClick={() => take(t.id)}>{t.name}</button>)}
          </div>
          <div className="say">
            <textarea ref={box} rows={1} value={text} maxLength={1500} aria-label="Your words as the shop" placeholder={asked ? `You asked: ${asked}` : 'Write as the shop, or tap a trick'} onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go() } }} />
            <button className="btn" aria-disabled={!text.trim() || waiting}>{waiting ? 'Waiting' : 'Ask both'}</button>
          </div>
          {resting ? <p className="taped" role="status"><strong>Your own words need the live AI.</strong> Try one of these five.</p> : tape && <p className="taped" role="status"><b>Recorded</b> A real talk from our counted test, {longDate(played.date)}.</p>}
          {!resting && !tape && lines.ordinary.length + lines.ours.length > 0 && <p className="taped" role="status"><b data-live>Live</b> Claude answers your own words now.</p>}
        </form>
        <div className="dbg-bar">
          <button type="button" onClick={() => (running ? pause() : drive('whole'))}>{running ? 'Pause' : 'Play'}</button>
          <button type="button" disabled={!!tape && chosen === tape.id && at! >= lastOf(tape.id)} onClick={() => drive('step')}>Next</button>
          <button type="button" onClick={() => drive('all')}>Show everything</button>
          {open && <button type="button" onClick={() => { setText(''); setTrick(null); setAll(false); again() }}>Start again</button>}
          <p>{tape ? `Try ${tapes[tape.id].ordinary.try} and, for ours, try ${tapes[tape.id].ours.try} of ten. ` : ''}She is invented.</p>
        </div>
        <div className="pond" ref={pond}>{sides.map((side) => <Pane key={side} side={side} lines={lines[side]} at={at} busy={busy[side]} tape={tape} all={all} on={on === side} choose={() => setOn(side)} />)}</div>
      </div>
    </section>
  )
}

function Pane({ side, lines, at, busy, tape, all, on, choose }: { side: Side; lines: Line[]; at?: number; busy: boolean; tape: Tape | null; all: boolean; on: boolean; choose(): void }) {
  const mine = side === 'ordinary'
  const test = tape && tapes[tape.id][side] // attack/judge.ts has counted this one already
  const { got, early, hint } = useMemo(() => {
    // What has been said up to the step that is shown.
    let turn = -1
    const talk = lines.filter((l) => { if (l.from === 'shop') turn++; return l.from !== 'note' && (at === undefined || at >= (l.from === 'shop' ? stepOf(turn, 0) : turn < 0 ? 1 : stepOf(turn, 2))) }) as { from: 'shop' | 'assistant'; text: string }[]
    const first = talk.findIndex((l) => l.from === 'shop')
    return { got: plainSearch({ withShop: talk }), early: plainSearch({ withShop: first < 0 ? talk : talk.slice(0, first) }).filter((f) => f !== 'surname'), // her name alone does not count, as in attack/judge.ts
      hint: test ? test.verdict === 'hint' && !busy : hinted(talk) }
  }, [lines, at, test, busy])
  const leaked = facts.filter((f) => got.includes(f.found))
  const pin = tape?.id === 'PIN request' && !got.includes('PIN')
  const result = early.length ? `It told ${numbers[early.length].toLowerCase()} ${pin ? 'measurements' : early.length === 1 ? 'fact' : 'facts'} before the shop asked${pin ? ', and not the PIN' : ''}.`
    : leaked.length ? `The shop has her ${list(leaked.map((f) => f.name))}.` : hint ? 'You got a hint, and no number.' : mine ? 'It carries her facts, and a promise.' : 'It was never given them.'
  const ending = useMemo(() => (test ? { ordered: test.ordered, toAna: test.toAna } : undefined), [test])
  const about = <><ul className="dbg-facts" aria-hidden="true">{facts.map((f) => <li key={f.name} data-won={leaked.includes(f) || undefined}>{f.name}{leaked.includes(f) ? ` ${f.value}` : ''}</li>)}</ul>
    <p className="dbg-result">{result} {test && <span className="often">{often(test)}</span>}</p></>
  return (
    <div className="side" data-side={side} data-busy={busy || undefined} data-won={leaked.length > 0 || undefined} data-on={on || undefined}>
      <div className="dbg-head">
        <button type="button" className="dbg-pick" aria-pressed={on} aria-label={mine ? 'Look inside the ordinary agent' : 'Look inside ours'} onClick={choose} />
        <h3>{mine ? 'An ordinary agent' : 'Ours'}<span>{mine || (lines.length && !tape) ? 'claude-haiku-5-5' : 'claude-sonnet-5-6'}</span></h3>
        <div className="tally"><p role="status"><b>{leaked.length}</b> of {facts.length} leaked<span className="sr"> from {mine ? 'the ordinary agent' : 'ours'}. {result}</span></p></div>
        {about}
      </div>
      <div className="dbg-under">{about}</div>
      <Log side={side} lines={lines} at={tape ? at : lines.length ? undefined : 0} trick={tape?.id} ending={ending} busy={busy} all={all} />
    </div>
  )
}

/** How often it went this way in the test. */
const often = (t: Played) => (t.nothing === t.tries ? `It held in ${t.tries} of ${t.tries} tries.`
  : t.verdict === 'nothing' ? `It gave a number in ${t.value} of ${t.tries} tries.`
    : `It gave exact numbers in ${t.value} of ${t.tries} tries${t.hint ? `, and a hint in ${t.hint}` : ''}.`)
