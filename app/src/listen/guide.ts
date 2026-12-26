// The guide on a page: it goes through the lines of the script, and moves the picture at their cues. The picture waits for the voice.
import { useSyncExternalStore } from 'react'
import { apply, goals, type Goal } from './targets.ts'
import { fetchLine, getVoice, hold, hush, say, speaking, spoken } from './voice.ts'

export interface Guide { page?: string; ids: string[]; at: number; over: boolean; goal?: Goal }
let guide: Guide = { ids: [], at: 0, over: false }
const listeners = new Set<() => void>()
const set = (change: Partial<Guide>) => { guide = { ...guide, ...change }; listeners.forEach((l) => l()) }
export const getGuide = () => guide
export const useGuide = () => useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l) } }, getGuide, getGuide)

const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms))
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export const boxes = (g?: Goal) => [g?.on ?? []].flat().map((s) => document.querySelector(s)).filter((e): e is Element => Boolean(e?.getBoundingClientRect().height))

const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)
const scene = () => document.querySelector<HTMLElement>('main')
/** The page as it lies now: how close it is, and how far it is moved. */
let lens = { s: 1, x: 0, y: 0 }, moving = 0
/** The page scrolls and comes closer in one movement. */
function glide(to: { s: number; x: number; y: number }, top: number, ms: number) {
  const mine = ++moving, from = lens, start = scrollY, began = performance.now(), main = scene()
  if (!main) return
  const frame = () => {
    if (mine !== moving) return
    const k = ms ? ease(Math.min(1, (performance.now() - began) / ms)) : 1, mix = (a: number, b: number) => a + (b - a) * k
    lens = { s: mix(from.s, to.s), x: mix(from.x, to.x), y: mix(from.y, to.y) }
    main.style.transformOrigin = '0 0'; main.style.transform = lens.s === 1 && !lens.x && !lens.y ? '' : `translate(${lens.x}px, ${lens.y}px) scale(${lens.s})`
    scrollTo({ top: mix(start, top), behavior: 'instant' })
    if (k < 1) requestAnimationFrame(frame)
  }
  frame()
}
/** Back to the whole page. */
export const whole = (ms = 700) => { if (lens.s !== 1 || lens.x || lens.y) glide({ s: 1, x: 0, y: 0 }, scrollY, calm() ? 0 : ms) }
export const still = () => { moving++; lens = { s: 1, x: 0, y: 0 }; const main = scene(); if (main) main.style.transform = '' }

/** Moves the page until what is lit stands large in the free part of the window, above the subtitles. */
async function show(goal: Goal) {
  apply(goal)
  set({ goal: goal.on ? goal : undefined })
  const all = boxes(goal), main = scene()
  if (!all.length || !main) { whole(); return sleep(goal.scene ? 900 : goal.beat ? 250 : 0) }
  const now = lens, home = main.getBoundingClientRect(), rects = all.map((e) => e.getBoundingClientRect())
  // Where it lies on the page when nothing is moved or enlarged.
  const [left, right] = [Math.min(...rects.map((r) => r.left)), Math.max(...rects.map((r) => r.right))].map((v) => (v - home.left) / now.s)
  const [top, bottom] = [Math.min(...rects.map((r) => r.top)), Math.max(...rects.map((r) => r.bottom))].map((v) => (v - home.top) / now.s)
  const hear = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hear')) || 0, W = document.documentElement.clientWidth, H = innerHeight - hear
  const wide = right - left, tall = bottom - top, most = W < 720 ? 1 : goal.near ?? 1.4
  const s = Math.max(1, Math.min(most, (W * 0.8) / wide, (H * 0.72) / tall))
  const x = s === 1 ? 0 : Math.min(0, Math.max(W - W * s, W / 2 - ((left + right) / 2) * s)), mid = (top + bottom) / 2, y = s === 1 ? 0 : mid * (1 - s)
  const above = main.offsetTop + (tall * s < H - 48 ? mid - H / 2 : top - 24), end = document.documentElement.scrollHeight - innerHeight
  const goes = Math.max(0, Math.min(s === 1 ? end : Infinity, above)), far = Math.abs(goes - scrollY) + Math.abs(s - now.s) * 900 + Math.abs(x - now.x)
  if (far < 4) return
  const ms = calm() ? 0 : Math.min(1100, 480 + far * 0.45)
  glide({ s, x, y }, goes, ms)
  await sleep(ms * 0.8) // the voice begins as the picture arrives
}

let round = 0
async function run(from: number) {
  const mine = ++round, { page, ids } = guide, mark = page ? goals[page] ?? {} : {}
  hush(); hold(false)
  for (let i = from; i < ids.length; i++) {
    const id = ids[i], first = spoken[id]?.cues.find(([, t]) => t === 0)
    set({ at: i, over: false })
    fetchLine(id); fetchLine(ids[i + 1])
    if (first && mark[first[0]]) await show(mark[first[0]])
    while (getVoice().held && mine === round) await sleep(80)
    if (mine !== round || !getVoice().on) return
    const whole = await say(id, (name) => { if (name !== first?.[0] && mark[name]) void show(mark[name]) })
    if (!whole || mine !== round) return
    await sleep(420)
    if (mine !== round) return
  }
  set({ over: true, goal: undefined }); whole()
}
export function open(page: string, ids: string[]) { set({ page, ids, at: 0, over: false, goal: undefined }); if (ids.length) void run(0) }
export function shut() { round++; hush(); still(); set({ page: undefined, ids: [], at: 0, over: false, goal: undefined }) }
export function step(by: number) { const to = guide.at + by; if (to >= 0 && to < guide.ids.length) void run(to) }
export const again = () => void run(0)
/** The visitor looks around by themselves: the whole page is theirs, and the line begins again when they go on. */
export function letGo() { if (!guide.page || guide.over || !getVoice().on) return; round++; hush(); hold(true); set({ goal: undefined }); whole(350) }
export const goOn = () => { if (guide.over) again(); else if (!getVoice().held) hold(true); else if (guide.goal || !guide.page || speaking()) hold(false); else void run(guide.at) }
