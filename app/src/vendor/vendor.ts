// The one shop that is real: its name, its shirt, its size chart and its photos. Everything the site
// says about them is read from vendor.json. `npm run vendor -- <folder>` writes that file.
import current from './vendor.json' with { type: 'json' }
import example from './made-up.json' with { type: 'json' }
import { CHEST, SHOULDERS, SLEEVE, WAIST } from '../facts.ts'
import type { Offer } from '../stillwater.ts'
import type { Ask } from '../../../zk/vault.ts'

export type Range = [low: number, high: number] // in cm, as on the vendor's chart
export const bodyParts = { chest: CHEST, waist: WAIST, shoulders: SHOULDERS, sleeve: SLEEVE } as const
export type BodyPart = keyof typeof bodyParts
export interface SizeRow {
  body: Partial<Record<BodyPart, Range>> // which bodies the size is made for. The vault is asked about these
  garment: Record<string, Range> // the shirt itself, laid flat and measured around. The jurors compare these with the tape
}
export type PhotoKind = 'shirt' | 'label' | 'tape'
export interface Vendor {
  placeholder: boolean // true while the shop, the chart and the photos are made up. Say so on the screen
  shop: string
  what: string
  item: string // "linen shirt"
  colour?: string
  tint?: string // the same colour as a hex value, for every drawing of it
  material?: string
  origin?: string
  price: number // in USDC
  delivery?: string
  thisShirt: string // the size of the shirt in the photos
  sizes: Record<string, SizeRow>
  photos: Partial<Record<PhotoKind, string>> // a file in app/public/vendor
}

export const vendor = current as unknown as Vendor
/** The invented shop the tests were written for. It never changes. */
export const madeUp = example as unknown as Vendor

const about: Record<PhotoKind, string> = { shirt: 'laid flat', label: 'its size label', tape: 'a tape measure across it' }
export interface Photo { src: string; alt: string; placeholder: boolean }
/** A photo of the real shirt, or a drawing that says it is a placeholder. */
export const photo = (kind: PhotoKind, from = vendor): Photo => (from.photos[kind]
  ? { src: `/vendor/${from.photos[kind]}`, alt: `The ${from.item} from ${from.shop}, ${about[kind]}`, placeholder: false }
  : { src: `/vendor/placeholder-${kind}.svg`, alt: `Placeholder drawing: a ${from.item}, ${about[kind]}`, placeholder: true })

/** "chest 98 to 102 cm, length 68 to 70 cm" */
export const garmentWords = ({ garment }: SizeRow) =>
  Object.entries(garment).map(([part, [low, high]]) => `${part} ${low === high ? low : `${low} to ${high}`} cm`).join(', ')

export const asksOf = ({ body }: SizeRow): Ask[] => (Object.keys(bodyParts) as BodyPart[]).flatMap((part) =>
  (body[part] ? [{ fact: bodyParts[part], low: Math.round(body[part][0] * 10), high: Math.round(body[part][1] * 10) }] : []))

const capital = (words: string) => `${words[0].toUpperCase()}${words.slice(1)}`
/** The offer as it goes on the contract. */
export function offerOf(from: Vendor, size: string, price = BigInt(Math.round(from.price * 1e6))): Offer {
  const row = from.sizes[size]
  if (!row) throw new Error(`${from.shop} has no size ${size}`)
  return {
    price,
    title: `${capital(from.item)}, size ${size}`,
    pledge: `A new ${from.item} that matches our size ${size}. Laid flat and measured around: ${garmentWords(row)}.`,
    jurorQuestion: `Does the delivered ${from.item.split(' ').at(-1)} match the shop's own chart for size ${size}?`,
    asks: asksOf(row),
  }
}

const listed = (words: string[]) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words[0])
/** What the shop's own assistant is told about its goods. */
export function aboutOf(from: Vendor): string {
  const noun = from.item.split(' ').at(-1)!
  const names = Object.keys(from.sizes)
  const chart = names.includes(from.thisShirt) ? from.thisShirt : names[0]
  return [
    `One ${noun}: ${[from.material, from.colour, from.origin].filter(Boolean).join(', ') || from.item}.`,
    `${names.length > 1 ? `Sizes ${listed(names)}, ${from.price.toFixed(2)} USDC each.` : `Only size ${names[0]}, ${from.price.toFixed(2)} USDC.`}`,
    from.delivery,
    `If the ${noun} does not match the chart, the buyer gets the money back. The chart of a size has two parts, and neither can change once an offer is posted. One part is the body it is made for, which the buyer's vault is asked about. The other part is the ${noun} itself, which is larger so that there is room to move. The ${noun} in size ${chart} measures: ${garmentWords(from.sizes[chart])}.`,
  ].filter(Boolean).join(' ')
}
