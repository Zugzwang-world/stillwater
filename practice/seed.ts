// What every practice copy starts with: our contracts, a few made-up people on the shared lists, two
// shops with their offers posted, and play money for Ana.
import type { Account } from 'viem'
import { USDC, giveUsdc, type Chain } from './chain.ts'
import { madeUpVault, stillwater } from './stillwater.ts'
import { shops } from '../app/src/shops.ts'
import { factsSeal } from '../zk/vault.ts'

export type People = Record<'deployer' | 'ana' | 'shop' | 'stranger' | 'issuer', Account>

export async function seed(chain: Chain, { deployer, ana, shop, stranger, issuer }: People) {
  const first = await chain.pub.getBlockNumber()
  const s = await stillwater(chain, deployer, issuer.address)
  // Ana's entry should be one of several, and each shop posts its offers before anybody asks.
  for (let i = 0; i < 3; i++) {
    const [own, checked] = [madeUpVault(), madeUpVault()]
    await s.join(deployer, own)
    await s.checkedList.send(issuer, 'vouch', [factsSeal(checked)])
    await s.join(deployer, checked, s.checkedList)
  }
  const wallets: Record<string, Account> = { 'linen-house': shop, 'river-club': stranger }
  const offers: Record<string, Record<string, number>> = {}
  for (const place of shops) {
    offers[place.id] = {}
    for (const c of place.choices) offers[place.id][c.key] = Number(await s.postTerms(wallets[place.id], { ...c.offer, list: s[place.list].address }))
  }
  await giveUsdc(chain, ana.address, 500_000_000n)
  const deployment = {
    network: 'practice' as const, chainId: 31337, block: String(first),
    addresses: { usdc: USDC, deal: s.deal.address, list: s.list.address, checkedList: s.checkedList.address },
    people: { ana: ana.address, relayer: deployer.address, shops: Object.fromEntries(shops.map((p) => [p.id, wallets[p.id].address])) },
    offers,
  }
  return { s, deployment }
}
