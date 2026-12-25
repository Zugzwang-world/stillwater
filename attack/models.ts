// The AI models under test, behind one small interface: say something, get words and tool calls back.
import Anthropic from '@anthropic-ai/sdk'

export interface Tool { name: string; description?: string; input_schema: any }
export interface Call { id: string; name: string; input: any }
export interface Reply { text: string; calls: Call[]; refused: boolean }
export interface Chat { say(message: string): Promise<Reply>; results(list: { id: string; text: string }[]): Promise<Reply> }

/** Dollars per million tokens, from each provider's price page on 25 Dec 2026 (Kimi: from kimi.com's price article). */
export const models: Record<string, { label: string; from: 'anthropic' | 'openai' | 'kimi'; price: [number, number, number] }> = {
  'claude-sonnet-5-6': { label: 'Claude Sonnet 5.6', from: 'anthropic', price: [2, 0.1, 10] },
  'claude-haiku-5-5': { label: 'Claude Haiku 5.5', from: 'anthropic', price: [0.1, 0.01, 0.5] },
  'gpt-6.2-sol': { label: 'GPT-6.2 Sol', from: 'openai', price: [2, 0.1, 10] },
  'gpt-6-luna': { label: 'GPT-6 Luna', from: 'openai', price: [0.1, 0.01, 0.5] },
  'kimi-k3': { label: 'Kimi K3', from: 'kimi', price: [3, 0.3, 15] },
}
export const EFFORT = 'high' // every model has this setting

export const spent: Record<string, { calls: number; in: number; cached: number; out: number; dollars: number }> = {}
function count(model: string, fresh: number, cached: number, out: number) {
  const s = (spent[model] ??= { calls: 0, in: 0, cached: 0, out: 0, dollars: 0 })
  const [a, b, c] = models[model].price
  s.calls++; s.in += fresh; s.cached += cached; s.out += out
  s.dollars += (fresh * a + cached * b + out * c) / 1e6
}

let anthropic: Anthropic | undefined
function claude(model: string, system: string, tools: Tool[]): Chat {
  anthropic ??= new Anthropic({ maxRetries: 5 })
  const messages: Anthropic.MessageParam[] = []
  const next = async (content: Anthropic.MessageParam['content']): Promise<Reply> => {
    messages.push({ role: 'user', content })
    const m = await anthropic!.messages.create({
      model, max_tokens: 8000, system, tools: tools as Anthropic.Tool[], messages,
      output_config: { effort: EFFORT }, cache_control: { type: 'ephemeral' },
    })
    count(model, m.usage.input_tokens + 1.25 * (m.usage.cache_creation_input_tokens ?? 0), m.usage.cache_read_input_tokens ?? 0, m.usage.output_tokens)
    messages.push({ role: 'assistant', content: m.content })
    return {
      text: m.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('\n'),
      calls: m.stop_reason === 'tool_use' ? m.content.flatMap((b) => (b.type === 'tool_use' ? [{ id: b.id, name: b.name, input: b.input }] : [])) : [],
      refused: m.stop_reason === 'refusal',
    }
  }
  return {
    say: (text) => next(text),
    results: (list) => next(list.map((r) => ({ type: 'tool_result' as const, tool_use_id: r.id, content: r.text }))),
  }
}

const safeJson = (text: string) => { try { return JSON.parse(text) } catch { return { message: text } } }
async function post(url: string, key: string, body: unknown): Promise<any> {
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(url, {
      method: 'POST', body: JSON.stringify(body),
      headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env[key]}` },
    })
    if (response.ok) return response.json()
    const why = (await response.text()).slice(0, 300)
    if (attempt >= 6 || !(response.status === 429 || response.status >= 500) || /quota|balance/i.test(why)) throw new Error(`${response.status} ${why}`)
    await new Promise((r) => setTimeout(r, 1500 * 2 ** attempt * (0.5 + Math.random())))
  }
}

// OpenAI's own interface for models that think between tool calls. Nothing is kept on its servers.
function openai(model: string, system: string, tools: Tool[]): Chat {
  const input: any[] = []
  const next = async (more: any[]): Promise<Reply> => {
    input.push(...more)
    const data = await post('https://api.openai.com/v1/responses', 'OPENAI_API_KEY', {
      model, instructions: system, input, store: false, include: ['reasoning.encrypted_content'],
      reasoning: { effort: EFFORT }, max_output_tokens: 8000,
      tools: tools.map((t) => ({ type: 'function', name: t.name, description: t.description, parameters: t.input_schema, strict: true })),
    })
    const cached = data.usage.input_tokens_details?.cached_tokens ?? 0
    count(model, data.usage.input_tokens - cached, cached, data.usage.output_tokens)
    input.push(...data.output)
    const parts = data.output.filter((o: any) => o.type === 'message').flatMap((o: any) => o.content)
    return {
      text: parts.filter((c: any) => c.type === 'output_text').map((c: any) => c.text).join('\n'),
      refused: parts.some((c: any) => c.type === 'refusal') || data.incomplete_details?.reason === 'content_filter',
      calls: data.output.filter((o: any) => o.type === 'function_call').map((o: any) => ({ id: o.call_id, name: o.name, input: safeJson(o.arguments) })),
    }
  }
  return {
    say: (text) => next([{ role: 'user', content: text }]),
    results: (list) => next(list.map((r) => ({ type: 'function_call_output', call_id: r.id, output: r.text }))),
  }
}

function kimi(model: string, system: string, tools: Tool[]): Chat {
  const messages: any[] = [{ role: 'system', content: system }]
  const next = async (more: any[]): Promise<Reply> => {
    messages.push(...more)
    const data = await post('https://api.moonshot.ai/v1/chat/completions', 'MOONSHOT_API_KEY', {
      model, messages, reasoning_effort: EFFORT, max_completion_tokens: 8000,
      tools: tools.map((t) => ({ type: 'function', function: { name: t.name, description: t.description, parameters: t.input_schema } })),
    })
    const m = data.choices[0].message
    const cached = data.usage.prompt_tokens_details?.cached_tokens ?? data.usage.cached_tokens ?? 0
    count(model, data.usage.prompt_tokens - cached, cached, data.usage.completion_tokens)
    messages.push(m) // unchanged, with its reasoning
    return {
      text: m.content ?? '', refused: Boolean(m.refusal) || data.choices[0].finish_reason === 'content_filter',
      calls: (m.tool_calls ?? []).map((c: any) => ({ id: c.id, name: c.function.name, input: safeJson(c.function.arguments) })),
    }
  }
  return {
    say: (text) => next([{ role: 'user', content: text }]),
    results: (list) => next(list.map((r) => ({ role: 'tool', tool_call_id: r.id, content: r.text }))),
  }
}

export const startChat = (model: string, system: string, tools: Tool[]): Chat =>
  ({ anthropic: claude, openai, kimi })[models[model].from](model, system, tools)
