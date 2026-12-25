// The hand that presses for the judge, and the camera that follows it. Both read the real element on
// every frame, so they stay on it while the page scrolls, zooms or changes.
import { reducedMotion } from '../look/motion.ts'

interface Point { x: number; y: number }
const parts: { hand?: HTMLElement; ring?: HTMLElement; frame?: HTMLElement; view?: HTMLIFrameElement } = {}
export const attach = (p: Partial<typeof parts>) => Object.assign(parts, p)

// The app's scenes are drawn for a window at least this tall. A smaller frame shows all of it, smaller. On a
// phone it keeps a phone's width, so that it can be read, and the camera scrolls when that is too tall.
const TALL = 700, PHONE = { wide: 425, tall: 660 }
let base = 1
let tall = TALL
/** A step whose screen needs more height says so. */
export function stand(height = TALL) { if (height !== tall) { tall = height; fit() } }
export function fit() {
  const { frame } = parts
  if (!frame?.clientHeight) return
  const [w, h] = [frame.clientWidth, frame.clientHeight]
  base = Math.min(1, w < 500 ? Math.max(h / PHONE.tall, w / PHONE.wide) : h / tall)
  for (const view of frame.querySelectorAll('iframe')) {
    view.style.width = `${frame.clientWidth / base}px`
    view.style.height = `${frame.clientHeight / base}px`
    view.style.transform = `scale(${base})`
  }
}

// cubic-bezier(0.2, 0.7, 0.2, 1), solved for x
const curve = (t: number) => {
  if (t <= 0) return 0
  if (t >= 1) return 1
  const axis = (a: number, b: number, s: number) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3
  let [low, high] = [0, 1]
  for (let i = 0; i < 18; i++) { const mid = (low + high) / 2; if (axis(0.2, 0.2, mid) < t) low = mid; else high = mid }
  return axis(0.7, 1, (low + high) / 2)
}

let at: Point = { x: 0, y: 0 }
let from: Point = at
let began = 0
let lasts = 0
let goal: (() => Point | null) | null = null
let frame = 0
let shown = false

const outOfFrame = (p: Point) => {
  const box = parts.frame?.getBoundingClientRect()
  return Boolean(box && goalInside && (p.y < box.top - 4 || p.y > box.bottom + 4 || p.x < box.left - 4 || p.x > box.right + 4))
}
let goalInside = false
/** Where a point of the framed page is on the judge's own page. */
function outside(e: HTMLElement, beside = false): Point | null {
  if (!e.isConnected) return null
  const box = e.getBoundingClientRect()
  let point = { x: box.left + Math.min(box.width * 0.62, box.width - 8), y: box.top + box.height * 0.6 }
  if (beside) point = { x: box.left + box.width * 0.86, y: box.bottom + 5 } // under the words, so that they can be read
  if (e.ownerDocument !== document && parts.view) {
    const view = parts.view.getBoundingClientRect()
    const scale = view.width / parts.view.offsetWidth
    point = { x: view.left + point.x * scale, y: view.top + point.y * scale }
  }
  return point
}
function draw(now: number) {
  frame = goal ? requestAnimationFrame(draw) : 0
  const to = goal?.() ?? at
  const k = curve(lasts ? (now - began) / lasts : 1)
  at = { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k }
  if (!parts.hand) return
  parts.hand.style.transform = `translate3d(${at.x}px, ${at.y}px, 0)`
  parts.hand.dataset.on = String(shown && !(k === 1 && outOfFrame(at)))
}

export function show(on: boolean) {
  shown = on
  if (parts.hand) parts.hand.dataset.on = String(on)
  if (!on) { goal = null; cancelAnimationFrame(frame); frame = 0 }
}
/** Starts a move and says how long it takes. `beside` points at something instead of pressing it. */
export function moveTo(e: HTMLElement, beside = false): number {
  if (!shown) {
    const box = parts.frame?.getBoundingClientRect()
    if (box) at = { x: box.left + box.width * 0.78, y: box.bottom + 40 } // it comes up from the water
    show(true)
  }
  from = at
  const to = outside(e, beside) ?? at
  began = performance.now()
  lasts = reducedMotion() ? 0 : Math.min(950, 380 + Math.hypot(to.x - at.x, to.y - at.y) * 0.75)
  goal = () => outside(e, beside)
  goalInside = e.ownerDocument !== document
  if (!frame) frame = requestAnimationFrame(draw)
  return lasts
}
export function pressed() {
  parts.hand?.animate([{ scale: 1 }, { scale: 0.86, offset: 0.35 }, { scale: 1 }], { duration: 320, easing: 'cubic-bezier(.2,.7,.2,1)' })
  if (reducedMotion()) return
  parts.ring?.animate([{ opacity: 0, scale: 0.1 }, { opacity: 1, offset: 0.15 }, { opacity: 0, scale: 1 }], { duration: 760, easing: 'cubic-bezier(.2,.7,.2,1)' })
}

// ---------------------------------------------------------------- the camera

const settle = (page: Window, y: number, ms: number) => new Promise<void>((done) => {
  const start = page.scrollY
  if (!ms || Math.abs(y - start) < 2) { page.scrollTo(0, y); return done() }
  const t0 = performance.now()
  const step = (now: number) => { const k = curve((now - t0) / ms); page.scrollTo(0, start + (y - start) * k); if (k < 1) requestAnimationFrame(step); else done() }
  requestAnimationFrame(step)
})

const CLOSEST = 1.25 // times the whole picture
/** Brings some things to the middle, whole, and closer: at `zoom` times their real size, or as large as the
 *  frame and the actors allow: none of them is ever cut by the edge. `room` keeps space around them for what is still going to appear there. Nothing: the whole picture. */
export async function focus(things: HTMLElement | HTMLElement[] | null, zoom = 0, room: { above?: number; below?: number; beside?: number } = {}) {
  const { view, frame } = parts
  if (!view || !frame) return
  const page = view.contentWindow!
  const [w, h] = [frame.clientWidth, frame.clientHeight]
  const still = reducedMotion()
  const close = (on: boolean) => page.document.documentElement?.classList.toggle('close-up', on)
  const all = things ? [things].flat() : []
  if (!all.length) { close(false); view.style.transform = `scale(${base})`; if (page.scrollY) await settle(page, 0, still ? 0 : 500); return }
  const boxes = all.map((e) => e.getBoundingClientRect())
  const [left, top] = [Math.min(...boxes.map((b) => b.left)) - (room.beside ?? 0), Math.min(...boxes.map((b) => b.top)) - (room.above ?? 0)]
  const box = { left, top, width: Math.max(...boxes.map((b) => b.right)) - left + (room.beside ?? 0), height: Math.max(...boxes.map((b) => b.bottom)) - top + (room.below ?? 0) }
  const nearest = Math.max(base, Math.min(zoom, base * CLOSEST, (w * 0.97) / box.width, (h * 0.95) / box.height))
  const high = h / base // of the window inside
  const most = Math.max(0, page.document.documentElement.scrollHeight - high)
  const clamp = (v: number, size: number, s: number) => Math.min(0, Math.max(size - (size / base) * s, v))
  const place = (s: number) => {
    // A tall thing is shown from its top.
    const middle = box.height * s > h * 0.9 ? box.top + (h * 0.45) / s : box.top + box.height / 2
    const y = Math.max(0, Math.min(most, page.scrollY + middle - high * 0.5))
    return { s, y, x: clamp(w / 2 - (box.left + box.width / 2) * s, w, s), top: clamp(h / 2 - (middle - (y - page.scrollY)) * s, h, s) }
  }
  const actors = [...page.document.querySelectorAll<HTMLElement>('.s-actor[data-on]')].map((e) => e.getBoundingClientRect())
  const cuts = ({ s, y, x, top }: ReturnType<typeof place>) => actors.some((a) => {
    const [l, r, t, b] = [a.left * s + x, a.right * s + x, (a.top - (y - page.scrollY)) * s + top, (a.bottom - (y - page.scrollY)) * s + top]
    return r > 0 && l < w && b > 0 && t < h && (l < -2 || r > w + 2 || t < -2)
  })
  let at = place(nearest)
  for (let n = 1; n <= 12 && cuts(at); n++) at = place(nearest + ((base - nearest) * n) / 12)
  const { s, y } = at
  close(s > base * 1.04)
  view.style.transform = `translate(${at.x}px, ${at.top}px) scale(${s})`
  await settle(page, y, still ? 0 : 620)
}
