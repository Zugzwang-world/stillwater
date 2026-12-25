// The opening of the story, in one place: what the clothes are for, what Ana says, and the invented
// shops she sees. Change `occasion` and every sentence follows.
import { vendor } from '../vendor/vendor.ts'

export const occasion = 'Christmas' // or "New Year's Eve"

export type Shape = 'shirt' | 'dress' | 'knit' | 'scarf' | 'jacket'
export interface Thing {
  id: string
  title: string // "Red linen shirt"
  shop: string
  shape: Shape
  colour: string
  tint: string // for the drawing
  price: string // in USDC, "12.50"
  contract: boolean // of these things, only the linen shirt has an offer on the contract
  example: boolean // an invented shop and an invented thing: show the word "example"
  about: string // what her AI knows about it
}
const tint = vendor.tint ?? '#9b1b3c'
const red = vendor.colour ?? 'red'
const capital = (words: string) => `${words[0].toUpperCase()}${words.slice(1)}`
export const things: Thing[] = [
  { id: 'linen-shirt', title: `${capital(red)} ${vendor.item}`, shop: vendor.shop, shape: 'shirt', colour: red, tint, price: vendor.price.toFixed(2), contract: true, example: false, about: `${[vendor.material, vendor.origin].filter(Boolean).join(', ')}, light, sizes ${Object.keys(vendor.sizes).join(', ')}` },
  { id: 'cotton-dress', title: 'Red cotton dress', shop: 'Moat & Thread', shape: 'dress', colour: 'red', tint: '#b3263a', price: '18.00', contract: false, example: true, about: 'light cotton, knee length' },
  { id: 'cardigan', title: 'Red cardigan', shop: 'Cool Season Knits', shape: 'knit', colour: 'red', tint: '#8c2433', price: '16.00', contract: false, example: true, about: 'thin knit for cool evenings' },
  { id: 'silk-scarf', title: 'Red silk scarf', shop: 'Lantern Lane', shape: 'scarf', colour: 'red', tint: '#c03a4a', price: '9.00', contract: false, example: true, about: 'small, handwoven, goes with anything' },
  { id: 'indigo-jacket', title: 'Indigo jacket, red lining', shop: 'Lantern Lane', shape: 'jacket', colour: 'indigo and red', tint: '#2b3a78', price: '24.00', contract: false, example: true, about: 'short cotton jacket, red on the inside' },
]
export const thing = (id: string) => things.find((t) => t.id === id)

/** Ana's side of the opening, for "Hear Ana ask". No sentence here holds a number. */
export const anaSays = [
  `Hey! So I just moved to Chiang Mai, and I need something red to wear for ${occasion}. Can you find me a few things?`,
  'Hmm, either. Something light, and not too expensive. Oh, do you need my sizes?',
  "Ooh, the linen shirt. I'm usually a medium.",
  'Just that the medium fits. Nothing else.',
]
/** And the sentence that shows the guard: all four measurements, said aloud. They end in her vault. */
export const anaMeasures = 'My chest is ninety eight point three, my waist is eighty one point two, my shoulders are forty five point one, and my sleeve is sixty one point two.'

/** What the phone says itself when it held something back. Her AI cannot say it, because it never got it. */
export const phoneSays = { number: "I kept that number back. Your AI didn't get it. Put it in your vault?", numbers: "I kept those numbers back. Your AI didn't get them. Put them in your vault?", words: "I kept that back. Your AI didn't get it." }

export interface Told { say: string; show: string[]; chosen: string | null }
/** What stands in when Claude cannot be asked. These answers were written by us, so the screen says "Prepared answer". */
export const prepared: { when: RegExp; told: Told }[] = [
  { when: /\b(just|only)\b.*\b(fits?|medium|size)\b|\bnothing else\b|\bmay check\b/i, told: { say: "Got it. Save that rule on your screen, and I'll talk to the shop.", show: ['linen-shirt'], chosen: 'linen-shirt' } },
  { when: /\b(size|sizes|measurements?|number kept back)\b(?!.*\bmedium\b)/i, told: { say: "No, keep those in your vault. I can't see them, and I don't need to. When you pick something, your vault can tell the shop if it fits. Here are three I like.", show: ['linen-shirt', 'cotton-dress', 'cardigan'], chosen: null } },
  { when: /\b(dress|cardigan|scarf|jacket)\b.*\b(please|take|like|love|want|that|one)\b|\b(take|like|love|want)\b.*\b(dress|cardigan|scarf|jacket)\b/i, told: { say: `Lovely choice, but that one is only an example here. Of these, only the ${vendor.item} from ${vendor.shop} has an offer on the contract. Shall we look at that one?`, show: ['linen-shirt', 'cotton-dress', 'cardigan'], chosen: null } },
  { when: /\b(linen|shirt|first|red one|medium)\b/i, told: { say: `Good pick. That's ${vendor.shop}. You've never bought there, so they know nothing about you. What may they check?`, show: ['linen-shirt'], chosen: 'linen-shirt' } },
  { when: /\b(light|cheap|expensive|either|options?|show|few)\b(?!.*\bmoved\b)/i, told: { say: 'Okay, here are three I like.', show: ['linen-shirt', 'cotton-dress', 'cardigan'], chosen: null } },
]
/** For a visitor's own first sentence, which may say anything. */
export const preparedHello: Told = { say: 'Hello! What are you thinking, a dress, a shirt?', show: [], chosen: null }
/** For Ana's own first sentence, in the played example. */
export const preparedStart: Told = { say: `Welcome to Chiang Mai! Red for ${occasion}, lovely. What are you thinking, a dress, a shirt?`, show: [], chosen: null }
