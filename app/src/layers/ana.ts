// The example inside the layers: Ana's vault on a list with a few others. The arithmetic is the real
// one from zk/, and it runs in the visitor's browser. Nothing here touches a network.
import { ana } from '../../../attack/ana.ts'
import { FACTS, factsSeal, newSecret, packQuestion, rulesSeal, type Ask, type ListPlace, type RulesPage, type Switch, type Vault } from '../../../zk/vault.ts'
import { poseidon } from '../../../zk/poseidon.ts'
import { BIRTHDAY, CHEST, PIN, SHOULDERS, SLEEVE, WAIST, facts } from '../facts.ts'
import { linenHouse, riverClub, type Choice } from '../shops.ts'
import { vendor } from '../vendor/vendor.ts'

export const LINEN = '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC' as const // the two shops of the practice copy
export const RIVER = '0x90F79bf6EB2c4f870365E785982E1f101E93b906' as const

export const anasFacts: Record<number, number> = {
  [CHEST]: ana.mm.chest, [WAIST]: ana.mm.waist, [SHOULDERS]: ana.mm.shoulders, [SLEEVE]: ana.mm.sleeve,
  [BIRTHDAY]: facts[BIRTHDAY].read(ana.birthday)!, [PIN]: facts[PIN].read(ana.pin)!,
}
export const inside = (q: Ask, value = anasFacts[q.fact]) => value >= q.low && value <= q.high
export const fitsAna = (c: Choice) => c.offer.asks.every((q) => inside(q))
/** The size in every example here: the one Ana fits, else the one in the photos, else the first. */
export const M = linenHouse.choices.find(fitsAna) ?? linenHouse.choices.find((c) => c.key === vendor.thisShirt) ?? linenHouse.choices[0]
export const asks: Ask[] = M.offer.asks
export const askNames = asks.map((q) => facts[q.fact].name)
export const secret = newSecret()
export const linenPage = (switches: Record<number, Switch>): RulesPage => ({ shop: LINEN, switches, questions: asks.filter((q) => (switches[q.fact] ?? 'never') !== 'never') })
export const clubPage: RulesPage = { shop: RIVER, switches: { [BIRTHDAY]: 'prove' }, questions: riverClub.choices[0].offer.asks }
export const vaultWith = (value?: number, switches: Record<number, Switch> = { 1: 'prove', 2: 'prove', 3: 'prove', 4: 'prove' }, fact = CHEST): Vault =>
  ({ secret, facts: { ...anasFacts, [fact]: value ?? anasFacts[fact] }, pages: [linenPage(switches), clubPage] })
/** One line on the shared list: the seal over her facts and the seal over her rules, hashed together. */
export const entryOf = (v: Vault) => poseidon([factsSeal(v), rulesSeal(v)])

// The shared list as SharedList.sol keeps it, with three neighbours.
const DEPTH = 10
const blanks = Array.from({ length: DEPTH }).reduce<bigint[]>((all) => [...all, poseidon([all.at(-1)!, all.at(-1)!])], [0n])
let neighbours: bigint[] | undefined
export function placeOnList(v: Vault): ListPlace {
  neighbours ??= [1n, 2n, 3n].map((i) => poseidon([BigInt(newSecret()), i]))
  let level = [...neighbours, entryOf(v)]
  let at = 3
  const siblings: bigint[] = []
  for (let d = 0; d < DEPTH; d++) {
    siblings.push(level[at ^ 1] ?? blanks[d])
    level = Array.from({ length: Math.ceil(level.length / 2) }, (_, i) => poseidon([level[2 * i], level[2 * i + 1] ?? blanks[d]]))
    at >>= 1
  }
  return { entry: 3, root: level[0], siblings }
}
export const questionOf = (list: Ask[]) => packQuestion(list)
export const hex = (x: bigint) => x.toString(16).padStart(64, '0')
export const LINES = FACTS
