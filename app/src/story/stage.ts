// The director. Scrolling moves the camera from shot to shot; time plays what happens in each shot.
import { reducedMotion } from '../look/motion.ts'
import { lights, lightAt } from './light.ts'
import type { Art } from './paint.ts'
import { clamp, glide, lerp } from './time.ts'
import { Piece, World, type Light, type Tex } from './world.ts'

export interface View { W: number; H: number; U: number; half: number; tall: boolean }
export interface Cam { x: number; line: number; zoom?: number; light: number; wind?: number; moon?: number }
export interface Act {
  t: number // seconds since the shot came up, at most its length
  p: number // how far its stretch of scroll has gone, 0 to 1
  come: number; leave: number // 0 to 1 on the way in and on the way out
  v: View; w: World; k: Kit; el: HTMLElement; still: boolean; dt: number; now: number
  /** True on the one frame in which the clock passes `at`. In a still picture it is true once. */
  hit(at: number): boolean
}
export interface Shot {
  id: string
  move: number // screens of scroll to get here
  hold: number // screens of scroll while it plays
  length: number // seconds until it rests
  opening?: number // seconds at the start that play once in a visit. The first scroll jumps over them
  carry?: boolean // the scroll carries it too: whoever has passed its stretch has seen it play, however fast they went
  rest?: number // seconds of rest before it plays again; without it, it plays once
  stills?: number[] // with reduced motion: the moments that scrolling shows, one finished picture after the other
  cut?: boolean // the camera does not travel here: another part of the page lies between
  cam(v: View, p: number, t: number): Cam
  build(k: Kit): void
  act(a: Act): void
}

/** Drawings by name, so that two scenes can share one. */
export class Kit {
  private have = new Map<string, Tex>()
  tall = false
  constructor(readonly w: World) {}
  tex(name: string, make: () => Art, zoom = 1) { let t = this.have.get(name); if (!t) this.have.set(name, (t = this.w.tex(make(), zoom))); return t }
  /** Words in the fonts of the page, as a drawing. */
  words(name: string, w: number, h: number, paint: (c: CanvasRenderingContext2D, w: number, h: number) => void, zoom = 1) {
    let t = this.have.get(name); if (!t) this.have.set(name, (t = this.w.pen(w, h, paint, zoom))); return t
  }
  piece(name: string, make: () => Art, p: Partial<Piece> = {}, zoom = 1) { return new Piece({ tex: this.tex(name, make, zoom), ...p }) }
}

interface Stop { shot: Shot; from: number; to: number; t: number; el: HTMLElement; last: number; idle: number; fired: Set<number>; built: boolean; owed: number; start: number; wait: number }
let opened = false

export class Stage {
  world: World; kit: Kit; stops: Stop[] = []; total = 0
  private lights: Light[]; private frame = 0; private then = 0; private on = false; private slow = 0; private count = 0
  private y = 0; private seenY = -1; readonly still = reducedMotion()
  view: View = { W: 1, H: 1, U: 1, half: 1, tall: false }
  extra?: (a: { screens: number; light: number; cam: Cam }) => void
  hold: { id: string; t: number } | null = null // for looking at one moment while drawing

  constructor(canvas: HTMLCanvasElement, readonly shots: Shot[], find: (id: string) => HTMLElement, readonly backdrop: { build(k: Kit): void; act(w: World, v: View, light: number): void }, readonly where: () => { y: number; on: boolean }) {
    this.world = new World(canvas); this.kit = new Kit(this.world); this.lights = lights(false)
    let at = 0
    for (const shot of shots) { at += shot.move; this.stops.push({ shot, from: at, to: at + shot.hold, t: 0, el: find(shot.id), last: -1, idle: 0, fired: new Set(), built: false, owed: 0, start: 0, wait: 0 }); at += shot.hold }
    this.total = at
    this.world.onReady = () => { if (this.still || !this.on) this.ask() }
  }
  start() {
    this.resize()
    this.backdrop.build(this.kit)
    this.on = true; this.ask()
  }
  /** The first picture comes first. The other scenes are drawn one by one while it plays. */
  private make(s: Stop) { if (s.built) return; s.built = true; this.world.owner = s.shot.id; s.shot.build(this.kit); this.world.owner = '' }
  /** How far each scene has played, so that a new stage can go on where an old one stopped. */
  get clock() { return Object.fromEntries(this.stops.map((s) => [s.shot.id, s.t])) }
  set clock(c: Record<string, number>) { for (const s of this.stops) if (c[s.shot.id]) s.t = s.last = c[s.shot.id] }
  /** Another part of the page lies before this scene, so where it begins is measured, not planned. */
  place(id: string, from: number) { const s = this.stops.find((x) => x.shot.id === id); if (s) { s.from = from; s.to = from + s.shot.hold } }
  /** Goes to the finished picture of one scene at once, for the keyboard. */
  finish(s: Stop) { s.t = s.last = s.shot.length; this.seenY = -1; this.ask() }
  /** Plays a scene from `t` seconds on, so that a voice that begins finds it at its beginning. */
  again(id: string, t = 0) { const s = this.stops.find((x) => x.shot.id === id); if (!s || this.still) return; s.t = s.last = Math.max(t, opened ? s.shot.opening ?? 0 : 0); s.idle = s.owed = 0; s.fired.clear(); this.ask() }
  resize = () => {
    const c = this.world.canvas, W = c.clientWidth, H = c.clientHeight
    if (!W || !H) return
    this.world.size(W, H)
    this.view = { W, H, U: H / 1000, half: W / 2 / (H / 1000), tall: W / H < 0.9 }
    this.kit.tall = this.view.tall; this.lights = lights(this.view.tall)
    for (const s of this.stops) s.el.style.setProperty('--line', `${(s.shot.cam(this.view, 0, 0).line * 100).toFixed(2)}%`)
    this.seenY = -1; this.ask()
  }
  ask = () => { this.frame ||= requestAnimationFrame(this.tick) }
  private tick = (now: number) => {
    this.frame = 0
    const { y, on } = this.where()
    const dt = this.then ? Math.min(0.05, (now - this.then) / 1000) : 0.016
    const raw = this.then ? now - this.then : 16
    this.then = now
    if (!on || document.hidden) { this.then = 0; this.on = false; this.count = 0; this.slow = 0; return }
    this.on = true
    // The camera follows the page softly, so that a mouse wheel does not make it jump.
    const before = this.y
    this.y = this.seenY < 0 || this.still || Math.abs(y - this.y) > 2.5 ? y : this.y + (y - this.y) * (1 - Math.exp(-dt * 9))
    this.seenY = y
    this.play(this.y, this.still ? 0 : dt, Math.max(0, Math.min(0.5, this.y - before)))
    // A slow phone gets fewer pixels before it gets fewer frames.
    if (!this.still && ++this.count % 5 === 0 && !this.stops.some((s) => s.t < (s.shot.opening ?? 0) && s.el.hasAttribute('data-live'))) { const next = this.stops.find((s) => !s.built); if (next) this.make(next) }
    if (!this.still && this.count > 60) { this.slow = this.slow * 0.95 + Math.min(raw, 50) * 0.05; const least = this.view.W * this.view.H > 1.2e6 ? 1 : 1.5; if (this.slow > 25 && this.world.sharp > least) { this.world.sharp = Math.max(least, this.world.sharp - 0.5); this.slow = 0; this.count = 0; this.resize() } }
    if (!this.still) this.ask()
  }
  private play(y: number, dt: number, moved = 0) {
    const { stops, view: v, world: w } = this
    let i = 0; w.dawn = null
    while (i < stops.length - 1 && y > (stops[i + 1].shot.cut ? stops[i].to + 0.001 : (stops[i].to + stops[i + 1].from) / 2)) i++
    // Between two stops the camera is on its way from `a` to `b`.
    const cut = stops[i].shot.cut && y < stops[i].from, seen = cut ? clamp(1 - (stops[i].from - y) / stops[i].shot.move) : 1
    const j = cut ? -1 : y > stops[i].to && i < stops.length - 1 && !stops[i + 1].shot.cut ? i : y < stops[i].from && i > 0 ? i - 1 : -1
    const q = j >= 0 ? glide((y - stops[j].to) / (stops[j + 1].from - stops[j].to)) : 0
    stops.forEach((s, n) => {
      const live = this.hold ? this.hold.id === s.shot.id : n === i && seen > 0.5
      const near = n === i || (j >= 0 && (n === j || n === j + 1))
      const p = clamp((y - s.from) / Math.max(0.001, s.shot.hold))
      const end = s.shot.length, first = s.shot.opening ?? 0
      let was = s.t
      if (this.hold && live) { was = s.last; s.t = this.hold.t }
      else if (this.still) s.t = s.shot.stills ? s.shot.stills[Math.min(s.shot.stills.length - 1, Math.floor(p * s.shot.stills.length))] : end
      else if (live) {
        // Scrolling on inside a scene hurries it a little. The scroll that led here does not count.
        s.owed = Math.min(end, s.owed + (clamp(y - s.from, 0, moved) / Math.max(0.3, s.shot.hold)) * end)
        const push = Math.min(s.owed, dt * 0.6); s.owed -= push
        if (first && s.t < 0.01 && !opened) { // the opening begins when its drawings are there; on a slow phone the drop is already on its way
          if (!w.ready && (s.wait += dt) < 1.4) dt = 0; else { const late = performance.now() / 1000; s.t = late < 9 ? clamp(late - 1.2, 0, 0.42) : 0 }
        }
        s.t = Math.min(end, Math.max(s.t + dt + (s.t < end ? push : 0), s.shot.carry ? Math.min(p * 1.15 * end, s.t + dt * 3) : 0))
        if (s.t >= end && s.shot.rest !== undefined) { s.idle += dt; if (s.idle > s.shot.rest) { s.idle = 0; s.t = 0; was = -1; s.fired.clear() } }
      } else if (!near) { s.start = first; s.t = s.start; s.idle = 0; s.owed = 0; s.last = -1; s.fired.clear() }
      if (first && !this.hold) {
        if (opened) s.start = first
        if (s.t < first && (s.start || !live || y > s.from + 0.002)) s.t = s.start || Math.min(first, s.t + dt * 16) // nobody has to wait for it
        if (s.t >= first) { s.start = first; opened = true }
      }
      s.el.toggleAttribute('data-live', live); s.el.toggleAttribute('data-near', near || live)
      if (near || live) { this.make(s); w.stage.add(s.shot.id) } else { w.stage.delete(s.shot.id); return }
      w.owner = s.shot.id
      const t = s.t
      s.shot.act({
        t, p, v, w, k: this.kit, el: s.el, still: this.still, dt, now: w.time,
        come: n === i && cut ? seen : j >= 0 && n === j + 1 ? q : n > i ? 0 : 1, leave: j >= 0 && n === j ? q : n < i ? 1 : 0,
        hit: (at) => { if (this.still) { if (s.fired.has(at)) return false; s.fired.add(at); return true } return was < at && t >= at },
      })
      s.last = t
    })
    w.owner = ''
    const cam = (n: number): Required<Cam> => { const s = stops[n]; const c = s.shot.cam(v, clamp((y - s.from) / Math.max(0.001, s.shot.hold)), s.t); return { zoom: 1, wind: 1, moon: 1, ...c } }
    let c = cam(i)
    if (j >= 0) { const a = cam(j), b = cam(j + 1); c = { x: lerp(a.x, b.x, q), line: lerp(a.line, b.line, q), zoom: lerp(a.zoom, b.zoom, q), light: lerp(a.light, b.light, q), wind: lerp(a.wind, b.wind, q), moon: lerp(a.moon, b.moon, q) } }
    w.cam = { x: c.x, line: c.line, zoom: c.zoom }; w.wind = c.wind; w.light = lightAt(this.lights, c.light); w.light.disc[3] *= c.moon
    this.backdrop.act(w, v, c.light)
    this.extra?.({ screens: y, light: c.light, cam: c })
    w.render(dt)
  }
  end() { cancelAnimationFrame(this.frame); this.frame = -1; this.world.end() }
}
