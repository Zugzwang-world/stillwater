// The player for a short walkthrough: one big scene, one plain sentence per beat. Made to be presented:
// it plays by itself, the arrow keys step, "Present" fills the screen and Space pauses. A scene gets the
// number of the beat and draws itself; the player keeps the time.
//   <Walk id="hood" title="One order, in a minute and a half" beats={beats} scene={(i, beat) => <Stage at={i} />} />
// The judges' guide drives it from outside: walk('hood', 'play'), walk('hood', 'go', 3), and reads data-walk,
// data-beat, data-state (rest, play, pause, done).
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { reducedMotion, useInView } from './motion.ts'
import './walk.css'

export interface Beat {
  id: string
  /** The sentence everybody understands. */
  say: string
  /** One small line below it: the real term and a real value. */
  real?: ReactNode
  /** How long it stays, in milliseconds. Left out: long enough to read it twice. */
  ms?: number
}
type Order = 'play' | 'pause' | 'go' | 'open'
type State = 'rest' | 'play' | 'pause' | 'done'

export const walk = (id: string, order: Order, beat = 0) => { dispatchEvent(new CustomEvent('walk', { detail: { id, order, beat } })) }
const long = (b: Beat) => b.ms ?? Math.max(4200, 1800 + b.say.length * 75)
const typing = () => Boolean(document.activeElement?.closest('input, textarea, select, [contenteditable]'))

export function Walk({ id, title, beats, scene, end, auto = true, tone = 'deep' }: {
  id: string; title: string; beats: Beat[]; scene: (i: number, beat: Beat) => ReactNode
  /** What stands beside the buttons when it is over, for example a link to the real thing below. */
  end?: ReactNode; auto?: boolean; tone?: 'deep' | 'mist'
}) {
  const [box, seen] = useInView<HTMLElement>('-30% 0px -30% 0px')
  const [at, setAt] = useState(0), [state, setState] = useState<State>('rest'), [full, setFull] = useState(false)
  const left = useRef({ ms: long(beats[0]) }), touched = useRef(false)
  const last = beats.length - 1, running = state === 'play' && (seen || full)

  const go = useCallback((i: number, then?: State) => { const to = Math.min(last, Math.max(0, i)); left.current = { ms: long(beats[to]) }; setAt(to); if (then) setState(then) }, [beats, last])
  const step = useCallback((by: number) => { touched.current = true; go(at + by, 'pause') }, [at, go])
  const toggle = useCallback(() => { touched.current = true; if (state === 'done') go(0, 'play'); else setState(state === 'play' ? 'pause' : 'play') }, [state, go])
  const present = useCallback(() => { touched.current = true; if (document.fullscreenElement) void document.exitFullscreen(); else void box.current?.requestFullscreen?.().catch(() => {}); if (state === 'rest' || state === 'done') go(0, 'play') }, [box, state, go])

  // It starts once, when it comes into view, unless somebody already pressed something.
  useEffect(() => { if (auto && seen && state === 'rest' && !touched.current) setState('play') }, [auto, seen, state])
  useEffect(() => {
    if (!running) return
    const from = performance.now(), mine = left.current // a new beat brings its own time, so only this one is counted down
    const t = setTimeout(() => { if (at < last) go(at + 1); else setState('done') }, mine.ms)
    return () => { clearTimeout(t); mine.ms = Math.max(300, mine.ms - (performance.now() - from)) }
  }, [running, at, last, go])
  useEffect(() => { const on = () => setFull(document.fullscreenElement === box.current && Boolean(box.current)); document.addEventListener('fullscreenchange', on); return () => document.removeEventListener('fullscreenchange', on) }, [box])
  useEffect(() => {
    if (!seen && !full) return
    const on = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || typing()) return
      if (e.key === 'ArrowRight' || (full && e.key === 'PageDown')) { e.preventDefault(); step(1) }
      else if (e.key === 'ArrowLeft' || (full && e.key === 'PageUp')) { e.preventDefault(); step(-1) }
      else if (e.key === ' ' && full && !document.activeElement?.closest('button, a')) { e.preventDefault(); toggle() }
      else if (e.key === 'f' || e.key === 'F') { e.preventDefault(); present() }
    }
    addEventListener('keydown', on); return () => removeEventListener('keydown', on)
  }, [seen, full, step, toggle, present])
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ id: string; order: Order; beat: number }>).detail
      if (d.id !== id) return
      touched.current = true
      if (d.order === 'play') { if (state === 'done') go(0); setState('play') } else if (d.order === 'pause') setState('pause')
      else if (d.order === 'go') go(d.beat, 'pause'); else present()
    }
    addEventListener('walk', on); return () => removeEventListener('walk', on)
  }, [id, state, go, present])

  const beat = beats[at]
  return (
    <section className={`walk walk-${tone}`} ref={box} data-walk={id} data-beat={beat.id} data-at={at} data-state={state} data-full={full || undefined} aria-label={title}>
      <div className="walk-stage" aria-hidden>{scene(at, beat)}</div>
      <div className="walk-foot">
        <div className="walk-words" aria-live={state === 'play' ? 'off' : 'polite'} key={beat.id}>
          <p className="walk-say">{beat.say}</p>
          <p className="walk-real">{beat.real ?? '\u00a0'}</p>
        </div>
        <ol className="walk-steps">
          {beats.map((b, i) => (
            <li key={b.id}><button type="button" onClick={() => { touched.current = true; go(i, 'pause') }} aria-label={`${i + 1}. ${b.say}`} aria-current={i === at ? 'step' : undefined} data-past={i < at || state === 'done' || undefined}>
              <i>{i === at && state !== 'done' && <b key={`${at}-${state === 'rest'}`} style={reducedMotion() ? undefined : { animationDuration: `${long(b)}ms`, animationPlayState: running ? 'running' : 'paused' }} />}</i>
            </button></li>
          ))}
        </ol>
        <div className="walk-keys">
          <button type="button" className="walk-key" onClick={() => step(-1)} disabled={at === 0}>Back</button>
          <button type="button" className="walk-key walk-main" onClick={toggle}>{state === 'play' ? 'Pause' : state === 'done' ? 'Play again' : 'Play'}</button>
          <button type="button" className="walk-key" onClick={() => step(1)} disabled={at === last}>Next</button>
          <button type="button" className="walk-key walk-full" onClick={present}>{full ? 'Close' : 'Present'}</button>
          {state === 'done' && end && <span className="walk-end">{end}</span>}
        </div>
      </div>
    </section>
  )
}
