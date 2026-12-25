// The garment wallet posts the shirt offer, from a small file with the vendor's chart.
//   node real/offer.ts [file, or real/offer.json] [go]      offer.example.json shows the form
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { parseUnits } from 'viem'
import { CHEST, SHOULDERS, SLEEVE, WAIST, facts } from '../app/src/facts.ts'
import type { Offer } from '../app/src/stillwater.ts'
import type { Ask } from '../zk/vault.ts'
import { Refused, addressOf, badCharacter, command, usdc } from './shared.ts'

const DEMONSTRATION = 'This is a demonstration at a hackathon. One team plays both the buyer and the shop. The shirt, its label and its measurements are real.'
const MOST = 5 // USDC, so that a slip of the finger stays small
const parts: Record<string, number> = { chest: CHEST, waist: WAIST, shoulders: SHOULDERS, sleeve: SLEEVE }
const example = new URL('offer.example.json', import.meta.url)

/** Reads the vendor's file. Collects every mistake, so one look is enough to fix them all. */
export function readOffer(json: string): { offer: Offer; size: string; shop: string } {
  let given: any
  try { given = JSON.parse(json) } catch { throw new Refused('The offer file is not readable. Compare the commas, quotes and brackets with real/offer.example.json.') }
  const wrong: string[] = []
  const text = (key: string, what: string, most: number) => {
    const value = typeof given[key] === 'string' ? given[key].trim() : ''
    if (!value) wrong.push(`"${key}" is missing: ${what}.`)
    else if (value.length > most) wrong.push(`"${key}" is ${value.length} characters long. ${most} is the most.`)
    else if (badCharacter(value)) wrong.push(`"${key}" holds a character the contract refuses. Leave out straight double quotes, backslashes, curly brackets and line breaks.`)
    return value
  }
  const shop = text('shop', 'the shop name as shown to the jurors', 40)
  const item = text('item', 'what is sold, for example linen shirt', 40)
  const size = text('size', 'the size, for example M', 10)
  const garment = text('garment', "the shirt's own measurements in words, with numbers in cm", 300).replace(/\.$/, '')
  if (garment && !/\d.*cm/.test(garment)) wrong.push('"garment" needs numbers in cm. The jurors compare them with the tape in the photo.')

  const price = given.price
  if (typeof price !== 'number' || !(price >= 0.01) || price > MOST) wrong.push(`"price" has to be a number from 0.01 to ${MOST}, in USDC.`)
  else if (Math.abs(price * 100 - Math.round(price * 100)) > 1e-6) wrong.push('"price" can have two decimals at most.')

  const asks: Ask[] = []
  const body = typeof given.body === 'object' && given.body ? Object.entries(given.body) : []
  if (!body.length) wrong.push(`"body" is missing: which bodies this size fits, in cm. One to four of ${Object.keys(parts).join(', ')}.`)
  for (const [part, range] of body) {
    const fact = parts[part]
    if (!fact) { wrong.push(`"body" has "${part}". Only ${Object.keys(parts).join(', ')} are possible.`); continue }
    if (!Array.isArray(range) || range.length !== 2 || !range.every((n) => typeof n === 'number')) { wrong.push(`"${part}" needs two numbers in cm, for example [94, 102].`); continue }
    const [low, high] = range.map((cm) => facts[fact].read(String(cm)))
    if (low === null || high === null) wrong.push(`"${part}" is ${range.join(' to ')}. That is not a body measurement in cm. Are the numbers in mm or inches?`)
    else if (high - low < 20) wrong.push(`"${part}" is ${range.join(' to ')}. The second number has to be at least 2 cm larger, or the answer would give the measurement away.`)
    else asks.push({ fact, low, high })
  }
  for (const key of Object.keys(given)) if (!['shop', 'item', 'size', 'price', 'body', 'garment'].includes(key)) wrong.push(`"${key}" is not known here. Is it a typing mistake?`)
  if (wrong.length) throw new Refused(`The offer file needs a correction. Nothing was sent.\n${wrong.map((w) => `  - ${w}`).join('\n')}`)

  return { size, shop, offer: {
    price: parseUnits(price.toFixed(2), 6),
    title: `${item[0].toUpperCase()}${item.slice(1)}, size ${size}`,
    pledge: `A new ${item} from ${shop} that matches the shop's chart for size ${size}. The garment itself measures: ${garment}. ${DEMONSTRATION}`,
    jurorQuestion: `Does the delivered ${item} match the shop's own chart for size ${size}?`, // yes means the shop kept its promise
    asks: asks.sort((a, b) => a.fact - b.fact),
  } }
}

if (import.meta.main) await command(async (net, [path]) => {
  const file = path ? resolve(path) : new URL('offer.json', import.meta.url)
  let json = ''
  try { json = readFileSync(file, 'utf8') } catch { throw new Refused(`There is no offer file at ${path ?? 'real/offer.json'}. Copy real/offer.example.json to real/offer.json and put the vendor's numbers in.`) }
  const { offer, size, shop } = readOffer(json)
  if (!net.practice && isDeepStrictEqual(JSON.parse(json).shop, JSON.parse(readFileSync(example, 'utf8')).shop)) throw new Refused("This is still the made-up example. Put the vendor's own shop name and numbers in real/offer.json.")

  const s = net.stillwater()
  const garment = addressOf('garment')
  const [count] = await s.deal.read('counts')
  const posted = await Promise.all(Array.from({ length: Number(count) }, (_, i) => s.terms(BigInt(i))))
  const at = posted.findIndex((t) => t.shop === garment && t.price === offer.price && t.title === offer.title && t.pledge === offer.pledge)
  const remember = (termsId: number) => {
    const d = net.deployed()
    net.save(net.deploymentFile, { ...d, names: { ...d.names, 'linen-house': shop }, offers: { ...d.offers, 'linen-house': { ...d.offers['linen-house'], [size]: termsId } } })
  }
  if (at >= 0) { remember(at); return console.log(`Already done. This is offer ${at}: ${offer.title}, ${usdc(offer.price)}.`) }

  // The contract's own rules, asked without sending anything.
  const args = [{ ...offer, asks: [...offer.asks, ...Array(4).fill({ fact: 0, low: 0, high: 0 })].slice(0, 4), list: s.list.address }]
  await net.pub.simulateContract({ account: garment, address: s.deal.address, abi: s.deal.abi, functionName: 'postTerms', args })
  const go = await net.plan('garment', [
    `post this offer, which can never be changed or removed: ${offer.title}, ${usdc(offer.price)}`,
    `the promise the jurors will read: ${offer.pledge}`,
    `the question for the jurors: ${offer.jurorQuestion}`,
    `it fits: ${offer.asks.map((a) => `${facts[a.fact].name.toLowerCase()} ${a.low / 10} to ${a.high / 10} cm`).join(', ')}`,
  ], ['postTerms'])
  if (!go) return
  const termsId = Number(await s.postTerms(garment, offer))
  remember(termsId)
  console.log(`\nThis is offer ${termsId}.`)
})
