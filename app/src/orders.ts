// Ana's order, from her approval to the paid contract, and what each side can do after that.
import type { Answer } from '../../zk/prove.ts'
import { errorName, type Net } from './net.ts'
import { shops, type Choice, type Shop } from './shops.ts'
import { choiceOf, getVault, open, placeOn, rulesFor, showFact, vaultFor } from './vaultStore.ts'
import { facts, SLEEVE } from './facts.ts'

/** One answer from the vault, kept so that Ana (or a judge) can look inside it. */
export interface Asked { shop: Shop; choice: Choice; termsId: bigint; keep: number; number: bigint; answer: Answer; ms: number; at: Date }

export function offerNumber(net: Net, offer: number): { shop: Shop; choice: Choice } | undefined {
  for (const shop of shops) for (const choice of shop.choices) if (net.deployment.offers[shop.id][choice.key] === offer) return { shop, choice }
}

const oneOff = () => BigInt(crypto.getRandomValues(new Uint32Array(1))[0]) // so that she can order the same thing again

/** The shop asks its questions and the vault answers, or says that no proof is available. */
export async function ask(net: Net, shop: Shop, choice: Choice): Promise<Asked> {
  const v = getVault()
  const { keep } = open(rulesFor(v, shop), choice)
  if (tooNarrow(choice)) throw new Error(TOO_NARROW)
  const termsId = BigInt(net.deployment.offers[shop.id][choice.key])
  const entry = placeOn(net, v, shop.list)
  const number = oneOff()
  const started = performance.now()
  // With every switch on Never the vault is still asked the full question, and still has no answer.
  const answer = await net.s.answer(vaultFor(v, shop), entry ?? 0, termsId, net.deployment.people.ana, keep || 15, number, net.s[shop.list])
  return { shop, choice, termsId, keep: keep || 15, number, answer, ms: performance.now() - started, at: new Date() }
}

export type Step = 'proof' | 'approve' | 'pay'
/** Called only from Ana's own Approve button. */
export async function pay(net: Net, shop: Shop, choice: Choice, onStep: (step: Step, asked?: Asked) => void): Promise<{ orderId: bigint; asked: Asked }> {
  const { ana } = net.deployment.people
  for (let attempt = 0; ; attempt++) {
    onStep('proof')
    const asked = await ask(net, shop, choice)
    onStep('approve', asked)
    await net.s.approve(ana, (await net.s.terms(asked.termsId)).price) // this price and nothing more
    onStep('pay', asked)
    try {
      const receipt = await net.s.payWithProof(ana, asked.termsId, asked.answer, asked.keep, asked.number)
      return { orderId: net.s.paidOrder(receipt), asked }
    } catch (error) {
      // Somebody else changed a rule on the shared list in between. A fresh answer settles it.
      if (attempt || errorName(error) !== 'OldProof') throw error
    }
  }
}

// ---------------------------------------------------------------- what the vault hands to a shop

export interface Parcel { orderId: string; shop: string; lines: [string, string][] }
const KEY = 'stillwater.shop-inbox'
export const inbox = (): Parcel[] => { try { return JSON.parse(localStorage.getItem(KEY)!) ?? [] } catch { return [] } }

/** Sends what Ana has set to Share straight to that one shop. The assistant only hears "sent". */
export function handOver(shop: Shop, orderId: bigint): Parcel {
  const v = getVault()
  const rules = rulesFor(v, shop)
  const lines: [string, string][] = []
  if (rules.words.name === 'share') lines.push(['Name', v.words.name])
  if (rules.words.address === 'share') lines.push(['Address', v.words.address])
  for (const n of shop.asks) if (rules.switches[n] === 'share') lines.push([facts[n].name, showFact(n, vaultFor(v, shop).facts[n])])
  const parcel = { orderId: String(orderId), shop: shop.id, lines }
  localStorage.setItem(KEY, JSON.stringify([...inbox().filter((p) => p.orderId !== parcel.orderId), parcel]))
  return parcel
}

// ---------------------------------------------------------------- what a shop will learn, in words

export const list = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`)
export function outcome(shop: Shop, rules: ReturnType<typeof rulesFor>): { learns: string[]; not: string; detail: string | null } {
  const choice = choiceOf(shop, rules.choice)
  const name = (n: number) => facts[n].name.toLowerCase()
  const on = (s: string) => shop.asks.filter((n) => rules.switches[n] === s)
  const [proven, shared, never] = [on('prove'), on('share'), shop.asks.filter((n) => (rules.switches[n] ?? 'never') === 'never')]
  const learns: string[] = []
  if (proven.length) learns.push(shop.asks.length === 1 || proven.length === shop.asks.length ? choice.learns : `${choice.learns} your ${list(proven.map(name))}`)
  for (const n of shared) learns.push(`your exact ${name(n)}`)
  if (rules.words.name === 'share') learns.push('your name')
  if (rules.words.address === 'share') learns.push('your address')
  const kept: string[] = []
  if (!shared.length) kept.push(shop.neverLearns)
  else if (proven.length || never.length) kept.push(`the exact ${list([...proven, ...never].map(name))}`)
  if (shop.delivers && rules.words.name === 'never') kept.push('your name')
  if (shop.delivers && rules.words.address === 'never') kept.push('your address')
  if (!shop.asks.includes(9)) kept.push('your PIN')
  const asks = open(rules, choice).asks.filter((q) => rules.switches[q.fact] === 'prove')
  const detail = asks.length ? asks.map((q) => rangeText(q.fact, q.low, q.high)).join(', ') : null
  return { learns, not: list(kept), detail }
}
/** A range this narrow is as good as the number itself, so the vault does not answer it. The contract
 *  would take it: it only checks that low is below high. */
export const TOO_NARROW = 'Too narrow. It would give her number away.'
export const tooNarrow = (choice: Choice) => choice.offer.asks.some((q) => q.fact <= SLEEVE && q.low > 1 && q.high < (1 << 20) - 1 && q.high - q.low < 20)
/** "94 to 102 cm" */
export const rangeOnly = (n: number, low: number, high: number) => {
  const show = (value: number) => facts[n].show(value).replace(/\.0\b/, '')
  if (low <= 1) return `on or before ${show(high)}`
  if (high >= (1 << 20) - 1) return `from ${show(low)}`
  return `${show(low).replace(' cm', '')} to ${show(high)}`
}
export const rangeText = (n: number, low: number, high: number) => `${facts[n].name.toLowerCase()} ${rangeOnly(n, low, high)}`
