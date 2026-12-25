// The lake at the end. One woman's facts live in its water, and shops stand around it.
// Before: her whole ocean goes into every shop. Now: the water stands still, and each shop sees one fin and holds one word.
import { mountain, palm, rainTree } from '../story/art/city.ts'
import { fishArt } from '../story/art/fish.tsx'
import { fin, ray, shark, whale } from '../story/art/ocean.ts'
import { bank, cafe, clinic, club, day, linenShop, rental, till } from '../story/art/shops.ts'
import { coin } from '../story/art/things.ts'
import { figure } from '../story/Flat.tsx'
import { mix, rgb, tone, type Art } from '../story/paint.ts'
import { reducedMotion } from '../look/motion.ts'

type Four = [x: number, y: number, xPhone: number, yPhone: number]
interface Shop { make: () => Art; at: Four; w: [number, number]; word: string; from: number; fin: Four; colours: [string, string] }
const c = () => day()
/** From the middle of the shore outwards. The first three work today, the others are marked next. */
const shops = (): Shop[] => [
  { make: () => linenShop(c()), at: [0, 226, 0, 190], w: [206, 112], word: 'size M fits', from: 1, fin: [74, 292, 30, 262], colours: [mix('fact-2', 'ink', 0.15), tone('fact')] },
  { make: () => club(c()), at: [-250, 250, -130, 226], w: [204, 104], word: '20 or over', from: 1, fin: [-176, 312, -58, 276], colours: [mix('ink', 'agent-2', 0.22), mix('fact', 'agent', 0.16)] },
  { make: () => till(c()), at: [250, 250, 132, 226], w: [164, 88], word: 'allowed, this order', from: 1, fin: [214, 316, 70, 300], colours: [mix('water', 'sky-hour', 0.4), mix('mist', 'paper', 0.4)] },
  { make: () => cafe(c()), at: [-466, 312, -148, 344], w: [186, 90], word: 'no dairy', from: 3, fin: [-330, 356, -66, 340], colours: [mix('agent', 'on-water', 0.45), mix('water', 'sky-hour', 0.3)] },
  { make: () => rental(c()), at: [466, 312, 148, 344], w: [186, 90], word: 'licence valid', from: 3, fin: [336, 360, 74, 356], colours: [mix('fact', 'paper', 0.3), mix('sky-hour', 'mist', 0.3)] },
  { make: () => clinic(c()), at: [-620, 424, -118, 474], w: [176, 92], word: 'insured', from: 3, fin: [-384, 420, -44, 402], colours: [mix('sky-hour', 'mist', 0.4), mix('water-2', 'ink', 0.2)] },
  { make: () => bank(c()), at: [620, 424, 118, 474], w: [176, 92], word: 'earns enough', from: 3, fin: [392, 424, 48, 410], colours: [mix('fact-2', 'leak-2', 0.2), mix('fact', 'paper', 0.2)] },
]
const lakes = [{ x: 0, y: 376, rx: 512, ry: 142 }, { x: 0, y: 324, rx: 110, ry: 122 }]
const facts = ['chest', 'waist', 'shoulders', 'sleeve', 'birthday', 'PIN', 'name', 'address'] as const

/** The fish that carry their fact as a label: one to the left, one to the middle, one to the right. */
const labels: Record<string, string> = { shark0: 'Born 17 April 2003', chest4: 'Chest 98.3 cm', PIN3: 'PIN 4827' }, told = (f: { kind: string; shop: number }) => labels[f.kind + f.shop] ?? ''
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (v: number) => { const t = clamp(v); return t * t * (3 - 2 * t) }, away = (v: number) => 1 - (1 - clamp(v)) ** 3
const css = (hex: string, a: number) => { const [r, g, b] = rgb(hex); return `rgb(${Math.round(r * 255)} ${Math.round(g * 255)} ${Math.round(b * 255)} / ${a})` }
interface Sprite { c: HTMLCanvasElement; deep: HTMLCanvasElement; w: number; h: number }
/** A drawing as a picture for the canvas, `wide` units across, once as it is and once seen through deep water. */
const sprite = (a: Art, wide: number, px: number) => new Promise<Sprite>((ok, no) => {
  const img = new Image(), w = Math.max(2, Math.ceil(wide * px)), h = Math.max(2, Math.ceil((wide * a.h / a.w) * px))
  img.onload = () => {
    const [plain, deep] = [0, 1].map((under) => { const el = document.createElement('canvas'); el.width = w; el.height = h; const g = el.getContext('2d')!; g.drawImage(img, 0, 0, w, h); if (under) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = css(tone('water-2'), 0.5); g.fillRect(0, 0, w, h) } return el })
    ok({ c: plain, deep, w: wide, h: wide * a.h / a.w })
  }
  img.onerror = no
  img.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${a.box}" width="${w}" height="${h}" preserveAspectRatio="none">${a.svg}</svg>`)}`
})
interface Swimmer { kind: string; shop: number; size: number; x: number; y: number; wait: number; high: number; u: number; seed: number }

export class Lake {
  private g: CanvasRenderingContext2D; private s: Record<string, Sprite> = {}; private skies: HTMLCanvasElement[] = []; private list = shops(); private swimmers: Swimmer[] = []
  private W = 0; private H = 0; private k = 1; private dpr = 1; private pad = 0; private room = 0; private tall = false; private sharp = { px: 1, phone: -1 }
  private beat = -1; private since = 0; private now = 0; private last = 0; private frame = 0; private run = false; private life = 0
  private dawn = 0; private small = 0; private calm = 0; private lit: number[] = []; private rings: { x: number; y: number; at: number; c: string; r: number }[] = []
  private still = reducedMotion(); private el: HTMLCanvasElement
  constructor(el: HTMLCanvasElement) { this.el = el; this.g = el.getContext('2d')! }

  async size() {
    const box = this.el.parentElement!.getBoundingClientRect(), turn = ++this.life
    this.W = box.width; this.H = box.height; if (!this.W || !this.H) return
    this.dpr = Math.min(2, devicePixelRatio || 1); this.tall = this.W / this.H < 1.05
    this.pad = this.tall ? 46 : 58; this.k = this.tall ? Math.min(this.W / 390, (this.H - this.pad) / 500) : Math.min((this.H - this.pad) / 600, this.W / 1420) // the bar of the page lies over the top
    this.room = this.el.closest('.im-stage')?.querySelector<HTMLElement>('.im-numbers')?.offsetHeight ?? 0 // what the four numbers need on the near shore
    const px = this.k * this.dpr, phone = this.tall ? 1 : 0
    const want: [string, Art, number][] = [
      ...this.list.map((p, i): [string, Art, number] => [`shop${i}`, p.make(), p.w[phone]]), ...this.list.map((p, i): [string, Art, number] => [`fin${i}`, fin(...p.colours), phone ? 32 : 66]),
      ...facts.map((f): [string, Art, number] => [f, fishArt(f), phone ? 26 : 40]), ['shark', shark(), phone ? 96 : 250], ['ray', ray(), phone ? 46 : 104], ['whale', whale(), phone ? 170 : 520], ['coin', coin(), phone ? 11 : 18],
      ['ana', figure('ana', 'phone'), phone ? 46 : 62], ['agent', figure('agent', 'phone'), phone ? 46 : 62],
      ['tree', rainTree(mix('proof-2', 'water', 0.5), mix('proof-2', 'sky-first', 0.35)), phone ? 70 : 130], ['palm', palm(mix('proof-2', 'water', 0.5), mix('proof-2', 'sky-first', 0.35)), phone ? 52 : 96], ['mountain', mountain(), phone ? 520 : 1000],
    ]
    // The pictures are made one after another, so scrolling never waits for them, and kept while their size stays about right.
    if (this.sharp.phone !== phone || Math.abs(px / this.sharp.px - 1) > 0.14) {
      const made: Record<string, Sprite> = {}; let from = performance.now()
      for (const [n, a, w] of want) {
        made[n] = await sprite(a, w, px); if (turn !== this.life) return
        if (performance.now() - from > 7) { await new Promise((r) => requestAnimationFrame(r)); from = performance.now() }
      }
      if (turn !== this.life) return
      this.s = made; this.sharp = { px, phone }
    }
    this.el.width = Math.round(this.W * this.dpr); this.el.height = Math.round(this.H * this.dpr)
    this.skies = [0, 1].map((d) => this.paintSky(d === 1)); this.school(); this.draw(0)
  }
  /** The sky, the mountain and the land. They never change, so each hour is painted once. */
  private paintSky(dawn: boolean) {
    const el = document.createElement('canvas'), g = el.getContext('2d')!, { W, H, k } = this, m = W / 2, line = (this.tall ? 128 : 152) * k + this.pad; el.width = this.el.width; el.height = this.el.height; g.scale(this.dpr, this.dpr)
    const bands = dawn ? [mix('sky-night', 'water-2', 0.3), mix('sky-hour', 'agent-2', 0.34), mix(mix('agent', 'paper', 0.45), 'sky-hour', 0.28), mix('agent', 'sky-sun', 0.62), mix('sky-sun', 'agent', 0.16), tone('sky-sun')] : [mix('sky-night', 'water-2', 0.35), mix('water-2', 'sky-hour', 0.2), mix('water-2', 'sky-hour', 0.42), mix('sky-hour', 'agent-2', 0.24), mix('sky-hour', 'agent-2', 0.44), mix('sky-hour', 'agent', 0.5)]
    g.fillStyle = bands[0]; g.fillRect(0, 0, W, H)
    // The darkest band stays along the top at both hours, so the page bar stays readable.
    const top = (this.tall ? 168 : 192) * k + 12
    bands.slice(1).forEach((b, i) => { g.fillStyle = b; g.beginPath(); g.ellipse(m, line + 40 * k, (1560 - i * 270) * k * (this.tall ? 0.42 : 1), top - [0, 17, 48, 82, 116][i] * k, 0, 0, 7); g.fill() })
    const s = this.s.mountain, mh = s.h * k; g.globalAlpha = 1; if (!this.tall) g.drawImage(dawn ? s.c : s.deep, m - 950 * k, line - 80 * k, 1900 * k, 90 * k) /* its foothills run off the screen */; g.drawImage(dawn ? s.c : s.deep, m - s.w * k / 2, line - mh + 10 * k, s.w * k, mh)
    const land = dawn ? [mix('proof-2', 'sky-first', 0.52), mix('sky-first', 'sky-sun', 0.36), mix('mist', 'sky-sun', 0.34)] : [mix('water-2', 'deep', 0.35), mix('water-2', 'deep', 0.12), mix('water-2', 'sky-hour', 0.24)]
    land.forEach((b, i) => { g.fillStyle = b; g.beginPath(); g.moveTo(0, line + (i * 34 + 6) * k); g.bezierCurveTo(W * 0.3, line + (i * 34 - 16) * k, W * 0.66, line + (i * 36 + 18) * k, W, line + (i * 30 - 4) * k); g.lineTo(W, H); g.lineTo(0, H); g.fill() })
    const trees: Four[] = [[-118, 214, -62, 176], [122, 214, 66, 176], [-368, 268, -188, 250], [372, 268, 190, 250], [-690, 330, -190, 420], [704, 330, 192, 420]]
    trees.slice(0, this.tall ? 4 : 6).forEach((t, i) => { const q = this.s[i % 2 ? 'palm' : 'tree'], [x, y] = this.tall ? [t[2], t[3]] : [t[0], t[1]]; g.globalAlpha = dawn ? 1 : 0.5; g.drawImage(dawn ? q.c : q.deep, m + (x - q.w / 2) * k, (y - q.h) * k + this.pad, q.w * k, q.h * k) })
    return el
  }
  /** Everything about her: for every shop a whole set, because the AI carries all of it to each. */
  private school() {
    const l = lakes[this.tall ? 1 : 0], old = this.swimmers; let n = 5
    const next = () => { n = (n * 16807 + 11) % 2147483647; return (n & 0xffff) / 0x10000 }
    this.swimmers = this.list.flatMap((_, shop) => ['shark', 'ray', 'coin', 'coin', 'coin', ...facts, ...(this.tall ? [] : facts)].map((kind, i) => { const a = next() * 6.283, r = Math.sqrt(next()) * 0.86; return { kind, shop, size: kind === 'shark' ? 0.56 : kind === 'ray' ? 0.8 : 0.8 + next() * 0.5, x: l.x + Math.cos(a) * r * l.rx, y: l.y + Math.sin(a) * r * l.ry, wait: next() * 2.5 + (i % 5) * 0.1, high: 100 + next() * 170, u: 0, seed: next() * 9 } }))
    old.forEach((o, i) => { if (this.swimmers[i]) this.swimmers[i].u = o.u })
    if (!this.lit.length) this.lit = this.list.map(() => 0)
  }
  to(beat: number) { if (beat === this.beat) return; this.beat = beat; this.since = this.now; if (this.still) { for (const s of this.swimmers) s.u = beat === 0 ? 1 : 0; this.draw(9) } }
  play(on: boolean) {
    if (this.still) { if (on) this.draw(9); return }
    if (on === this.run) return
    this.run = on; cancelAnimationFrame(this.frame); if (!on) return
    this.last = 0; const loop = (t: number) => { const dt = this.last ? Math.min(0.05, (t - this.last) / 1000) : 0; this.last = t; this.now += dt; this.draw(dt); this.frame = requestAnimationFrame(loop) }
    this.frame = requestAnimationFrame(loop)
  }
  end() { this.life++; this.run = false; cancelAnimationFrame(this.frame) }
  private ring(x: number, y: number, c: string, r: number) { if (this.rings.length < 26) this.rings.push({ x, y, at: this.now, c, r }) }

  private draw(dt: number) {
    const { g, W, H, k, now, s } = this, phone = this.tall ? 1 : 0, l = lakes[phone], t = this.still ? 99 : now - this.since; if (!this.skies.length || !s.whale) return
    const near = (v: number, to: number, speed: number) => (this.still ? to : v + (to - v) * (1 - Math.exp(-dt * speed)))
    this.dawn = near(this.dawn, this.beat > 0 ? 1 : 0, 1.1); this.small = near(this.small, this.beat === 2 ? 1 : 0, 3.4)
    const out = this.beat === 0 ? 1 : 0; let sum = 0
    for (const f of this.swimmers) { // each goes its own way in and out of the shops
      const go = clamp((t - 0.7 - (told(f) ? 0 : f.wait)) / (told(f) ? 3.4 : 1.5)), was = f.u
      f.u = out ? Math.max(f.u, go) : Math.min(f.u, 1 - clamp((t - 0.2 - f.wait * 0.7) / 1.4)); sum += f.u
      if (!this.still && ((was === 0 && f.u > 0) || (was > 0 && f.u === 0)) && f.kind !== 'coin') this.ring(f.x, f.y, tone('on-water'), phone ? 16 : 34)
    }
    const gone = sum / Math.max(1, this.swimmers.length), level = 1 - 0.66 * ease(gone * 1.08); this.calm = near(this.calm, out || gone > 0.02 ? 0 : 1, 1.6)
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.globalAlpha = 1; g.drawImage(this.skies[this.dawn > 0.996 ? 1 : 0], 0, 0, W, H)
    if (this.dawn > 0.004 && this.dawn <= 0.996) { g.globalAlpha = this.dawn; g.drawImage(this.skies[1], 0, 0, W, H); g.globalAlpha = 1 }
    const less = clamp((H - this.pad - this.room - 22) / ((phone ? 482 : 524) * k), phone ? 0.5 : 0.62, phone ? 0.72 : 0.86), z = k * lerp(1, less, this.small); g.translate(W / 2, this.pad); g.scale(z, z)
    const oval = (q: number, dy = 0) => { g.beginPath(); g.ellipse(l.x, l.y + dy, l.rx * q, l.ry * q, 0, 0, 7) }
    const pic = (q: HTMLCanvasElement, x: number, y: number, w: number, h: number) => g.drawImage(q, x, y, w, h)
    // The bed of the lake, and the water in it.
    g.fillStyle = mix(mix('sky-sun', 'water-2', 0.42), 'mist', this.dawn * 0.35); oval(1.035); g.fill(); g.fillStyle = mix('water-2', 'sky-sun', 0.36); oval(1); g.fill(); g.fillStyle = mix('water-2', 'sky-sun', 0.22); oval(0.8, 6); g.fill(); g.fillStyle = mix('water-2', 'sky-sun', 0.12); oval(0.56, 10); g.fill()
    g.save(); oval(level); g.clip(); const deep = [mix('water', 'sky-hour', 0.34), tone('water'), mix('water', 'water-2', 0.55), mix('water-2', 'deep', 0.15), mix('water-2', 'deep', 0.55)]
    deep.forEach((b, i) => { g.fillStyle = b; oval(level * (1 - i * 0.17), i * 5); g.fill() })
    // What stands on the far shore, seen in the still water.
    this.list.slice(0, 5).forEach((p, i) => { const q = s[`shop${i}`], x = p.at[phone * 2], y = p.at[phone * 2 + 1]; g.save(); g.translate(x, y + 4); g.scale(1, -0.72); g.globalAlpha = 0.24 * (0.35 + 0.65 * this.calm); pic(q.c, -q.w / 2, -q.h, q.w, q.h); g.restore() })
    // The big ones stay far below.
    const below = 1 - ease(gone * 1.4), swim = (n: string, x: number, y: number, a: number, flip = 1) => { const q = s[n]; g.save(); g.translate(x, y); g.scale(flip, 1); g.globalAlpha = a * below; pic(q.deep, -q.w / 2, -q.h / 2, q.w, q.h); g.restore() }
    const u = phone ? 0.24 : 1, w1 = Math.sin(now * 0.24), w2 = Math.sin(now * 0.31 + 1)
    swim('whale', l.x + (60 + 30 * w1) * u, l.y + (phone ? 74 : 72), 0.5); swim('shark', l.x + (-230 + 40 * w2) * u, l.y + (phone ? 34 : 46), 0.9, -1); swim('ray', l.x + (270 - 26 * w1) * u, l.y + (phone ? 52 : 58) + 5 * w2, 0.85)
    for (const f of this.swimmers) if (f.u <= 0 && f.kind !== 'shark' && f.kind !== 'ray') { const q = s[f.kind], z1 = f.size * 0.56, dir = f.seed > 4.5 ? 1 : -1; g.save(); g.translate(f.x + 9 * Math.sin(now * 0.4 + f.seed) * (phone ? 0.4 : 1), f.y + 3 * Math.sin(now * 0.6 + f.seed * 2)); g.scale(dir * z1, z1); g.globalAlpha = 0.52; pic(q.deep, -q.w / 2, -q.h / 2, q.w, q.h); g.restore() }
    g.globalAlpha = 1; g.strokeStyle = css(tone('on-water'), 0.16 + 0.14 * this.calm); g.lineWidth = phone ? 1 : 1.6; g.lineCap = 'round'
    for (let i = 0; i < 9; i++) { const y = l.y - l.ry * 0.78 + i * l.ry * 0.2, half = l.rx * (0.05 + ((i * 37) % 10) / 90), x = l.x + l.rx * 0.62 * Math.sin(i * 2.4 + now * 0.05); g.beginPath(); g.moveTo(x - half, y); g.lineTo(x + half, y); g.stroke() }
    this.rings = this.rings.filter((r) => now - r.at < 2.6)
    for (const r of this.rings) { const q = (now - r.at) / 2.6; g.strokeStyle = css(r.c, 0.85 * (1 - q)); g.lineWidth = (phone ? 1.4 : 2.4) * (1 - q * 0.5); for (const e of [1, 0.62]) { g.beginPath(); g.ellipse(r.x, r.y, r.r * away(q) * e + 1, r.r * away(q) * e * 0.3 + 0.5, 0, 0, 7); g.stroke() } }
    // She stands in the middle of her own water, and her agent is her reflection.
    const a = s.ana, foot = l.y - (phone ? 6 : 14); g.save(); g.translate(l.x, foot + 5); g.scale(1, -0.86); g.globalAlpha = 0.86 * clamp(level * 2 - 0.9); pic(s.agent.c, -a.w / 2, -a.h, a.w, a.h); g.restore(); g.restore()
    g.globalAlpha = 1; g.fillStyle = mix('water-2', 'deep', 0.4); g.beginPath(); g.ellipse(l.x, foot + 1, a.w * 0.56, a.w * 0.13, 0, 0, 7); g.fill(); g.fillStyle = mix('mist-2', 'sky-hour', 0.3); g.beginPath(); g.ellipse(l.x, foot - 1, a.w * 0.52, a.w * 0.1, 0, 0, 7); g.fill()
    // Every shop that asked sees one fin.
    this.list.forEach((p, i) => {
      const on = this.beat >= p.from && t > (this.beat === p.from ? 1.9 + (i % 4) * 0.55 : 0) ? 1 : 0, was = this.lit[i]
      this.lit[i] = near(was, on, 3.6); if (on && was < 0.03 && this.lit[i] >= 0.03 && !this.still) this.ring(p.fin[phone * 2], p.fin[phone * 2 + 1] + 2, tone(p.from === 1 ? 'proof' : 'on-water'), phone ? 38 : 92)
      if (this.lit[i] < 0.01) return
      const q = s[`fin${i}`], x = p.fin[phone * 2] + (phone ? 3 : 8) * Math.sin(now * 0.5 + i), y = p.fin[phone * 2 + 1], up = away(this.lit[i]), show = q.h * up, dir = p.at[0] < 0 ? -1 : 1
      g.save(); g.translate(x, y); g.fillStyle = css(tone('bottom'), 0.34 * up); g.beginPath(); g.ellipse(0, 5, q.w * 1.25, q.w * 0.2, 0, 0, 7); g.fill(); g.strokeStyle = css(tone(p.from === 1 ? 'proof' : 'on-water-soft'), 0.9 * up); g.lineWidth = phone ? 1.2 : 2.2; g.beginPath(); g.ellipse(0, 1, q.w * 0.78, q.w * 0.17, 0, 0, 7); g.stroke(); g.scale(dir, 1); g.drawImage(q.c, 0, 0, q.c.width, Math.max(1, q.c.height * up), -q.w / 2, -show, q.w, show); g.restore()
    })
    pic(a.c, l.x - a.w / 2, foot - a.h, a.w, a.h)
    // The shops. The ones that are not asked yet wait in the dusk.
    this.list.forEach((p, i) => { const q = s[`shop${i}`], x = p.at[phone * 2], y = p.at[phone * 2 + 1], awake = out || p.from === 1 ? 1 : lerp(0.4, 1, this.lit[i]); if (awake < 0.99 || this.dawn < 0.99) pic(q.deep, x - q.w / 2, y - q.h, q.w, q.h); g.globalAlpha = awake * lerp(0.62, 1, this.dawn); pic(q.c, x - q.w / 2, y - q.h, q.w, q.h); g.globalAlpha = 1 })
    // Her facts on their way over the shore.
    const got = this.list.map(() => 0), all = this.list.map(() => 0)
    const names: [string, number, number][] = []
    for (const f of this.swimmers) {
      all[f.shop]++; got[f.shop] += f.u >= 0.98 ? 1 : 0; if (f.u <= 0 || f.u >= 1) continue
      const p = this.list[f.shop], e = ease(f.u), tx = p.at[phone * 2], ty = p.at[phone * 2 + 1] - (phone ? 12 : 26), hx = (f.x + tx) / 2, hy = Math.min(f.y, ty) - f.high * (phone ? 0.5 : 1)
      const x = (1 - e) ** 2 * f.x + 2 * e * (1 - e) * hx + e * e * tx, y = (1 - e) ** 2 * f.y + 2 * e * (1 - e) * hy + e * e * ty, way = out ? 1 : -1, vx = way * (2 * (1 - e) * (hx - f.x) + 2 * e * (tx - hx)), vy = way * (2 * (1 - e) * (hy - f.y) + 2 * e * (ty - hy)), q = s[f.kind], dir = vx < 0 ? -1 : 1, z1 = f.size * lerp(1, 0.42, e ** 3)
      if (told(f) && !names.some((n) => n[0] === told(f))) names.push([told(f), x, y + q.h * z1 * 0.5 + (phone ? 9 : 15)])
      g.save(); g.translate(x, y); g.scale(dir * z1, z1); g.rotate(clamp(Math.atan2(vy, Math.abs(vx) + 1), -1.1, 1.1)); pic(q.c, -q.w / 2, -q.h / 2, q.w, q.h); g.restore()
    }
    // Three of them say aloud what they are, so nobody takes the fish for a danger.
    const small = phone ? 11.5 : 18; g.font = `700 ${small}px 'Bai Jamjuree', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'
    for (const [word, x, y] of names) { const wide = g.measureText(word).width + small; g.fillStyle = tone('paper'); g.fillRect(x - wide / 2, y - small * 0.8, wide, small * 1.6); g.fillStyle = tone('ink'); g.fillText(word, x, y + small * 0.07) }
    // Every shop holds what it was given: everything, or one word.
    const type = Math.max(phone ? 14.5 : 23, (phone ? 10.5 : 11.5) / z); g.font = `700 ${type}px 'Bai Jamjuree', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'
    this.list.forEach((p, i) => {
      const q = s[`shop${i}`], full = got[i] / Math.max(1, all[i]), much = clamp(full * 2.2 - 0.3) * (out ? 1 : clamp(1 - t * 1.4)), one = this.lit[i], word = one > 0.02 ? p.word : 'everything', pop = one > 0.02 ? away(one) : much; if (pop < 0.02) return
      const next = p.from === 3 && one > 0.02, b = phone ? 2 : 3.5, h = type * 1.75, more = next ? type * 2.35 : 0, own = g.measureText(word).width + type * 1.2, wide = own + more, edge = W / 2 / z - wide / 2 - 5, x = clamp(p.at[phone * 2], -edge, edge), y = p.at[phone * 2 + 1] - q.h - h * 0.62
      // Jade is only for a proof that works today. What is planned has a plain edge and says so.
      g.save(); g.translate(x - wide / 2, y); g.scale(1, pop); g.fillStyle = one > 0.02 ? (next ? mix('water', 'sky-hour', 0.3) : tone('proof')) : tone('leak'); g.fillRect(0, -h / 2, wide, h); g.fillStyle = mix('paper', 'mist', 0.15); g.fillRect(b, -h / 2 + b, own - (next ? b : 2 * b), h - 2 * b); g.fillStyle = tone('ink'); g.fillText(word, own / 2, type * 0.07)
      if (next) { g.font = `600 ${type * 0.8}px 'Anuphan Variable', sans-serif`; g.fillStyle = tone('on-water'); g.fillText('next', own + more / 2 - b / 2, type * 0.05); g.font = `700 ${type}px 'Bai Jamjuree', sans-serif` }
      g.restore()
    })
  }
}
