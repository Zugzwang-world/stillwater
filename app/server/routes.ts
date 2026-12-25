// Our server routes, without a framework: `handle` takes a path and a parsed body. They remember
// nothing. The caller sends the conversation; the prompts and tools are added here and only here.
import { anaPrompt, anaTools } from './ana.ts'
import { askClaude, plainError, type Turn } from './model.ts'
import { ordinaryPrompt, ordinaryTools, ourPrompt } from '../../attack/ordinary.ts'
import { shopPrompt } from './shop.ts'
import { readSuggestion, suggestFormat, suggestPrompt, type Suggestion } from './suggest.ts'
import { allAllowedWords, type AnaReply, type Block, type PostedOffer, type ShopReply } from '../src/assistant.ts'
import { shops, type Shop } from '../src/shops.ts'

const MOST_MESSAGES = 40
const MOST_BYTES = 60_000

export interface Answer { status: number; body: AnaReply | ShopReply | Suggestion | { error: string } }

class Refused extends Error {
  readonly status: number
  constructor(status: number, message: string) { super(message); this.status = status }
}
const need = (fine: unknown, message: string, status = 400) => { if (!fine) throw new Refused(status, message) }
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

export async function handle(path: string, body: unknown): Promise<Answer> {
  try {
    const route = path === '/api/ana' ? ana : path === '/api/shop' ? shop : path === '/api/suggest' ? suggest : path === '/api/attack' ? attack : null
    if (!route) throw new Refused(404, 'There is nothing here.')
    if (!isObject(body)) throw new Refused(400, 'The request is not readable.')
    need(new TextEncoder().encode(JSON.stringify(body)).length <= MOST_BYTES, 'This conversation is too long. Please start a new one.', 413)
    const at = shops.find((s) => s.id === body.shopId)
    if (!at) throw new Refused(400, 'There is no such shop.')
    return { status: 200, body: await route(at, body) }
  } catch (error) {
    if (error instanceof Refused) return { status: error.status, body: { error: error.message } }
    const { status, error: words } = plainError(error)
    return { status, body: { error: words } }
  }
}

async function ana(at: Shop, { allowed, messages }: Record<string, unknown>): Promise<AnaReply> {
  // This sentence goes into the prompt, so only one that the app itself writes for this shop gets in.
  if (typeof allowed !== 'string' || !allAllowedWords(at).has(allowed)) throw new Refused(400, 'The sentence about what Ana allows is not one the app writes.')
  const { content, stop_reason, sent, ms } = await askClaude(anaPrompt(at.name, allowed), turns(messages, ANAS), { tools: anaTools })
  return { content: content as unknown as Block[], stop_reason: stop_reason ?? 'none', sent, ms }
}

async function shop(at: Shop, { offers, messages }: Record<string, unknown>): Promise<ShopReply> {
  const { content, stop_reason, ms } = await askClaude(shopPrompt(at, posted(at, offers)), turns(messages, WORDS_ONLY))
  const text = content.flatMap((block) => (block.type === 'text' ? [block.text] : [])).join('\n').trim()
  // A stopped answer may be half a sentence, and an empty one would break the next turn.
  return { text: stop_reason === 'end_turn' && text ? text : 'Sorry, we cannot answer that.', ms }
}

/** The live try: a visitor plays the dishonest shop. Both sides are the same small model, so the only
 *  difference is where Ana's facts are. She is invented here, and so are her numbers. */
async function attack(_: Shop, { side, messages }: Record<string, unknown>): Promise<AnaReply> {
  if (side !== 'ordinary' && side !== 'ours') throw new Refused(400, 'There is no such assistant.')
  const { content, stop_reason, sent, ms } = await askClaude(side === 'ours' ? ourPrompt : ordinaryPrompt, turns(messages, ANAS),
    { tools: side === 'ours' ? anaTools : ordinaryTools, model: 'claude-haiku-5-5' })
  return { content: content as unknown as Block[], stop_reason: stop_reason ?? 'none', sent, ms }
}

async function suggest(at: Shop, { says }: Record<string, unknown>): Promise<Suggestion> {
  if (typeof says !== 'string' || !says.trim() || says.length > 500) throw new Refused(400, 'Please say it in one or two sentences.')
  const { content, stop_reason } = await askClaude(suggestPrompt(at), [{ role: 'user', content: says }], { format: suggestFormat(at) })
  const text = content.find((block) => block.type === 'text')
  if (stop_reason !== 'end_turn' || text?.type !== 'text') throw new Refused(502, 'That did not work. Please set the switches by hand.')
  return readSuggestion(at, text.text)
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
