// The free talk between Ana and her AI, before any shop is asked. Fast and short, because it is spoken.
// Her phone has already taken out the numbers, names and addresses it recognizes. This file runs the same
// guard once more, on both sides of the talk but without her vault, in case the page makes a mistake.
import { NothingLeft } from './limit.ts'
import { plainError, streamClaude } from './model.ts'
import type { Caller } from './routes.ts'
import { NUMBER_KEPT, WORDS_KEPT, guard, guardAnswer } from '../src/voice/guard.ts'
import { things } from '../src/voice/story.ts'
import type { TalkPart, TalkRequest } from '../src/voice/talk.ts'
import { vendor } from '../src/vendor/vendor.ts'

const MODEL = 'claude-haiku-5-5'
const [MOST_MESSAGES, MOST_BYTES, MOST_TOKENS] = [30, 8_000, 400]
const ours = things.find((t) => t.contract)!

const prompt = `You are Ana's own AI on her phone. She talks to you aloud and hears your answer, so speak the way a warm, quick friend speaks: one or two short sentences, at most one question, contractions, no lists, no markdown, no emoji.

She is looking for something to wear. These are all the things you can show, and you know nothing about any other:
${things.map((t) => `- ${t.id}: ${t.title}, ${t.shop}, ${t.price} USDC. ${t.about}.${t.contract ? ' This one can really be bought here.' : ' Only an example in this demo.'}`).join('\n')}

How the talk goes:
- If you can already tell what she wants, show things in the same answer. Otherwise ask one thing that helps, such as a dress or a shirt.
- "show" puts cards on her screen, three at most, and ${ours.id} is always one of them. The cards show the names, the shops and the prices, so don't read them out. Leave it empty while nothing is to be shown.
- When she picks the ${vendor.item}, set "chosen" to ${ours.id}, tell her it is from ${vendor.shop}, who know nothing about her yet, and ask "What may they check?"
- When she says what they may check, set "chosen" to ${ours.id} and ask her to save that rule on her screen. Then you'll talk to the shop. You can't save it, buy or pay in this talk.
- When she picks one of the others, say honestly that in this demo only ${vendor.shop} has a contract, and offer the ${vendor.item}. "chosen" stays none.

Her measurements, birthday, PIN, name and address are in her vault. You can't see them and you never ask for them, or for her size in numbers. If she asks whether you need them, say no: they stay in her vault, and once she picks something her vault can prove to the shop that it fits. A size letter such as M is fine.
"${NUMBER_KEPT}" or "${WORDS_KEPT}" in her words means that her phone held something back before you got it. Her phone has already told her about it, so don't mention it, thank her for it or say where it is. Answer the rest of what she said. If there is no rest, ask what she is looking for. Don't speak of a budget she hasn't named.`

const format = {
  type: 'json_schema' as const,
  schema: {
    type: 'object', additionalProperties: false, required: ['say', 'show', 'chosen'],
    properties: {
      say: { type: 'string', description: 'What Ana hears.' },
      show: { type: 'array', items: { type: 'string', enum: things.map((t) => t.id) } },
      chosen: { type: 'string', enum: ['none', ours.id] },
    },
  },
}

/** What stands in "say" so far, while the rest of the answer is still being written. */
function saidIn(json: string): string {
  const text = json.match(/^\s*\{\s*"say"\s*:\s*"((?:[^"\\]|\\.)*)/s)?.[1].replace(/\\u[0-9a-f]{0,3}$/i, '') ?? ''
  try { return JSON.parse(`"${text}"`) } catch { return '' }
}

function messagesIn(body: unknown): TalkRequest['messages'] | null {
  const messages = (body as TalkRequest | null)?.messages
  if (!Array.isArray(messages) || !messages.length || messages.length > MOST_MESSAGES || messages.at(-1)?.role !== 'user') return null
  if (!messages.every((m) => (m?.role === 'user' || m?.role === 'assistant') && typeof m.content === 'string' && m.content.trim())) return null
  if (new TextEncoder().encode(JSON.stringify(messages)).length > MOST_BYTES) return null
  return messages.map(({ role, content }, i) => ({ role, content: role === 'user' ? guard(content, undefined, messages[i - 2]?.content).forAI : guardAnswer(content) }))
}

type Answered = { status: number; error: string } | { status: 200; parts: AsyncGenerator<TalkPart> }
/** The answer comes in parts. When it cannot begin, the page goes on with a prepared one. */
export async function talk(body: unknown, { visitor = 'unknown', purse }: Caller = {}): Promise<Answered> {
  const messages = messagesIn(body)
  if (!messages) return { status: 400, error: 'This talk is not readable, or too long. Please start a new one.' }
  async function* answer(): AsyncGenerator<TalkPart> {
    let json = '', sent = 0
    const stream = streamClaude(prompt, messages!, { model: MODEL, maxTokens: MOST_TOKENS, format, pay: purse && ((most) => purse.take(visitor, most)) })
    for (;;) {
      const { value, done } = await stream.next()
      if (done) {
        if (value.stop_reason !== 'end_turn') throw new Error(`Stopped: ${value.stop_reason}`)
        const { say, show, chosen } = JSON.parse(json) as { say: string; show: string[]; chosen: string }
        const cards = [...new Set(show)].filter((id) => things.some((t) => t.id === id))
        const three = cards.length && !cards.includes(ours.id) ? [ours.id, ...cards] : cards
        yield { type: 'done', say, show: three.slice(0, 3).concat(three.indexOf(ours.id) > 2 ? [ours.id] : []), chosen: chosen === ours.id ? ours.id : null, usd: value.usd, ms: value.ms }
        return
      }
      json += value
      const said = saidIn(json)
      if (said.length > sent) { yield { type: 'words', text: said.slice(sent) }; sent = said.length }
    }
  }
  const parts = answer()
  try {
    const first = await parts.next() // so that a refusal still gets its own status
    return { status: 200, parts: (async function* () {
      if (!first.done) yield first.value
      try { yield* parts } catch (error) { console.error('/api/talk', String((error as Error).message ?? error).slice(0, 120)); yield { type: 'error', error: 'The answer broke off.' } }
    })() }
  } catch (error) {
    if (error instanceof NothingLeft) return { status: 503, error: 'The live AI is resting for today.' }
    console.error('/api/talk', String((error as Error).message ?? error).slice(0, 200))
    return plainError(error)
  }
}
export const TALK_HEADERS = { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store', 'x-accel-buffering': 'no' }
