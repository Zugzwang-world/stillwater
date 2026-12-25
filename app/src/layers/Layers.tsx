// The architecture as a place you can swim through. The picture is the home view. Each layer is a
// spot in it, and opening one moves the camera there. No box ever opens on top of the picture.
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ComponentType, type CSSProperties } from 'react'
import { reducedMotion, useInView } from '../look/motion.ts'
import { HOME, deep, css, follow, path, roomCss, type Cam, type Eye } from './camera.ts'
import { REPO, ids, layerOf, layers, type LayerId } from './data.ts'
import { Source } from './source.tsx'
import { during, lengthOf, lookAt, standing, trip } from './order.ts'
import { planFor, viewOf, type Spot } from './places.ts'
import { World } from './World.tsx'
import { rooms } from './rooms/index.ts'
import './layers.css'

export interface RoomProps { w: number; h: number; tall: boolean; on: boolean; deep: boolean }
export interface Room { View: ComponentType<RoomProps>; /** where the shared drawing sits in the room */ seat(w: number, h: number, tall: boolean): Spot; /** the same drawing in the picture */ from(plan: ReturnType<typeof planFor>): Spot }

const Icon = ({ d }: { d: string }) => <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="square" aria-hidden="true"><path d={d} /></svg>

const DIVE = 1500 // ms
const AHEAD = 400 // the camera looks a little ahead of what it follows, or it would trail behind
/** `open` and `onOpen` let a page keep the open layer in its address. Without them it remembers by itself. */
const tone = (mist: boolean, wait: number) => {
  const root = document.documentElement as HTMLElement & { turning?: ReturnType<typeof setTimeout> } // one timer for the whole page
  clearTimeout(root.turning)
  root.turning = setTimeout(() => { if (mist) root.dataset.layersTone = 'mist'; else delete root.dataset.layersTone }, wait)
}

export function Layers({ full = false, open, onOpen }: { full?: boolean; open?: LayerId | null; onOpen?: (id: LayerId | null) => void }) {
  const [own, setOwn] = useState<LayerId | null>(null)
  const now = open === undefined ? own : open
  const go = useCallback((id: LayerId | null) => { (onOpen ?? setOwn)(id) }, [onOpen])

  const [root, seen] = useInView<HTMLElement>('-12% 0px')
  const [top, underTop] = useInView<HTMLDivElement>('0px 0px -96% 0px')
  const [size, setSize] = useState<[number, number]>([0, 0])
  useLayoutEffect(() => {
    const el = root.current!
    const read = () => setSize([el.clientWidth, el.clientHeight])
    read()
    const watch = new ResizeObserver(read)
    watch.observe(el)
    return () => watch.disconnect()
  }, [root])
  const [W, H] = size
  const tall = W / H < 0.95
  const plan = planFor(tall)
  const view = useMemo(() => viewOf(plan, W || 1440, H || 900), [plan, W, H])
  // Rooms are laid out in their own pixels: a phone room is 390 wide, a wide one about 1440.
  const s = tall ? Math.max(0.74, Math.min(1.35, W / 390, H / 830)) : Math.max(H < 700 ? 0.6 : 0.78, Math.min(W / 1440, H / 860))
  const [w, h] = [W / s, H / s]

  const camOf = useCallback((id: LayerId | null): Cam => {
    if (!id || !W) return HOME
    const seat = rooms[id].seat(w, h, tall), from = rooms[id].from(plan)
    const k = deep((seat.k * s) / (from.k * view.k))
    return { k, x: seat.x * s - (from.x - view.x) * view.k * k, y: seat.y * s - (from.y - view.y) * view.k * k }
  }, [W, w, h, s, tall, plan, view])

  // ---------------------------------------------------------------- the flight
  const world = useRef<HTMLDivElement>(null)
  const spots = useRef<HTMLDivElement>(null)
  const depths = useRef<[SVGElement, number][]>([])
  /** Puts the camera at `c`: the picture, the names on it, and everything far off at its own speed. */
  const show = useCallback((c: Cam) => {
    if (!world.current || !W) return
    world.current.style.transform = css(c)
    if (spots.current) { spots.current.style.transform = css(c); spots.current.style.setProperty('--k', String(1 / c.k)) }
    if (!depths.current[0]?.[0].isConnected) depths.current = [...world.current.querySelectorAll<SVGElement>('[data-far]')].map((el) => [el, Number(el.dataset.far)])
    const aside = (W / 2 - c.x) / (c.k * view.k) - W / 2 / view.k // how far the camera stands from the middle of the picture
    const seen = c.k > 1.001 && Math.abs(aside) > 0.05
    for (const [el, far] of depths.current) el.style.transform = seen ? `translateX(${(aside * far).toFixed(2)}px)` : ''
  }, [W, view])
  const sheet = useRef<SVGSVGElement>(null)
  const roomEls = useRef<Partial<Record<LayerId, HTMLDivElement | null>>>({})
  const [shown, setShown] = useState<LayerId | null>(now) // where the camera last came to rest
  const [flying, setFlying] = useState(false)
  const flight = useRef<{ camAt(): Cam; stop(): void } | null>(null)
  const rest = useRef<Cam>(HOME)
  const leaving = flying && shown !== now ? shown : null
  const begun = useRef(now !== null || reducedMotion()) // the first sight of the picture is a pull back from Ana and her reflection
  const [fresh, setFresh] = useState(!begun.current)
  const close = useMemo((): Cam => { const k = tall ? 2 : 2.5; return { k, x: W * 0.5 - k * (plan.ana.x - view.x) * view.k, y: H * 0.5 - k * (plan.line - view.y) * view.k } }, [W, H, plan, view, tall])

  useLayoutEffect(() => {
    if (!W || !world.current) return
    if (!begun.current && !now) { rest.current = close; world.current.style.transform = css(close); return }
    begun.current = true; setFresh(false)
    const to = camOf(now)
    const from = flight.current?.camAt() ?? rest.current
    flight.current?.stop(); flight.current = null
    const settle = () => {
      flight.current = null; rest.current = to; show(to)
      world.current!.style.transform = css(to)
      const el = now && roomEls.current[now]
      if (el) { el.style.transform = 'none'; el.style.opacity = '1' }
      setShown(now); setFlying(false)
    }
    const same = shown === now
    if (same || reducedMotion()) { settle(); return }
    setFlying(true)
    const go = path(from, to, W, H, now ? 2.6 : 1.7)
    const ms = now ? DIVE : 1100
    const N = 56
    const cams = Array.from({ length: N + 1 }, (_, i) => go(i / N))
    const all: Animation[] = []
    const opts: KeyframeAnimationOptions = { duration: ms, easing: 'linear', fill: 'both' }
    all.push(world.current.animate(cams.map((c) => ({ transform: css(c) })), opts))
    const [inEl, outEl] = [now && roomEls.current[now], shown && roomEls.current[shown]]
    const fade = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)))
    if (inEl) all.push(inEl.animate(cams.map((c, i) => ({ transform: roomCss(c, to), opacity: fade(i / N, 0.62, 0.82) })), opts))
    if (outEl && shown) { const old = camOf(shown); all.push(outEl.animate(cams.map((c, i) => ({ transform: roomCss(c, old), opacity: 1 - fade(i / N, 0.06, 0.26) })), opts)) }
    if (!now || !shown) { // the waterline passes the camera: up the screen on the way down, down it on the way up
      const [from, to] = now ? ['104%', '-104%'] : ['-104%', '104%']
      all.push(sheet.current!.animate([{ transform: `translateY(${from})` }, { transform: `translateY(${to})` }], { duration: ms * 0.34, delay: now ? 0 : ms * 0.5, easing: 'cubic-bezier(.4, .1, .6, 1)', fill: 'backwards' }))
    }
    const start = performance.now()
    const land = () => { clearTimeout(late); settle(); all.forEach((a) => a.cancel()) }
    const late = setTimeout(land, ms + 500) // a busy browser may never say that it finished
    flight.current = { camAt: () => go(Math.min(1, (performance.now() - start) / ms)), stop: () => { clearTimeout(late); all.forEach((a) => a.cancel()) } }
    all[0].onfinish = land
  }, [now, camOf]) // eslint-disable-line
  useEffect(() => {
    if (!seen || !W || begun.current || !world.current) return
    begun.current = true
    const N = 72, ms = 2300, way = path(close, HOME, W, H), start = performance.now() + 250
    const pull = world.current.animate(Array.from({ length: N + 1 }, (_, i) => ({ transform: css(way(i / N)) })), { duration: ms, delay: 250, easing: 'linear', fill: 'both' })
    const late = setTimeout(land, ms + 750)
    flight.current = { camAt: () => way(Math.min(1, Math.max(0, (performance.now() - start) / ms))), stop: () => { clearTimeout(late); pull.cancel() } }
    pull.onfinish = land
    function land() { clearTimeout(late); flight.current = null; rest.current = HOME; show(HOME); setFresh(false); pull.cancel() }
  }, [seen, W]) // eslint-disable-line

  const mounted = [...new Set([shown, now].filter(Boolean))] as LayerId[]
  const arrived = !flying && shown === now
  const dive = (id: LayerId | null) => { setPlaying(false); setBuilt(false); go(id) }

  // ---------------------------------------------------------------- one order, played
  const steps = useMemo(() => trip(plan), [plan])
  const traveller = useRef<SVGGElement>(null)
  const splash = useRef<SVGGElement>(null)
  const above = useRef<boolean | null>(null)
  const eye = useRef<{ at: Cam; eye: Eye } | null>(null)
  const [step, setStep] = useState(-1)
  const [playing, setPlaying] = useState(false)
  const trail = useRef<SVGPathElement>(null)
  const [lit, setLit] = useState<LayerId[]>([])
  const [stands, setStands] = useState(() => standing(-1, steps, 0))
  const [hover, setHover] = useState<LayerId | null>(null)
  const clock = useRef(0)
  const once = useRef(false)
  const draw = useCallback((i: number, ms: number) => {
    const g = traveller.current
    if (!g || i < 0) return
    const d = during(steps[i], ms)
    const stays = i === steps.length - 1 // the money stays with Ana at the end
    const next = during(steps[i], ms + 40), lean = Math.max(-16, Math.min(16, (next.leg === d.leg ? next.x - d.x : 0) * 0.42)), near = Math.pow(rest.current.k, -0.4)
    const on = steps[i + 1]?.legs[0], goesOn = on && !on.wait && on.token === d.token // the next step takes it from here
    g.style.opacity = (d.landed && !stays && !goesOn) || !d.size ? '0' : '1'
    g.style.transform = `translate(${d.x.toFixed(2)}px, ${d.y.toFixed(2)}px) rotate(${lean.toFixed(2)}deg) scale(${((0.5 + 0.5 * d.size) * (tall ? 1.3 : 1.12) * near).toFixed(3)})`
    const over = d.y < plan.line
    if (above.current !== null && over !== above.current && d.t > 0.02 && !d.waits && !reducedMotion() && splash.current) { // it breaks the surface
      splash.current.style.stroke = d.token === 'proof' ? 'var(--proof)' : 'var(--on-water)'
      ;[...splash.current.children].forEach((el, n) => el.animate([{ transform: `translate(${d.x}px, ${plan.line}px) scale(.2)`, opacity: 1 }, { transform: `translate(${d.x}px, ${plan.line}px) scale(1.7)`, opacity: 0 }], { duration: 1100, delay: n * 150, easing: 'cubic-bezier(.2, .7, .2, 1)' }))
    }
    above.current = d.waits ? null : over
    trail.current?.setAttribute('d', d.curve)
    if (trail.current) { trail.current.style.strokeDasharray = `${d.t.toFixed(4)} 2`; trail.current.style.opacity = d.landed || d.waits ? '0' : '.7' }
    const now = standing(i, steps, ms)
    setStands((old) => ((Object.keys(now) as (keyof typeof now)[]).every((k) => now[k] === old[k]) ? old : now))
    g.dataset.now = d.token
    const lights = now.glow ? [] : d.lit
    setLit((old) => (old.join() === lights.join() ? old : lights))
  }, [steps, tall, plan])
  useEffect(() => {
    if (!playing || !seen || now || flying || fresh || step < 0) return
    let frame = 0, last = performance.now()
    const whole = { x: view.x + view.w / 2, y: view.y + view.h / 2, k: 1 }
    if (eye.current?.at !== rest.current) { // it starts from wherever the last flight ended
      const c = rest.current
      eye.current = { at: c, eye: { x: (W / 2 - c.x) / (c.k * view.k) + view.x, y: (H / 2 - c.y) / (c.k * view.k) + view.y, z: Math.log(c.k), vx: 0, vy: 0, vz: 0 } }
    }
    const watch = (dt: number) => {
      const it = eye.current!, goal = lookAt(steps, step, clock.current + AHEAD)
      follow(it.eye, goal ? { ...goal, y: goal.y + (tall ? 0.07 : 0.035) * view.h / goal.k } : whole, goal ? 0.44 : 0.8, dt)
      const k = Math.exp(it.eye.z)
      it.at = rest.current = { k, x: W / 2 - (it.eye.x - view.x) * view.k * k, y: H / 2 - (it.eye.y - view.y) * view.k * k }
      show(rest.current)
    }
    const tick = (t: number) => {
      const past = Math.min(64, Math.max(0, t - last)); last = t
      clock.current += past; watch(past / 1000)
      if (clock.current >= lengthOf(steps[step])) {
        clock.current = 0
        if (step === steps.length - 1) { rest.current = HOME; show(HOME); setPlaying(false); return }
        draw(step + 1, 0); setStep(step + 1); return // both at once, or the last step's landing shows for a frame
      }
      draw(step, clock.current)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing, seen, now, flying, fresh, step, steps, draw, show, view, W, H, tall])
  const jump = (i: number, play = true) => { once.current = true; clock.current = 0; setStep(i); draw(i, reducedMotion() ? lengthOf(steps[i]) : 0); setPlaying(play && !reducedMotion()) }
  useEffect(() => { // plays by itself once, the first time somebody sees it
    if (!seen || once.current || now || reducedMotion() || !W) return
    if (fresh) return
    const t = setTimeout(() => { if (once.current) return; once.current = true; draw(0, 0); setStep(0); setPlaying(true) }, 1400)
    return () => clearTimeout(t)
  }, [seen, now, W, fresh, draw])

  // ---------------------------------------------------------------- keys, focus and the header's colour
  const [built, setBuilt] = useState(false)
  const upButton = useRef<HTMLButtonElement>(null)
  const swipe = useRef<[number, number] | null>(null)
  const spotEls = useRef<Partial<Record<LayerId, HTMLButtonElement | null>>>({})
  const last = useRef<LayerId | null>(null)
  useEffect(() => {
    if (now) { if (last.current === null && document.activeElement !== document.body) upButton.current?.focus({ preventScroll: true }) }
    else if (last.current && root.current?.contains(document.activeElement)) spotEls.current[last.current]?.focus({ preventScroll: true })
    last.current = now
  }, [now, root])
  const place = now ? ids.indexOf(now) : -1
  useEffect(() => {
    if (!now || !seen) return
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return
      if (e.key === 'Escape') { if (built) setBuilt(false); else dive(null) }
      else if (e.key === 'ArrowRight' && place < ids.length - 1) dive(ids[place + 1])
      else if (e.key === 'ArrowLeft') dive(place > 0 ? ids[place - 1] : null)
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  })
  const light = Boolean(now && !layerOf(now).dark)
  useEffect(() => {
    if (!underTop || !light) return
    tone(true, reducedMotion() ? 0 : DIVE * 0.7) // the header turns with the light, as the room arrives
    return () => tone(false, 180)
  }, [underTop, light])

  const px = (x: number) => (x - view.x) * view.k, py = (y: number) => (y - view.y) * view.k
  const layer = now ? layerOf(now) : null
  const said = hover ? layerOf(hover).line : step >= 0 ? steps[step].words : 'Press any place to go inside.'
  const title = useId()
  return (
    <section ref={root} className="layers" data-full={full || undefined} data-tall={tall || undefined} data-at={now ?? 'home'} data-tone={light ? 'mist' : 'deep'} data-flying={flying || fresh || undefined} data-fresh={fresh || undefined} data-glow={stands.glow || undefined} data-follow={(!now && !stands.glow && step >= 0 && (playing || rest.current.k > 1.05)) || undefined} data-rest={(!seen || undefined)} aria-labelledby={title}
      onPointerDown={(e) => { swipe.current = now && e.pointerType === 'touch' && !(e.target instanceof HTMLInputElement) ? [e.clientX, e.clientY] : null }}
      onPointerUp={(e) => {
        if (!swipe.current || !now || built) return
        const [dx, dy] = [e.clientX - swipe.current[0], e.clientY - swipe.current[1]], next = place + (dx < 0 ? 1 : -1)
        if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy) && ids[next]) dive(ids[next])
      }}>
      <div ref={top} className="l-top" />
      <h2 id={title} className="l-sr">The seven layers of Stillwater</h2>
      <div ref={world} className="l-world" style={{ visibility: now && arrived ? 'hidden' : undefined }}
        {...Object.fromEntries((hover ? [hover] : step >= 0 ? lit : []).map((id) => [`data-lit-${id}`, '']))}>
        {W > 0 && <World plan={plan} view={view} steps={steps} traveller={traveller} trail={trail} splash={splash} {...stands} />}
      </div>

      {W > 0 && mounted.map((id) => {
        const { View } = rooms[id]
        return (
          <div key={id} ref={(el) => { roomEls.current[id] = el }} className="l-room" data-room={id} inert={id !== now} style={{ opacity: id === now && arrived ? 1 : 0 }}>
            <div className="l-stage" style={{ width: w, height: h, transform: s === 1 ? undefined : `scale(${s})`, '--u': 1 / s } as CSSProperties}>
              <View w={w} h={h} tall={tall} on={id === now && arrived && seen} deep={full} />
              <div className="l-title"><h3 className="d2">{layerOf(id).name}</h3><p>{layerOf(id).line}</p></div>
            </div>
          </div>
        )
      })}

      <svg ref={sheet} className="l-sheet" viewBox="0 0 1440 1000" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 46 q90 -44 180 0 t180 0 t180 0 t180 0 t180 0 t180 0 t180 0 t180 0 V620 H0 Z M0 652 H1440 V772 H0 Z M0 806 H1440 V884 H0 Z M0 916 H1440 V958 H0 Z M0 982 H1440 V1000 H0 Z" />
        <path d="M0 46 q90 -44 180 0 t180 0 t180 0 t180 0 t180 0 t180 0 t180 0 t180 0" />
      </svg>

      <div className="l-home" inert={Boolean(now)} aria-hidden={Boolean(now) || undefined}>
        <div className="l-head"><p className="d2">One order, seven layers</p></div>
        <div ref={spots} className="l-spots">{W > 0 && layers.map(({ id, short, line }, i) => {
          const [x, y, bw, bh] = plan.hit[id], [sx, sy] = plan.sign[id]
          return (
            <button key={id} ref={(el) => { spotEls.current[id] = el }} type="button" className="l-spot" data-on={(hover === id || (!hover && step >= 0 && lit.includes(id))) || undefined}
              style={{ left: px(x), top: py(y), width: bw * view.k, height: bh * view.k, '--i': i, '--sx': `${(sx - x) * view.k}px`, '--sy': `${(sy - y) * view.k}px` } as CSSProperties}
              onPointerEnter={(e) => { if (e.pointerType === 'mouse') setHover(id) }} onPointerLeave={() => setHover(null)} onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) setHover(id) }} onBlur={() => setHover(null)}
              onClick={() => { setHover(null); dive(id) }} aria-label={`${short}. ${line} Open this layer.`}><span>{short}</span></button>
          )
        })}</div>
        <div className="l-player">
          <p className="l-said" aria-live="polite" key={said}>{said}</p>
          <div className="l-steps" role="group" aria-label="One order, step by step">
            <button type="button" className="l-round" aria-label={playing ? 'Pause' : 'Play one order'} onClick={() => { if (playing) setPlaying(false); else if (step < 0 || (step === steps.length - 1 && clock.current === 0)) jump(0); else if (reducedMotion()) jump((step + 1) % steps.length); else setPlaying(true) }}>
              {playing ? <Icon d="M6 4 V16 M14 4 V16" /> : <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 2 L18 10 L5 18 Z" fill="currentColor" /></svg>}
            </button>
            {steps.map(({ key }, i) => <button type="button" key={key} className="l-step" aria-label={key} data-done={i < step || undefined} aria-current={i === step ? 'step' : undefined} onClick={() => jump(i)}><i /><span>{key}</span></button>)}
          </div>
        </div>
      </div>

      <nav className="l-nav" aria-label="Between the layers" inert={!now} data-shown={now ? '' : undefined} data-open={built || undefined}>
        <button type="button" className="l-round" disabled={place <= 0} aria-label={place > 0 ? `Back to ${layers[place - 1].name}` : 'This is the top layer'} onClick={() => dive(ids[place - 1])}><Icon d="M12 4 L6 10 L12 16" /></button>
        <button type="button" ref={upButton} className="l-up" onClick={() => dive(null)}><Icon d="M4 12 L10 6 L16 12" /><span>Surface</span></button>
        <button type="button" className="l-round" disabled={place < 0 || place === ids.length - 1} aria-label={place >= 0 && place < ids.length - 1 ? `On to ${layers[place + 1].name}` : 'This is the last layer'} onClick={() => dive(ids[place + 1])}><Icon d="M8 4 L14 10 L8 16" /></button>
        <button type="button" className="l-how" aria-expanded={built} onClick={() => setBuilt(!built)}>{built ? 'Close' : 'How it is built'}</button>
      </nav>

      <div className="l-built" data-room-open={now ?? undefined} data-open={built || undefined} inert={!built}>
        {layer && <ul>{layer.built.map((f) => (
          <li key={f.text}><p>{f.text}</p>{f.link && <a href={f.link[1]} target="_blank" rel="noreferrer">{f.link[0]}</a>}<a href={REPO + f.file} target="_blank" rel="noreferrer">{f.file}</a></li>
        ))}</ul>}
        {layer && full && <Source id={layer.id} />}
      </div>
    </section>
  )
}
