// The hand that presses for the judge, and the camera that follows it. Both read the real element on
// every frame, so they stay on it while the page scrolls, zooms or changes.
import { reducedMotion } from '../look/motion.ts'

interface Point { x: number; y: number }
const parts: { hand?: HTMLElement; ring?: HTMLElement; frame?: HTMLElement; view?: HTMLIFrameElement } = {}
export const attach = (p: Partial<typeof parts>) => Object.assign(parts, p)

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

/** Where a point of the framed page is on the judge's own page. */
function outside(e: HTMLElement): Point | null {
  if (!e.isConnected) return null
  const box = e.getBoundingClientRect()
  let point = { x: box.left + Math.min(box.width * 0.62, box.width - 8), y: box.top + box.height * 0.6 }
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
  if (parts.hand) parts.hand.style.transform = `translate3d(${at.x}px, ${at.y}px, 0)`
}

export function show(on: boolean) {
  shown = on
  if (parts.hand) parts.hand.dataset.on = String(on)
  if (!on) { goal = null; cancelAnimationFrame(frame); frame = 0 }
}
/** Starts a move and says how long it takes. */
export function moveTo(e: HTMLElement): number {
  if (!shown) {
    const box = parts.frame?.getBoundingClientRect()
    if (box) at = { x: box.left + box.width * 0.78, y: box.bottom + 40 } // it comes up from the water
    show(true)
  }
  from = at
  const to = outside(e) ?? at
  began = performance.now()
  lasts = reducedMotion() ? 0 : Math.min(950, 380 + Math.hypot(to.x - at.x, to.y - at.y) * 0.75)
  goal = () => outside(e)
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

/** Brings one thing to the middle and, on a wide screen, closer. */
export async function focus(e: HTMLElement | null, zoom = 1) {
  const view = parts.view
  if (!view) return
  const page = view.contentWindow!
  const [w, h] = [view.offsetWidth, view.offsetHeight]
  const still = reducedMotion()
  const s = still || w < 720 ? 1 : zoom
  if (!e) { view.style.transform = ''; return }
  const box = e.getBoundingClientRect()
  const most = page.document.documentElement.scrollHeight - h
  // A tall thing is shown from its top.
  const middle = box.height * s > h * 0.8 ? box.top + (h * 0.42) / s : box.top + box.height / 2
  const y = Math.max(0, Math.min(most, page.scrollY + middle - h * 0.48))
  const [cx, cy] = [box.left + box.width / 2, middle - (y - page.scrollY)]
  const clamp = (v: number, size: number) => Math.min(0, Math.max(size - size * s, v))
  view.style.transform = s === 1 ? '' : `translate(${clamp(w / 2 - cx * s, w)}px, ${clamp(h / 2 - cy * s, h)}px) scale(${s})`
  await settle(page, y, still ? 0 : 620)
}
