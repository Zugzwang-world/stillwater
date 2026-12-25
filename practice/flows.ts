// Everything a visitor can do on the chain inside the page, played from Node. The recorder plays it
// to learn what has to be in the recording, and the check plays it to prove that nothing is missing.
import { custom, keccak256, toHex, type Address, type EIP1193RequestFn } from 'viem'
import { toAccount } from 'viem/accounts'
import { people as wallets } from './chain.ts'
import { clients, type Chain } from './clients.ts'
import { playEndings } from './endings.ts'
import { court } from './jurors.ts'
import type { People } from './seed.ts'
import { practiceSteps } from './steps.ts'
import { anasFacts, shirtOffer } from './stillwater.ts'
import { errorName } from '../app/src/net.ts'
import { linenHouse, riverClub, type Shop } from '../app/src/shops.ts'
import type { Stillwater } from '../app/src/stillwater.ts'
import { NoProof } from '../zk/prove.ts'
import { factsSeal, newSecret, type Ask, type Switch, type Vault } from '../zk/vault.ts'

/** The same people as on the Mac, but nobody signs: the chain inside the page takes any sender. */
export const people = Object.fromEntries(Object.entries(wallets).map(([who, { address }]) => [who, toAccount(address)])) as unknown as People
export const lineTo = (engine: { request(call: any): Promise<any> }): Chain => clients(custom({ request: engine.request as EIP1193RequestFn }, { retryCount: 0 }))

const check = (fine: unknown, problem: string) => { if (!fine) throw new Error(problem) }
const DAY = 86_400
export type Offers = Record<string, Record<string, number>>

/** One visitor: rules, a changed switch, an old answer, tampering, a second order, the club, cases. */
export async function visit(chain: Chain, s: Stillwater, offers: Offers) {
  const { deployer, ana, shop, stranger, issuer } = people
  const steps = practiceSteps(chain, s, issuer)
  const page = (place: Shop, to: Switch, questions: Ask[]) => ({ shop: (place === linenHouse ? shop : stranger).address, switches: Object.fromEntries((place === linenHouse ? facts : place.asks).map((n) => [n, to])), questions })
  // The test's own shirt, so that this plays the same whichever vendor the site shows.
  const [M, L] = [await s.postTerms(shop, shirtOffer('M')), await s.postTerms(shop, shirtOffer('L'))]
  const facts = shirtOffer('M').asks.map((q) => q.fact)
  const refused = async (by: string, attempt: Promise<unknown>) => {
    const error = await attempt.then(() => null, (e) => e)
    check(errorName(error) === by, `Expected ${by}, got ${errorName(error) ?? error ?? 'accepted'}`)
  }
  const last = async () => (await s.deal.read('counts'))[1] - 1n

  // Save the vault, then the rules, then take a switch back and allow it again.
  const secret = newSecret()
  let own: Vault = { secret, facts: anasFacts, pages: [] }
  const { entry } = await s.join(deployer, own)
  own = { ...own, pages: [page(linenHouse, 'prove', shirtOffer('M').asks)] }
  await s.reseal(deployer, entry, own)
  await s.approve(ana, 12_500_000n * 12n)
  const old = await s.answer(own, entry, M, ana.address, 15, 1n)
  check(await s.refusal(ana.address, M, old, 15, 1n) === null, 'A good answer was refused')
  check(await s.refusal(ana.address, M, old, 15, 2n) === 'ProofRefused', 'An answer for another order was accepted')
  const never = { ...own, pages: [page(linenHouse, 'never', [])] }
  await s.reseal(deployer, entry, never)
  check(await s.refusal(ana.address, M, old, 15, 1n) === 'OldProof', 'An old answer was accepted')
  await refused('OldProof', s.payWithProof(ana, M, old, 15, 1n))
  check(await s.answer(never, entry, M, ana.address, 15, 3n).then(() => false, (e) => e instanceof NoProof), 'A vault on Never gave a proof')
  await s.reseal(deployer, entry, own)

  // The first order is paid, packed and taken to Kleros, and all three rulings follow one another.
  const buy = async (keep = 15, number = 0n) => s.paidOrder(await s.payWithProof(ana, M, await s.answer(own, entry, M, ana.address, keep, number), keep, number))
  const again = await s.answer(own, entry, M, ana.address, 15, 100n)
  await s.payWithProof(ana, M, again, 15, 100n)
  await refused('AnswerAlreadyUsed', s.payWithProof(ana, M, again, 15, 100n))
  const waiting = await last() // paid, and left alone until the end
  const ids = [await buy(15, 101n), await buy(7, 102n), await buy(15, 103n), await buy(15, 104n)]
  const fee = await s.deal.read('caseFee')
  const cases: { id: bigint; caseId: bigint }[] = []
  for (const id of ids) {
    await s.deal.send(shop, 'pack', [id, M])
    await s.deal.send(id % 2n ? ana : shop, 'openCase', [id, 'The shirt measures 99 cm around the chest'], fee)
    cases.push({ id, caseId: (await s.order(id)).disputeId })
    check((await s.courtCase(cases.at(-1)!.caseId)).period === 0, 'A new case is not open')
  }
  // The jurors are not asked in the order the cases came in.
  const [a, b, c, d] = cases
  for (const [{ caseId }, answer] of [[c, 2], [a, 1], [b, 0], [d, 2]] as const) {
    await steps.jurors({ caseId: String(caseId), answer })
    const seen = await s.courtCase(caseId)
    check(seen.period === 3 && seen.ruling === BigInt(answer), 'The ruling is not what the jurors said')
  }
  await s.deal.send(shop, 'acceptRuling', [c.id])
  await s.deal.send(ana, 'acceptRuling', [a.id])
  await s.deal.send(ana, 'acceptRuling', [b.id]); await s.deal.send(shop, 'acceptRuling', [b.id])
  await steps.wait({ seconds: 37 * 3600 })
  await s.deal.send(ana, 'settleByRuling', [d.id])

  // The club: an ID office vouches, the club learns "20 or over", and the ticket is used or not.
  const entryOffer = BigInt(offers[riverClub.id].entry)
  const card: Vault = { secret: newSecret(), facts: { 8: 35_000 }, pages: [page(riverClub, 'prove', riverClub.choices[0].offer.asks)] }
  await refused('NotVouched', s.join(deployer, card, s.checkedList))
  await steps.vouch({ seal: String(factsSeal(card)) })
  const { entry: line } = await s.join(deployer, card, s.checkedList)
  await s.approve(ana, 5_000_000n * 4n)
  const ticket = async (number: bigint) => s.paidOrder(await s.payWithProof(ana, entryOffer, await s.answer(card, line, entryOffer, ana.address, 1, number, s.checkedList), 1, number))
  const [t1, t2, t3] = [await ticket(1n), await ticket(2n), await ticket(3n)]
  for (const t of [t1, t2, t3]) await s.deal.send(stranger, 'pack', [t, entryOffer])
  await s.deal.send(ana, 'confirmArrival', [t1])
  await s.deal.send(ana, 'openCase', [t3, 'I was not let in as promised.'], fee)
  await steps.jurors({ caseId: String((await s.order(t3)).disputeId), answer: 2 })
  await s.deal.send(stranger, 'acceptRuling', [t3])
  await steps.wait({ seconds: 3 * DAY + 60 })
  await s.deal.send(stranger, 'settleByTime', [t2])
  await s.deal.send(shop, 'settleByTime', [waiting])

  // Another size and the wrong size.
  await s.approve(ana, 12_500_000n * 2n)
  const wrong = await buy(15, 200n)
  await s.deal.send(shop, 'pack', [wrong, L])
  const back = await buy(15, 201n)
  await s.deal.send(shop, 'refund', [back])
  const block = await chain.pub.getBlockNumber()
  for (let id = 1n; id <= await last(); id++) {
    check((await s.order(id)).state === 4, `Order ${id} is not settled`)
    check(await s.ending(id, 0n), `Order ${id} has no ending`)
    if ((await s.order(id)).disputeId) JSON.parse(await s.deal.read('caseText', [id]))
  }
  check(await s.usdcOf(s.deal.address) === 0n, 'Money was left in the contract')
  return { orders: Number(await last()), block }
}

export const tenEndings = async (chain: Chain, s: Stillwater) =>
  playEndings(chain, people, s, await s.postTerms(people.shop, shirtOffer('M')), await s.postTerms(people.shop, shirtOffer('L')), () => {})

/** Many cases, without proofs, to meet every juror who can be drawn. `random` picks who. */
export async function manyCases(chain: Chain, s: Stillwater, howMany: number, random?: (caseId: bigint) => bigint, finish = true, offer = shirtOffer('M')) {
  const { ana, shop } = people
  const plain = await s.postTerms(shop, { ...offer, asks: [] })
  await s.approve(ana, offer.price * BigInt(howMany))
  const judges = await court(chain, (await s.deal.read('core')) as Address, random)
  const fee = await s.deal.read('caseFee')
  const jurors: Address[] = []
  for (let i = 0; i < howMany; i++) {
    const id = s.paidOrder(await s.deal.send(ana, 'pay', [plain]))
    await s.deal.send(shop, 'pack', [id, plain])
    await s.deal.send(ana, 'openCase', [id, 'A trial run'], fee)
    const answer = i % 3
    const { jurors: drawn, appealSeconds } = await judges.vote((await s.order(id)).disputeId, BigInt(answer), 'Simulated vote on a practice chain')
    jurors.push(...drawn)
    if (!finish) continue
    if (i % 2) { await chain.test.increaseTime({ seconds: appealSeconds / 2 + 1 }); await s.deal.send(ana, 'settleByRuling', [id]); continue }
    if (answer !== 2) await s.deal.send(ana, 'acceptRuling', [id])
    if (answer !== 1) await s.deal.send(shop, 'acceptRuling', [id])
  }
  return jurors
}
/** Another draw for every case, but the same one each time it is asked. */
export const draw = (seed: string) => (caseId: bigint) => BigInt(keccak256(toHex(`${seed}/${caseId}`)))
