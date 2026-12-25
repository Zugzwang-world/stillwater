// Everything that happens on the chain and in the prover, as one list that any part of a page can
// show. Nothing here is made up: hashes, blocks and gas come from the running chain, and the proof's
// points and public signals from the prover.
import { useSyncExternalStore } from 'react'
import type { Address, Hex } from 'viem'

export interface Arg { name: string; type: string; value: string }
export interface Emitted { contract: string; name: string; args: { name: string; value: string }[] }
export type Tx = {
  kind: 'tx'; id: string; at: number; hash: Hex; block: bigint; from: Address; fromName: string; to: Address; toName: string
  contract: 'Deal' | 'SharedList' | 'USDC' | 'KlerosCore' | 'DisputeResolver' | 'DisputeKit' | (string & {})
  fn: string; args: Arg[]; gas: bigint; ok: boolean; error?: string; events: Emitted[]; data: Hex
}
export type Proof = {
  kind: 'proof'; id: string; at: number; ms: number; ok: boolean
  publicSignals: { name: string; value: string }[] // tag, list, shop, question, order: as in circuits/answer.circom
  a: string[]; b: string[][]; c: string[]; constraints: number
}
/** A question to a contract that sent nothing: a read, or a transaction the contract refused beforehand. */
export type Call = {
  kind: 'call'; id: string; at: number; from?: Address; fromName: string; to?: Address; toName: string; contract: string
  fn: string; args: Arg[]; ok: boolean; result?: string; error?: string; data: Hex // error: the contract's own name for it
}
export type Item = Tx | Proof | Call

let items: Item[] = []
const listeners = new Set<() => void>()
const tell = () => listeners.forEach((f) => f())
const MOST = 400 // the oldest go first

export const feed = {
  /** Oldest first. The same array until something is added. */
  all: (): Item[] => items,
  subscribe(f: () => void) { listeners.add(f); return () => { listeners.delete(f) } },
  clear() { items = []; tell() },
}
/** Adds what is new. An id that is already there is left alone. */
export function add(...fresh: Item[]) {
  const known = new Set(items.map((i) => i.id))
  const next = fresh.filter((i) => !known.has(i.id) && known.add(i.id))
  if (next.length) { items = [...items, ...next].slice(-MOST); tell() }
}
export const useFeed = (): Item[] => useSyncExternalStore(feed.subscribe, feed.all, feed.all)
