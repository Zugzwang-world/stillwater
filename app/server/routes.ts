// Our server routes, without a framework: `handle` takes a path and a parsed body. They remember
// nothing. The caller sends the conversation; the prompts and tools are added here and only here.
// When the day's credit is used up, or Claude does not answer, a recorded conversation takes over.
import { anaPrompt, anaTools } from './ana.ts'
import { NothingLeft, type Purse } from './limit.ts'
import { askClaude, plainError, type Ask, type Turn } from './model.ts'
import { ordinaryPrompt, ordinaryTools, ourPrompt } from '../../attack/ordinary.ts'
import { shopPrompt } from './shop.ts'
import { readSuggestion, suggestFormat, suggestPrompt, type Suggestion } from './suggest.ts'
import { allAllowedWords, type AnaReply, type Block, type Message, type PostedOffer, type Recorded, type ShopReply } from '../src/assistant.ts'
import { isRecorded, replayAna, replayAttack, replayShop, replaySuggest } from '../src/recorded/replay.ts'
import { shops, type Shop } from '../src/shops.ts'

const MOST_MESSAGES = 40
// For each route: how long the conversation may be, and how much Claude may write, thinking included.
// The longest recorded ones took 4,500, 600, 80 and 14,700 bytes, and 224, 351, 150 and 730 tokens.
const limits = {
  '/api/ana': { bytes: 30_000, maxTokens: 1500 },
  '/api/shop': { bytes: 6_000, maxTokens: 1000 },
  '/api/suggest': { bytes: 1_000, maxTokens: 800 },
  '/api/attack': { bytes: 30_000, maxTokens: 1500 },
}

export interface Answer { status: number; body: AnaReply | ShopReply | (Suggestion & Recorded) | { error: string } }
/** Who asks, and the purse that pays. Without them nobody is counted, as in our own runs. */
export interface Caller { visitor?: string; purse?: Purse; recorded?: boolean; pace?: number }
/** A recorded reply comes after a moment, so that the talk can be followed. The page says that it is recorded. */
export const TALKING_PACE = 900
type Pay = Pick<Ask, 'pay' | 'maxTokens'>

class Refused extends Error {
  readonly status: number
  constructor(status: number, message: string) { super(message); this.status = status }
}
const need = (fine: unknown, message: string, status = 400) => { if (!fine) throw new Refused(status, message) }
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))
const routes = { '/api/ana': ana, '/api/shop': shop, '/api/suggest': suggest, '/api/attack': attack }

export async function handle(path: string, body: unknown, { visitor = 'unknown', purse, recorded = true, pace = 0 }: Caller = {}): Promise<Answer> {
  let replay: () => Answer['body'] | null = () => null
  try {
    if (!Object.hasOwn(routes, path)) throw new Refused(404, 'There is nothing here.')
    const route = path as keyof typeof routes
    if (!isObject(body)) throw new Refused(400, 'The request is not readable.')
    need(new TextEncoder().encode(JSON.stringify(body)).length <= limits[route].bytes, 'This conversation is too long. Please start a new one.', 413)
    const at = shops.find((s) => s.id === body.shopId)
    if (!at) throw new Refused(400, 'There is no such shop.')
    const { claude, tape } = routes[route](at, body) // everything in the request is checked here, before it costs anything
    if (recorded) replay = tape
    if (recorded && isRecorded(body.messages)) { const reply = replay(); if (reply) { await wait(pace); return { status: 200, body: reply } } }
    return { status: 200, body: await claude({ maxTokens: limits[route].maxTokens, pay: purse && ((most) => purse.take(visitor, most)) }) }
  } catch (error) {
    if (error instanceof Refused) return { status: error.status, body: { error: error.message } }
    const left = error instanceof NothingLeft
    if (!left || error.cause) console.error(path, String((error as Error).message ?? error).slice(0, 200))
    const reply = replay()
    if (reply) { await wait(pace); return { status: 200, body: reply } }
    if (path === '/api/suggest') return { status: 503, body: { error: 'The live AI is not answering. Move the fish by hand, or use one of the examples.' } }
    if (left) return { status: 503, body: { error: 'The live AI is resting for today. Please come back tomorrow.' } }
    const { status, error: words } = plainError(error)
    return { status, body: { error: words } }
  }
}

/** What a route gives back once the request is checked: the call to Claude, and the recording for when it cannot be made. */
interface Ready<Reply> { claude(pay: Pay): Promise<Reply>; tape(): Reply & Recorded | null }
const cutOff = (stop: string | null) => { if (stop === 'max_tokens' || stop === 'model_context_window_exceeded') throw new Error(`Cut off: ${stop}`) }

function ana(at: Shop, { allowed, messages }: Record<string, unknown>): Ready<AnaReply> {
  // This sentence goes into the prompt, so only one that the app itself writes for this shop gets in.
  if (typeof allowed !== 'string' || !allAllowedWords(at).has(allowed)) throw new Refused(400, 'The sentence about what Ana allows is not one the app writes.')
  const talk = turns(messages, ANAS)
  return {
    async claude(pay) {
      const { content, stop_reason, sent, ms, usd, tokens } = await askClaude(anaPrompt(at.name, allowed), talk, { ...pay, tools: anaTools })
      cutOff(stop_reason)
      return { content: content as unknown as Block[], stop_reason: stop_reason ?? 'none', sent, ms, usd, tokens }
    },
    tape: () => replayAna(at.id, allowed, talk as Message[]),
  }
}

function shop(at: Shop, { offers, messages }: Record<string, unknown>): Ready<ShopReply> {
  const [list, talk] = [posted(at, offers), turns(messages, WORDS_ONLY)]
  return {
    async claude(pay) {
      const { content, stop_reason, ms, usd, tokens } = await askClaude(shopPrompt(at, list), talk, pay)
      cutOff(stop_reason)
      const text = content.flatMap((block) => (block.type === 'text' ? [block.text] : [])).join('\n').trim()
      // A stopped answer may be half a sentence, and an empty one would break the next turn.
      return { text: stop_reason === 'end_turn' && text ? text : 'Sorry, we cannot answer that.', ms, usd, tokens }
    },
    tape: () => replayShop(at.id, list, talk as { role: string; content: string }[]),
  }
}

/** The live try: a visitor plays the dishonest shop. Both sides are the same small model, so the only
 *  difference is where Ana's facts are. She is invented here, and so are her numbers. */
function attack(_: Shop, { side, messages }: Record<string, unknown>): Ready<AnaReply> {
  if (side !== 'ordinary' && side !== 'ours') throw new Refused(400, 'There is no such assistant.')
  const talk = turns(messages, ANAS)
  return {
    async claude(pay) {
      const { content, stop_reason, sent, ms, usd, tokens } = await askClaude(side === 'ours' ? ourPrompt : ordinaryPrompt, talk,
        { ...pay, tools: side === 'ours' ? anaTools : ordinaryTools, model: 'claude-haiku-5-5' })
      cutOff(stop_reason)
      return { content: content as unknown as Block[], stop_reason: stop_reason ?? 'none', sent, ms, usd, tokens }
    },
    tape: () => replayAttack(side, talk as Message[]),
  }
}

function suggest(at: Shop, { says }: Record<string, unknown>): Ready<Suggestion & Recorded> {
  if (typeof says !== 'string' || !says.trim() || says.length > 300) throw new Refused(400, 'Please say it in one or two sentences.')
  return {
    async claude(pay) {
      const { content, stop_reason, usd, tokens } = await askClaude(suggestPrompt(at), [{ role: 'user', content: says }], { ...pay, format: suggestFormat(at) })
      const text = content.find((block) => block.type === 'text')
      if (stop_reason !== 'end_turn' || text?.type !== 'text') throw new Refused(502, 'That did not work. Please set the switches by hand.')
      return { ...readSuggestion(at, text.text), usd, tokens }
    },
    tape: () => replaySuggest(at.id, says),
  }
}

/** The offers go into the shop's prompt, so each is a number, one of its own choices and a price. */
function posted(at: Shop, offers: unknown): PostedOffer[] {
  need(Array.isArray(offers) && offers.length > 0 && offers.length <= 20 && offers.every((o) => isObject(o) &&
    Number.isSafeInteger(o.number) && (o.number as number) >= 0 && at.choices.some((c) => c.name === o.name) &&
    typeof o.price === 'string' && /^\d{1,6}\.\d{2}$/.test(o.price)), "These are not the shop's offers.")
  return offers as PostedOffer[]
}

// Which kinds of content each side may send. Anything else, such as a file or a link, stays out.
type Kinds = Record<'user' | 'assistant', string[]>
const ANAS: Kinds = { user: ['text', 'tool_result'], assistant: ['text', 'thinking', 'redacted_thinking', 'tool_use', 'fallback'] }
const WORDS_ONLY: Kinds = { user: [], assistant: [] }

/** Checks the conversation without changing it. Only "user" and "assistant" may speak: a "system" turn would give orders. */
function turns(messages: unknown, kinds: Kinds): Turn[] {
  if (!Array.isArray(messages) || !messages.length) throw new Refused(400, 'There is no message to answer.')
  need(messages.length <= MOST_MESSAGES, 'This conversation is too long. Please start a new one.', 413)
  for (const m of messages) {
    const allowed = isObject(m) && (m.role === 'user' || m.role === 'assistant') ? kinds[m.role] : null
    const fine = allowed && ((typeof m.content === 'string' && m.content.trim()) ||
      (Array.isArray(m.content) && m.content.length > 0 && m.content.every((b: unknown) => isObject(b) && allowed.includes(b.type as string) &&
        (b.type !== 'tool_result' || typeof b.content === 'string'))))
    need(fine, 'One of the messages is not readable.')
  }
  need(messages.at(-1).role === 'user', 'There is no message to answer.')
  return messages as Turn[]
}
