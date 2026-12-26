// One voice for the whole website. It plays recorded lines, one at a time, and says which word it is at.
// It is off until somebody turns it on. No service is asked while it plays: the sound files are part of the site.
import { useSyncExternalStore } from 'react'
import recorded from './voice.json'

export interface Spoken { file: string; s: number; words: [string, number, number][]; cues: [string, number][] }
export const spoken = recorded as unknown as Record<string, Spoken>
export interface Voice {
  on: boolean
  id?: string // the line that is being said, or was said last
  held: boolean // somebody pressed Pause
}
let voice: Voice = { on: false, held: false }
const listeners = new Set<() => void>()
const set = (change: Partial<Voice>) => { voice = { ...voice, ...change }; listeners.forEach((l) => l()) }
const follow = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }
export const getVoice = () => voice
export const useVoice = () => useSyncExternalStore(follow, getVoice, getVoice)

const url = (id: string) => `${import.meta.env.BASE_URL}voice/${spoken[id].file}`
const sound = new Audio()
sound.preload = 'auto'
/** While tools/record.ts films the page, its clock runs slower. Then nothing is played: the film gets the lines afterwards, at the moments written down here. */
const film = (window as unknown as { __said?: [file: string, at: number][] }).__said
let end: ((whole: boolean) => void) | undefined, tick = 0, from = 0, silent = false, stood = 0

/** Seconds into the line. If the browser does not play the sound, a clock goes on in its place, so the words still move. */
export const at = () => (silent ? (voice.held ? stood : (performance.now() - from) / 1000) : sound.currentTime)
/** The next line is fetched before it is needed. */
const ahead = new Set<string>()
export const fetchLine = (id?: string) => { if (!id || !spoken[id] || ahead.has(id)) return; ahead.add(id); void fetch(url(id)).catch(() => ahead.delete(id)) }

/** Says a line. Ends with true at the end of the line, and with false when something else came between. */
export function say(id: string, cue?: (name: string) => void): Promise<boolean> {
  hush()
  const line = spoken[id]
  if (!voice.on || !line) return Promise.resolve(false)
  return new Promise((done) => {
    let next = 0
    const over = (whole: boolean) => { if (end !== over) return; end = undefined; cancelAnimationFrame(tick); clearTimeout(tick); sound.pause(); done(whole); setTimeout(() => { if (!end && voice.id === id) set({ id: undefined }) }, 1300) }
    end = over; silent = Boolean(film); stood = 0; from = performance.now()
    film?.push([spoken[id].file, from])
    if (!film) sound.src = url(id)
    set({ id })
    const watch = () => {
      if (end !== over) return
      const now = at()
      for (; next < line.cues.length && line.cues[next][1] <= now + 0.05; next++) cue?.(line.cues[next][0])
      if (now >= line.s - 0.06 || (!silent && sound.ended)) return over(true)
      tick = window.setTimeout(watch, 40) // not a frame: a hidden tab goes on speaking
    }
    if (!voice.held && !film) sound.play().catch(() => { silent = true; from = performance.now() })
    watch()
  })
}
export const hush = () => end?.(false)
export const speaking = () => Boolean(end)
export function hold(held: boolean) {
  if (held === voice.held) return
  if (silent) { if (held) stood = (performance.now() - from) / 1000; else from = performance.now() - stood * 1000 }
  set({ held })
  if (!end || silent) return
  if (held) sound.pause(); else void sound.play().catch(() => {})
}
/** Turned on by a click, and only by a click: then every browser lets it speak. */
export function turn(on: boolean) {
  if (on === voice.on) return
  if (!on) hush()
  document.documentElement.classList.toggle('hears', on)
  set({ on, held: false, id: undefined })
  dispatchEvent(new Event('resize')) // the pages have a little less room now, or all of it again
}
