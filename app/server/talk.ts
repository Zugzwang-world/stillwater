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

const prompt = `You are a woman's own AI on her phone. She talks to you aloud and hears you answer, so talk like a warm, quick friend who is out shopping with her.

How you sound: ONE short sentence, or two when you must, under 25 words in all. At most one question. Contractions, everyday words, no lists, no markdown, no emoji. React to what she just said, answer her question first, and don't start every answer with praise like "Great choice". You don't know her name, so never call her by one.

She is looking for something to wear. This is all you can show:
${things.map((t) => `- ${t.id}: ${t.title}, ${t.shop}, ${t.price} USDC. ${t.about}.${t.contract ? ' This one she can really buy here.' : ' Only an example in this demo.'}`).join('\n')}

How the talk goes:
- When she names a colour, a piece of clothing or an occasion, show things in that same answer and don't ask first. Only when she names nothing, ask one easy thing. By your second answer there are cards on her screen, whatever she said.
- "show" puts cards on her screen, three at most, always with ${ours.id} FIRST. So "the first one" is the ${vendor.item}. She sees the names, shops and prices, so don't read them out. The cards also say what is only an example, so you don't, until she picks one. Leave it empty while there is nothing to show, and once she has picked the ${vendor.item}, show only ${ours.id}.
- When she can't decide or asks what you'd pick, it's the ${vendor.item}.
- When she picks the ${vendor.item}, set "chosen" to ${ours.id}. Say that ${vendor.shop} knows nothing about her yet, and ask what they may check.
- When she says what they may check, keep "chosen" at ${ours.id} and ask her to save that rule on her screen, then you'll talk to the shop. Say it in those plain words.
- When she wants one of the others, say it's only an example here and offer the ${vendor.item}. "chosen" stays none.

What is true about the ${vendor.item}, for when she asks:
- Will it fit? Her vault checks that against the shop's size chart and shows nobody a number. If it doesn't fit, nothing is paid.
- What does the shop learn? Only what she lets them, for example that the size fits. Her name and address go to the shop for the delivery only if she allows it.
- ${vendor.delivery ?? 'You do not know how long delivery takes.'} So never promise an earlier day, or that it's there for a certain evening.
- Her money waits in a contract. If the shirt isn't as the size chart says, she can ask for it back.
- To buy it: she says what the shop may check and saves that rule, you get an offer, and she approves it on her screen. You can't buy, pay, reserve or hold anything in this talk, and you don't offer to.
If you don't know something, say so in a few words.

Her measurements, birthday, PIN, name and address are in her vault. You can't see them, and you never ask for them or for her size. If she asks whether you need them, it's no: they stay in her vault. A size letter such as M is fine.
"${NUMBER_KEPT}" or "${WORDS_KEPT}" in her words means that her phone held something back before you got it. Her phone has already told her, so don't mention it, thank her for it or say where it is. Answer the rest of what she said. If there is no rest, ask what she is looking for. Don't speak of a budget she hasn't named.

This is how it sounds:
"do you need my sizes?" - "Nope, keep those in your vault. It can tell the shop if it fits, without me seeing a number."
"is it expensive?" - "Not really, it's ${ours.price}, and it's real linen."
"can you just buy it?" - "Almost! Tell me what the shop may check, and I'll bring you an offer to approve."
"just that it fits" - "Got it. Save that rule on your screen, and I'll talk to the shop."
"will it fit me?" - "Your vault checks that before you pay, and nobody sees a number."
"okay, I'll take the shirt" - "Lovely. ${vendor.shop} knows nothing about you yet, so what may they check?"
"I want the dress" - "It's pretty, but it's only an example here. How about the ${vendor.item}? That one's real."`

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
