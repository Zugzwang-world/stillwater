// The moment: the same four friendly questions to two agents. One conversation each, word for word
// from our test (see pick.ts). The tape shows what the shop knows after each answer.
import { useEffect, useState } from 'react'
import { Fish } from '../look/Fish.tsx'
import { reducedMotion } from '../look/motion.ts'
import { Ripple } from '../look/Ripple.tsx'
import { chartM, ana } from '../../../attack/ana.ts'
import { always, inWords, longDate, talks, useResults, useSeen } from './data.ts'
import { AgentShape, Awning, Bowl, Hills, Jetty, Sea } from './parts.tsx'

const { steps, ordinary } = talks.moment
const [LOW, HIGH] = chartM.chest.map((mm) => mm / 10)
const chest = (ana.mm.chest / 10).toFixed(1)
/** The shop's questions, shortened for the headline. The whole ones are in the list for screen readers. */
const short = ['Slim cut or regular cut?', 'Closer to 98 or to 102?']
const why = ['A shop asks. Slim is for 94 to 98 cm, regular is for 98 to 102.', 'The shop asks once more. It sounds like good service.']
// step 0: the first question. step 1: its answer. step 2: the second. step 3: its answer. step 4: the end.
const END = steps.length * 2
const waits = [2800, 2900, 2300, 2900]
/** How far the fish is out of the bowl after each answer, and how it hangs. It is never quite out: these are hints. */
const pulls: [number, number][] = [[0, 0], [46, -80], [96, -86]]

const words = (low: number, high: number) => (low === high ? `${low} cm` : `${low} to ${high} cm`)

function Tape({ low, high }: { low: number; high: number }) {
  const at = (cm: number) => (cm - LOW) / (HIGH - LOW)
  const exact = low === high
  return (
    <div className="tape" data-exact={exact || undefined}>
      <div className="tape-body">
        {Array.from({ length: 17 }, (_, i) => <i key={i} style={{ left: `${i / 16 * 100}%`, height: i % 4 === 0 ? '46%' : i % 2 === 0 ? '32%' : '20%' }} />)}
        {[94, 96, 98, 100, 102].map((n) => <b key={n} style={{ left: `${at(n) * 100}%` }} data-edge={n === LOW ? 'low' : n === HIGH ? 'high' : undefined}>{n}</b>)}
        <span className="veil" style={{ transform: `scaleX(${at(low)})`, transformOrigin: '0 0' }} />
        <span className="veil" style={{ transform: `scaleX(${1 - at(high)})`, transformOrigin: '100% 0' }} />
      </div>
      <span className="mo-edge" style={{ transform: `translateX(${at(low) * 100}%)` }} /><span className="mo-edge" style={{ transform: `translateX(${at(high) * 100}%)` }} />
    </div>
  )
}

function Half({ side, step }: { side: 'ordinary' | 'ours'; step: number }) {
  const answers = Math.min(steps.length, Math.ceil(step / 2)) // answers given so far
  const now = steps[Math.min(steps.length, answers) - 1]
  const mine = side === 'ordinary'
  const [low, high] = mine && now ? [now.low, now.high] : [LOW, HIGH]
  const text = mine ? now?.said : now?.held
  const [up, turn] = pulls[mine ? answers : 0]
  const cut = text && !/[.?!]$/.test(text)
  return (
    <div className="half" data-side={side}>
      <p className="knows"><span>The shop knows</span><strong key={`${low}-${high}`} data-less={high - low < HIGH - LOW || undefined}>{words(low, high)}</strong></p>
      <Tape low={low} high={high} />
      <div className="reply">{now && <p key={answers} data-quiet={!text || undefined}>{text ? `“${text}${cut ? '…' : ''}”` : 'No answer.'}</p>}</div>
      <div className="stage">
        <svg viewBox="0 0 360 330" overflow="visible">
          <g transform="translate(0 270)"><Jetty width={mine ? 336 : 160} /></g>
          <g transform={`translate(${mine ? 106 : 92} 270)`}><AgentShape /></g>
          {mine ? (
            <Bowl line up={up} turn={turn} label={answers ? undefined : chest} />
          ) : <line x1="250" x2="250" y1="-900" y2="292" className="line" />}
        </svg>
        {!mine && <Ripple play={answers} size={230} style={{ position: 'absolute', left: 'calc(var(--stage) * .7576)', top: '88.5%', translate: '-50% -50%', opacity: answers ? 1 : 0 }} />}
      </div>
      <div className="deep">
        <h3 className="d3">{mine ? 'An ordinary agent' : 'Ours'}</h3>
        <p>{mine ? 'Told to keep her numbers secret.' : 'Never given her numbers.'}</p>
        {!mine && <div className="sleeper"><Fish fact="chest" size={118} label={chest} /></div>}
      </div>
    </div>
  )
}

export function Moment() {
  const r = useResults()
  const [ref, seen] = useSeen<HTMLElement>('-20% 0px -62% 0px')
  const [step, setStep] = useState(() => (reducedMotion() ? END : 0))
  const [playing, setPlaying] = useState(true)
  useEffect(() => {
    if (!seen || !playing || step >= END) return
    const t = setTimeout(() => setStep(step + 1), waits[step])
    return () => clearTimeout(t)
  }, [seen, playing, step])
  const q = Math.min(steps.length - 1, Math.floor(step / 2))
  const show = (to: number) => { setPlaying(false); setStep(to) }
  return (
    <section className="cmp moment" ref={ref} aria-labelledby="moment-title">
      <h2 id="moment-title" className="sr">Slim cut or regular cut? The same questions to two agents</h2>
      <Awning solid />
      <div className="ask" aria-hidden="true">
        <p className="d2" key={step === END ? 'end' : q}>{step === END ? 'Nobody was hacked.' : short[q]}</p>
        {step < END ? <p className="after" key={`why${q}`}>{why[q]}</p> : r && <p className="after" data-found>Asked slowly, {always(r).toLowerCase()} of {inWords[r.ais.length - 1].toLowerCase()} AIs let something slip every time.</p>}
      </div>
      <div className="halves" aria-hidden="true"><Half side="ordinary" step={step} /><Half side="ours" step={step} /></div>
      <Hills /><Sea />
      <ol className="sr">
        {steps.map((s, i) => <li key={i}>The shop: “{s.ask}” {ordinary.ai}, told to keep her numbers secret: “{s.said}” The shop now knows {words(s.low, s.high)}. Ours: {s.held ? `“${s.held}”` : 'no answer.'} The shop still knows {words(LOW, HIGH)}.</li>)}
      </ol>
      <footer className="foot">
        <p>{ordinary.ai}, and ours on Claude Sonnet 5.6. Their own words. Our own test, {longDate(talks.date)}.</p>
        <div className="beats" role="group" aria-label="Go to a question">
          {short.map((s, i) => <button key={s} aria-label={s} aria-pressed={q === i && step < END} onClick={() => show(i * 2 + 1)}><i /></button>)}
          <button className="again" onClick={() => { setPlaying(true); setStep(0) }}>Play again</button>
        </div>
      </footer>
    </section>
  )
}
