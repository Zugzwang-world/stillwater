// The vault: Ana's facts, her rules and her secret. This file is plain arithmetic with no network,
// so it runs the same in her browser and in the tests. The AI never gets a reference to it.
import { keccak256, toHex, type Address, type Hex } from 'viem'
import { FIELD, poseidon } from './poseidon.ts'

export type Switch = 'never' | 'prove' | 'share'
const SWITCH: Record<Switch, bigint> = { never: 0n, prove: 1n, share: 2n }

export const FACTS = 12
export const PAGES_DEPTH = 5
const TOP = (1 << 20) - 1 // the largest value a fact can hold

/** One page per counterparty: a switch per fact, and the narrowest range it may ask about. */
export interface RulesPage {
  shop: Address
  switches: Record<number, Switch> // by fact number; a fact that is not here is on "never"
  narrowest?: Record<number, number>
}

export interface Vault {
  secret: Hex
  facts: Record<number, number> // by fact number, from 1 to 12
  pages: RulesPage[]
}

/** "Is this fact between low and high?" */
export interface Ask { fact: number; low: number; high: number }
export const atLeast = (fact: number, low: number): Ask => ({ fact, low, high: TOP })
export const atMost = (fact: number, high: number): Ask => ({ fact, low: 1, high })

export const newSecret = (): Hex => {
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  bytes[0] &= 0x3f // below the field's size
  return toHex(bytes)
}

/** The key that may change this vault's entry on the shared list. Made from the secret, never a wallet. */
export const vaultKey = (vault: Vault): Hex => keccak256(vault.secret)

const pack = (values: (number | bigint)[], bits: number) =>
  values.reduce<bigint>((sum, v, i) => sum + (BigInt(v) << BigInt(bits * i)), 0n)
const slots = Array.from({ length: FACTS }, (_, i) => i + 1)

export const packQuestion = (asks: Ask[]) =>
  pack(asks.map((a) => pack([a.fact], 4) | (BigInt(a.low) << 4n) | (BigInt(a.high) << 24n)), 44)

const packedPage = (page: RulesPage) => ({
  switches: pack(slots.map((n) => SWITCH[page.switches[n] ?? 'never']), 2),
  narrowest: pack(slots.map((n) => page.narrowest?.[n] ?? 0), 20),
})

const packedFacts = (vault: Vault) => pack(slots.map((n) => {
  const value = vault.facts[n] ?? 0
  if (!Number.isInteger(value) || value < 0 || value > TOP) throw new Error(`Fact ${n} does not fit in the vault`)
  return value
}), 20)

function pagesTree(vault: Vault) {
  if (vault.pages.length > 1 << PAGES_DEPTH) throw new Error('The vault is full')
  let level = Array.from({ length: 1 << PAGES_DEPTH }, (_, i) => {
    const page = vault.pages[i]
    if (!page) return 0n
    const p = packedPage(page)
    return poseidon([BigInt(page.shop), p.switches, p.narrowest])
  })
  const levels = [level]
  while (level.length > 1) {
    level = Array.from({ length: level.length / 2 }, (_, i) => poseidon([level[2 * i], level[2 * i + 1]]))
    levels.push(level)
  }
  return levels
}

/** What goes on the shared list: one hash over the secret, the facts and the rules. */
export const sealedEntry = (vault: Vault) =>
  poseidon([BigInt(vault.secret), packedFacts(vault), pagesTree(vault)[PAGES_DEPTH][0]])

/** The one-time tag of an answer to this order. */
export const tagFor = (vault: Vault, order: bigint) => poseidon([BigInt(vault.secret), order])

export interface Request {
  shop: Address
  question: bigint // packed asks, as the contract has them
  order: bigint
}
export interface ListPlace { entry: number; root: bigint; siblings: readonly bigint[] }

/** Everything the prover needs. Only list, shop, question and order leave the vault, with the tag. */
export function proverInput(vault: Vault, request: Request, place: ListPlace) {
  const found = vault.pages.findIndex((p) => p.shop.toLowerCase() === request.shop.toLowerCase())
  const page = Math.max(found, 0) // with no page for this shop, no proof can come out of this
  const levels = pagesTree(vault)
  const { switches, narrowest } = packedPage(vault.pages[page] ?? { shop: request.shop, switches: {} })
  return {
    list: place.root, shop: BigInt(request.shop), question: request.question, order: request.order,
    secret: BigInt(vault.secret), facts: packedFacts(vault), switches, narrowest,
    page: BigInt(page), pageSiblings: Array.from({ length: PAGES_DEPTH }, (_, d) => levels[d][(page >> d) ^ 1]),
    entry: BigInt(place.entry), entrySiblings: [...place.siblings],
  }
}
export type ProverInput = ReturnType<typeof proverInput>
export { FIELD }
