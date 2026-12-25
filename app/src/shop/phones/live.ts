// The chain feed, as the phones and the list between them read it. The items come from chain/feed.ts.
import { useFeed as items } from '../../chain/feed.ts'

/** A proof, a transaction, or a call that the contract refused. Which one it is follows from what it carries. */
export type Item = Record<string, any>
export const useFeed = items as unknown as () => Item[]

export const isTx = (i: Item) => i.kind === 'tx'
export const isProof = (i: Item) => i.kind === 'proof'
/** Only what the contract says to a cheat. A question before the payment is approved also fails, with a good proof. */
export const isRefusal = (i: Item) => i.kind === 'call' && !i.ok && ['OldProof', 'ProofRefused', 'AnswerAlreadyUsed', 'ProofNeeded'].includes(i.error)
/** As the contract gets it: three points of the curve, eight coordinates, each in two words of 32 bytes. */
export const PROOF_BYTES = (2 + 4 + 2) * 2 * 32
export const fnOf = (i: Item) => String(i.fn ?? '').split('(')[0].split('.').at(-1)!
export const hashOf = (h: unknown) => { const t = String(h); return t.length > 14 ? `${t.slice(0, 6)}…${t.slice(-4)}` : t }
export const lastTx = (all: Item[], ...names: string[]) => [...all].reverse().find((i) => isTx(i) && names.includes(fnOf(i)))
/** Everything as text a person can read. Long numbers are cut in the middle. */
export const plain = (v: unknown): string => {
  if (typeof v === 'bigint' || typeof v === 'number') { const t = String(v); return t.length > 24 ? `${t.slice(0, 10)}…${t.slice(-6)}` : t }
  if (typeof v === 'string') return /^(0x)?[0-9a-f]{25,}$/i.test(v) ? `${v.slice(0, 10)}…${v.slice(-6)}` : v.length > 90 ? `${v.slice(0, 88)}…` : v
  if (Array.isArray(v)) return v.map(plain).join(', ')
  if (v && typeof v === 'object') return Object.entries(v).map(([k, x]) => `${k} ${plain(x)}`).join(', ')
  return String(v)
}
