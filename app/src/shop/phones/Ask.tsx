// The beginning: Ana talks to her AI. A number she says leaves her sentence and drops into her vault,
// before the rest goes on to her AI.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { facts } from '../../facts.ts'
import { AI } from '../../look/marks.tsx'
import { reducedMotion } from '../../look/motion.ts'
import { fillAna, pick, skipTalk, toVault, typeWord, type Flow } from '../flow.ts'
import { shortName } from '../layout.ts'
import { B } from '../steps.tsx'
import { Garment } from './Garment.tsx'
import { soundNote, stopListening, useVoice } from '../../voice/voice.ts'
import { choose, fits, flight, forgetTalk, getTalk, hearAna, letGo, listen, notHere, sayNumber, sayToAi, setSound, useTalk, type Said, type Thing } from './talk.ts'

/** She has chosen, so her vault opens with her facts in it. */
async function take(f: Flow) {
  if (!(await choose())) return
  pick('linen-shirt')
  if (!f.sealed) void fillAna()
  await skipTalk()
}
const onCard = (f: Flow, o: Thing) => { const t = getTalk(); return t.picked && t.mode ? undefined : o.contract ? take(f) : notHere(o) }

function Mic({ f, big }: { f: Flow; big?: boolean }) {
  const { mode } = useTalk(), voice = useVoice(), on = voice.state === 'listening'
  return (
    <button type="button" className="p-mic" data-guide="mic" data-big={big || undefined} data-on={on || undefined} disabled={(voice.state !== 'ready' && !on) || mode === 'thinking'} aria-label={on ? 'Stop listening' : 'Talk to your AI'} onClick={() => (on ? stopListening() : void listen(() => take(f)))}>
      <i aria-hidden="true" /><svg viewBox="0 0 48 48" aria-hidden="true"><rect x="17" y="6" width="14" height="24" rx="7" fill="currentColor" /><path d="M10 23 a14 14 0 0 0 28 0 M24 37 V43 M16 43 H32" fill="none" stroke="currentColor" strokeWidth="3.500" strokeLinecap="round" /></svg>
    </button>
  )
}

/** Words that come one after the other, about as fast as they are spoken. */
function Words({ text, from, ms }: { text: string; from: number; ms: number }) {
  return <>{text.split(/(?<=\s)/).map((w, i) => <span key={i} className="p-word" style={{ animationDelay: `${(from + i) * ms}ms` }}>{w}</span>)}</>
}
function Bubble({ line, gone }: { line: Said; gone: boolean }) {
  let words = 0
  const pieces = line.pieces ?? [{ kind: 'text' as const, text: line.text }], some = pieces.some((p) => p.kind === 'fact')
  return (
    <>
      <div className="p-line p-said" data-mine={line.who === 'ana' || undefined} data-who={line.who === 'ai' ? 'assistant' : line.who} data-line={line.id}>
        {line.who !== 'ana' && <b>{line.who === 'ai' ? 'Your AI' : 'Your phone'}{line.prepared && <i>Prepared answer</i>}</b>}
        <p aria-label={line.text}>{pieces.map((p, i) => {
          const from = words
          words += (p.kind === 'fact' ? p.said : p.text).trim().split(/\s+/).length
          return p.kind === 'fact' ? <mark key={i} data-gone={gone || undefined} style={{ animationDelay: `${from * line.ms}ms` }}><span>{p.said}</span></mark> : <Words key={i} text={p.text} from={from} ms={line.ms} />
        })}</p>
      </div>
      {some && gone && <div className="p-hears"><b>Your AI hears</b><p>{line.forAI}</p></div>}
    </>
  )
}

export function Ask({ f }: { f: Flow }) {
  const talk = useTalk(), voice = useVoice(), listening = voice.state === 'listening', end = useRef<HTMLDivElement>(null), [landed, setLanded] = useState<number[]>([])
  const shown = talk.lines.some((l) => l.cards)
  useEffect(() => { const b = end.current?.closest('.p-body'); b?.scrollTo({ top: b.scrollHeight, behavior: reducedMotion() ? 'auto' : 'smooth' }) }, [talk.lines.length, talk.coming.length > 0, voice.heard, talk.mode, talk.kept?.asks, landed.length])
  // The number itself travels: a copy leaves the bubble and falls into the tray of her vault.
  useLayoutEffect(() => {
    if (!talk.kept) return
    const { line } = talk.kept, phone = end.current?.closest<HTMLElement>('.p-phone'), tray = phone?.querySelector<HTMLElement>('[data-guide="vault-drop"]')
    const marks = [...(phone?.querySelectorAll<HTMLElement>(`[data-line="${line}"] mark`) ?? [])]
    if (phone && tray && !reducedMotion()) {
      const home = phone.getBoundingClientRect(), to = tray.getBoundingClientRect()
      marks.forEach((m, i) => {
        const at = m.getBoundingClientRect(), chip = document.createElement('span')
        chip.className = 'p-flying'; chip.textContent = m.textContent
        chip.style.left = `${at.left - home.left - phone.clientLeft}px`; chip.style.top = `${at.top - home.top - phone.clientTop}px`
        phone.append(chip)
        const x = Math.min(to.left + 118 + i * 46, to.right - at.width * .6 - 8) - at.left, y = to.top + to.height / 2 - at.top - at.height / 2
        chip.animate([
          { transform: 'none', easing: 'cubic-bezier(.3,0,.3,1)' }, { transform: `translate(${x * .1}px, -26px) scale(1.35)`, offset: .3, easing: 'cubic-bezier(.6,0,.8,.5)' },
          { transform: `translate(${x}px, ${y}px) scale(.6)`, opacity: 1, offset: .93 }, { transform: `translate(${x}px, ${y}px) scale(.5)`, opacity: 0 }], { duration: flight, delay: i * 90, fill: 'both' }).finished.finally(() => chip.remove())
      })
    }
    const timer = setTimeout(() => setLanded((all) => [...all, line]), reducedMotion() ? 0 : 160)
    return () => clearTimeout(timer)
  }, [talk.kept?.line])
  if (!talk.lines.length && !listening) return (
    <div className="p-hello">
      <AI of="ana" size={64} />
      <h2>What are you looking for?</h2>
      <Mic f={f} big />
      <p>{voice.state === 'ready' ? 'Press and talk' : 'Type below'}</p>
      <B at="hear-ana" go={() => hearAna(() => take(f))}>Hear Ana ask</B>
      <B kind="quiet" at="say-number" go={sayNumber}>What if she says a number?</B>
      <small>{soundNote(voice)}</small>
    </div>
  )
  return (
    <div className="p-chat p-asks" data-guide="talk" aria-live="polite">
      {talk.example && <p className="p-note">Example talk, written for this demo. Ana just moved to Chiang Mai.</p>}
      {talk.lines.map((l) => <div key={l.id} className="p-turn">
        <Bubble line={l} gone={landed.includes(l.id)} />
        {l.cards && <ul className="p-cards" data-guide="options">{l.cards.map((o, i) => (
          <li key={o.id} style={{ animationDelay: `${.5 + i * .18}s` }}>
            <button type="button" data-guide={`option-${o.id}`} disabled={talk.mode === 'thinking'} onClick={() => void onCard(f, o)}>
              <Garment shape={o.shape} tint={o.tint} /><b>{o.title}</b><span>{o.price} USDC</span><small>{o.shop}</small>{o.example && <small>example</small>}
            </button>
          </li>))}</ul>}
      </div>)}
      {listening && voice.heard && <div className="p-line p-said" data-mine data-who="ana"><p>{voice.heard}</p></div>}
      {talk.coming && <div className="p-line p-said" data-who="assistant"><b>Your AI</b><p>{talk.coming}</p></div>}
      {listening && !voice.heard && <p className="p-wait"><i /><i /><i /><span>Listening</span></p>}
      {talk.mode === 'thinking' && !talk.coming && <p className="p-wait"><i /><i /><i /><span>Your AI thinks</span></p>}
      {talk.kept?.asks && <Keep />}
      {talk.picked && !talk.mode && !listening && <div className="p-row"><B at="to-vault" go={() => take(f)}>Say what they may check</B></div>}
      {!talk.mode && !talk.kept && !shown && !listening && !talk.picked && <div className="p-row"><B kind="plain" at="hear-ana" go={() => hearAna(() => take(f))}>Hear Ana ask</B></div>}
      <div ref={end} />
    </div>
  )
}
function Keep() {
  const { kept } = useTalk(), mine = kept!.caught.filter(fits)
  return <div className="p-row">{mine.length > 0 && <B kind="fact" go={() => { mine.forEach((c) => (c.word ? typeWord(c.word, c.said) : toVault(c.fact!, c.value!))); letGo() }}>{mine.length > 1 ? 'Put them in my vault' : 'Put it in my vault'}</B>}<B kind="plain" go={letGo}>{kept!.caught.length > 1 ? 'Forget them' : 'Forget it'}</B></div>
}

/** Her vault, always in sight, and the line where she types instead of talking. */
export function AskFoot({ f }: { f: Flow }) {
  const talk = useTalk(), [text, setText] = useState('')
  const inside = ([1, 2, 3, 4] as const).filter((n) => f.typed[n])
  const waiting = talk.kept?.caught ?? []
  useEffect(() => () => forgetTalk(), [])
  return (
    <>
      <div className="p-tray" data-guide="vault-drop" data-full={waiting.length > 0 || undefined}>
        <svg width="22" height="24" viewBox="0 0 22 24" aria-hidden="true"><path d="M5 10 V7 a6 6 0 0 1 12 0 V10" fill="none" stroke="currentColor" strokeWidth="2.500" /><rect x="1" y="10" width="20" height="13" fill="currentColor" /></svg>
        <b>My vault</b>
        <span>{waiting.length ? waiting.map((c, i) => <em key={i} style={{ animationDelay: `${.85 + i * .09}s` }}>{c.name}</em>) : inside.length ? inside.map((n) => <em key={n}>{shortName[n] ?? facts[n].name}</em>) : 'Your AI cannot look inside'}</span>
      </div>
      <form className="p-type" onSubmit={(e) => { e.preventDefault(); const t = text.trim(); setText(''); if (t) void sayToAi(t, () => take(f)) }}>
        <input value={text} data-guide="say-text" aria-label="Type to your AI" placeholder="Or type here" maxLength={240} disabled={talk.mode === 'thinking'} onChange={(e) => setText(e.target.value)} />
        {text.trim() ? <button className="btn">Send</button> : talk.lines.length > 0 && <Mic f={f} />}
        <button type="button" className="s-quiet" aria-pressed={!talk.sound} onClick={() => setSound(!talk.sound)}>{talk.sound ? 'Mute' : 'Sound on'}</button>
        <B kind="quiet" go={skipTalk}>Skip</B>
      </form>
    </>
  )
}
