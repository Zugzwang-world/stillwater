// The recording holds the shops' offers as they were on the day it was made. If a shop has changed
// since, its new offers are posted here, on this visitor's own chain, before the page opens.
import { getAddress, keccak256, toHex, type Address } from 'viem'
import { packQuestion } from '../../../zk/vault.ts'
import type { Deployment } from '../net.ts'
import { shops } from '../shops.ts'
import type { Stillwater, Terms } from '../stillwater.ts'

export async function offersNow(deployment: Deployment, s: Stillwater): Promise<Deployment> {
  const people = { ...deployment.people, shops: { ...deployment.people.shops } }
  const offers: Deployment['offers'] = {}
  const [count] = await s.deal.read('counts')
  const posted = await Promise.all(Array.from({ length: Number(count) - 1 }, async (_, i) => ({ id: i + 1, terms: await s.terms(BigInt(i + 1)) })))
  for (const shop of shops) {
    const wallet = (people.shops[shop.id] ??= getAddress(keccak256(toHex(shop.id)).slice(0, 42) as Address)) // a shop that is new here
    const list = s[shop.list].address
    offers[shop.id] = {}
    for (const { key, offer } of shop.choices) {
      const same = (t: Terms) => t.shop === wallet && t.price === offer.price && t.title === offer.title && t.pledge === offer.pledge
        && t.jurorQuestion === offer.jurorQuestion && t.asks === packQuestion(offer.asks) && t.list.toLowerCase() === list.toLowerCase()
      offers[shop.id][key] = posted.findLast((p) => same(p.terms))?.id ?? Number(await s.postTerms(wallet, { ...offer, list }))
    }
  }
  return { ...deployment, people, offers }
}
