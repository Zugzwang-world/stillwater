// Ana talks and her AI talks back, with what the browser itself has: no service of ours, and no sound
// ever reaches our server. Where the browser can turn speech into words on the device, it is told to.
import { useSyncExternalStore } from 'react'

export type VoiceState = 'ready' | 'listening' | 'none' | 'denied' // none: this browser or this address cannot listen, so she types
export type Who = 'ana' | 'ai' | 'phone' | 'shop'
export interface Voice {
  state: VoiceState
  heard: string // her words while she speaks, for this screen only: they have not been through the guard yet
  speaking: Who | null
  onDevice: boolean | null // null until the browser has been asked
  canSpeak: boolean
}
const Recognition: any = typeof window === 'undefined' ? undefined : (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition
const synth: SpeechSynthesis | undefined = typeof window === 'undefined' ? undefined : window.speechSynthesis
const LANG = 'en-US'

// A page on the Wi-Fi address is not a safe place for the browser, so there is no microphone there.
let voice: Voice = { state: Recognition && typeof window !== 'undefined' && window.isSecureContext ? 'ready' : 'none', heard: '', speaking: null, onDevice: null, canSpeak: Boolean(synth) }
const listeners = new Set<() => void>()
const set = (change: Partial<Voice>) => { voice = { ...voice, ...change }; listeners.forEach((l) => l()) }
export const getVoice = () => voice
export const useVoice = () => useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l) } }, getVoice, getVoice)

/** One true sentence about where the sound goes. Show it beside the microphone. */
export const soundNote = (v: Voice) => (v.state === 'denied' ? 'The microphone is switched off for this page, so type here.'
  : v.state === 'none' ? (Recognition ? 'The microphone works on the website, not at this address, so type here.' : 'This browser cannot turn speech into words, so type here.')
  : v.onDevice ? 'Your speech becomes words on this device.' : 'Your browser may send the sound to its maker to turn it into words.')

let asked: Promise<boolean> | undefined
/** Only what is there already is used. Nothing is downloaded for it. */
const onDevice = () => (asked ??= (async () => {
  try { return typeof Recognition?.available === 'function' && await Recognition.available({ langs: [LANG], processLocally: true }) === 'available' } catch { return false }
})().then((yes) => { set({ onDevice: yes }); return yes }))
if (voice.state === 'ready') void onDevice()

// ---------------------------------------------------------------- listening

let ear: any
/** Starts to listen. Ends with her whole sentence, or with '' when nothing was said. Any voice falls silent. */
export async function listen(): Promise<string> {
  hush()
  if (voice.state !== 'ready') return ''
  set({ state: 'listening', heard: '' })
  const local = await onDevice()
  return new Promise((done) => {
    const mine = new Recognition()
    ear = mine
    mine.lang = LANG; mine.interimResults = true; mine.continuous = false; mine.maxAlternatives = 1
    if (local) mine.processLocally = true
    let words = '', state: VoiceState = 'ready'
    mine.onresult = (event: any) => { words = Array.from(event.results as ArrayLike<any>, (r) => r[0].transcript).join(' ').replace(/\s+/g, ' ').trim(); set({ heard: words }) }
    mine.onerror = (event: any) => { if (event.error === 'not-allowed' || event.error === 'service-not-allowed') state = 'denied'; else if (event.error === 'audio-capture' || event.error === 'language-not-supported') state = 'none' }
    mine.onend = () => { if (ear === mine) ear = undefined; set({ state, heard: '' }); done(words) }
    try { mine.start() } catch { set({ state: 'ready' }); done('') }
  })
}
/** She is done: what was heard so far is her sentence. */
export const stopListening = () => ear?.stop()

// ---------------------------------------------------------------- speaking

const LIKED: Record<Who, RegExp[]> = {
  ana: [/Samantha/, /Google UK English Female/, /Aria|Jenny/, /Karen|Moira|Tessa/], ai: [/Ava|Zoe|Allison/, /Serena|Google US English/, /Libby|Sonia/, /Daniel/],
  phone: [/Daniel|Google UK English Male/, /Guy|Ryan/], shop: [/Rishi|Tom|Alex/, /Google UK English Male/, /Christopher/],
}
function pick(who: Who): SpeechSynthesisVoice | undefined {
  const all = (synth?.getVoices() ?? []).filter((v) => v.lang.startsWith('en'))
  const better = [...all].sort((a, b) => Number(/premium|enhanced|natural/i.test(b.name)) - Number(/premium|enhanced|natural/i.test(a.name)))
  const taken = who === 'ai' ? pick('ana')?.name : undefined // the two never sound the same
  for (const name of LIKED[who]) { const found = better.find((v) => name.test(v.name) && v.name !== taken); if (found) return found }
  return better.find((v) => v.name !== taken) ?? better[0]
}
synth?.getVoices() // some browsers load them only after the first question

let turn = 0
/** Says it aloud. Ends when the voice ends, or at once when it is stopped or there is no voice. */
export async function speak(who: Who, text: string): Promise<void> {
  if (!synth || !text.trim()) return
  const mine = turn
  await new Promise<void>((done) => {
    const words = new SpeechSynthesisUtterance(text)
    const v = pick(who)
    if (v) words.voice = v
    words.lang = v?.lang ?? LANG; words.rate = who === 'ana' ? 1.06 : 1.02; words.pitch = who === 'phone' ? 0.95 : 1
    words.onstart = () => { if (mine === turn) set({ speaking: who }) }
    // Some browsers forget to say that they are done, so there is an end in any case.
    const late = setTimeout(() => done(), 2500 + text.length * 110)
    words.onend = words.onerror = () => { clearTimeout(late); done() }
    ends.add(() => { clearTimeout(late); done() })
    synth.speak(words)
  })
  if (mine === turn) set({ speaking: null })
}
const ends = new Set<() => void>()
/** Silence, at once. */
export function hush() { turn++; synth?.cancel(); ends.forEach((end) => end()); ends.clear(); if (voice.speaking) set({ speaking: null }) }

/** For words that are still coming in: each sentence is said as soon as it is whole. */
export function speakAsItComes(who: Who) {
  const mine = turn
  let rest = '', line = Promise.resolve()
  const say = (text: string) => { line = line.then(() => (mine === turn ? speak(who, text) : undefined)) }
  return {
    more(text: string) { rest += text; for (let m; (m = rest.match(/^[\s\S]*?[.!?](?=\s)/)); rest = rest.slice(m[0].length)) say(m[0]) },
    end() { if (rest.trim()) say(rest); rest = ''; return line },
  }
}
