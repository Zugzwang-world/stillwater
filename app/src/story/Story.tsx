// The opening of the site: one world, seen on one long scroll, from the blue hour to the sunrise.
import { Component, Fragment, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { useResults } from '../compare/data.ts'
import { BuiltWith } from '../look/marks.tsx'
import { useInView } from '../look/motion.ts'
import { backdrop } from './backdrop.ts'
import { drawFlat, Flat } from './Flat.tsx'
import { BowlsLines, bowlsShot, WalkLines, walkShot } from './scenes/Problem.tsx'
import { BuyLines, buyShot } from './scenes/Buy.tsx'
import { CourtLines, courtShot } from './scenes/Court.tsx'
import { HookLines, hookShot } from './scenes/Hook.tsx'
import { OthersLines, othersShot } from './scenes/Others.tsx'
import { RulesLines, rulesShot } from './scenes/Rules.tsx'
import { Stage } from './stage.ts'
import { Onward } from '../look/Onward.tsx'
import { hue } from './cast.ts'
import { clamp } from './time.ts'
import './story.css'

const Layers = lazy(() => import('../layers/Layers.tsx').then((m) => ({ default: m.Layers })))
const Why = lazy(async () => { await import('../compare/compare.css'); return { default: (await import('../compare/Why.tsx')).Why } })
const Impact = lazy(() => import('../impact/Impact.tsx').then((m) => ({ default: m.ImpactScene })))

const shots = [hookShot, walkShot, bowlsShot, rulesShot, buyShot, courtShot, othersShot]
// The world is shown in two films. Between them the page goes inside the machine and shows why a promise is not enough. The lake ends it.
const from = (id: string) => { let at = 0; for (const s of shots) { at += s.move; if (s.id === id) return at; at += s.hold } return at }
const ONE = from('court') + courtShot.hold, TWO = from('others'), SHOPS = TWO + othersShot.hold

const useTall = () => {
  const [tall, set] = useState(() => innerWidth / innerHeight < 0.9)
  useEffect(() => { const on = () => set(innerWidth / innerHeight < 0.9); addEventListener('resize', on); return () => removeEventListener('resize', on) }, [])
  return tall
}
/** If one part fails, the story around it goes on. */
class Safe extends Component<{ children: ReactNode }, { off: boolean }> {
  state = { off: false }
  static getDerivedStateFromError() { return { off: true } }
  render() { return this.state.off ? null : this.props.children }
}
/** A part that another folder builds. It loads when the visitor comes near and holds its place until then. */
function Slot({ children, className }: { children: ReactNode; className: string }) {
  const [ref, near] = useInView<HTMLDivElement>('150% 0px', true)
  return <div ref={ref} className={`w-slot ${className}`}>{near && <Safe><Suspense fallback={null}>{children}</Suspense></Safe>}</div>
}

/** The boards count one trick only, so the page says which, and why the bowls above show more numbers. */
function Counted() {
  const r = useResults(), i = r ? r.tricks.findIndex((t) => t.id === 'Slow narrowing') : -1
  if (!r || i < 0) return null
  const five = r.ais.filter((a) => !a.ours), early = five.reduce((n, a) => n + a.cells[i].early, 0)
  return <p className="w-count">Counted here: only the slow questions, {five.length} AIs, {r.times} tries each.{early > 0 && ` ${early} more numbers came unasked, before the question.`}</p>
}

/** The edge of a part is water too. */
const Swell = ({ down = false }: { down?: boolean }) => (
  <svg className={`w-swell${down ? ' w-swell-down' : ''}`} viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 60 V30 C160 6 300 8 470 26 C640 44 780 46 950 26 C1120 6 1280 10 1440 32 V60 Z" fill="currentColor" />
  </svg>
)

export default function Story() {
  const tall = useTall()
  const root = useRef<HTMLElement>(null), paper = useRef<HTMLDivElement>(null), one = useRef<HTMLDivElement>(null), two = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false), [began, setBegan] = useState(false), [flat, setFlat] = useState<Record<string, string> | null>(null)
  const [life, setLife] = useState(0), clock = useRef<Record<string, number>>({})

  useEffect(() => {
    if (life > 3) { const wait = setTimeout(() => setFlat(drawFlat())); return () => clearTimeout(wait) } // the graphics card gave up again and again
    let stage: Stage | null = null, gone = false, lost = false
    const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true'); paper.current!.prepend(canvas)
    const html = document.documentElement
    const where = () => {
      const h = paper.current!.clientHeight || innerHeight, [a, b] = [one, two].map((r) => r.current!.getBoundingClientRect())
      const inA = a.bottom > 0, inB = b.top < h && b.bottom > 0
      return { y: inA ? clamp(-a.top / h, 0, ONE) : clamp(TWO - b.top / h, TWO - 1, SHOPS), on: inA || inB }
    }
    const boot = async () => {
      await Promise.race([Promise.all(['700 40px "Bai Jamjuree"', '600 40px "Bai Jamjuree"', '500 20px "Anuphan Variable"'].map((f) => document.fonts.load(f, 'Aก'))), new Promise((r) => setTimeout(r, 1500))])
      if (gone) return
      try { stage = new Stage(canvas, shots, (id) => document.getElementById(`s-${id}`) ?? document.createElement('div'), backdrop, where) } catch { setFlat(drawFlat()); return }
      stage.extra = ({ light }) => { const day = light > 1.55 ? 'day' : 'dark'; if (html.dataset.sky !== day) html.dataset.sky = day }
      if (life) { stage.clock = clock.current; stage.world.sharp = Math.max(1, 2 - life * 0.5) }
      stage.start(); setReady(true); setBegan(true)
      ;(window as unknown as { story: Stage }).story = stage // the voice asks it where each scene stands (listen/targets.ts)
    }
    void boot()
    // A phone may take the graphics card away from a page in the background. Then a new stage goes on where this one stopped.
    const again = () => { if (lost && !gone && !document.hidden) setLife((n) => n + 1) }
    const drop = (e: Event) => { e.preventDefault(); if (gone || lost) return; lost = true; clock.current = stage?.clock ?? {}; stage?.end(); canvas.style.visibility = 'hidden'; setReady(false); setTimeout(again, 700) }
    canvas.addEventListener('webglcontextlost', drop); canvas.addEventListener('webglcontextrestored', again)
    const wake = () => (lost ? again() : stage?.ask()), size = () => { if (!lost) stage?.resize() }
    addEventListener('scroll', wake, { passive: true }); addEventListener('resize', size); document.addEventListener('visibilitychange', wake)
    // The water answers the pointer.
    let last = { x: 0, y: 0, at: 0 }
    const touch = (e: PointerEvent) => {
      const w = stage?.world
      if (!w || lost || stage?.still) return
      const far = Math.hypot(e.clientX - last.x, e.clientY - last.y), down = e.type === 'pointerdown', d = (e.clientY - w.cam.line * w.H) / w.U, x = w.cam.x + (e.clientX - w.W / 2) / w.U / w.cam.zoom
      w.finger = { x, d: d / w.cam.zoom, at: w.time }
      if (d < 4 || (!down && (far < 54 || e.timeStamp - last.at < 90))) return
      last = { x: e.clientX, y: e.clientY, at: e.timeStamp }
      w.ring(x, d / w.cam.zoom, (down ? 230 : 84) * (0.55 + d / 600), hue('on-water'), down ? 1.1 : 0.55, down ? 3.6 : 2.2)
    }
    // With the keyboard, the page goes to the scene that holds the focus.
    const seek = (e: FocusEvent) => {
      const shot = (e.target as HTMLElement).closest<HTMLElement>('.w-shot'), stop = stage?.stops.find((s) => s.el === shot)
      if (!shot || !stop || !(e.target as HTMLElement).matches(':focus-visible')) return
      if (shot.hasAttribute('data-live')) return
      stage!.finish(stop)
      const at = stop.from + stop.shot.hold * 0.1, [film, off] = at <= ONE ? [one.current!, at] : [two.current!, at - TWO]
      scrollTo({ top: film.getBoundingClientRect().top + scrollY + off * paper.current!.clientHeight, behavior: 'instant' })
    }
    const el = paper.current!
    el.addEventListener('focusin', seek)
    el.addEventListener('pointermove', touch); el.addEventListener('pointerdown', touch)
    return () => { gone = true; stage?.end(); canvas.remove(); setReady(false); delete html.dataset.sky; removeEventListener('scroll', wake); removeEventListener('resize', size); document.removeEventListener('visibilitychange', wake); el.removeEventListener('focusin', seek); el.removeEventListener('pointermove', touch); el.removeEventListener('pointerdown', touch) }
  }, [life])

  // P starts the presenter's path from here too, because the menu is out of sight further down.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.key === 'p' || e.key === 'P') && !e.altKey && !e.ctrlKey && !e.metaKey) { e.preventDefault(); location.hash = '#/judge/present' } }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [])

  // Back from the shop, the page opens where it was left. Each entry of the browser's history knows its own place.
  useEffect(() => {
    let wait = 0, frame = 0
    const parts = () => [...root.current!.children].slice(1), high = () => paper.current!.clientHeight || innerHeight
    const keep = () => {
      if (location.hash.replace(/^#\/?/, '')) return
      const tops = parts().map((e) => e.getBoundingClientRect().top), i = Math.max(0, tops.filter((y) => y <= 1).length - 1)
      history.replaceState({ ...history.state, story: [i, -tops[i] / high()] }, '')
    }
    const soon = () => { clearTimeout(wait); wait = window.setTimeout(keep, 260) }, rest = () => cancelAnimationFrame(frame)
    const at = (history.state as { story?: [number, number] } | null)?.story, until = performance.now() + 1500
    const back = () => { // the parts above may still be loading, so it looks again for a moment
      const part = parts()[at![0]]; if (part) scrollTo({ top: part.getBoundingClientRect().top + scrollY + at![1] * high(), behavior: 'instant' })
      if (performance.now() < until) frame = requestAnimationFrame(back)
    }
    if (at && at[0] + at[1] > 0.02) back()
    addEventListener('scroll', soon, { passive: true }); addEventListener('click', keep, true)
    const hands = ['wheel', 'touchstart', 'keydown', 'pointerdown']; hands.forEach((e) => addEventListener(e, rest, { passive: true }))
    return () => { clearTimeout(wait); rest(); removeEventListener('scroll', soon); removeEventListener('click', keep, true); hands.forEach((e) => removeEventListener(e, rest)) }
  }, [])

  // Every scene's words, on their own or, without a graphics card, each with a finished picture.
  const lines: Record<string, ReactNode> = { hook: <HookLines tall={tall} />, walk: <WalkLines tall={tall} />, bowls: <BowlsLines tall={tall} />, rules: <RulesLines tall={tall} />, buy: <BuyLines tall={tall} />, court: <CourtLines tall={tall} />, others: <OthersLines tall={tall} /> }
  const scenes = (ids: string[]) => ids.map((id) => flat ? <Flat of={id} svg={flat[id]} key={id}>{lines[id]}</Flat> : <Fragment key={id}>{lines[id]}</Fragment>)

  return (
    <main className="story" ref={root} data-tall={tall || undefined} data-flat={!!flat || undefined}>
      <div className="w-world" ref={paper} data-ready={ready || undefined} data-began={began || undefined}>
        {scenes(['hook', 'walk', 'bowls', 'rules', 'buy', 'court', 'others'])}
      </div>
      <div className="w-film" ref={one} style={{ height: `calc(${(ONE + 1).toFixed(3)} * 100lvh)` }} />
      <section className="w-part w-inside" aria-label="Inside"><Swell /><Slot className="w-layers"><Layers /></Slot></section>
      <section className="w-part w-compare" aria-label="Why a promise is not enough">
        <Slot className="w-moments"><div className="compare"><Why /></div></Slot>
        <Counted />
        <p className="w-tryit"><span><span>Do not take our word for it.</span> <span>Be the shop.</span></span> <a className="btn light" href="#/attack">Try it yourself</a></p>
        <Swell down />
      </section>
      <div className="w-film" ref={two} style={{ height: `calc(${(othersShot.hold + 1).toFixed(3)} * 100lvh)` }} />
      <section className="w-part w-impact" aria-label="What changed">
        <Swell /><Slot className="w-lake"><Impact level={2} /></Slot>
        <Onward from="story" />
        <footer className="w-foot">
          <div><BuiltWith className="w-built" /><p className="w-real"><span>Real here: the proofs, the contracts, the assistants and our test.</span> <span>Simulated: the chain, the jurors, the ID office and the money.</span> <span>One order also <a href="#/real">really ran, on Gnosis</a>.</span></p></div>
          <p className="w-proverb"><b lang="th">น้ำนิ่งไหลลึก</b> <span>Still water runs deep.</span> <a href="https://github.com/Zugzwang-world/stillwater">Stillwater on GitHub</a></p>
        </footer>
      </section>
    </main>
  )
}
