// One real order from end to end, without a screen: a throwaway vault is sealed, answers the shop's
// questions, pays, and takes the shop to Kleros. The page can stop between the stages. It never touches
// the visitor's own vault, and it runs on a practice chain only.
import { formatEther } from 'viem'
import { feed, type Item } from './feed.ts'
import { caughtUp } from './watch.ts'
import { facts } from '../facts.ts'
import { ownNet, practiceStep, usdc, type Net } from '../net.ts'
import { linenHouse, type Choice } from '../shops.ts'
import { STATES } from '../stillwater.ts'
import { factsSeal, newSecret, rulesSeal, type Vault } from '../../../zk/vault.ts'

export const stages = {
  seal: 'Seal the vault', root: 'Read the list root', offer: 'Post the offer', prove: 'Make the proof', cheat: 'Try the proof on another order', pay: 'Pay with the proof',
  pack: 'Pack', arrive: 'It arrives', case: 'Open the case', votes: 'Simulated jurors vote', ruling: 'Read the ruling', refund: 'Money back',
} as const
export type StageId = keyof typeof stages
export interface Stage {
  id: StageId; title: string
  state: 'running' | 'done' // told twice: when it starts, with nothing in it yet, and when it is over
  ms: number
  items: Item[] // what it put in the feed; empty when it sent and asked nothing that the feed shows
  values: Record<string, string> // what it used and what came out
  privateInputs?: Record<string, string> // only at prove: made up for this run, and never sent anywhere
}
export const contractsOf = (net: Net): Record<string, string> => ({ ...net.deployment.addresses })

const MOST = 20_000
/** A stage that never ends is worse than one that fails, so each has a limit. */
const inTime = <T>(work: Promise<T>, title: string): Promise<T> => {
  let timer: ReturnType<typeof setTimeout>
  return Promise.race([work, new Promise<never>((_, no) => { timer = setTimeout(() => no(new Error(`"${title}" did not finish within ${MOST / 1000} seconds. The practice chain is busy. Please start again.`)), MOST) })]).finally(() => clearTimeout(timer))
}

/** `next` is asked after every stage: the page can hold the run there by answering later. */
export async function runOrder(onStage: (stage: Stage) => void, next: () => Promise<unknown> = async () => {}, on?: Net, who: { choice?: Choice; facts?: Record<number, number> } = {}) {
  const net = on ?? await ownNet()
  if (net.deployment.network !== 'practice') throw new Error('This run is for a practice chain only.')
  const { s, deployment: { people } } = net
  const { ana, relayer } = people
  const shop = people.shops[linenHouse.id]
  const choice = who.choice ?? linenHouse.choices[0]

  async function stage<T>(id: StageId, work: (values: Stage['values'], more: Partial<Stage>) => Promise<T>): Promise<T> {
    onStage({ id, title: stages[id], state: 'running', ms: 0, items: [], values: {} })
    const before = new Set(feed.all().map((item) => item.id))
    const values: Stage['values'] = {}
    const more: Partial<Stage> = {}
    const started = performance.now()
    const result = await inTime(work(values, more), stages[id])
    const ms = performance.now() - started
    await caughtUp()
    onStage({ id, title: stages[id], state: 'done', ms, items: feed.all().filter((item) => !before.has(item.id)), values, ...more })
    await next()
    return result
  }

  // Without facts given: somebody this size fits, in the middle of every range on the shop's chart.
  const asks = choice.offer.asks
  const vault: Vault = {
    secret: newSecret(), facts: who.facts ?? Object.fromEntries(asks.map((q) => [q.fact, Math.floor((q.low + q.high) / 2)])),
    pages: [{ shop: shop as `0x${string}`, switches: Object.fromEntries(asks.map((q) => [q.fact, 'prove' as const])), questions: asks }],
  }
  const keep = 15
  const number = BigInt(crypto.getRandomValues(new Uint32Array(1))[0])

  const entry = await stage('seal', async (v) => {
    Object.assign(v, { factsSeal: String(factsSeal(vault)), rulesSeal: String(rulesSeal(vault)) })
    const joined = await s.join(relayer, vault)
    v.entry = String(joined.entry)
    return joined.entry
  })
  await stage('root', async (v) => {
    const place = await s.place(entry)
    Object.assign(v, { root: String(place.root), entry: String(entry), siblings: String(place.siblings.length) })
  })
  const termsId = await stage('offer', async (v) => {
    const id = await s.postTerms(shop as `0x${string}`, choice.offer)
    Object.assign(v, { termsId: String(id), price: usdc(choice.offer.price), title: choice.offer.title, pledge: choice.offer.pledge })
    return id
  })
  const answer = await stage('prove', async (v, more) => {
    more.privateInputs = { secret: vault.secret, ...Object.fromEntries(asks.map((q) => [facts[q.fact].name, facts[q.fact].show(vault.facts[q.fact])])) }
    const made = await s.answer(vault, entry, termsId, ana, keep, number)
    v.tag = String(made.tag)
    return made
  })
  await stage('cheat', async (v) => {
    v.refused = await s.refusal(ana, termsId, answer, keep, number + 1n) ?? 'not refused'
  })
  const before = await s.usdcOf(ana)
  const paid = await stage('pay', async (v) => {
    await s.approve(ana, choice.offer.price)
    const receipt = await s.payWithProof(ana, termsId, answer, keep, number)
    const id = s.paidOrder(receipt)
    Object.assign(v, { orderId: String(id), price: usdc(choice.offer.price), anaBefore: usdc(before), anaAfter: usdc(await s.usdcOf(ana)) })
    return { id, block: receipt.blockNumber }
  })
  await stage('pack', async (v) => {
    await s.deal.send(shop as `0x${string}`, 'pack', [paid.id, termsId])
    v.state = STATES[(await s.order(paid.id)).state]
  })
  // An arrival is not written on the chain. A buyer who confirmed it would pay the shop.
  await stage('arrive', async (v) => {
    const order = await s.order(paid.id)
    Object.assign(v, { state: STATES[order.state], complainBefore: new Date(Number(order.deadline) * 1000).toISOString() })
  })
  const caseId = await stage('case', async (v) => {
    const fee: bigint = await s.deal.read('caseFee')
    const statement = 'The parcel is not what the shop promised.'
    await s.deal.send(ana, 'openCase', [paid.id, statement], fee)
    const id = (await s.order(paid.id)).disputeId
    Object.assign(v, { caseId: String(id), fee: `${formatEther(fee)} ETH`, statement })
    return id
  })
  await stage('votes', async (v) => {
    await practiceStep(net, 'jurors', { caseId: String(caseId), answer: 2 })
    Object.assign(v, { answer: '2, the shop broke its promise', simulated: 'The votes and the random number. The Kleros contracts are the real ones.' })
  })
  await stage('ruling', async (v) => {
    const { period, ruling } = await s.courtCase(caseId)
    Object.assign(v, { ruling: String(ruling), period: String(period) })
  })
  await stage('refund', async (v) => {
    await s.deal.send(shop as `0x${string}`, 'acceptRuling', [paid.id])
    const end = await s.ending(paid.id, paid.block)
    Object.assign(v, { toBuyer: usdc(end!.toBuyer), toShop: usdc(end!.toShop), reason: end!.reason, anaBefore: usdc(before), anaAfter: usdc(await s.usdcOf(ana)) })
  })
}
