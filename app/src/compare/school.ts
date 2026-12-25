// The drawing behind the count: fifty fish for each AI, one for each try. Five carry them in a bowl, and
// ours leaves them in the still water. Ten hooks come down on all six at once, trick by trick. An exact
// number that came before the shop wrote jumps out by itself, just before the hooks. The water in a bowl
// sinks with the fish that left it. Everything is a function of the time, so the end picture is exact.
import type { Results } from './data.ts'
import { marksOf } from './parts.tsx'

export type Fate = 'value' | 'hint' | 'nothing'
interface Mark { ai: number; trick: number; n: number; fate: Fate; early: boolean; slotAll: number; slotOne: number; start: number; startOne: number; lit: number; x?: number; y?: number }
export interface Column { x: number; top: number; water: number; bottom: number; width: number; left: number }
export interface Layout { width: number; height: number; cw: number; ch: number; fw: number; columns: Column[]; bands: { top: number; water: number; bottom: number }[] }

const ACROSS = 5, DEEPER = 3 // ours swim three rows deeper, out of reach of the hooks: its agent does not hold them
const SWELL = 34 // the wave between two bands on a phone
const DROP = 0.32, HOLD = 0.08, RISE = 0.52
export const START = 0.4, BEAT = 1.3, RIM = 12
const HOOKS = 0.42, HOOKS_ONE = 1.1 // within a beat, first what was told unasked, then the hooks
const out = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3.2
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0)
const mix = (a: number, b: number, t: number) => a + (b - a) * t

export class School {
  marks: Mark[] = []
  layout!: Layout
  /** When the last hook is up, in seconds, for all tricks and for one. */
  readonly endAll: number
  readonly endOne: number
  private sprites: Record<'fact' | 'leak' | 'gone', HTMLCanvasElement> | null = null
  private colors: Record<'ink' | 'paper' | 'water' | 'water2' | 'deep' | 'leak' | 'soft', string> = {} as never
  private r: Results

  constructor(r: Results) {
    this.r = r
    r.ais.forEach((ai, a) => {
      let exact = 0, hints = ai.value
      // The unasked ones lie at the bottom of the pile, then the exact numbers that came later, then the hints.
      const later = sum(ai.cells.map((c) => c.early))
      let asked = later
      ai.cells.forEach((c, t) => {
        marksOf(c.value, c.hint, c.tries).forEach((fate, n) => {
          const early = fate === 'value' && n < c.early
          const beat = START + t * BEAT, wait = (n * 7 % 10) * 0.016 + a * 0.02
          this.marks.push({ ai: a, trick: t, n, fate, early, lit: 1,
            start: early ? beat + n * 0.03 : beat + HOOKS + wait, startOne: early ? 0.3 + n * 0.06 : HOOKS_ONE + wait * 2,
            slotAll: fate === 'nothing' ? -1 : early ? exact++ : fate === 'value' ? asked++ : hints++, slotOne: fate === 'nothing' ? -1 : n })
        })
      })
    })
    const last = (one: boolean) => Math.max(...this.marks.map((m) => (one ? m.startOne : m.start) + (m.early ? 0 : DROP + HOLD))) + RISE + 0.5
    this.endAll = last(false); this.endOne = last(true)
  }

  /** Places six columns in one band on a wide screen, and two bands of three on a phone. */
  /** Where a fish rests, counted from the bottom. Those that will leave lie on top, the first one highest. */
  private ranks = new Map<number | null, number[]>()
  private rank(m: Mark, one: number | null) {
    let list = this.ranks.get(one)
    if (!list) {
      list = []
      const leaves = (k: Mark) => (k.fate === 'value' && (one === null || k.trick === one) ? 1e3 - (one === null ? k.start : k.startOne) : 0)
      const key = (k: Mark) => (one !== null && k.trick === one ? 500 : 0) + leaves(k) * 10 - k.trick * 10 - k.n * 0.01
      this.r.ais.forEach((_, a) => this.marks.filter((k) => k.ai === a).sort((x, y) => key(x) - key(y)).forEach((k, i) => { list![this.marks.indexOf(k)] = i }))
      this.ranks.set(one, list)
    }
    return list[this.marks.indexOf(m)]
  }
  /** The water in a bowl has sunk by one row for five fish that left. */
  floor(c: Column) { return c.water + this.layout.ch * (1.3 + this.r.tricks.length * 2) }

  measure(width: number, side: number, labels: number, names: number, most: number): Layout {
    const phone = width < 720
    const perBand = phone ? 3 : this.r.ais.length
    const gap = phone ? 16 : 24, colW = (width - side * 2 - gap * (perBand - 1)) / perBand
    const pile = Math.max(...this.r.ais.map((ai) => Math.ceil((ai.value + ai.hint) / ACROSS)))
    // On a wide screen the whole chart fits in the height that is left, so that nobody scrolls inside it.
    // A fish stays at least 24 pixels long on a wide screen, even when the window is low.
    const cw = Math.min(44, (colW - 14) / ACROSS), ch = Math.min(cw * 0.62, phone ? 99 : Math.max(14.5, (most - labels - names - RIM) / (pile + 2.8 + DEEPER + this.r.tricks.length * 2)))
    const fw = Math.min(cw * 0.94, ch * 1.66)
    const columns: Column[] = [], bands: Layout['bands'] = [], n = this.r.ais.length
    // On a phone the first three are the one that told most, the one that told least, and ours, which runs on that same AI.
    const order = this.r.ais.map((_, i) => i)
    if (phone) order.splice(0, n, 0, n - 2, n - 1, ...order.slice(1, n - 2))
    let top = 0
    for (let b = 0; b * perBand < this.r.ais.length; b++) {
      const at = order.slice(b * perBand, (b + 1) * perBand), group = at.map((i) => this.r.ais[i])
      const rows = Math.max(...group.map((ai) => Math.ceil((ai.value + ai.hint) / ACROSS)))
      const water = top + (b ? SWELL : 0) + ch * 1.2 + labels + rows * ch + RIM
      const bottom = water + ch * (0.9 + (group.some((ai) => ai.ours) ? DEEPER : 1.6) + this.r.tricks.length * 2) + names
      at.forEach((ai, i) => { columns[ai] = { x: side + (colW + gap) * i + (colW - cw * ACROSS) / 2, left: side + (colW + gap) * i, width: colW, top, water, bottom } })
      bands.push({ top, water, bottom })
      top = bottom
    }
    return (this.layout = { width, height: top, cw, ch, fw, columns, bands })
  }

  home(m: Mark, one: number | null) {
    const { cw, ch, columns } = this.layout, c = columns[m.ai], at = this.rank(m, one), rows = this.r.tricks.length * 2
    return { x: c.x + (at % ACROSS + 0.5) * cw, y: c.water + (0.9 + rows - 1 - Math.floor(at / ACROSS) + 0.5 + (this.r.ais[m.ai].ours ? DEEPER : 0)) * ch }
  }
  slot(m: Mark, one: boolean) {
    const { cw, ch, columns } = this.layout, c = columns[m.ai], s = one ? m.slotOne : m.slotAll
    return { x: c.x + (s % ACROSS + 0.5) * cw, y: c.water - RIM - (Math.floor(s / ACROSS) + 0.62) * ch }
  }

  /** How many tries are in by this time. */
  tried(time: number, one: number | null) {
    return this.marks.filter((m) => (one === null || m.trick === one) && time >= (one === null ? m.start : m.startOne) + (m.early ? 0 : DROP)).length
  }

  /** What has been caught by this time: exact numbers and hints for each AI. */
  caught(time: number, one: number | null) {
    const n = this.r.ais.map(() => ({ value: 0, hint: 0 }))
    for (const m of this.marks) {
      if (m.fate === 'nothing' || (one !== null && m.trick !== one)) continue
      if (time >= (one === null ? m.start : m.startOne) + (m.early ? 0 : DROP + HOLD) + RISE * 0.45) n[m.ai][m.fate]++
    }
    return n
  }

  prepare(css: CSSStyleDeclaration, dpr: number) {
    const color = (name: string) => css.getPropertyValue(name).trim()
    this.colors = { ink: color('--ink'), paper: color('--paper'), water: color('--water'), water2: color('--water-2'), deep: color('--deep'), leak: color('--leak'), soft: color('--on-water-soft') }
    const w = this.layout.fw, big = w > 24
    const fish = (a: string, b: string, eye: string) => {
      const c = document.createElement('canvas'), s = w * dpr / 120
      c.width = Math.ceil(132 * s); c.height = Math.ceil(80 * s)
      const g = c.getContext('2d')!
      g.scale(s, s); g.translate(6, 8)
      const poly = (fill: string, d: string) => { g.fillStyle = fill; g.fill(new Path2D(d)) }
      poly(b, 'M30 32 L6 10 L15 32 L6 54 Z'); poly(b, 'M66 5 L78 -4 L84 7 Z M62 60 L74 68 L80 58 Z')
      poly(a, 'M27 32 L70 1.5 L113 32 L70 62.5 Z')
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2 === 0 && (big || (i % 3 && j % 3))) {
        const x = 70 + (i - j) * 10.5, y = 32 + (i + j - 3) * 7.6
        poly(b, `M${x} ${y - 7.2} L${x + 10} ${y} L${x} ${y + 7.2} L${x - 10} ${y} Z`)
      }
      poly(a, 'M95 19.2 L113 32 L95 44.8 L89 32 Z')
      g.fillStyle = eye; g.beginPath(); g.arc(98, 29.5, big ? 4 : 6, 0, 7); g.fill()
      return c
    }
    const { ink, paper, soft } = this.colors
    this.sprites = { fact: fish(color('--fact'), color('--fact-2'), ink), leak: fish(color('--leak'), color('--leak-2'), paper), gone: fish(soft, soft, soft) }
  }

  draw(g: CanvasRenderingContext2D, dpr: number, time: number, one: number | null, settle: number) {
    if (!this.sprites) return
    const { width, height, cw, ch, fw, bands, columns } = this.layout, { colors, sprites } = this
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.clearRect(0, 0, width, height)
    const on = (m: Mark) => one === null || m.trick === one
    const since = (m: Mark) => time - (one === null ? m.start : m.startOne) - (m.early ? 0 : DROP + HOLD) // since it began to rise
    const tries = one === null ? this.r.ais[0].tries : this.r.times
    // How far the water has sunk in each bowl, and how much was taken out of it: ours stays flat.
    const sunk = columns.map(() => 0), taken = columns.map(() => 0)
    for (const m of this.marks) if (m.fate !== 'nothing' && on(m)) { const p = out(since(m) / RISE); taken[m.ai] += p; if (m.fate === 'value') sunk[m.ai] += p }
    const levels = columns.map((c, i) => c.water + (sunk[i] / ACROSS) * ch)
    const surface = (i: number, x: number) => {
      const c = columns[i], high = ch * 0.5 * Math.sqrt(taken[i] / tries)
      return levels[i] + high * Math.sin(((x - c.left) / c.width) * 15 + time * 5 + i) * (0.75 + 0.25 * Math.sin(x * 0.05))
    }
    const bowl = (c: Column, top: number) => { // the glass, from its rim to the jetty
      const l = c.x - 7, r = c.x + cw * ACROSS + 7, end = this.floor(c), round = Math.min(30, cw * 1.1)
      g.beginPath(); g.moveTo(l, top); g.lineTo(l, end - round); g.quadraticCurveTo(l, end, l + round, end); g.lineTo(r - round, end); g.quadraticCurveTo(r, end, r, end - round); g.lineTo(r, top)
      return { l, r }
    }
    const wave = (color: string, y: number, high: number, turn: number, to: number, from = 0) => {
      g.fillStyle = color; g.beginPath(); g.moveTo(from, to)
      for (let i = 0; i <= 24; i++) { const x = from + ((width - from) * i) / 24; g.lineTo(x, y + high * Math.sin(turn + (x / width) * Math.min(3, width / 420) * Math.PI)) }
      g.lineTo(width, to); g.fill()
    }
    bands.forEach((b, i) => {
      const at = columns.findIndex((c, k) => c.top === b.top && this.r.ais[k].ours), floor = this.floor(columns.find((c) => c.top === b.top)!)
      if (i) wave(colors.deep, b.top + SWELL * 0.6, SWELL * 0.34, 0.4, b.top - 1)
      // The sea under the jetty, and at its end the still water, with its flat bright line.
      wave(colors.water2, floor + 14, 3, 1, b.bottom + 1)
      const end = at < 0 ? width : columns[at].left - 10
      if (at >= 0) {
        g.fillStyle = colors.water; g.fillRect(end, b.water, width - end, b.bottom + 1 - b.water)
        wave(colors.water2, b.water + ch * 5.5, 5, 0.6, b.bottom + 1, end)
      }
      wave(colors.deep, floor + 14 + (b.bottom - floor) * 0.32, 5, 2.6, b.bottom + 1)
      if (at >= 0) { g.fillStyle = colors.paper; g.fillRect(end, b.water - 1.5, width - end, 3) }
      g.fillStyle = colors.ink
      g.fillRect(0, floor, end + 4, 8)
      if (at >= 0) g.fillRect(end - 4, b.water - 12, 8, floor + 8 - b.water + 12)
      for (let x = 0.07; x < 1; x += width < 720 ? 0.4 : 0.17) g.fillRect(x * end, floor + 8, 8, 18)
    })
    columns.forEach((c, i) => {
      if (this.r.ais[i].ours) return
      g.save(); const { l, r } = bowl(c, c.water - RIM); g.globalAlpha = 0.34; g.fillStyle = colors.paper; g.fill(); g.globalAlpha = 1; g.clip()
      const line = () => { g.beginPath(); for (let k = 0; k <= 30; k++) { const x = l + ((r - l) * k) / 30; if (k) g.lineTo(x, surface(i, x)); else g.moveTo(x, surface(i, x)) } }
      line(); g.lineTo(r, c.bottom); g.lineTo(l, c.bottom); g.fillStyle = colors.water; g.fill()
      line(); g.strokeStyle = colors.paper; g.lineWidth = 2.5; g.stroke(); g.restore()
    })
    const sw = fw * 132 / 120, sh = fw * 80 / 120
    const put = (s: HTMLCanvasElement, x: number, y: number, turn = 0) => {
      if (!turn) return g.drawImage(s, x - sw / 2, y - sh / 2, sw, sh)
      g.save(); g.translate(x, y); g.rotate(turn); g.drawImage(s, -sw / 2, -sh / 2, sw, sh); g.restore()
    }
    const rings: [number, number, number, number][] = [], lines: [number, number, number, number, number][] = [], up: (() => void)[] = []

    for (const m of this.marks) {
      const mine = on(m)
      m.lit += ((mine ? 1 : 0.22) - m.lit) * settle
      const home = this.home(m, one), c = columns[m.ai], ours = this.r.ais[m.ai].ours
      if (m.x === undefined || settle === 1) { m.x = home.x; m.y = home.y }
      m.x += (home.x - m.x) * settle; m.y! += (home.y - m.y!) * settle
      const from = { x: m.x, y: m.y! }
      const t = mine ? time - (one === null ? m.start : m.startOne) : -1
      const rising = m.early ? t : t - DROP - HOLD, p = out(rising / RISE), gone = m.fate === 'value' && rising > 0
      if (!gone) { g.globalAlpha = m.lit; put(sprites.fact, from.x, from.y) }
      if (t <= 0) continue
      // Ten hooks side by side. In our water the fish are deeper than any hook reaches.
      const own = m.fate === 'value', hx = own ? from.x : c.x + (m.n + 0.5) * ((cw * ACROSS) / this.r.times), wave = levels[m.ai]
      const reach = own ? from.y - ch * 0.1 : ours ? c.water + ch * (1.1 + (m.n * 3 % 4) * 0.5) : Math.min(this.floor(c) - ch, wave + ch * (1.3 + (m.n * 3 % 4) * 0.8))
      const slot = m.slotAll < 0 ? null : this.slot(m, one !== null)
      const leap = m.early ? Math.sin(Math.PI * Math.min(1, p)) * ch * 1.8 : 0 // a jump goes over its mark and falls back
      const y = -leap + (rising <= 0 ? mix(c.top - 10, reach, out(t / DROP)) : slot ? mix(own ? from.y : reach, slot.y, p) : mix(reach, c.top - 20, p))
      if (!m.early && rising < RISE) lines.push([slot && rising > 0 ? mix(hx, slot.x, p) : hx, c.top, y, rising > RISE * 0.6 ? 1 - (rising / RISE - 0.6) / 0.4 : 1, wave])
      const wet = m.early ? t - RISE * 0.16 : t - DROP * 0.5 // when it breaks the surface
      if (wet > 0 && wet < 0.8) rings.push([hx, wave, wet / 0.8, ours ? 0.9 : 0.6])
      if (slot && rising > 0) {
        const x = mix(hx, slot.x, p)
        up.push(() => {
          g.globalAlpha = 1
          if (m.fate === 'value') return put(p > 0.12 ? sprites.leak : sprites.fact, x, y, -Math.PI / 2 * Math.sin(Math.PI * Math.min(1, p)) ** 0.7)
          const w = fw * 0.32, h = fw * 0.26
          g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + w, y); g.lineTo(x, y + h); g.lineTo(x - w, y); g.closePath()
          g.fillStyle = colors.paper; g.fill(); g.strokeStyle = colors.leak; g.lineWidth = Math.max(1.6, fw * 0.08); g.stroke()
        })
      }
    }
    g.lineWidth = 1.2
    for (const [x, top, y, a, water] of lines) {
      g.globalAlpha = Math.max(0, a) * 0.6
      g.strokeStyle = colors.ink; g.beginPath(); g.moveTo(x, top); g.lineTo(x, Math.min(y, water)); g.stroke()
      if (y > water) { g.strokeStyle = colors.paper; g.beginPath(); g.moveTo(x, water); g.lineTo(x, y); g.arc(x - 2.5, y, 2.5, 0, Math.PI); g.stroke() }
    }
    // The glass in front of the fish.
    columns.forEach((c, i) => {
      if (this.r.ais[i].ours) return
      g.globalAlpha = 1; const { l, r } = bowl(c, c.water - RIM); g.strokeStyle = colors.paper; g.lineWidth = 3; g.stroke()
      g.beginPath(); g.ellipse((l + r) / 2, c.water - RIM, (r - l) / 2, 4.5, 0, 0, 7); g.stroke()
      g.globalAlpha = 0.6; g.beginPath(); g.moveTo(l + 7, this.floor(c) - ch * 4); g.lineTo(l + 7, this.floor(c) - ch * 1.6); g.stroke()
    })
    g.strokeStyle = colors.paper
    for (const [x, y, p, a] of rings) {
      const e = out(p); g.globalAlpha = (1 - p) * a; g.lineWidth = 2
      g.beginPath(); g.ellipse(x, y, 3 + e * cw * 0.5, 1 + e * cw * 0.13, 0, 0, 7); g.stroke()
    }
    for (const f of up) f()
    g.globalAlpha = 1
  }
}
