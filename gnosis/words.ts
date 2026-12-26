// The words the jurors read, made from one small file about the shirt. The case file is fixed before
// anybody can order. Everything here becomes public on IPFS, so no measurement of the buyer is in it.
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { CHEST, SHOULDERS, SLEEVE, WAIST, facts } from '../app/src/facts.ts'
import type { Ask } from '../zk/vault.ts'
import { no } from './net.ts'

export interface Measure { what: string; cm: number }
export interface Shirt {
  sample?: boolean // nothing in this case exists: an open test, and the jurors are told so
  payOnly?: boolean // this order shows the payment with a proof. It never becomes a parcel, and the shop gives the money back
  shop: string; item: string; size: string; price: number
  body: Record<string, [number, number]> // the bodies this size fits: what the vault is asked
  chart: { what: string; cm: [number, number] }[] // the shirt itself, as the shop promises it
  delivered: { label: string; measured: Measure[] } // what really arrived, by tape
  shopSays: string
  photos: { file: string; side: 'customer' | 'garment'; shows: string }[]
}
const parts: Record<string, number> = { chest: CHEST, waist: WAIST, shoulders: SHOULDERS, sleeve: SLEEVE }
const told = (s: Shirt) => s.sample
  ? 'This is an open test at a hackathon. One team plays both the buyer and the shop, and there is no real shirt: the chart, the label and the measurements are sample data, made up for this test. The contract, the payment, the deposit and the court fee are real, and the ruling really moves the money. Please judge the sample data as if the shirt were real.'
  : 'This is a demonstration at a hackathon. One team plays both the buyer and the shop. The shirt, its label and its measurements are real.'
export const photoFolder = new URL('photos/', import.meta.url) // not in git

/** Each run has a shirt of its own, in shirts/<run>.json. A rehearsal takes the first one again. */
export function readShirt(practice: boolean, run: number): Shirt {
  const file = (n: number) => new URL(`shirts/${n}.json`, import.meta.url)
  if (!practice && !existsSync(file(run))) no('The shirt for this run is still missing: its chart, its label and its measurements.')
  const s: Shirt = JSON.parse(readFileSync(existsSync(file(run)) ? file(run) : file(1), 'utf8'))
  const wrong: string[] = []
  if (!(s.price >= 0.01 && s.price <= 2)) wrong.push('the price has to be between 0.01 and 2 xDAI')
  if (!s.chart.length || !s.delivered.measured.length) wrong.push('the chart or the measurements are missing')
  for (const m of s.delivered.measured) if (!s.chart.some((c) => c.what === m.what)) wrong.push(`"${m.what}" was measured but is not in the chart`)
  for (const p of s.photos) if (!existsSync(new URL(p.file, photoFolder))) wrong.push(`the photo ${p.file} is missing`)
  asksOf(s)
  if (wrong.length) no(`The shirt's file needs a correction: ${wrong.join('; ')}.`)
  return s
}

export const titleOf = (s: Shirt) => `${s.item[0].toUpperCase()}${s.item.slice(1)}, size ${s.size}`
export const asksOf = (s: Shirt): Ask[] => Object.entries(s.body).map(([part, [from, to]]) => {
  const fact = parts[part] ?? no(`"${part}" cannot be asked.`)
  const [low, high] = [from, to].map((cm) => facts[fact].read(String(cm)) ?? no(`${part}: ${cm} is not a body measurement in cm.`))
  return high - low >= 20 ? { fact, low, high } : no(`${part}: the range has to be at least 2 cm wide.`)
}).sort((a, b) => a.fact - b.fact)

const range = ({ what, cm: [low, high] }: Shirt['chart'][number]) => `${what}: ${low} to ${high} cm`
export const promiseOf = (s: Shirt) => `A new ${s.item} from ${s.shop} that matches the shop's own chart for size ${s.size}.`
export const questionOf = (s: Shirt) => `Does the delivered ${s.item} match the shop's own chart for size ${s.size}?`
export const claimOf = (s: Shirt) => {
  const off = s.delivered.measured.filter((m) => { const [low, high] = s.chart.find((c) => c.what === m.what)!.cm; return m.cm < low || m.cm > high })
  return off.length ? off.map((m) => `The chart says ${s.chart.find((c) => c.what === m.what)!.cm.join(' to ')} cm for the ${m.what}. The tape says ${m.cm} cm.`).join(' ')
    : 'The buyer asks the court to compare the shirt with the chart.'
}

/** ERC-1497 meta-evidence: what the case is about, and what each answer does. */
export const caseFile = (s: Shirt, rules: { path: string; text: string }, shop: string, days: string, fee: string) => ({
  title: `${titleOf(s)}: does it match the shop's own chart?`,
  description: [
    `The shop's promise, posted before any order: ${promiseOf(s)}`,
    `The shop's chart for size ${s.size}, the garment itself: ${s.chart.map(range).join('; ')}. The range is the tolerance.`,
    `The buyer paid ${s.price.toFixed(2)} xDAI into a contract, which holds the money until the order is settled. With the parcel the shop locks a deposit of ${fee} xDAI, as large as the court's fee. After that the buyer has ${days} to complain. The ruling decides who gets the money. "Yes" gives the payment and the deposit to the shop. "No" gives both to the buyer, so she has her money back and the court's fee too. Any other outcome splits both in half.`,
    `The evidence gives every measurement in words, so the photos are not needed to judge this case.`,
    told(s),
    `The rules for this case, in full (the attached file has the same words):`,
    rules.text,
  ].join('\n\n'),
  question: `${questionOf(s)} Yes means that every measurement in the evidence is within the chart, and the shop is paid. No means that at least one is outside it, and the buyer gets her money back.`, // Kleros' page shows the titles of the answers and not what they mean
  rulingOptions: {
    type: 'single-select',
    titles: ['Yes, it matches the chart', 'No, it does not match the chart'],
    descriptions: ['The delivered item matches the chart within tolerance. The shop kept its promise and is paid.', 'At least one chart measurement is outside the tolerance. The shop did not keep its promise, and the buyer gets the money back.'],
  },
  category: 'E-commerce',
  fileURI: rules.path,
  fileTypeExtension: 'md',
  aliases: { [shop.toLowerCase()]: s.shop },
})

export interface Evidence { side: 'customer' | 'garment'; file: { name: string; description: string; fileURI?: string; fileTypeExtension?: string } }

/** Both sides' evidence. Every photo comes with what it shows and with the numbers, in words. */
export function evidenceFor(s: Shirt, record: string, where: string, photos: Record<string, string>): Evidence[] {
  const tape = `${s.sample ? 'Sample data for this test, as if measured' : 'Measured'} with a tape on the delivered shirt, laid flat and not stretched. ${s.delivered.measured.map((m) => `${m.what}: ${m.cm} cm (the shop's chart says ${s.chart.find((c) => c.what === m.what)!.cm.join(' to ')} cm)`).join('; ')}. The label in the shirt says ${s.delivered.label}.`
  const photo = (p: Shirt['photos'][number]) => ({ fileURI: photos[p.file], fileTypeExtension: 'jpg' })
  const of = (side: 'customer' | 'garment') => s.photos.filter((p) => p.side === side)
  const [first, ...more] = of('customer'), [label, ...rest] = of('garment')
  return [
    { side: 'customer', file: { name: 'What arrived, measured by the buyer', description: `${claimOf(s)}\n\n${tape}${first ? `\n\nThe photo shows: ${first.shows}.` : ''}`, ...(first ? photo(first) : {}) } },
    ...more.map((p) => ({ side: 'customer' as const, file: { name: 'Photo from the buyer', description: `The photo shows: ${p.shows}. ${tape}`, ...photo(p) } })),
    { side: 'customer', file: { name: 'What the contract recorded', description: `${record}\n\nThis is the answer of the function contractRecord, word for word. Anybody can ask the contract again: ${where}` } },
    { side: 'garment', file: { name: 'The shop answers', description: `${s.shopSays}${label ? `\n\nThe photo shows: ${label.shows}.` : ''}`, ...(label ? photo(label) : {}) } },
    ...rest.map((p) => ({ side: 'garment' as const, file: { name: 'Photo from the shop', description: `The photo shows: ${p.shows}.`, ...photo(p) } })),
  ]
}
