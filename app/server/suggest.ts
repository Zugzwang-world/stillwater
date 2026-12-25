// Ana says in her own words what a shop may know, and Claude fills in the switches for her to look at.
// It only suggests. Nothing counts until she presses Save on her own screen.
import { facts } from '../src/facts.ts'
import type { Shop } from '../src/shops.ts'

const CHOICES = ['never', 'prove', 'share']
const words = { name: 'Full name', address: 'Delivery address' }
const key = (fact: number) => facts[fact].name.toLowerCase()

export const suggestPrompt = (shop: Shop) => `Ana is setting what ${shop.name} may know about her. ${shop.what}. She tells you in her own words, and you set the switches. She checks them and saves them herself.

Each fact has three settings:
- never: the shop gets no answer about it.
- prove: the shop learns only that the fact fits what it asks for, such as "size M fits" or "20 or over". It never sees the value.
- share: the shop gets the exact value.

The facts this shop asks about: ${shop.asks.map(key).join(', ')}.${shop.delivers ? ' For a delivery it also needs her full name and address, which can only be never or share.' : ''}

How to decide:
- Whatever she does not mention stays on never.
- "Check my size" or "check my age" means prove for every fact the shop needs for that check.
- Use share for a fact only when she clearly wants the shop to have the exact value.${shop.delivers ? ' If she wants it delivered or sent to her, name and address are share.' : ''}
- When her words can be read two ways, take the more private one.

"note" is one short plain sentence to Ana. Say what you set, or what you could not set and why.`

export function suggestFormat(shop: Shop) {
  const properties: Record<string, object> = { note: { type: 'string' } }
  for (const fact of shop.asks) properties[key(fact)] = { type: 'string', enum: CHOICES }
  if (shop.delivers) for (const w of Object.keys(words)) properties[w] = { type: 'string', enum: ['never', 'share'] }
  return { type: 'json_schema' as const, schema: { type: 'object', additionalProperties: false, required: Object.keys(properties), properties } }
}

export interface Suggestion { switches: Record<number, 'never' | 'prove' | 'share'>; words: { name: 'never' | 'share'; address: 'never' | 'share' }; note: string }

/** Takes only settings that exist. Anything else stays on never. */
export function readSuggestion(shop: Shop, text: string): Suggestion {
  const said = JSON.parse(text)
  const word = (w: string) => (shop.delivers && said[w] === 'share' ? 'share' : 'never')
  return {
    switches: Object.fromEntries(shop.asks.map((n) => [n, CHOICES.includes(said[key(n)]) ? said[key(n)] : 'never'])),
    words: { name: word('name'), address: word('address') }, note: String(said.note ?? '').slice(0, 300),
  }
}
