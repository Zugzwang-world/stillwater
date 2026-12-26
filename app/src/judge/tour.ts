// Plays the steps. It waits for real results, stops when the judge takes over, and can start any
// step from nothing, so back, forward and "again" always work.
import { getVoice, hold, hush, say, spoken } from '../listen/voice.ts'
import { tide } from '../look/tide.ts'
import type { Stage } from './stage.ts'
import { find, usable } from './targets.ts'
import * as hand from './hand.ts'
import { get, set, fresh, route } from './store.ts'
import { acts, type Act } from './acts.ts'
import { prepare } from './prepare.ts'
import type { Source } from './words.ts'
import type { Evidence } from './evidence.ts'

class Stopped extends Error {}
/** What the step needed is not on the screen, for example because the judge went elsewhere. */
class Lost extends Error {}

// Two frames. One is on show, and the other gets the next picture ready behind it, so that the judge
// never looks at an empty screen.
let frames: HTMLIFrameElement[] = []
let front = 0
let round = 0
export const times: { id: string; seconds: number }[] = []
;(window as any).__tour = { times, get }

const stageOf = (i: number) => (frames[i]?.contentWindow as any)?.__stage as Stage | undefined
const stageNow = () => stageOf(front)
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms))

/** A slow laptop is not a broken one. While the chain in the frame still answers, a wait may go on, up to this long. */
const PATIENCE = 90_000
const answers = (stage: Stage) => Promise.race([
  Promise.resolve(stage.shop.drive.get().net ?? stage.net.connect()).then((net) => net.s.deal.read('core')).then(() => true, () => false),
  sleep(8000).then(() => false),
])
const LATE = Symbol('late')
async function patient<V>(stage: Stage, work: Promise<V>, most: number): Promise<V> {
  work.catch(() => {}) // when it fails after we have gone on
  for (let waited = most; ; waited += most) {
    const v = await Promise.race([work, sleep(most).then(() => LATE)])
    if (v !== LATE) return v as V
    if (waited >= PATIENCE || !(await answers(stage))) throw new Error(`Nothing after ${waited / 1000} s`)
  }
}

/** The walkthrough on the page in the frame, if it has one (look/Walk.tsx). */
const walkIn = (stage?: Stage) => stage?.window.document.querySelector<HTMLElement>('[data-walk]')
const order = (stage: Stage, order: 'play' | 'pause' | 'go', beat = 0) => {
  const { CustomEvent } = stage.window as any
  stage.window.dispatchEvent(new CustomEvent('walk', { detail: { id: walkIn(stage)!.dataset.walk, order, beat } }))
}
/** For the presenter, Next goes through the beats of a walkthrough before it leaves the page. */
let cue: (() => void) | undefined
/** The presenter speaks for themselves, so there the voice is silent. */
const hears = () => getVoice().on && !get().present
function onward(by: number) {
  if (cue && by > 0 && get().phase === 'play') { cue(); cue = undefined; return true } // after their own talk, Next leaves the step
  const stage = stageNow(), w = walkIn(stage)
  if (!stage || !w || get().busy) return false
  const to = Number(w.dataset.at) + by
  if (to < 0 || to >= w.querySelectorAll('.walk-steps li').length) return false
  order(stage, 'go', to)
  return true
}

export type Tour = ReturnType<typeof tour>
function tour(mine: number, stage: Stage) {
  const alive = () => { if (mine !== round) throw new Stopped() }
  stage.window.document.documentElement.classList.toggle('shown', get().present) // larger words, see stage.ts
  /** Waits, and the wait stands still while the judge drives or reads. */
  const beat = async (ms: number) => {
    let left = ms
    for (let last = performance.now(); left > 0 || get().phase === 'paused' || get().open;) {
      await sleep(Math.max(16, Math.min(60, left)))
      alive()
      const now = performance.now()
      if (get().phase !== 'paused' && !get().open) left -= now - last
      last = now
    }
  }
  /** The app says what went wrong and can do the same action again. The guide lets it, once. */
  let mended = 0
  const mend = () => {
    const wrong = stage.window.location.hash.startsWith('#/shop') && flow().error
    if (!wrong) return
    if (mended++) throw new Error(wrong)
    console.info('The app tries again:', wrong)
    void stage.shop.retry()
  }
  const until = async <V>(test: () => V, most = 8000): Promise<V | undefined> => {
    for (let left = most; left > 0; left -= 60) { mend(); const v = test(); if (v) return v; await beat(60) }
    return test() || undefined
  }
  /** The same, and without the result the step has failed. Nothing is ever shown as done that was not. */
  const must = async <V>(test: () => V, most = 12_000): Promise<V> => {
    for (let waited = most; ; waited += most) {
      const v = await until(test, most)
      if (v) return v
      if (!flow().busy || waited >= PATIENCE || !(await answers(stage))) throw new Error(`No result after ${waited / 1000} s`)
      alive()
    }
  }
  const need = async (name: string, most = 8000, press = false) => {
    const e = await until(() => { const e = find(name, stage.window.document, document); return e && (!press || usable(e)) ? e : undefined }, most)
    if (!e) throw new Lost(name)
    return e
  }
  /** Shows one thing, or several together, close and whole. */
  const look = async (names: string | string[], zoom = 0, most = 2500, room: Parameters<typeof hand.focus>[2] = {}) => {
    const all = await Promise.all([names].flat().map((n) => need(n, most)))
    hand.show(false)
    void hand.focus(all, zoom, room)
    await beat(600)
  }
  /** Back to the whole picture. */
  const wide = async () => { void hand.focus(null); await beat(300) }
  const point = async (e: HTMLElement, beside = false) => { await beat(hand.moveTo(e, beside)) }
  /** Moves the hand to a button and presses it. `or` does the same thing if the button is not on the screen. */
  const press = async (name: string, { zoom, still, most, pause = 260, or }: { zoom?: number; still?: boolean; most?: number; pause?: number; or?: () => unknown } = {}) => {
    let e: HTMLElement
    try { e = await need(name, or ? most ?? 2500 : most, true) } catch (error) {
      if (!(error instanceof Lost) || !or) throw error
      console.info('Not on the screen, so done without the hand:', name)
      void or()
      return beat(pause)
    }
    if (!still) { void hand.focus(e, zoom); await beat(240) }
    await point(e)
    await beat(140)
    e = await need(name, most, true) // the page may have drawn it again
    hand.pressed()
    await beat(110)
    e.focus({ preventScroll: true })
    e.click()
    await beat(pause)
  }
  const type = async (name: string, words: string) => {
    const e = (await need(name)) as HTMLInputElement
    const kind = e instanceof (stage.window as any).HTMLTextAreaElement ? 'HTMLTextAreaElement' : 'HTMLInputElement'
    const put = Object.getOwnPropertyDescriptor((stage.window as any)[kind].prototype, 'value')!.set!
    const step = Math.max(1, Math.round(words.length / 36))
    for (let n = step; ; n += step) {
      put.call(e, words.slice(0, n)); e.dispatchEvent(new (stage.window as any).Event('input', { bubbles: true }))
      if (n >= words.length) break
      await beat(28)
    }
  }
  /** Opens a screen of the app, without a new line in the browser's history. */
  const go = async (hash: string, ready?: string) => {
    await hand.focus(null)
    stage.open(hash)
    if (ready) await need(ready, 15_000)
    alive()
  }
  /** She says what this shop may check, in her own words, and her fish rise to that depth. */
  const allow = async () => {
    const proves = () => Object.values(flow().rules.switches).includes('prove')
    await press('say-rules .btn', { or: () => stage.shop.setRules('check') })
    await until(() => proves() && !flow().busy, 20_000)
    if (!proves()) await stage.shop.setRules('check')
  }
  const flow = () => stage.shop.drive.get()
  const seen = (name: string) => Boolean(find(name, stage.window.document, document))
  /** The shop's offer waits for her tap. */
  const offered = () => { const f = flow(); return seen('approve') || (f.step === 'buy' && !f.busy && f.lines.length > 0 && !f.error && f.lines.at(-1)?.who !== 'app' && stage.waiting(f.net!, f.shop)) }
  /** Moves the walkthrough on the page. Without a beat it plays by itself. */
  const walk = async (beat?: number) => {
    const w = await until(() => walkIn(stage), 4000)
    if (!w) return false
    w.scrollIntoView({ block: 'start' })
    order(stage, beat === undefined ? 'play' : 'go', beat)
    return true
  }
  /** Waits until the presenter presses Next, or until something else has happened. */
  const cued = async (or: () => boolean) => { let go = false; cue = () => { go = true }; await until(() => go || or(), 3_600_000); cue = undefined }
  // The voice, when it is on. A line begins when the one before has ended, and the next picture waits for its end.
  let line: Promise<unknown> = Promise.resolve(), over = true
  const told = async () => { while (!over) await beat(60); alive() }
  const tell = async (id: string) => {
    if (!hears() || !spoken[id]) return
    await told()
    over = false
    line = say(id).then(() => { over = true })
    void line
  }
  return {
    walk, cued, tell, told, hears: hears(), present: get().present,
    narrow: stage.window.innerWidth < 760, stage, flow, seen, offered, allow, beat, until, must, need, look, wide, point, press, type, go, alive,
    source: (source?: Source) => { alive(); set({ source }) },
    evidence: (evidence: Evidence) => { alive(); set({ evidence }) },
    set: (change: Parameters<typeof set>[0]) => { alive(); set(change) },
    hands: (on: boolean) => hand.show(on),
  }
}

/** Loads the app in one of the frames, with nobody's facts in it. */
let sweeping: ReturnType<typeof setTimeout> | undefined
async function open(i: number): Promise<Stage> {
  clearTimeout(sweeping) // this frame is needed again
  const page = frames[i].contentWindow!
  ;(page as any).__stage = undefined
  keepVisitor()
  const own = new URLSearchParams(location.search).has('own-chain') ? '&own-chain' : ''
  page.location.replace(`${location.origin}${location.pathname}?stage=${++loads}${own}#/judge/stage`)
  for (let n = 0; n < 400; n++) {
    const stage = stageOf(i)
    if (stage) { if (new URLSearchParams(location.search).has('recorded')) stage.line.always = true; return stage }
    await sleep(50)
  }
  throw new Error('The app did not open')
}
let loads = 0
const wave = tide(() => document.querySelector<HTMLElement>('.j-frame'))
/** The next picture is made in the frame behind, and then takes the place of the old one. */
async function clean(mine: number, act: Act): Promise<Stage> {
  const back = frames.length > 1 ? 1 - front : front
  const stage = await open(back)
  const alive = () => { if (mine !== round) throw new Stopped() }
  alive()
  await patient(stage, prepare(stage, act.needs, act.place, alive), 12_000)
  alive()
  // The water rises over the old picture, and falls from the new one.
  if (PLAYING.includes(get().phase)) { await wave.cross(() => { if (mine === round) turn(back) }); alive() } else turn(back)
  return stage
}
function turn(to: number) {
  const old = front
  front = to
  hand.attach({ view: frames[to] })
  void hand.focus(null)
  set({ front: to })
  // The old picture has faded out, and its chain and its app can stop.
  if (old !== to) sweeping = setTimeout(() => frames[old]?.contentWindow?.location.replace('about:blank'), 900)
}

let warming: Promise<unknown> = Promise.resolve()
/** Opens the shop behind the start screen, so that the first step begins at once. */
function warm(after = 0) {
  const mine = round
  warming = sleep(after).then(() => (mine === round ? open(front) : undefined)).then((stage) => stage?.open('#/shop')).catch(() => {})
}
export function begin(both: HTMLIFrameElement[]) {
  frames = both; front = 0; round++
  hand.attach({ view: both[0] })
  fresh({})
  warm()
  addEventListener('pagehide', giveBack)
}

const NAMES = ['stillwater.vault', 'stillwater.shop', 'stillwater.shop-inbox']
let before: (string | null)[] | null = null
/** A visitor who has played in the shop finds their own vault again afterwards. */
function keepVisitor() {
  before ??= NAMES.map((n) => localStorage.getItem(n))
  NAMES.forEach((n) => localStorage.removeItem(n))
}
function giveBack() {
  before?.forEach((value, i) => { if (value) localStorage.setItem(NAMES[i], value) })
  before = null
}

const isReady = (stage: Stage, act: Act, quick: boolean) => { try { return act.ready(stage.shop.drive.get(), quick || get().present) } catch { return false } }

/** Nothing helped. The picture stays, and the judge chooses. An untouched tour goes on by itself. */
let choose: ((skip: boolean) => void) | undefined
export const decide = (skip: boolean) => choose?.(skip)
const askJudge = () => new Promise<boolean>((done) => { const timer = setTimeout(() => done(true), 12_000); choose = (skip) => { clearTimeout(timer); done(skip) } })

/** The last scene has a page of its own. For a presenter the menu stays away there, and the same keys go on. */
function stayPresenting() {
  const { classList } = document.documentElement
  const on = (e: KeyboardEvent) => {
    const w = document.querySelector<HTMLElement>('[data-walk]')
    if (e.key === 'Escape') { e.preventDefault(); location.hash = '#/judge' }
    else if (w && (e.key === ' ' || e.key === 'PageDown')) { e.preventDefault(); dispatchEvent(new CustomEvent('walk', { detail: { id: w.dataset.walk, order: 'go', beat: Number(w.dataset.at) + 1 } })) }
  }
  const left = () => { if (location.hash.startsWith('#/impact')) return; classList.remove('showing'); removeEventListener('keydown', on, true); removeEventListener('hashchange', left) }
  classList.add('showing'); addEventListener('keydown', on, true); addEventListener('hashchange', left)
}
const impact = Object.keys(import.meta.glob('../impact/Impact.tsx')).length > 0
const PLAYING = ['play', 'paused', 'stuck']
export async function play(id: string, { quick = get().quick, present = get().present, anew = false } = {}) {
  const mine = ++round
  hush(); hold(false)
  cue = undefined
  const list = route(quick, present)
  const first = Math.max(0, list.findIndex((s) => s.id === id))
  const phase = PLAYING.includes(get().phase) ? 'play' : get().phase // the old picture stays until the new one is there
  driving(false)
  hand.show(false)
  fresh({ phase, busy: true, front, quick, present, at: first, passed: list.slice(0, first).map((s) => s.id) })
  if (anew) times.length = 0
  let stage: Stage | undefined
  if (phase !== 'end') {
    await Promise.race([warming, sleep(8000)])
    if (mine !== round) return
    stage = stageNow()
    // The shop behind the start screen may still be finding its chain.
    for (let n = 0; n < 100 && phase === 'start' && stage && acts[id]?.needs === 'nothing' && !isReady(stage, acts[id], quick); n++) { await sleep(60); if (mine !== round) return }
  }
  for (let i = first; i < list.length; i++) {
    const { id } = list[i]
    const act = acts[id]
    history.replaceState(null, '', `#/judge/${present ? 'present/' : ''}${id}`) // a reload comes back here
    set({ at: i, say: undefined, evidence: undefined, source: undefined, took: false, open: undefined })
    if (!act && !quick && impact) { hand.show(false); if (present) stayPresenting(); location.hash = '#/impact'; return } // it ends on what changed, in full size
    if (!act) { hand.show(false); set({ phase: 'end', busy: false, passed: [...get().passed, id] }); return }
    let began = performance.now()
    for (let tries = 0; ; tries++) {
      try {
        if (!stage || !isReady(stage, act, quick)) { set({ busy: true }); hand.show(false); stage = await clean(mine, act) }
        else if (i > first && !tries) wave.swell() // the same picture goes on, and a low wave passes under it
        if (mine !== round) return
        set({ busy: false, again: false, ...(get().phase === 'paused' ? {} : { phase: 'play' }) })
        const { line } = stage
        line.live = line.recorded = false
        // The chip says "live" only after a live answer, and one recorded answer makes it a recorded talk.
        line.heard = () => { if (mine === round) set({ live: get().live || line.live, taped: get().taped || line.recorded, ...(['asking', 'claude'].includes(get().source ?? '') ? { source: line.recorded ? 'recorded' : 'claude' } : {}) }) }
        hand.stand(act.tall)
        const now = tour(mine, stage)
        await act.play(now, quick)
        await now.told()
        set({ passed: [...new Set([...get().passed, id])] })
        if (present) { hand.show(false); set({ waits: true }); return }
        await now.beat(now.hears ? 700 : (quick && act.short) || (act.rest ?? 1600)) // the voice has already given the picture its time
        break
      } catch (error) {
        if (error instanceof Stopped || mine !== round) return
        console.info('This step did not finish:', id, String(error))
        stage = undefined
        set({ say: undefined, evidence: undefined, source: undefined })
        hand.show(false)
        if (tries % 2 === 0) { set({ again: true }); continue } // once more by itself
        set({ phase: 'stuck', busy: false, again: false })
        const skip = await askJudge()
        if (mine !== round) return
        began = performance.now()
        set({ phase: 'play' })
        if (skip) break
      }
    }
    times.push({ id, seconds: Math.round((performance.now() - began) / 100) / 10 })
  }
}

const driving = (on: boolean) => stageNow()?.window.document.documentElement.classList.toggle('driving', on)
export const pause = (took = false) => { if (get().phase === 'play') { set({ phase: 'paused', took }); hold(true); hand.show(false); driving(took); if (took) void hand.focus(null) } }
export const resume = () => { if (get().phase === 'paused') { driving(false); hold(false); set({ phase: 'play', took: false, open: undefined }) } }
export function step(by: number, past = false) {
  if (get().present && !past && onward(by)) return
  const list = route(get().quick, get().present)
  const to = get().at + by
  if (to < 0 || to >= list.length || !PLAYING.includes(get().phase)) return
  void play(list[to].id)
}
export function leave() { round++; hush(); clearTimeout(sweeping); hand.show(false); fresh({ front }); history.replaceState(null, '', '#/judge'); warm(700) }
/** The page is closing, or the visitor opened another door. */
export function close() { round++; hush(); clearTimeout(sweeping); removeEventListener('pagehide', giveBack); giveBack(); fresh({}) }
