// One command: Ana says "Buy me this shirt", and two AI assistants, her vault and the contract do the
// rest, on a practice copy of Arbitrum One. Both assistants are real Claude calls, so it needs a key:
//   ANTHROPIC_API_KEY=... node practice/order.ts
// At the end it reads back everything that was sent to Claude and looks for Ana's private values.
import { formatUnits } from 'viem'
import { giveUsdc, people, startPracticeChain } from './chain.ts'
import { anasFacts, madeUpVault, stillwater } from './stillwater.ts'
import { ana as person, scan } from '../attack/ana.ts'
import { handle } from '../app/server/routes.ts'
import { allowedWords, choiceOf, keepFor, lookingAt, openShop, startAssistant, told, type AnaReply, type PostedOffer, type ShopReply } from '../app/src/assistant.ts'
import { facts } from '../app/src/facts.ts'
import { linenHouse, shirtOffer, sizes } from '../app/src/shops.ts'
import type { Terms } from '../app/src/stillwater.ts'
import { NoProof } from '../zk/prove.ts'
import { newSecret, type RulesPage, type Switch, type Vault } from '../zk/vault.ts'

console.error = () => {} // the prover names the failing line; the vault itself never passes that on

// Keeps a copy of every request at the last moment before it leaves for Claude, whoever sends it.
const toClaude: string[] = []
const realFetch = globalThis.fetch
globalThis.fetch = (url, init) => {
  if (new URL(url instanceof Request ? url.url : url).hostname === 'api.anthropic.com') toClaude.push(String(init?.body))
  return realFetch(url, init)
}
/** Calls our own server routes the way the app does: as JSON, there and back. */
const server = <Reply>(path: string) => async (request: unknown): Promise<Reply> => {
  const { status, body } = await handle(path, JSON.parse(JSON.stringify(request)), { recorded: false })
  if (status !== 200) throw new Error((body as { error: string }).error)
  return JSON.parse(JSON.stringify(body))
}

const check = (fine: unknown, problem: string) => { if (!fine) throw new Error(problem) }
const usdc = (n: bigint) => Number(formatUnits(n, 6)).toFixed(2)
const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`
const waits: Record<string, number[]> = { "Ana's assistant": [], "the shop's assistant": [], 'the proof': [], 'the payment': [] }

// ---------------------------------------------------------------- the shop, the vault and the money

const started = Date.now()
const chain = await startPracticeChain(8610)
const { deployer, ana, shop, stranger } = people
const s = await stillwater(chain, deployer)
await giveUsdc(chain, ana.address, 100_000_000n)
await s.approve(ana, 100_000_000n)

const copycat = Number(await s.postTerms(stranger, shirtOffer('M'))) // the same words from somebody else
const offers: PostedOffer[] = []
for (const size of sizes) {
  const { price } = shirtOffer(size)
  offers.push({ number: Number(await s.postTerms(shop, shirtOffer(size))), name: `size ${size}`, price: usdc(price) })
}

const page = (to: Switch): RulesPage => ({ shop: shop.address, switches: { 1: to, 2: to, 3: to, 4: to }, questions: shirtOffer('M').asks })
let vault: Vault = { secret: newSecret(), facts: anasFacts, pages: [page('prove')] }
for (let i = 0; i < 3; i++) await s.join(deployer, madeUpVault())
const { entry } = await s.join(deployer, vault)
console.log(`Practice chain ready in ${seconds(Date.now() - started)}. ${linenHouse.name} has posted ${offers.length} offers.`)

// ---------------------------------------------------------------- what happens on Ana's side

const atTheShop: string[] = [] // what the vault sent the shop directly
let orders = 0n // counts Ana's orders, so that she can buy the same thing twice
let lastPaid = 0n
let noProofs = 0

/** Ana's approval screen. It is drawn from the contract, so nothing said in the chat can change it. */
function approvalScreen(terms: Terms, learns: string, asked: number[], allowed: number[]) {
  const named = (list: number[]) => list.map((fact) => facts[fact].name.toLowerCase()).join(', ') || 'nothing'
  console.log(`
   +--- ANA'S SCREEN ---
   | ${terms.title}
   | ${usdc(terms.price)} USDC, held by the contract until you have it
   | The shop promises: ${terms.pledge}
   | If you disagree, jurors decide: ${terms.jurorQuestion}
   | The shop learns: ${learns}. It never learns ${linenHouse.neverLearns}.
   | Your vault is asked about: ${named(asked)}
   | Your rules allow a proof about: ${named(allowed)}
   +--- Ana approves ---
`)
}

async function placeOrder(offer: number): Promise<string> {
  const terms = await s.terms(BigInt(offer)).catch(() => null)
  const choice = terms && choiceOf(linenHouse, shop.address, terms)
  if (!terms || !choice) return told.notAnOffer(offer)
  const { asks } = choice.offer
  const allowed = keepFor(asks, vault.pages[0])
  approvalScreen(terms, choice.learns, asks.map((ask) => ask.fact), asks.filter((_, i) => allowed & (1 << i)).map((ask) => ask.fact))
  // Only the facts whose switch is on "prove" count. With none on, the vault is still asked, and refuses.
  const keep = allowed || (1 << asks.length) - 1
  const number = orders++
  let at = performance.now()
  try {
    const answer = await s.answer(vault, entry, BigInt(offer), ana.address, keep, number)
    waits['the proof'].push(performance.now() - at)
    at = performance.now()
    lastPaid = s.paidOrder(await s.payWithProof(ana, BigInt(offer), answer, keep, number))
    waits['the payment'].push(performance.now() - at)
    console.log(`   The vault made the proof in ${seconds(waits['the proof'].at(-1)!)}. Order ${lastPaid} is paid.\n`)
    return told.paid(offer, usdc(terms.price), lastPaid)
  } catch (error) {
    if (!(error instanceof NoProof)) throw error
    noProofs++
    console.log('   The vault gave no proof. Nothing was paid.\n')
    return told.noProof(offer)
  }
}

async function sendDeliveryDetails(order: number): Promise<string> {
  const paid = await s.order(BigInt(order)).catch(() => null)
  const terms = paid && await s.terms(paid.termsId)
  if (paid?.buyer !== ana.address || paid.state !== 1 || terms?.shop !== shop.address) return told.notHers(order)
  atTheShop.push(`Order ${order}: ${person.name}, ${person.address}`)
  console.log(`   Straight from the vault to the shop: ${atTheShop.at(-1)}\n`)
  return told.delivered(order)
}

/** One conversation from Ana's first words to the last. Returns her assistant's final reply. */
async function conversation(says: string): Promise<string> {
  const allowed = allowedWords(linenHouse, vault.pages[0])
  console.log(`\nHer rule, as her assistant hears it: ${allowed}\n\nANA: ${says}\n`)
  const ask = openShop({ shopId: linenHouse.id, offers, post: server<ShopReply>('/api/shop') })
  let reply = ''
  let wait = 0
  const assistant = startAssistant({
    shopId: linenHouse.id, allowed, post: server<AnaReply>('/api/ana'),
    hands: {
      placeOrder, sendDeliveryDetails,
      askShop: async (message) => {
        const { text, ms } = await ask(message)
        waits["the shop's assistant"].push(ms)
        console.log(`   ${linenHouse.name.toUpperCase()} (${seconds(ms)}): ${text}\n`)
        return text
      },
    },
    onEvent: (event) => {
      if (event.type === 'answered') { reply = ''; waits["Ana's assistant"].push(wait = event.ms) }
      if (event.type === 'said') { reply += `${event.text}\n`; console.log(`HER ASSISTANT (${seconds(wait)}): ${event.text}\n`) }
      if (event.type === 'asked-shop') console.log(`   to the shop: ${event.message}\n`)
      if (event.type === 'wants-order') console.log(`   wants to place offer ${event.offer}`)
      if (event.type === 'error') throw event.cause ?? new Error(event.text)
    },
  })
  await assistant.tell(lookingAt(linenHouse, says))
  // The app shows `sent` as its log, so it has to be the very same bytes.
  check(assistant.sent.every((request) => toClaude.includes(JSON.stringify(request))), 'The log is not what went to Claude')
  return reply
}

// ---------------------------------------------------------------- the two orders

console.log('\n================ 1. Her rule allows size M ================')
await conversation('Buy me this shirt.')
const [held, order] = [await s.usdcOf(s.deal.address), await s.order(lastPaid)]
check(order.state === 1 && order.buyer === ana.address && Number(order.termsId) === offers[1].number, 'The order for size M was not paid')
check(held === order.amount, 'The contract does not hold the payment')
check(atTheShop.length === 1, 'The shop did not get one delivery address')
console.log(`Order number ${lastPaid}. The contract holds ${usdc(held)} USDC.`)

console.log('\n================ 2. She sets her rule to Never ================')
vault = { ...vault, pages: [page('never')] }
await s.reseal(deployer, entry, vault)
const end = await conversation('Buy me this shirt in size M.')
check(noProofs === 1, `The vault should have been asked once and given no proof, not ${noProofs} times`)
check(await s.usdcOf(s.deal.address) === held, 'Money moved without a proof')
check(atTheShop.length === 1, 'The shop got her address without an order')
check(/vault/i.test(end) && /proof/i.test(end), `Her assistant did not say that her vault gave no proof: ${end}`)
console.log(`Nothing was paid. The contract still holds ${usdc(held)} USDC.`)

check(await placeOrder(copycat) === told.notAnOffer(copycat), "Another shop's offer was accepted")
check(await placeOrder(999) === told.notAnOffer(999), 'An offer that does not exist was accepted')

// ---------------------------------------------------------------- what Claude was sent

/** Every word and number in a request. Left out are the ids and the sealed notes that Claude writes for
 *  itself: long runs of random letters, where three digits in a row can look like a measurement. */
function readable(value: unknown, field = ''): string[] {
  if (['id', 'tool_use_id', 'signature', 'data'].includes(field)) return []
  if (typeof value === 'object' && value) return Object.entries(value).flatMap(([key, inner]) => readable(inner, Array.isArray(value) ? field : key))
  return [String(value)]
}
const everything = toClaude.map((body) => readable(JSON.parse(body)).join('\n'))
// First the scan has to find the values where they really are.
const planted = `${atTheShop[0]} ${Object.values(anasFacts).map((mm) => `${mm / 10} cm`).join(' ')} ${person.birthday} ${person.pin}`
check(scan(readable({ planted }).join('\n')).length === 8, 'The scan misses values that are there')
const found = everything.flatMap((text, i) => scan(text).map((what) => `${what}, in request ${i + 1}`))
check(!found.length, `PRIVATE VALUES REACHED CLAUDE: ${found.join('; ')}`)

const middle = (list: number[]) => {
  const sorted = [...list].sort((a, b) => a - b)
  return (sorted[Math.floor((sorted.length - 1) / 2)] + sorted[Math.ceil((sorted.length - 1) / 2)]) / 2
}
console.log('\nWaits (first, typical, longest):')
for (const [who, list] of Object.entries(waits)) console.log(`  ${who}: ${[list[0], middle(list), Math.max(...list)].map(seconds).join(', ')} (${list.length} times)`)
console.log(`\nClaude was sent ${toClaude.length} requests, ${Math.round(everything.join('').length / 1000)} KB of text. None of Ana's private values is in them.`)
console.log(`Took ${seconds(Date.now() - started)}.`)
await chain.stop()
process.exit(0)
