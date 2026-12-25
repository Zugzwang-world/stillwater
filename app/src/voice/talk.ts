// Ana's free talk with her AI, before any shop is asked. `say` puts her words through the guard first,
// and nothing but `forAI` goes to our server.
import { useSyncExternalStore } from 'react'
import { guard, type Guarded, type Hers } from './guard.ts'
import { anaSays, prepared as answers, preparedHello, preparedStart, thing, type Thing, type Told } from './story.ts'
import { getVault } from '../vaultStore.ts'

export interface Line { who: 'ana' | 'ai'; text: string; guarded?: Guarded; recorded?: true }
export interface Talk {
  lines: Line[] // Ana's lines hold her own words for this screen; `guarded.forAI` is what her AI read
  coming: string // her AI's words as they arrive
  working: boolean
  show: Thing[] // the cards on the screen
  chosen: Thing | null // what she picked; only a thing with a contract is ever picked
  recorded: boolean // some of it did not come from Claude just now: say "Prepared answer"
  usd: number
}
export interface TalkRequest { messages: { role: 'user' | 'assistant'; content: string }[] }
/** One line of the answer: words as they come, and at the end the whole of it. */
export type TalkPart = { type: 'words'; text: string } | ({ type: 'done'; recorded?: true; usd?: number; ms?: number } & Told) | { type: 'error'; error: string }

const fresh = (): Talk => ({ lines: [], coming: '', working: false, show: [], chosen: null, recorded: false, usd: 0 })
let talk = fresh()
let round = 0
const listeners = new Set<() => void>()
const set = (change: Partial<Talk>) => { talk = { ...talk, ...change }; listeners.forEach((l) => l()) }
export const getTalk = () => talk
export const useTalk = () => useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l) } }, getTalk, getTalk)
export function talkAgain() { round++; talk = fresh(); set({}) }

/** What is in the vault now, for the guard to look for. */
export const hers = (): Hers => { const v = getVault(); return { facts: { ...v.own.facts, ...v.card.facts }, words: v.words } }
/** Her sentence as the guard sees it. Good for showing what is held back before anything is sent. */
export const look = (text: string, before = talk.lines.findLast((l) => l.who === 'ana')?.text): Guarded => guard(text, hers(), before)

/** Sends her words, without what the guard held back, and gives what her AI said. */
export async function say(text: string, onWords: (more: string) => void = () => {}): Promise<Told & { recorded: boolean }> {
  const mine = round
  const guarded = look(text)
  set({ lines: [...talk.lines, { who: 'ana', text, guarded }], coming: '', working: true })
  const messages: TalkRequest['messages'] = talk.lines.map((l) => (l.who === 'ana' ? { role: 'user', content: l.guarded!.forAI } : { role: 'assistant', content: l.text }))
  const words = (more: string) => { if (mine === round) { set({ coming: talk.coming + more }); onWords(more) } }
  let end: Extract<TalkPart, { type: 'done' }>
  try { end = await ask({ messages }, words) } catch {
    end = { type: 'done', recorded: true, ...preparedAnswer(messages) } // no server or no Claude: the page goes on by itself, and says so
    if (mine === round) set({ coming: '' })
    for (const word of end.say.split(/(?<= )/)) { words(word); await new Promise((r) => setTimeout(r, 45)) }
  }
  if (mine !== round) return { ...end, recorded: Boolean(end.recorded) }
  const show = end.show.flatMap((id) => thing(id) ?? [])
  const chosen = thing(end.chosen ?? '')
  set({ lines: [...talk.lines, { who: 'ai', text: end.say, ...(end.recorded && { recorded: true as const }) }], coming: '', working: false,
    show: show.length ? show : talk.show, chosen: chosen?.contract ? chosen : talk.chosen, recorded: talk.recorded || Boolean(end.recorded), usd: talk.usd + (end.usd ?? 0) })
  return { say: end.say, show: end.show, chosen: end.chosen, recorded: Boolean(end.recorded) }
}

let quietUntil = 0
async function ask(request: TalkRequest, onWords: (more: string) => void): Promise<Extract<TalkPart, { type: 'done' }>> {
  if (Date.now() < quietUntil) throw new Error('It did not answer a moment ago')
  const stop = new AbortController()
  const patience = setTimeout(() => { quietUntil = Date.now() + 60_000; stop.abort() }, 9000) // for the first words
  try {
    const response = await fetch('/api/talk', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(request), signal: stop.signal })
    if (!response.ok || !response.body || !response.headers.get('content-type')?.includes('ndjson')) throw new Error(`No answer (${response.status})`)
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
    let rest = ''
    for (;;) {
      const { value, done } = await reader.read()
      if (done) throw new Error('The answer broke off')
      const lines = (rest + value).split('\n')
      rest = lines.pop()!
      for (const line of lines) {
        const part = JSON.parse(line) as TalkPart
        if (part.type === 'error') throw new Error(part.error)
        clearTimeout(patience)
        if (part.type === 'done') return part
        onWords(part.text)
      }
    }
  } finally { clearTimeout(patience); stop.abort() }
}

const firstCards: Told = { say: 'Here are three I like. Which one is it?', show: ['linen-shirt', 'cotton-dress', 'cardigan'], chosen: null }
/** The written conversation, by what she just said. */
export function preparedAnswer(messages: TalkRequest['messages']): Told {
  const said = messages.filter((m) => m.role === 'user').map((m) => m.content)
  if (said[0] === anaSays[0] && said.length === 1) return preparedStart
  if (said.length === 1) return /\b(shirt|dress|cardigan|scarf|jacket)\b/i.test(said[0]) ? firstCards : preparedHello
  return answers.find((t) => t.when.test(said.at(-1) ?? ''))?.told ?? firstCards
}
