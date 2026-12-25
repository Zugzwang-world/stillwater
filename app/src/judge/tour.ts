// Plays the steps. It waits for real results, stops when the judge takes over, and can start any
// step from nothing, so back, forward and "again" always work.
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

let view: HTMLIFrameElement | null = null
let round = 0
export const times: { id: string; seconds: number }[] = []
;(window as any).__tour = { times, get }

export const hold = (frame: HTMLIFrameElement | null) => { view = frame }
const stageNow = () => (view?.contentWindow as any)?.__stage as Stage | undefined
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms))

export type Tour = ReturnType<typeof tour>
function tour(mine: number, stage: Stage) {
  const alive = () => { if (mine !== round) throw new Stopped() }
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
  const until = async <V>(test: () => V, most = 8000): Promise<V | undefined> => {
    for (let left = most; left > 0; left -= 60) { const v = test(); if (v) return v; await beat(60) }
    return test() || undefined
  }
  const need = async (name: string, most = 8000) => {
    const e = await until(() => { const e = find(name, stage.window.document, document); return e && usable(e) ? e : undefined }, most)
    if (!e) throw new Lost(name)
    return e
  }
  const look = async (name: string, zoom = 1, most = 8000) => { const e = await need(name, most); void hand.focus(e, zoom); await beat(420); return e }
  const point = async (e: HTMLElement) => { await beat(hand.moveTo(e)) }
  /** Moves the hand to a button and presses it. `or` does the same thing if the button is not on the screen. */
  const press = async (name: string, { zoom, still, most, pause = 260, or }: { zoom?: number; still?: boolean; most?: number; pause?: number; or?: () => unknown } = {}) => {
    let e: HTMLElement
    try { e = await need(name, or ? most ?? 2500 : most) } catch (error) {
      if (!(error instanceof Lost) || !or) throw error
      console.info('Not on the screen, so done without the hand:', name)
      void or()
      return beat(pause)
    }
    if (!still) { void hand.focus(e, zoom); await beat(240) }
    await point(e)
    await beat(140)
    e = await need(name, most) // the page may have drawn it again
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
  /** Allows the one question of this shop, the way the screen offers it. */
  const allow = async () => {
    const to = flow().place === 'club' ? 'check' : 'check and deliver'
    if (seen('allow')) await press('allow')
    else { if (seen('depths')) await look('depths'); await stage.shop.setRules(to) }
  }
  const flow = () => stage.shop.drive.get()
  const seen = (name: string) => Boolean(find(name, stage.window.document, document))
  /** The shop's offer waits for her tap. */
  const offered = () => { const f = flow(); return seen('approve') || (f.step === 'buy' && !f.busy && f.lines.length > 0 && !f.error && f.lines.at(-1)?.who !== 'app' && stage.waiting(f.net!, f.shop)) }
  return {
    stage, flow, seen, offered, allow, beat, until, need, look, press, type, go, alive,
    source: (source?: Source) => { alive(); set({ source }) },
    evidence: (evidence: Evidence) => { alive(); set({ evidence }) },
    set: (change: Parameters<typeof set>[0]) => { alive(); set(change) },
    hands: (on: boolean) => hand.show(on),
  }
}

/** A frame that has never been used: nobody's facts, no old chat, no old order on the way. */
async function clean(mine: number, act?: Act): Promise<Stage> {
  const stage = await open(mine)
  if (new URLSearchParams(location.search).has('recorded')) stage.line.always = true
  await prepare(stage, act?.needs ?? 'nothing', act?.place)
  return stage
}
async function open(mine: number): Promise<Stage> {
  const old = stageNow()
  if (old) (old.window as any).__stage = undefined
  keepVisitor()
  view!.contentWindow!.location.replace(`${location.pathname}?stage=${mine}#/judge/stage`)
  for (let i = 0; i < 400; i++) {
    const now = stageNow()
    if (now) return now
    await sleep(50)
  }
  throw new Error('The app did not open')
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

const isReady = (stage: Stage, act: Act, quick: boolean) => { try { return act.ready(stage.shop.drive.get(), quick) } catch { return false } }

export async function play(id: string, { quick = get().quick, anew = false } = {}) {
  const mine = ++round
  const list = route(quick)
  const first = Math.max(0, list.findIndex((s) => s.id === id))
  let stage = anew ? undefined : stageNow()
  fresh({ phase: 'loading', quick, at: first, passed: list.slice(0, first).map((s) => s.id) })
  hand.show(false)
  if (anew) times.length = 0
  try {
    for (let i = first; i < list.length; i++) {
      const { id } = list[i]
      const act = acts[id]
      history.replaceState(null, '', `#/judge/${id}`)
      set({ at: i, evidence: undefined, source: undefined, took: false, open: undefined })
      if (!act) { set({ phase: 'end', passed: [...get().passed, id] }); return }
      const began = performance.now()
      for (let tries = 0; ; tries++) {
        if (!stage || !isReady(stage, act, quick)) {
          set({ phase: 'loading' })
          stage = await clean(mine, act)
          if (mine !== round) return
        }
        if (get().phase !== 'paused') set({ phase: 'play' })
        try { await act.play(tour(mine, stage), quick); break } catch (error) {
          if (error instanceof Stopped) return
          console.info('The guide starts this step again:', id, String(error))
          stage = undefined
          if (tries) break
          set({ evidence: undefined })
        }
      }
      set({ passed: [...new Set([...get().passed, id])] })
      if (stage) await tour(mine, stage).beat(act.rest ?? 1600)
      times.push({ id, seconds: Math.round((performance.now() - began) / 100) / 10 })
    }
  } catch (error) {
    if (error instanceof Stopped || mine !== round) return
    set({ phase: 'start', trouble: 'The practice network did not answer. Please try again.' })
    console.info('The guide stopped:', String(error))
  }
}

export const pause = (took = false) => { if (get().phase === 'play') { set({ phase: 'paused', took }); hand.show(false) } }
export const resume = () => { if (get().phase === 'paused') set({ phase: 'play', took: false, open: undefined }) }
export function step(by: number) {
  const list = route(get().quick)
  const to = get().at + by
  if (to < 0 || to >= list.length || get().phase === 'start' || get().phase === 'loading') return
  void play(list[to].id)
}
export function leave() { round++; hand.show(false); giveBack(); fresh({}); history.replaceState(null, '', '#/judge') }
/** The page is closing, or the visitor opened another door. */
export function close() { round++; giveBack(); fresh({}) }
