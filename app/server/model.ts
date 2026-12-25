// The only place that calls Claude, for both assistants. The key comes from the environment and is
// used here and nowhere else.
import Anthropic from '@anthropic-ai/sdk'
import { EFFORT, MODEL } from './ana.ts'
import { costOf, mostItCosts } from './limit.ts'

export type Turn = Anthropic.Beta.BetaMessageParam

let client: Anthropic | undefined // made at the first call, so that loading this file needs no key

export interface Ask {
  maxTokens: number // for the answer and the thinking before it
  tools?: Anthropic.Tool[]
  format?: Anthropic.Beta.BetaJSONOutputFormat
  model?: string
  /** Sets the most this call can cost aside before it is made. Without it, nobody is counting. */
  pay?(most: number): Promise<(real: number) => Promise<void>>
}

export async function askClaude(system: string, messages: Turn[], { maxTokens, tools, format, model = MODEL, pay }: Ask) {
  if (!process.env.ANTHROPIC_API_KEY) throw new Error('There is no key') // before anything is set aside
  client ??= new Anthropic({ timeout: 25_000, maxRetries: 1 }) // the recorded answer is ready when Claude is slow
  // This object is the whole request. The app shows it as the log, so nothing is added after this line.
  const sent = {
    model, max_tokens: maxTokens, output_config: { effort: EFFORT, ...(format && { format }) },
    cache_control: { type: 'ephemeral' as const },
    ...(model === MODEL && { fallbacks: 'default' as const }), // if a safety check stops the answer by mistake, another Claude model tries
    system, ...(tools && { tools }), messages,
  }
  const settle = await pay?.(mostItCosts(model, new TextEncoder().encode(JSON.stringify(sent)).length, maxTokens))
  const started = performance.now()
  // When the call breaks, the sum stays set aside, because nobody can say what it did cost. A refused key cost nothing.
  const reply = await client.beta.messages.create({ ...sent, betas: model === MODEL ? ['server-side-fallback-2026-07-01'] : [] })
    .catch(async (error: unknown) => { if (error instanceof Anthropic.AuthenticationError) await settle?.(0); throw error })
  const usd = costOf(model, reply.usage as Parameters<typeof costOf>[1])
  await settle?.(usd)
  return { content: reply.content, stop_reason: reply.stop_reason, sent, ms: Math.round(performance.now() - started), usd, tokens: reply.usage.output_tokens }
}

/** The same for words that are spoken: they come as they are written, and the small model answers at once
 *  because it does not think first. Gives the text piece by piece and ends with what it cost. */
export async function* streamClaude(system: string, messages: Anthropic.MessageParam[], { maxTokens, format, model, pay }: Required<Pick<Ask, 'maxTokens' | 'model'>> & Pick<Ask, 'pay'> & { format: Anthropic.JSONOutputFormat }) {
  if (!process.env.ANTHROPIC_API_KEY) throw new Error('There is no key')
  client ??= new Anthropic({ timeout: 25_000, maxRetries: 1 })
  const sent = { model, max_tokens: maxTokens, thinking: { type: 'disabled' as const }, output_config: { effort: 'low' as const, format }, system, messages }
  const settle = await pay?.(mostItCosts(model, new TextEncoder().encode(JSON.stringify(sent)).length, maxTokens))
  const started = performance.now()
  const stream = client.messages.stream(sent)
  try {
    for await (const event of stream) if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') yield event.delta.text
    const reply = await stream.finalMessage()
    const usd = costOf(model, reply.usage as Parameters<typeof costOf>[1])
    await settle?.(usd)
    return { stop_reason: reply.stop_reason, usd, ms: Math.round(performance.now() - started) }
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) await settle?.(0)
    throw error
  } finally { stream.abort() } // when nobody listens any more, it need not go on
}

/** What went wrong, in words for a person. The SDK's own text never leaves this file. */
export function plainError(error: unknown): { status: number; error: string } {
  if (!process.env.ANTHROPIC_API_KEY) return { status: 500, error: 'The server has no Claude key.' }
  if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) return { status: 500, error: "The server's Claude key does not work." }
  if (error instanceof Anthropic.BadRequestError) return { status: 400, error: 'Claude did not accept this conversation. Please start a new one.' }
  if (error instanceof Anthropic.APIError && (error.status === 429 || error.status === 529)) return { status: 503, error: 'Claude is busy. Please try again in a moment.' }
  return { status: 502, error: 'Claude did not answer. Please try again.' }
}
