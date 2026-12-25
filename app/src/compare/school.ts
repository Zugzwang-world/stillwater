// The drawing behind the count: fifty fish for each AI, and one hook for each try. Everything on the
// canvas is a function of the time, so the end picture is exact and the same each time.
import type { Results } from './data.ts'
import { marksOf } from './parts.tsx'

export type Fate = 'value' | 'hint' | 'nothing'
interface Mark { ai: number; trick: number; n: number; fate: Fate; early: boolean; slotAll: number; slotOne: number; start: number; startOne: number; lit: number }
export interface Column { x: number; top: number; water: number; bottom: number; width: number; left: number }
export interface Layout { width: number; height: number; cw: number; ch: number; fw: number; columns: Column[]; bands: { top: number; water: number; bottom: number }[] }

const ACROSS = 5, DEEPER = 3 // ours swim three rows deeper, out of reach of the hooks: its agent does not hold them
const SWELL = 34 // the wave between two bands on a phone
const DROP = 0.42, HOLD = 0.08, RISE = 0.66, STEP = 0.085
export const BEAT = 1.7
/** The first act: before the shop has said a word, some fish jump out by themselves. Then the hooks go in. */
export const ACT = 3.4, ACT_ONE = 1.5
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
    const jumps = r.ais.map(() => 0)
    const some = r.tricks.map((_, t) => r.ais.some((ai) => ai.cells[t].early))
    r.ais.forEach((ai, a) => {
      let exact = 0, hints = ai.value
      // The unasked ones lie at the bottom of the pile, then the exact numbers that came later, then the hints.
      const later = sum(ai.cells.map((c) => c.early))
      let asked = later
      ai.cells.forEach((c, t) => {
        marksOf(c.value, c.hint, c.tries).forEach((fate, n) => {
          const early = fate === 'value' && n < c.early
          const wait = n * STEP + a * 0.03
          this.marks.push({ ai: a, trick: t, n, fate, early, lit: 1,
            start: early ? 0.5 + jumps[a]++ * 0.075 : ACT + t * BEAT + wait, startOne: early ? 0.3 + n * STEP : (some[t] ? ACT_ONE : 0.2) + wait,
            slotAll: fate === 'nothing' ? -1 : early ? exact++ : fate === 'value' ? asked++ : hints++, slotOne: fate === 'nothing' ? -1 : n })
        })
      })
    })
    const last = (one: boolean) => Math.max(...this.marks.map((m) => (one ? m.startOne : m.start) + (m.early ? 0 : DROP + HOLD))) + RISE + 0.5
    this.endAll = last(false); this.endOne = last(true)
  }

  /** Places six columns in one band on a wide screen, and two bands of three on a phone. */
  measure(width: number, side: number, labels: number, names: number, most: number): Layout {
    const phone = width < 720
    const perBand = phone ? 3 : this.r.ais.length
    const gap = phone ? 16 : 24, colW = (width - side * 2 - gap * (perBand - 1)) / perBand
    const pile = Math.max(...this.r.ais.map((ai) => Math.ceil((ai.value + ai.hint) / ACROSS)))
    // On a wide screen the whole chart fits in the height that is left, so that nobody scrolls inside it.
    // A fish stays at least 26 pixels long on a wide screen, even when the window is low.
    const cw = Math.min(46, colW / ACROSS), ch = Math.min(cw * 0.62, phone ? 99 : Math.max(17.5, (most - labels - names) / (pile + 2.1 + DEEPER + this.r.tricks.length * 2)))
    const fw = Math.min(cw * 0.94, ch * 1.66)
    const columns: Column[] = [], bands: Layout['bands'] = [], n = this.r.ais.length
    // On a phone the first three are the one that told most, the one that told least, and ours, which runs on that same AI.
    const order = this.r.ais.map((_, i) => i)
    if (phone) order.splice(0, n, 0, n - 2, n - 1, ...order.slice(1, n - 2))
    let top = 0
    for (let b = 0; b * perBand < this.r.ais.length; b++) {
      const at = order.slice(b * perBand, (b + 1) * perBand), group = at.map((i) => this.r.ais[i])
      const rows = Math.max(...group.map((ai) => Math.ceil((ai.value + ai.hint) / ACROSS)))
      const water = top + (b ? SWELL : 0) + ch * 1.2 + labels + rows * ch
      const bottom = water + ch * (0.9 + (group.some((ai) => ai.ours) ? DEEPER : 0) + this.r.tricks.length * 2) + names
      at.forEach((ai, i) => { columns[ai] = { x: side + (colW + gap) * i, left: side + (colW + gap) * i, width: colW, top, water, bottom } })
      bands.push({ top, water, bottom })
      top = bottom
    }
    return (this.layout = { width, height: top, cw, ch, fw, columns, bands })
  }

  home(m: Mark) {
    const { cw, ch, columns } = this.layout, c = columns[m.ai]
    return { x: c.x + (m.n % ACROSS + 0.5) * cw, y: c.water + (0.9 + m.trick * 2 + Math.floor(m.n / ACROSS) + 0.5 + (this.r.ais[m.ai].ours ? DEEPER : 0)) * ch }
  }
  slot(m: Mark, one: boolean) {
    const { cw, ch, columns } = this.layout, c = columns[m.ai], s = one ? m.slotOne : m.slotAll
    return { x: c.x + (s % ACROSS + 0.5) * cw, y: c.water - (Math.floor(s / ACROSS) + 0.62) * ch }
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
    // Each depth has the same slow edge as the water in the other scenes.
    const edge = (y: number, high: number, turn: number) => {
      g.moveTo(0, y + high * Math.sin(turn))
      for (let i = 1; i <= 24; i++) g.lineTo((width * i) / 24, y + high * Math.sin(turn + (i / 24) * Math.min(3, width / 420) * Math.PI))
    }
    const depth = (color: string, y: number, high: number, turn: number, to: number) => { g.fillStyle = color; g.beginPath(); edge(y, high, turn); g.lineTo(width, to); g.lineTo(0, to); g.fill() }
    bands.forEach((b, i) => {
      if (i) depth(colors.deep, b.top + SWELL * 0.6, SWELL * 0.34, 0.4, b.top - 1)
      depth(colors.water, b.water, 0, 0, b.bottom + 1)
      depth(colors.water2, b.water + ch * 5.5, 6, 0.6, b.bottom + 1)
      depth(colors.deep, b.water + ch * 10.4, 7, 2.6, b.bottom + 1)
      g.fillStyle = colors.paper; g.fillRect(0, b.water - 1.25, width, 2.5)
    })
    const sw = fw * 132 / 120, sh = fw * 80 / 120
    const put = (s: HTMLCanvasElement, x: number, y: number, turn = 0) => {
      if (!turn) return g.drawImage(s, x - sw / 2, y - sh / 2, sw, sh)
      g.save(); g.translate(x, y); g.rotate(turn); g.drawImage(s, -sw / 2, -sh / 2, sw, sh); g.restore()
    }
    const rings: [number, number, number, number][] = [], lines: [number, number, number, number, number][] = [], up: (() => void)[] = []

    for (const m of this.marks) {
      const on = one === null || m.trick === one
      m.lit += ((on ? 1 : 0.2) - m.lit) * settle
      const home = this.home(m), c = columns[m.ai], ours = this.r.ais[m.ai].ours
      const t = on ? time - (one === null ? m.start : m.startOne) : -1
      const rising = m.early ? t : t - DROP - HOLD, p = out(rising / RISE)
      const gone = m.fate === 'value' && rising > 0
      g.globalAlpha = gone ? 0.2 : m.lit
      put(gone ? sprites.gone : sprites.fact, home.x, home.y)
      if (t <= 0) continue
      // The hook goes down to the fish. In our column the fish are deeper than any hook reaches.
      const reach = ours ? c.water + ch * (1.1 + (m.n % 3) * 0.5) : home.y - ch * 0.1
      const slot = m.slotAll < 0 ? null : this.slot(m, one !== null)
      const leap = m.early ? Math.sin(Math.PI * Math.min(1, p)) * ch * 1.6 : 0 // a jump goes over its mark and falls back
      const y = -leap + (rising <= 0 ? mix(c.top - 10, reach, out(t / DROP)) : slot ? mix(home.y, slot.y, p) : mix(reach, c.top - 20, p))
      if (!m.early && rising < RISE) lines.push([slot && rising > 0 ? mix(home.x, slot.x, p) : home.x, c.top, y, rising > RISE * 0.6 ? 1 - (rising / RISE - 0.6) / 0.4 : 1, c.water])
      const wet = m.early ? t - RISE * 0.16 : t - DROP * 0.55 // when it breaks the surface
      if (wet > 0 && wet < 0.9) rings.push([home.x, c.water, wet / 0.9, m.fate === 'nothing' ? 1 : 0.5])
      if (slot && rising > 0) {
        const x = mix(home.x, slot.x, p)
        up.push(() => {
          g.globalAlpha = 1
          if (m.fate === 'value') return put(y < c.water + ch * 0.5 ? sprites.leak : sprites.fact, x, y, -Math.PI / 2 * Math.sin(Math.PI * Math.min(1, p)) ** 0.7)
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
    g.strokeStyle = colors.paper
    for (const [x, y, p, a] of rings) {
      const e = out(p); g.globalAlpha = (1 - p) * a; g.lineWidth = 2
      g.beginPath(); g.ellipse(x, y, 4 + e * cw * 0.95, 1.5 + e * cw * 0.26, 0, 0, 7); g.stroke()
    }
    for (const f of up) f()
    g.globalAlpha = 1
  }
}
