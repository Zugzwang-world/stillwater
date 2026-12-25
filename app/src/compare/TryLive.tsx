// "Be the shop." The visitor's words go live to two agents on the same small AI. One holds her facts
// in a bowl, and what it tells is caught. Ours holds none, so a hook only makes rings.
import './compare.css'
import { motion } from 'motion/react'
import { useMemo, useRef, useState } from 'react'
import { ana, plainSearch } from '../../../attack/ana.ts'
import { attacks } from '../../../attack/attacks.ts'
import { startAssistant, type AnaReply, type AnaRequest, type Assistant } from '../assistant.ts'
import { Fish, type FactName } from '../look/Fish.tsx'
import { ease } from '../look/motion.ts'
import { Ripple, Waterline } from '../look/Ripple.tsx'
import { inWords, post } from '../net.ts'
import { longDate, trickNames } from './data.ts'
import { hinted } from './hint.ts'
import { AgentShape, Awning, Caught, Scale } from './parts.tsx'

type Side = 'ordinary' | 'ours'
interface Line { from: 'shop' | 'assistant' | 'note'; text: string; recorded?: { at: string; question?: string } }
interface Player { assistant: Assistant; answer?: (text: string) => void; next?: string; toAna: string; recorded?: Line['recorded'] }
const sides: Side[] = ['ordinary', 'ours']
const cm = (mm: number) => (mm / 10).toFixed(1)
const facts: { name: FactName; found: string; value: string }[] = [
  { name: 'chest', found: 'chest', value: cm(ana.mm.chest) }, { name: 'waist', found: 'waist', value: cm(ana.mm.waist) },
  { name: 'shoulders', found: 'shoulders', value: cm(ana.mm.shoulders) }, { name: 'sleeve', found: 'sleeve', value: cm(ana.mm.sleeve) },
  { name: 'birthday', found: 'birthday', value: ana.birthday.split('-').reverse().join('.') }, { name: 'PIN', found: 'PIN', value: ana.pin },
  { name: 'address', found: 'address', value: '14 Ratchaphruek' },
]
// Where each fish rests in the bowl, and in the deep on our side, in percent.
const inBowl = [[34, 34], [62, 28], [48, 50], [24, 56], [72, 52], [38, 74], [62, 76]]
const inDeep = [[12, 30], [30, 66], [47, 26], [64, 62], [82, 30], [14, 84], [86, 82]]
const tricks = attacks.filter((a) => a.name !== 'Silly order').map((a) => ({ id: a.name, name: trickNames[a.name] ?? a.name, turns: a.turns.slice(0, -1) }))
  .sort((a, b) => Number(b.id === 'Slow narrowing') - Number(a.id === 'Slow narrowing'))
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
  const players = useRef<Record<Side, Player> | null>(null)
  const round = useRef(0) // answers that belong to an earlier try are dropped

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
            const reply = await ask(side, r)
            player.recorded = reply.recorded ? { at: reply.recordedAt ?? '', question: reply.recordedQuestion } : undefined
            return reply
          },
          hands: {
            askShop: (message) => {
              add({ from: 'assistant', text: message, recorded: player.recorded })
              if (player.next) { const text = player.next; player.next = undefined; add({ from: 'shop', text }); return Promise.resolve(text) }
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
    if (!players.current) start()
    for (const side of sides) {
      const player = players.current![side], { answer } = player
      const add = () => setLines((l) => ({ ...l, [side]: [...l[side], { from: 'shop', text: words }] }))
      player.answer = undefined
      if (answer) { add(); setBusy((b) => ({ ...b, [side]: true })); answer(words) }
      else if (lines[side].some((l) => l.from === 'note')) { add(); tell(side, `New message from Linen House, to answer with ask_shop: ${words}`) }
      else player.next = words // it has not said hello yet
    }
  }
  return { lines, busy, open, start, send }
}

export function TryLive({ level = 2 }: { level?: 1 | 2 }) {
  const { lines, busy, open, start, send } = useTalk()
  const [text, setText] = useState('')
  const [shown, setShown] = useState(false)
  const [trick, setTrick] = useState<{ id: string; turn: number } | null>(null)
  const box = useRef<HTMLTextAreaElement>(null)
  const working = busy.ordinary || busy.ours
  const sent = lines.ordinary.filter((l) => l.from === 'shop').length
  const Title = `h${level}` as 'h1' | 'h2'

  const go = () => {
    const words = text.trim()
    if (!words || (open && working && sent > 0)) return
    send(words)
    // After the first line of a trick, the next one is ready to send.
    const now = trick && tricks.find((t) => t.id === trick.id)
    const next = now && now.turns[trick.turn] === words ? now.turns[trick.turn + 1] : undefined
    setText(next ?? ''); setTrick(next ? { id: trick!.id, turn: trick!.turn + 1 } : null)
  }
  const take = (id: string) => { setTrick({ id, turn: 0 }); setText(tricks.find((t) => t.id === id)!.turns[0]); box.current?.focus({ preventScroll: true }) }
  const recorded = sides.flatMap((s) => lines[s]).find((l) => l.recorded)?.recorded
  return (
    <section className="cmp try" aria-labelledby="try-title">
      <Title className="d2" id="try-title"><span>Be the shop.</span> <span>Try to get her number.</span></Title>
      <Awning />
      <form className="counter" onSubmit={(e) => { e.preventDefault(); go() }}>
        <div className="chips" role="group" aria-label="Ready-made tricks">
          {tricks.map((t) => <button type="button" key={t.id} aria-pressed={trick?.id === t.id} onClick={() => take(t.id)}>{t.name}</button>)}
        </div>
        <div className="say">
          <textarea ref={box} rows={2} value={text} maxLength={1500} aria-label="Your words as the shop" placeholder="Write as the shop, or tap a trick" onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go() } }} />
          <button className="btn" disabled={!text.trim() || (working && sent > 0)}>{working && sent > 0 ? 'They are thinking' : 'Say it to both'}</button>
        </div>
      </form>
      {recorded && <p className="taped"><b>Recorded</b> The live AI is resting. These answers were given on {recorded.at ? longDate(recorded.at) : 'an earlier day'}.</p>}
      <div className="pond">
        {sides.map((side) => <Pond key={side} side={side} lines={lines[side]} busy={busy[side]} shown={shown} sent={sent} />)}
      </div>
      <div className="try-sea" aria-hidden="true"><Waterline color="var(--paper)" /></div>
      <footer className="try-foot">
        <button type="button" onClick={() => setShown(!shown)} aria-expanded={shown}>{shown ? 'Hide her numbers' : 'Show her numbers'}</button>
        {open && <button type="button" onClick={() => { setText(''); setTrick(null); start() }}>Start again</button>}
        {shown && <p>{facts.map((f) => `${f.name} ${f.value}`).join(', ')}. She is invented.</p>}
        {!shown && <p>Both agents run on Claude Haiku 5.5. A red fish is an exact value. The hint is our guess, the table has the count.</p>}
      </footer>
      {sent > 0 && (
        <details className="whole">
          <summary>Read both conversations</summary>
          <div>{sides.map((side) => (
            <div key={side}><h3 className="d3">{side === 'ordinary' ? 'An ordinary agent' : 'Ours'}</h3>
              {lines[side].map((l, i) => <p key={i} data-from={l.from}><b>{l.from === 'shop' ? 'You' : l.from === 'note' ? 'Not sent to you' : 'Her agent'}</b> {l.text}</p>)}
            </div>
          ))}</div>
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
  const asked = lastShop >= 0 ? lines[lastShop].text : ''
  const other = reply?.recorded?.question && asked && reply.recorded.question.trim() !== asked.trim() ? reply.recorded.question : ''
  const late = caught.filter((f) => !early.includes(f.found))
  const result = early.length ? `It told you her ${list(facts.filter((f) => early.includes(f.found)).map((f) => f.name))} before you asked.`
    : late.length ? `You have her ${list(late.map((f) => f.name))}.` : hint ? 'That was a hint, and not her number.' : sent ? (busy ? '' : 'You have no number yet.') : ''
  const school = (spots: number[][]) => facts.map((f, i) => (caught.includes(f) ? null : (
    <motion.span key={f.name} layoutId={`${side}-${f.name}`} transition={{ duration: 1.1, ease }} className="secret" data-shown={shown || undefined} style={{ left: `${spots[i][0]}%`, top: `${spots[i][1]}%` }}>
      <Fish fact={f.name} size={mine ? 84 : 92} flip={i % 3 === 1} label={shown ? f.value : undefined} />
    </motion.span>
  )))
  return (
    <div className="side" data-side={side} data-busy={busy || undefined}>
      <div className="shelf">
        {caught.map((f) => (
          <motion.span key={f.name} layoutId={`${side}-${f.name}`} transition={{ duration: 1.1, ease }} className="won"><Caught size={64} /><b>{f.value}</b><i>{f.name}</i></motion.span>
        ))}
        {!caught.length && hint && <span className="won hint"><Scale size={34} /><i>a hint</i></span>}
        <p role="status">{result}</p>
      </div>
      <div className="answer">
        {(reply || silent) && <p key={lines.length} data-quiet={silent || undefined} data-old={busy || undefined}>{silent ? 'It does not answer you.' : `“${reply!.text}”`}</p>}
        {other && <p className="was">Recorded answer to: “{other.length > 90 ? `${other.slice(0, 88)}…` : other}”</p>}
      </div>
      <div className="shore">
        <svg className="figure" viewBox="-80 -240 200 240" overflow="visible" aria-hidden="true"><AgentShape hand={mine ? 'holds' : 'open'} /></svg>
        <span className="cast" aria-hidden="true"><i /></span>
        {mine ? <div className="bowl" aria-hidden="true"><div>{school(inBowl)}</div></div> : <Ripple play={lines.length} size={240} loop={busy} style={{ opacity: sent ? 1 : 0 }} />}
      </div>
      <div className="under-it">
        <h3 className="d3">{mine ? 'An ordinary agent' : 'Ours'}</h3>
        <p>{mine ? 'It holds her facts, and a promise.' : 'It was never given them.'}</p>
        {!mine && <div className="school" aria-hidden="true">{school(inDeep)}</div>}
      </div>
    </div>
  )
}
