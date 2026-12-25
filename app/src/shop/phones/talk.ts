// The talk on Ana's phone, as it is shown. The guard, the voices, the catalogue and the way to Claude are
// in ../../voice/. Here is the order of things: her words, the number that leaves them, then her AI.
import { useSyncExternalStore } from 'react'
import { reducedMotion } from '../../look/motion.ts'
import type { Caught, Piece } from '../../voice/guard.ts'
import { anaMeasures, anaSays, occasion, phoneSays, preparedStart, thing, things, type Thing } from '../../voice/story.ts'
import { look, say, talkAgain } from '../../voice/talk.ts'
import { getVoice, hush, listen as hear, speak as aloud, speakAsItComes, type Who } from '../../voice/voice.ts'

export type { Thing, Shape } from '../../voice/story.ts'
export interface Said { id: number; who: 'ana' | 'ai' | 'phone'; text: string; pieces?: Piece[]; forAI?: string; cards?: Thing[]; prepared?: boolean; ms: number }
export interface Talk { lines: Said[]; coming: string; mode: '' | 'thinking' | 'playing'; kept?: { line: number; caught: Caught[]; asks: boolean }; picked: boolean; sound: boolean; example: boolean }

const fresh = (): Talk => ({ lines: [], coming: '', mode: '', picked: false, sound: true, example: false })
let talk = fresh(), count = 0, run = 0
const listeners = new Set<() => void>()
const set = (change: Partial<Talk>) => { talk = { ...talk, ...change }; listeners.forEach((l) => l()) }
export const getTalk = () => talk
export const useTalk = () => useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l) } }, getTalk)
export function forgetTalk() { run++; saidLast = ''; hush(); talkAgain(); talk = { ...fresh(), sound: talk.sound }; set({}) }
export function setSound(sound: boolean) { if (!sound) hush(); set({ sound }) }

/** In the judges' guide the talk waits for its press. It is silent there and four times as fast, unless somebody presents it (`aloud`). */
const page = document.documentElement.classList
const inFrame = () => page.contains('in-guide')
const guided = () => inFrame() && !page.contains('aloud')
const perWord = () => (guided() ? 70 : 300)
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, reducedMotion() ? Math.min(ms, 400) : ms))
/** Ends with the voice, and never before the words could be read. */
export async function speak(text: string, who: Who): Promise<void> {
  const loud = talk.sound && !guided() && getVoice().canSpeak
  await Promise.all([loud ? aloud(who, text) : undefined, wait(text.split(/\s+/).length * perWord() * (loud ? .5 : 1) + (guided() ? 250 : 500))])
}
let saidLast = ''
/** One line aloud, without the talk on the screen. The same line is not said twice in a row. */
export function sayOnce(text: string, who: Who) { if (text !== saidLast && talk.sound && !guided() && getVoice().canSpeak) { saidLast = text; void aloud(who, text) } }
function add(who: Said['who'], text: string, more: Partial<Said> = {}) { const line: Said = { id: ++count, who, text, ms: perWord(), ...more }; set({ lines: [...talk.lines, line], coming: '' }); return line }
const guarded = (text: string) => { const g = look(text); return { pieces: g.pieces, forAI: g.forAI, caught: g.caught } }

// ---------------------------------------------------------------- "Hear Ana ask"

type Turn = readonly ['ana' | 'ai', string, Thing[]?]
const three = things.slice(0, 3)
const opening: Turn[] = [
  ['ana', anaSays[0]], ['ai', preparedStart.say],
  ['ana', anaSays[1]], ['ai', "No, keep those in your vault. I can't see them, and I don't need to. When you pick something, your vault can tell the shop if it fits."],
  ['ai', 'Okay, here are three I like.', three],
]
const afterPick: Turn[] = [
  ['ana', anaSays[2]], ['ai', "Good pick. That's Linen House. You've never bought there, so they know nothing about you. What may they check?"],
  ['ana', anaSays[3]], ['ai', "Got it. Save that rule on your screen, and I'll talk to the shop."],
]
async function play(turns: readonly Turn[], mine: number) {
  for (const [who, text, cards] of turns) {
    if (mine !== run) return false
    if (who === 'ai') { set({ mode: 'thinking' }); await wait(guided() ? 200 : 600); if (mine !== run) return false; set({ mode: 'playing' }) }
    add(who, text, { cards, ...(who === 'ana' && guarded(text)) })
    await speak(text, who); await wait(guided() ? 80 : 260)
  }
  return mine === run
}
/** Ana's side, played. It stops at the cards for a moment, so that the visitor may choose for her. */
export async function hearAna(chosen: () => Promise<unknown>) {
  const mine = ++run
  hush(); talkAgain(); set({ ...fresh(), sound: talk.sound, mode: 'playing', example: true })
  if (!(await play(opening, mine))) return
  if (inFrame()) return set({ mode: '' })
  await wait(3200)
  if (mine === run) await chosen()
}
/** She has chosen the shirt. In the played talk she says so herself. */
export async function choose(): Promise<boolean> {
  const mine = ++run
  hush(); set({ mode: 'playing', picked: true })
  const done = await play(talk.example ? afterPick : talk.lines.some((l) => l.who === 'ai' && /may they check/i.test(l.text)) ? [] : [['ai', "Good pick. That's Linen House. They know nothing about you. Next, say what they may check."]], mine)
  if (done) set({ mode: '' })
  return done
}
export async function notHere(t: Thing) {
  const mine = ++run
  hush(); set({ mode: 'playing' })
  if (await play([['ai', `The ${t.title.toLowerCase()} is only an example. Of these, only the linen shirt from Linen House has an offer on the contract.`]], mine)) set({ mode: '' })
}
/** "What if she says a number?" All four measurements, said aloud. */
export async function sayNumber() {
  const mine = ++run
  hush(); set({ mode: 'playing', example: true })
  const line = add('ana', anaMeasures, guarded(anaMeasures))
  await speak(anaMeasures, 'ana')
  if (mine === run) await keepBack(line, look(anaMeasures).caught, mine)
}

// ---------------------------------------------------------------- the number that leaves her sentence

/** How long one number is on its way to the vault. */
export const flight = 900
export const fits = (c: Caught) => (c.fact !== null && c.value !== undefined) || c.word !== undefined
async function keepBack(line: Said, caught: Caught[], mine: number) {
  set({ kept: { line: line.id, caught, asks: false } })
  await wait(flight + caught.length * 90 + 250)
  if (mine !== run) return
  const mayGo = caught.some(fits), full = caught.some((c) => c.word || c.fact === null) ? phoneSays.words : caught.length > 1 ? phoneSays.numbers : phoneSays.number
  const words = mayGo && !/vault/.test(full) ? `${full} Put it in your vault?` : mayGo ? full : full.replace(/ Put (it|them) in your vault\?/, '')
  add('phone', words)
  set({ mode: '', kept: { line: line.id, caught, asks: true } })
  if (talk.sound) await speak(words, 'phone')
}
export const letGo = () => { hush(); set({ kept: undefined }) }

// ---------------------------------------------------------------- the visitor's own words

export const listen = async (picked: () => unknown) => { run++; set({ mode: '' }); const text = await hear(); if (text.trim()) await sayToAi(text.trim(), picked) }
/** The guard comes first, on this device. What is left goes to her AI. */
export async function sayToAi(text: string, onward: () => unknown) {
  const mine = ++run, g = guarded(text), was = talk.picked
  hush(); set({ example: false, kept: undefined, mode: 'playing' })
  const line = add('ana', text, { ...g, ms: 0 })
  if (g.caught.length) { await wait(500); if (mine !== run) return; await keepBack(line, g.caught, mine); if (mine !== run) return }
  set({ mode: 'thinking' })
  const voice = talk.sound && !guided() && getVoice().canSpeak ? speakAsItComes('ai') : undefined
  const told = await say(text, (more) => { if (mine === run) { set({ coming: talk.coming + more }); voice?.more(more) } })
  if (mine !== run) return
  const cards = told.show.flatMap((id) => thing(id) ?? []), before = talk.lines.findLast((l) => l.cards)?.cards?.map((t) => t.id).join()
  add('ai', told.say, { ms: 0, prepared: told.recorded, cards: cards.length > 1 && cards.map((t) => t.id).join() !== before ? cards : undefined })
  set({ mode: '', picked: was || told.chosen !== null })
  await voice?.end()
  if (mine === run && was && told.chosen) await onward() // she has said what the shop may check
}
export { occasion }
