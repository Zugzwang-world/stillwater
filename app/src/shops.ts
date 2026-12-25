// A counterparty is only settings. The proof, the contract, the assistants and the screens are the
// same for all of them, so a new one starts here and nowhere else.
import { BIRTHDAY, dayNumber } from './facts.ts'
import type { Offer, Terms } from './stillwater.ts'
import { aboutOf, offerOf, vendor } from './vendor/vendor.ts'
import { atMost, unpackQuestion } from '../../zk/vault.ts'

export interface Choice {
  key: string
  name: string // "size M"
  learns: string // what this shop knows once the proof is accepted: "size M fits"
  offer: Offer
}
export interface Shop {
  id: string
  name: string
  what: string // one line under the name
  item: string // what a person asks for: "linen shirt"
  about: string // what its own assistant knows
  list: 'list' | 'checkedList' // checkedList: an issuer has vouched for the facts
  asks: number[] // the facts it asks about, by number
  neverLearns: string
  delivers: boolean // needs a name and an address
  choices: Choice[]
}

export const sizes = Object.keys(vendor.sizes)
export const shirtOffer = (size: string, price?: bigint): Offer => offerOf(vendor, size, price)

/** The vendor's shop, its shirt and its chart come from vendor/vendor.json. */
export const linenHouse: Shop = {
  id: 'linen-house', name: vendor.shop, what: vendor.what, item: vendor.item, about: aboutOf(vendor),
  list: 'list', asks: [...new Set(sizes.flatMap((size) => shirtOffer(size).asks.map((ask) => ask.fact)))].sort((a, b) => a - b),
  neverLearns: 'your measurements', delivers: true,
  choices: sizes.map((size) => ({ key: size, name: `size ${size}`, learns: `size ${size} fits`, offer: shirtOffer(size) })),
}

const party = '2026-12-27'
const twentyYearsBefore = `${Number(party.slice(0, 4)) - 20}${party.slice(4)}`
export const riverClub: Shop = {
  id: 'river-club', name: 'River Club', what: 'A night club, 20 and over', item: 'ticket for Sunday night',
  about: 'One ticket: entry on Sunday 27 December 2026 from 21:00, 5.00 USDC. Guests must be 20 or over that night. We never need to see an ID card or a birthday.',
  list: 'checkedList', asks: [BIRTHDAY], neverLearns: 'your birthday or your age', delivers: false,
  choices: [{
    key: 'entry', name: '20 or over', learns: 'you are 20 or over',
    offer: {
      price: 5_000_000n,
      title: 'One entry, 27 December 2026',
      pledge: 'Entry to River Club on 27 December 2026 between 21:00 and midnight for one guest who has proven to be 20 or over. No ID card is asked for at the door.',
      jurorQuestion: 'Did the club let this guest in as promised?',
      asks: [atMost(BIRTHDAY, dayNumber(twentyYearsBefore))],
    },
  }],
}

export const shops: Shop[] = [linenHouse, riverClub]

/** On the real network a shop sells what stands on the contract, such as a vendor's own shirt and
 *  chart. This puts that in place of the settings above. A shop with no offer there is left out. */
export function takeFromChain(posted: { shopId: string; name?: string; key: string; terms: Terms }[]) {
  const all = [linenHouse, riverClub].filter((shop) => posted.some((p) => p.shopId === shop.id))
  for (const shop of all) {
    const mine = posted.filter((p) => p.shopId === shop.id)
    shop.name = mine.at(-1)!.name ?? shop.name
    if (shop === riverClub) continue
    shop.choices = mine.map(({ key, terms }) => ({
      key, name: `size ${key}`, learns: `size ${key} fits`,
      offer: { price: terms.price, title: terms.title, pledge: terms.pledge, jurorQuestion: terms.jurorQuestion, asks: unpackQuestion(terms.asks) },
    }))
    shop.asks = [...new Set(shop.choices.flatMap((c) => c.offer.asks.map((q) => q.fact)))]
    shop.item = mine.at(-1)!.terms.title.split(',')[0].toLowerCase()
    shop.about = mine.map(({ key, terms }) => `Size ${key}: ${terms.pledge}`).join(' ')
  }
  shops.splice(0, shops.length, ...all)
}
