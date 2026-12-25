// The water that makes the pages one place: it rises over what is there, and falls from what comes next.
// Only `transform` moves, so the browser can run it beside the work of building a page.
import './tide.css'
import { reducedMotion } from './motion.ts'

const RISE = 270, FALL = 365, LIMIT = 1500
const LINE = 'M0 20 C75 4 150 4 225 18 S375 34 450 20 S600 6 675 18 S825 34 900 20 S1050 4 1125 16 S1185 22 1200 20'
const CREST = `<svg class="crest" viewBox="0 0 1200 40" preserveAspectRatio="none"><path d="${LINE} V40 H0 Z"/><path class="foam" d="${LINE}"/></svg>`
const FISH = '<svg class="fish" viewBox="0 0 120 64"><path d="M27 32 L70 2 L113 32 L70 62 Z M34 32 L8 12 L18 32 L8 52 Z"/></svg>'

/** One body of water over `host`. `cross` changes the picture while it is covered. A newer change takes the place of a waiting one. */
export function tide(host: () => HTMLElement | null, page = false) {
  let sea: HTMLElement | undefined
  let state: 'still' | 'rising' | 'over' | 'falling' = 'still'
  let waiting: { change: () => void; may: () => boolean; ready: () => boolean; done: (made: boolean) => void } | undefined
  let guard = 0, round = 0, since = 0

  const make = () => { const w = waiting; waiting = undefined; if (!w) return () => true; try { w.change() } finally { w.done(true) } return w.ready }
  const calm = () => { round++; clearTimeout(guard); sea?.remove(); sea = undefined; state = 'still'; host()?.removeAttribute('data-tide') }
  const layers = () => [...(sea?.children ?? [])] as HTMLElement[]
  const height = () => sea!.offsetHeight + 60
  /** Moves both layers to a height, from wherever they are now. */
  const move = (to: number[], ms: number, easing: string) => Promise.all(layers().map((l, i) => {
    const from = new DOMMatrix(getComputedStyle(l).transform).m42
    const a = l.animate([{ transform: `translateY(${from}px)` }, ...to.map((y) => ({ transform: `translateY(${y}px)` }))], { duration: ms, easing, fill: 'forwards', delay: i ? 0 : to.at(-1) ? 45 : 0 })
    return a.finished
  }))
  const pour = () => {
    if (sea) return
    sea = document.createElement('div')
    sea.className = 'tide'; sea.ariaHidden = 'true'
    if (page) sea.dataset.page = ''
    sea.innerHTML = `<div>${CREST}</div><div>${CREST}${FISH.repeat(page ? 5 : 3)}</div>`
    host()!.append(sea)
    for (const l of layers()) l.style.transform = `translateY(${height()}px)`
  }
  async function fall(mine: number) {
    state = 'falling'
    await move([height()], FALL, 'cubic-bezier(.45, .05, .3, 1)')
    if (mine === round) calm()
  }
  async function change(mine: number) {
    state = 'over'
    const late = () => performance.now() - since > LIMIT - FALL - 100
    while (waiting && !waiting.may() && !late()) { await new Promise((next) => requestAnimationFrame(next)); if (mine !== round) return }
    let ready = make()
    // The next page gets two frames to stand. One that is still loading stays covered, but never for long.
    for (let frames = 0; frames < 2 && !late();) {
      await new Promise((next) => requestAnimationFrame(next))
      if (mine !== round) return
      if (waiting) { ready = make(); frames = 0 } else if (ready()) frames++
    }
    await fall(mine)
  }
  return {
    busy: () => state !== 'still',
    /** `may` says that the change can be made, `ready` that what it made can be seen. Neither is waited for longer than the limit. */
    cross(what: () => void, ready = () => true, may = () => true) {
      waiting?.done(false)
      return new Promise<boolean>((done) => {
        waiting = { change: what, may, ready, done }
        if (reducedMotion() || document.hidden || !host()) { make(); calm(); return }
        // Whatever happens to a frame or a page, the water is gone after this, and the change has been made.
        since = performance.now(); clearTimeout(guard)
        guard = window.setTimeout(() => { try { make() } finally { calm() } }, LIMIT)
        if (state === 'rising' || state === 'over') return
        const mine = ++round
        state = 'rising'
        pour(); host()!.setAttribute('data-tide', '')
        void move([0], RISE, 'cubic-bezier(.25, .55, .35, 1)').then(() => (mine === round ? change(mine) : undefined)).catch(() => {})
      })
    },
    /** A low wave that passes under a picture that goes on. */
    swell() {
      if (state !== 'still' || reducedMotion() || document.hidden || !host()) return
      const mine = ++round
      state = 'falling'; pour()
      clearTimeout(guard); guard = window.setTimeout(calm, LIMIT)
      void move([height() * .62, height()], 760, 'cubic-bezier(.35, .1, .35, 1)').then(() => { if (mine === round) calm() }).catch(() => {})
    },
    calm() { waiting?.done(false); waiting = undefined; calm() },
  }
}
