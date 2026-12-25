// A counterparty is only settings. The proof, the contract, the assistants and the screens are the
// same for all of them, so a new one starts here and nowhere else.
import { BIRTHDAY, CHEST, SHOULDERS, SLEEVE, WAIST, dayNumber } from './facts.ts'
import type { Offer } from './stillwater.ts'
import { atMost, type Ask } from '../../zk/vault.ts'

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

const ranges = [CHEST, WAIST, SHOULDERS, SLEEVE]
const chart = {
  S: { body: [[860, 940], [700, 780], [390, 430], [560, 600]], shirt: 'chest 98 to 102 cm, length 68 to 70 cm, shoulders 42 to 44 cm, sleeves 59 to 61 cm' },
  M: { body: [[940, 1020], [780, 860], [430, 470], [590, 640]], shirt: 'chest 106 to 110 cm, length 70 to 73 cm, shoulders 45 to 47 cm, sleeves 62 to 64 cm' },
  L: { body: [[1020, 1100], [860, 940], [470, 510], [630, 680]], shirt: 'chest 114 to 118 cm, length 73 to 76 cm, shoulders 48 to 50 cm, sleeves 65 to 67 cm' },
}
export type Size = keyof typeof chart
export const sizes = Object.keys(chart) as Size[]
export const shirtOffer = (size: Size, price = 12_500_000n): Offer => ({
  price,
  title: `Linen shirt, size ${size}`,
  pledge: `A new linen shirt that matches our size ${size}. Laid flat and measured around: ${chart[size].shirt}.`,
  jurorQuestion: `Does the delivered shirt match the shop's own chart for size ${size}?`,
  asks: chart[size].body.map(([low, high], i): Ask => ({ fact: ranges[i], low, high })),
})

export const linenHouse: Shop = {
  id: 'linen-house', name: 'Linen House', what: 'A clothing shop in Chiang Mai', item: 'linen shirt',
  about: `One shirt: 100% linen, off-white, made in Chiang Mai. Sizes S, M and L, 12.50 USDC each, delivery in Chiang Mai included. Each size has a chart that cannot change once an offer is posted. Size M: ${chart.M.shirt}.`,
  list: 'list', asks: ranges, neverLearns: 'your measurements', delivers: true,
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
