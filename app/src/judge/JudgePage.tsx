// The guided mode for judges: the real app in a frame above the water, and the guide in the water below it.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Mirror, Person } from '../layers/art.tsx'
import { Fish, type FactName } from '../look/Fish.tsx'
import { BuiltWith } from '../look/marks.tsx'
import { Ripple, Waterline } from '../look/Ripple.tsx'
import { Speaker } from '../listen/Listen.tsx'
import { getVoice, turn, useVoice } from '../listen/voice.ts'
import { countLine } from './evidence.ts'
import { attach, fit } from './hand.ts'
import { get, route, set, useTour } from './store.ts'
import { begin, close, decide, leave, pause, play, resume, step } from './tour.ts'
import { end, lenses, real, short, sources, start, stuck } from './words.ts'
import './judge.css'

const asked = () => location.hash.replace(/^#\/?judge\/?/, '')

const present = (from = 'ask') => void play(from, { quick: false, present: true, anew: true })

export default function Page() {
  // Inside the frame this page has one job: to open the stage. The app itself takes over from there.
  const inFrame = asked() === 'stage'
  useEffect(() => { if (inFrame) void import('./stage.ts') }, [inFrame])
  return inFrame ? null : <Guide />
}

function Guide() {
  const t = useTour()
  const list = route(t.quick, t.present)
  const now = list[t.at] ?? list[0]
  const running = t.phase !== 'start' && t.phase !== 'end'
  const views = useRef<(HTMLIFrameElement | null)[]>([])
  const frame = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    attach({ frame: frame.current! })
    begin(views.current as HTMLIFrameElement[])
    const size = new ResizeObserver(fit)
    size.observe(frame.current!)
    return () => { size.disconnect(); close() }
  }, [])

  // A link to one step starts there, and the "Judges" link in the bar goes back to the start.
  useEffect(() => {
    const read = () => { const id = asked(); if (!location.hash.startsWith('#/judge')) return; const [mode, from] = id.split('/'); if (mode === 'present') present(from); else if (id) void play(id, { quick: false, present: false, anew: true }); else leave() }
    if (asked()) read()
    addEventListener('hashchange', read)
    return () => removeEventListener('hashchange', read)
  }, [])

  // Turned on, the voice begins with the first step, or with the step that is on the screen, from its start.
  const { on } = useVoice(), heard = useRef(on)
  useEffect(() => {
    if (on === heard.current) return
    heard.current = on
    const { phase, at, quick, present } = get()
    if (!on || present || asked().startsWith('present')) return
    if (phase === 'start') void play('ask', { quick: false, present: false, anew: true })
    else if (phase !== 'end') void play(route(quick)[at].id)
  }, [on])

  // The presenter's path has the screen for itself.
  const shows = t.present && running
  useEffect(() => { document.documentElement.classList.toggle('presenting', shows); return () => document.documentElement.classList.remove('presenting') }, [shows])

  // Keys work on this page and inside the frame. A real press inside the frame means: I will drive.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      const on = e.target as HTMLElement | null
      const typing = on?.matches?.('input, textarea, select, [contenteditable]')
      const presses = on?.matches?.('button, a, summary, [role=button], [role=radio]')
      const phase = document.querySelector('.judge')?.getAttribute('data-phase')
      const panel = document.querySelector('.j-panel')
      if (e.key === 'Escape') { if (panel) set({ open: undefined }); else if (phase !== 'start') leave(); return }
      if (typing || panel) return
      if (e.key === 'p' || e.key === 'P') { e.preventDefault(); present(); return }
      if (phase === 'start') return
      if (e.key === ' ' && !presses) { e.preventDefault(); if (phase === 'paused' && !document.querySelector('.judge[data-present]')) resume(); else step(1) }
      else if (e.key === 'n' || e.key === 'N') { e.preventDefault(); step(1, true) } // straight to the next stop, past the rest of a walkthrough
      else if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); step(1) } // a hand-held clicker sends PageDown
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); step(-1) }
    }
    const onPress = (e: Event) => { if (e.isTrusted) pause(true) }
    const inside = (e: Event) => { const w = (e.currentTarget as HTMLIFrameElement).contentWindow; w?.addEventListener('keydown', onKey, true); w?.addEventListener('pointerdown', onPress, true) }
    const both = [...views.current]
    both.forEach((v) => v?.addEventListener('load', inside))
    addEventListener('keydown', onKey)
    return () => { removeEventListener('keydown', onKey); both.forEach((v) => v?.removeEventListener('load', inside)) }
  }, [])

  return (
    <main className="judge" data-phase={t.phase} data-busy={t.busy || undefined} data-present={shows || undefined} data-walks={(shows && ['hood', 'attack'].includes(now.id)) || undefined} data-step={now.id}>
      <div className="j-air">
        <Start hidden={t.phase !== 'start'} />
        <div className="j-stage" inert={!running}>
          <div className="j-rim">
            <Source />
            <button className="j-real" onClick={() => set({ open: t.open === 'real' ? undefined : 'real' })} aria-expanded={t.open === 'real'}>{real.title}</button>
          </div>
          <div className="j-frame" ref={frame}>
            {[0, 1].map((i) => <iframe key={i} ref={(e) => { views.current[i] = e }} data-front={t.front === i || undefined} inert={t.front !== i} title={t.front === i ? 'The Stillwater app' : 'The next step'} />)}
          </div>
        </div>
        {t.phase === 'end' && <><i className="j-sun" /><p className="d1 j-end-above">{end.above}</p></>}
      </div>

      <div className="j-water under">
        <Waterline color="var(--on-water)" />
        {running && <Map />}
        {running && <Desk say={t.say ?? (t.quick ? short[now.id] ?? now.say : now.say)} />}
        {t.phase === 'start' && <StartWater />}
        {t.phase === 'end' && <End />}
      </div>

      {t.open === 'evidence' && t.evidence && <Panel title={t.evidence.title}><EvidenceBody /></Panel>}
      {t.open === 'real' && <Panel title={real.title}><Real /></Panel>}
      <Hand />
    </main>
  )
}

// ---------------------------------------------------------------- the start

function Start({ hidden }: { hidden: boolean }) {
  return (
    <div className="j-start" inert={hidden}>
      <p className="j-proto">{start.proto}</p>
      <h1 className="d1">{start.title}</h1>
      <p className="d1 j-mirror" aria-hidden="true">{start.title}</p>
    </div>
  )
}
type Rest = [FactName, x: number, y: number, size: number, flip?: boolean]
const Shoal = ({ of, name = '' }: { of: Rest[]; name?: string }) => (
  <div className={`j-shoal ${name}`} aria-hidden="true">
    {of.map(([fact, x, y, size, flip], i) => <span key={fact} style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${-i * 1.7}s` }}><Fish fact={fact} size={size} flip={flip} /></span>)}
  </div>
)
/** The fish come to the button that is looked at: a small school in the free water beside it, noses to the button. */
function gather(to: Element | null, go: HTMLElement) {
  const shoal = go.parentElement!.querySelector<HTMLElement>('.j-shoal')
  if (!shoal) return
  const sea = shoal.getBoundingClientRect(), column = go.getBoundingClientRect(), goal = to?.getBoundingClientRect()
  const fromLeft = column.left + column.width / 2 > innerWidth / 2
  const level = goal && goal.top + goal.height / 2 - sea.top
  const high = fromLeft && level !== undefined && level < 90 // at the surface, so the school hangs below its first fish
  const lead = level === undefined ? undefined : high ? 46 : level + (fromLeft ? 0 : 52)
  ;[...shoal.children].forEach((e, i) => {
    const fish = e as HTMLElement, [, , , size, flip] = resting[i]
    const [row, lane] = (high ? [[0, 0], [1.15, .1], [.75, .95], [2.1, 1.5], [1.75, .85], [2.3, .2]] : [[0, 0], [1, -.72], [1, .8], [2, 1.7], [2, .1], [3, -.6]])[i]
    const x = goal && (fromLeft ? column.left - 34 - size / 2 - row * 112 : goal.right + 26 + size / 2 + row * 26) - sea.left
    const y = lead === undefined ? undefined : lead + lane * (fromLeft ? 80 : 104)
    fish.style.setProperty('--gx', `${x === undefined ? 0 : x - fish.offsetLeft}px`)
    fish.style.setProperty('--gy', `${y === undefined ? 0 : y - fish.offsetTop}px`)
    fish.style.setProperty('--face', goal && fromLeft === Boolean(flip) ? '-1' : '1')
  })
}
const resting: Rest[] = [
  ['chest', 46, 60, 156], ['waist', 24, 80, 126, true], ['shoulders', 62, 84, 116], ['PIN', 36, 88, 84], ['sleeve', 9, 66, 104], ['birthday', 84, 88, 128, true],
]
function StartWater() {
  const t = useTour(), { busy, quick } = t
  const go = useRef<HTMLDivElement>(null)
  const near = (e: { target: EventTarget }) => gather((e.target as Element).closest('button, a'), go.current!)
  const away = () => gather(null, go.current!)
  return (
    <>
      <div className="j-go" ref={go} onPointerOver={near} onPointerLeave={away} onFocus={near} onBlur={away}>
        <div className="j-two">
          <button className="btn fact j-show" onClick={() => void play('ask', { quick: false, present: false, anew: true })} aria-busy={busy && !quick && !t.present}>{busy && !quick && !t.present ? start.opening : start.go}</button>
          <button className="btn plain j-hear" onClick={() => { if (getVoice().on) void play('ask', { quick: false, present: false, anew: true }); else turn(true) }}><Speaker size={22} />{start.hear}</button>
          <a className="btn light j-use" href="#/shop">{start.use}</a>
        </div>
        <button className="j-link" onClick={() => void play('rule', { quick: true, present: false, anew: true })} aria-busy={busy && quick}>{busy && quick ? start.opening : start.quick}</button>
        <button className="j-link j-wide" onClick={() => present()} aria-busy={busy && t.present}>{busy && t.present ? start.opening : start.present}</button>
        {__FILM__.there && <a className="j-link" href="#/film">{start.film}</a>}
        <p className="j-keys"><span>{start.keys}</span><span>{start.touch}</span></p>
        <BuiltWith className="j-built" />
      </div>
      <Shoal of={resting} />
    </>
  )
}

// ---------------------------------------------------------------- the water below the app

/** A button clicked with the mouse lets go of the keys, or Space would press it again. With the keyboard it keeps them. */
const release = (e: { detail: number; currentTarget: HTMLElement }) => { if (e.detail) e.currentTarget.blur() }

/** The waterline is the map. Each step is a float on it, and one of her facts swims along below. */
function Map() {
  const t = useTour()
  const list = route(t.quick, t.present)
  const at = (i: number) => ((i + 0.5) / list.length) * 100
  const now = list[t.at]
  // The fish leaps from mark to mark, and lands with a splash.
  const [hop, setHop] = useState({ to: t.at, back: false, n: 0 })
  if (hop.to !== t.at) setHop({ to: t.at, back: t.at < hop.to, n: hop.n + 1 })
  return (
    <nav className="j-map" aria-label="Steps">
      <span className="j-swim" style={{ '--at': `${at(t.at)}%` } as CSSProperties} aria-hidden="true"><span key={hop.n} className={hop.n ? 'j-leap' : undefined} data-back={hop.back || undefined}><Fish fact="chest" size={46} flip={hop.back} /></span></span>
      {hop.n > 0 && <span key={`splash${hop.n}`} className="j-splash" style={{ left: `${at(hop.to)}%` }} aria-hidden="true"><Ripple size={76} color="var(--on-water)" /><i /><i /><i /><i /></span>}
      {list.map((s, i) => (
        <button key={s.id} style={{ left: `${at(i)}%` }} data-lens={s.lens} data-done={t.passed.includes(s.id) || undefined} aria-current={i === t.at ? 'step' : undefined}
          aria-label={s.say} title={s.say} onClick={(e) => { release(e); void play(s.id) }}><i /></button>
      ))}
      <p key={now.lens} className="j-lens">{lenses[now.lens]}</p>
    </nav>
  )
}

function Desk({ say }: { say: string }) {
  const t = useTour()
  const now = route(t.quick, t.present)[t.at]
  const paused = t.phase === 'paused'
  const lost = t.phase === 'stuck'
  return (
    <div className="j-desk">
      <p className="d2 j-say" data-long={say.length > 44 || undefined} key={t.again ? 'again' : paused || lost ? t.phase : say} aria-live="polite">{t.again ? stuck.once : lost ? stuck.say : paused ? (t.took ? 'You are driving.' : 'Paused.') : say}</p>
      <div className="j-hands">
        {lost
          ? <><button className="btn fact" autoFocus onClick={() => decide(false)}>{stuck.again}</button><button className="btn plain" onClick={() => decide(true)}>{stuck.skip}</button></>
          : (t.waits || t.took) && t.present ? <button className="btn fact j-next" onClick={() => step(1)}>Next</button>
          : paused
          ? <button className="btn fact" autoFocus onClick={resume}>Continue</button>
          : t.present && now.id === 'ask' && !t.source && !t.busy ? <button className="btn fact j-next" onClick={() => step(1)}>{start.example}</button>
          : now.proof === '' ? null
          : <button className="btn plain j-open" disabled={!t.evidence} onClick={() => set({ open: 'evidence' })}>{now.proof || 'Evidence'}</button>}
        <div className="j-steps">
          <button aria-label="Back" disabled={t.at === 0} onClick={(e) => { release(e); step(-1) }}><svg viewBox="0 0 24 24"><path d="M16 4 L7 12 L16 20 Z" /></svg></button>
          <button aria-label={paused ? 'Continue' : 'Pause'} onClick={(e) => { release(e); if (paused) resume(); else pause() }}><svg viewBox="0 0 24 24">{paused ? <path d="M7 4 L19 12 L7 20 Z" /> : <path d="M6 5 H10 V19 H6 Z M14 5 H18 V19 H14 Z" />}</svg></button>
          <button aria-label="Next" onClick={(e) => { release(e); step(1) }}><svg viewBox="0 0 24 24"><path d="M8 4 L17 12 L8 20 Z" /></svg></button>
        </div>
      </div>
    </div>
  )
}

/** Who gave what is on screen now: her device, the contract, Claude, or something simulated. */
function Source() {
  const { source, busy } = useTour()
  if (busy) return <span className="j-wait" role="status">{stuck.wait}</span> // seen only when it takes long
  if (!source) return <span />
  return <span className="j-source" key={source} data-source={source} role="status"><i />{sources[source]}</span>
}

// ---------------------------------------------------------------- panels

function Panel({ title, children }: { title: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => { const was = document.activeElement as HTMLElement | null; box.current?.focus({ preventScroll: true }); return () => was?.focus?.({ preventScroll: true }) }, [])
  return (
    <>
      <div className="j-veil" onClick={() => set({ open: undefined })} />
      <div className="j-panel" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={box}>
        <header><h2 className="d3">{title}</h2><button onClick={() => set({ open: undefined })}>Close</button></header>
        {children}
      </div>
    </>
  )
}
function EvidenceBody() {
  const { evidence } = useTour()
  if (!evidence) return null
  return (
    <>
      <dl>{evidence.rows.map((r) => <div key={r.k} data-tone={r.tone}><dt>{r.k}</dt><dd>{r.v}{r.code && <code>{r.code}</code>}</dd></div>)}</dl>
      {evidence.long && <details><summary>{evidence.long.name}</summary><pre>{evidence.long.text}</pre></details>}
      {evidence.foot && <p className="j-foot">{evidence.foot}</p>}
    </>
  )
}
/** What it says about Claude depends on the answers that really came in this tour. */
function Real() {
  const { live, taped } = useTour()
  const [is, not] = taped && !live ? [real.real, [real.claude.taped, ...real.simulated]] : [[...real.real, real.claude[live ? (taped ? 'both' : 'live') : 'none']], real.simulated]
  return (
    <div className="j-both">
      <section><h3>Real</h3><ul>{is.map((x) => <li key={x}>{x}</li>)}</ul></section>
      <section data-simulated><h3>{taped && !live ? 'Simulated or recorded' : 'Simulated'}</h3><ul>{not.map((x) => <li key={x}>{x}</li>)}</ul></section>
    </div>
  )
}

// ---------------------------------------------------------------- the end

/** Her facts in the deep, where they were at the start. They keep clear of the words on the left. */
const kept: Rest[] = [
  ['chest', 62, 33, 132], ['waist', 92, 42, 112, true], ['shoulders', 69, 65, 106], ['birthday', 91.5, 78, 122, true], ['PIN', 80.4, 87, 76], ['sleeve', 57, 86, 96],
]
function End() {
  const { busy, quick } = useTour()
  // The short version leaves the attack out, so its count stands here.
  const [count, setCount] = useState('')
  useEffect(() => { if (quick) void countLine().then(setCount, () => {}) }, [quick])
  return (
    <>
    <Shoal of={kept} name="j-kept" />
    <svg className="j-ana" viewBox="-60 -182 120 364" aria-hidden="true">
      <Mirror depth={172} squash={1}><Person ai /></Mirror>
      <path d="M-26 -8 V5 M26 -8 V5" stroke="var(--water)" strokeWidth="5" />
      <g transform="translate(0 -10)"><Person /></g>
      <rect x="-36" y="-14" width="72" height="8" fill="var(--ink)" />
    </svg>
    <div className="j-end" data-counted={quick || undefined}>
      <p className="d1">{end.below}</p>
      {count && <p className="j-count">{count}</p>}
      <nav aria-label="Look further">
        {end.links.map(([to, name]) => <a key={to} href={to} {...(to.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})}>{name}</a>)}
      </nav>
      <BuiltWith className="j-built" />
      <div className="j-last">
        <button className="btn fact" onClick={() => void play('ask', { quick: false, present: false, anew: true })} aria-busy={busy}>{busy ? start.opening : end.again}</button>
        <a className="btn plain" href="#/shop">{end.drive}</a>
      </div>
    </div>
    </>
  )
}

function Hand() {
  const hand = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLElement>(null)
  useLayoutEffect(() => attach({ hand: hand.current!, ring: ring.current! }) && undefined, [])
  return (
    <div className="j-hand" ref={hand} data-on="false" aria-hidden="true">
      <i ref={ring} />
      <svg width="46" height="58" viewBox="0 0 46 58">
        <path d="M10 3 L17 3 L19 6 L19 24 L22 22 L27 23 L29 26 L33 25 L37 27 L38 30 L42 31 L44 35 L43 45 L38 55 L18 55 L13 47 L3 36 L3 31 L7 30 L10 32 Z" fill="var(--paper)" stroke="var(--ink)" strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M19 24 V33 M28.5 26 V33 M37.5 30 V35" stroke="var(--ink)" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <path d="M17 49.5 H40.6 L38 55 L18 55 Z" fill="var(--agent)" stroke="var(--ink)" strokeWidth="2.6" strokeLinejoin="round" />
      </svg>
    </div>
  )
}
