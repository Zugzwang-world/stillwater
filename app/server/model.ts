// The only place that calls Claude, for both assistants. The key comes from the environment and is
// used here and nowhere else.
import Anthropic from '@anthropic-ai/sdk'
import { EFFORT, MODEL } from './ana.ts'

export type Turn = Anthropic.Beta.BetaMessageParam

let client: Anthropic | undefined // made at the first call, so that loading this file needs no key

export async function askClaude(system: string, messages: Turn[], { tools, format, model = MODEL }: { tools?: Anthropic.Tool[]; format?: Anthropic.Beta.BetaJSONOutputFormat; model?: string } = {}) {
  client ??= new Anthropic({ timeout: 90_000, maxRetries: 3 })
  // This object is the whole request. The app shows it as the log, so nothing is added after this line.
  const sent = {
    model, max_tokens: 8000, output_config: { effort: EFFORT, ...(format && { format }) },
    cache_control: { type: 'ephemeral' as const },
    ...(model === MODEL && { fallbacks: 'default' as const }), // if a safety check stops the answer by mistake, another Claude model tries
    system, ...(tools && { tools }), messages,
  }
  const started = performance.now()
  const reply = await client.beta.messages.create({ ...sent, betas: model === MODEL ? ['server-side-fallback-2026-07-01'] : [] })
  return { content: reply.content, stop_reason: reply.stop_reason, sent, ms: Math.round(performance.now() - started) }
}

/** What went wrong, in words for a person. The SDK's own text never leaves this file. */
export function plainError(error: unknown): { status: number; error: string } {
  if (!process.env.ANTHROPIC_API_KEY) return { status: 500, error: 'The server has no Claude key.' }
  if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) return { status: 500, error: "The server's Claude key does not work." }
  if (error instanceof Anthropic.BadRequestError) return { status: 400, error: 'Claude did not accept this conversation. Please start a new one.' }
  if (error instanceof Anthropic.APIError && (error.status === 429 || error.status === 529)) return { status: 503, error: 'Claude is busy. Please try again in a moment.' }
  return { status: 502, error: 'Claude did not answer. Please try again.' }
}
