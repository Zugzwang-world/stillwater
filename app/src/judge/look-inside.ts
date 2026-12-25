// What the evidence panels need from the vault's own arithmetic.
import { privateKeyToAccount } from 'viem/accounts'
import { getChat } from '../chat.ts'
import type { Net } from '../net.ts'
import type { Shop } from '../shops.ts'
import { allowedNow, getVault } from '../vaultStore.ts'
import { factsSeal, rulesSeal, vaultKey } from '../../../zk/vault.ts'

/** Everything that goes to the list when she seals her vault. */
export function seals() {
  const { own } = getVault()
  return { facts: factsSeal(own), rules: rulesSeal(own), key: privateKeyToAccount(vaultKey(own)).address, count: Object.keys(own.facts).length }
}
/** Her rule as her assistant hears it, word for word. */
export const assistantRule = (net: Net, shop: Shop) => allowedNow(net, shop)

/** Her agent has brought an offer, and it waits for her own tap. */
export const waiting = (net: Net, shop: Shop) => Boolean(getChat(net, shop).approval)
