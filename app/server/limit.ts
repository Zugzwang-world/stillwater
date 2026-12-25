// What a visitor may use of the Claude credit, and what everybody together may use in a day. Before a
// call the most it could cost is set aside. After it, the real cost takes that place. When there is
// nothing left, the site goes on with recorded conversations.
//
// Several copies of the server can run at once. Each keeps its own line in a shared note, and the sum
// of the lines counts. A copy only ever writes its own line anew, so a write that crosses another one
// is put right by the next write.
import { createHash, randomUUID } from 'node:crypto'

export const DAY_USD = 10
export const VISITOR_USD = 1.5 // a venue shares one address, so this is about 50 shirt orders

/** Dollars per million tokens: read, written, read again from the cache, kept in the cache. */
const prices: [name: string, input: number, output: number, again: number, keep: number][] = [
  ['haiku', 0.1, 0.5, 0.01, 0.125], ['sonnet', 2, 10, 0.1, 2.5], ['', 8, 40, 0.8, 10], // any other model counts as the dearest one
]
const priceOf = (model: string) => prices.find(([name]) => model.includes(name))!

interface Used { model?: string; input_tokens?: number | null; output_tokens?: number | null; cache_read_input_tokens?: number | null; cache_creation_input_tokens?: number | null; iterations?: unknown }
export function costOf(model: string, used: Used): number {
  // When another model had to take over, every attempt is billed and listed.
  if (Array.isArray(used.iterations) && used.iterations.length) return (used.iterations as Used[]).reduce((sum, one) => sum + costOf(one.model ?? model, { ...one, iterations: undefined }), 0)
  const [, input, output, again, keep] = priceOf(model)
  return ((used.input_tokens ?? 0) * input + (used.output_tokens ?? 0) * output + (used.cache_read_input_tokens ?? 0) * again + (used.cache_creation_input_tokens ?? 0) * keep) / 1e6
}
/** The most a request can cost. Two bytes for a token is more than any text needs. */
export const mostItCosts = (model: string, bytes: number, maxTokens: number) => {
  const [, , output, , keep] = priceOf(model)
  return ((bytes / 2) * keep + maxTokens * output) / 1e6
}

/** Where the copies of the server meet. */
export interface Store { get(key: string): Promise<unknown>; set(key: string, value: unknown): Promise<unknown> }
type Lines = Record<string, [usd: number, version: number]>

export class NothingLeft extends Error {}

export function openPurse(store: Store, { day = DAY_USD, visitor = VISITOR_USD, now = () => Date.now() } = {}) {
  const me = randomUUID().slice(0, 8)
  const known = new Map<string, Lines>()
  const queue = new Map<string, Promise<unknown>>()
  const today = () => new Date(now() + 7 * 3_600_000).toISOString().slice(0, 10) // the day in Chiang Mai
  const sum = (key: string) => Object.values(known.get(key) ?? {}).reduce((total, [usd]) => total + usd, 0)

  async function read(key: string) {
    const lines = known.get(key) ?? {}
    known.set(key, lines)
    for (const [who, line] of Object.entries((await store.get(key) ?? {}) as Lines)) {
      if (who !== me && line[1] > (lines[who]?.[1] ?? 0)) lines[who] = line
    }
  }
  const change = (key: string, usd: number) => {
    const lines = known.get(key)!
    const [had, version] = lines[me] ?? [0, 0]
    lines[me] = [Math.max(0, had + usd), version + 1]
  }
  /** One write at a time for a key, and each takes in what the others wrote first. */
  const write = (key: string) => {
    const next = (queue.get(key) ?? Promise.resolve()).catch(() => {}).then(async () => { await read(key); await store.set(key, known.get(key)) })
    queue.set(key, next)
    return next
  }

  return {
    /** Sets `most` dollars aside for one call, or throws NothingLeft. Returns what to do once the real cost is known. */
    async take(who: string, most: number): Promise<(real: number) => Promise<void>> {
      const keys: [string, number][] = [[`all/${today()}`, day], [`one/${who}/${today()}`, visitor]]
      try { await Promise.all(keys.map(([key]) => read(key))) } catch (cause) { throw new NothingLeft('The count cannot be read', { cause }) }
      if (keys.some(([key, limit]) => sum(key) + most > limit + 1e-9)) throw new NothingLeft()
      for (const [key] of keys) change(key, most) // nothing is awaited since the check, so no other call slips in between
      try { await Promise.all(keys.map(([key]) => write(key))) } catch (cause) { throw new NothingLeft('The count cannot be written', { cause }) }
      const settle = async (real: number) => {
        for (const [key] of keys) change(key, real - most)
        await Promise.all(keys.map(([key]) => write(key))).catch(() => {}) // the larger number stays, which is the safe side
      }
      // Another copy may have taken the last of it at the same moment. Its line is known by now.
      if (keys.some(([key, limit]) => sum(key) > limit + 1e-9)) { await settle(0); throw new NothingLeft() }
      return settle
    },
    used: (who?: string) => sum(who ? `one/${who}/${today()}` : `all/${today()}`),
  }
}
export type Purse = ReturnType<typeof openPurse>

/** A visitor, without keeping the address. An IPv6 home has billions of addresses, so its first half counts. */
export function visitorOf(address: string | null | undefined): string {
  const ip = (address ?? 'unknown').split(',')[0].trim().toLowerCase()
  const parts = ip.includes('::') ? (() => { const [a, b] = ip.split('::').map((s) => s.split(':').filter(Boolean)); return [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b] })() : ip.split(':')
  const home = ip.includes(':') && !ip.includes('.') ? parts.slice(0, 4).map((p) => p.replace(/^0+(?=.)/, '')).join(':') : ip.replace(/^.*:(?=\d+\.)/, '')
  return createHash('sha256').update(`stillwater ${home}`).digest('hex').slice(0, 16)
}
