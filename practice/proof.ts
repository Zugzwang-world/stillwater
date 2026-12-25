// One command: Ana's vault proves that a whole shirt fits, the contract checks it, and every way
// around her rules is tried and refused. Run it with: npm run proof
import { writeFileSync } from 'node:fs'
import { giveUsdc, people, startPracticeChain } from './chain.ts'
import { anasFacts, madeUpVault, shirtOffer, stillwater } from './stillwater.ts'
import { NoProof, type Answer } from '../zk/prove.ts'
import { readFileSync } from 'node:fs'
import * as snarkjs from 'snarkjs'
import { atMost, factsSeal, newSecret, packQuestion, proverInput, type Ask, type Vault } from '../zk/vault.ts'
import { prove } from '../zk/prove.ts'
import { proverFiles } from './stillwater.ts'

console.error = () => {} // the prover names the failing line; the vault itself never passes that on
const chain = await startPracticeChain(8601)
const { deployer, ana, shop, stranger: otherShop, issuer } = people
const s = await stillwater(chain, deployer, issuer.address)
const PRICE = 12_500_000n
await Promise.all([ana, otherShop].map((p) => giveUsdc(chain, p.address, PRICE * 20n)))
await s.approve(ana, PRICE * 20n)
await s.approve(otherShop, PRICE * 20n)

const day = (iso: string) => Math.round((Date.parse(iso) - Date.parse('1900-01-01')) / 86_400_000)
const shirtM = shirtOffer('M')
const vault: Vault = {
  secret: newSecret(),
  facts: anasFacts,
  pages: [{ shop: shop.address, switches: { 1: 'prove', 2: 'prove', 3: 'prove', 4: 'prove' }, questions: shirtM.asks }],
}
for (let i = 0; i < 3; i++) await s.join(deployer, madeUpVault())
const { entry, gas: joinGas } = await s.join(deployer, vault)
for (let i = 0; i < 3; i++) await s.join(deployer, madeUpVault())
const M = await s.postTerms(shop, shirtM)
const offer = (title: string, asks: Ask[]) => ({ ...shirtM, title, asks })
const pay = s.payWithProof

const expect = async (what: string, attempt: () => Promise<unknown>, by: string) => {
  const error = await attempt().then(() => null, (e) => e)
  const got = error === null ? 'accepted' : error instanceof NoProof ? 'no proof' : String(error).match(/Error: (\w+)\(\)/)?.[1] ?? String(error)
  if (got !== by) throw new Error(`${what}: expected ${by}, got ${got}`)
  console.log(`  ${what}: ${got === 'accepted' ? 'accepted' : got === 'no proof' ? 'the vault can make no proof' : `the contract refuses (${got})`}`)
}

console.log('The honest answer')
const t0 = performance.now()
const good = await s.answer(vault, entry, M, ana.address)
const proveMs = Math.round(performance.now() - t0)
let payGas = 0n
await expect('size M fits: chest, waist, shoulders and sleeve in one proof', async () => { payGas = (await pay(ana, M, good)).gasUsed }, 'accepted')
await expect('only the two measurements that count for Ana', async () => pay(ana, M, await s.answer(vault, entry, M, ana.address, 0b0101), 0b0101), 'accepted')

console.log('Ways around it')
await expect('the same answer a second time', () => pay(ana, M, good), 'AnswerAlreadyUsed')
const spare = await s.answer(vault, entry, M, ana.address, 15, 1n)
await expect('somebody else copying Ana\'s answer', () => pay(otherShop, M, spare, 15, 1n), 'ProofRefused')
await expect('Ana\'s answer moved to another order', () => pay(ana, M, spare, 15, 2n), 'ProofRefused')

await expect('a stranger joining the list between her proof and her payment', async () => {
  await s.join(deployer, madeUpVault())
  await pay(ana, M, spare, 15, 1n)
}, 'accepted')

const spare2 = await s.answer(vault, entry, M, ana.address, 15, 2n)
const sameElsewhere = await s.postTerms(otherShop, shirtM)
await expect('another shop asking the same thing', () => s.answer(vault, entry, sameElsewhere, ana.address), 'no proof')
await expect('the first shop\'s answer handed to another shop', () => pay(ana, sameElsewhere, spare2, 15, 2n), 'ProofRefused')

const S = await s.postTerms(shop, shirtOffer('S'))
const allowsS: Vault = { ...vault, pages: [{ ...vault.pages[0], questions: shirtOffer('S').asks }] }
await expect('a size she has no rule for', () => s.answer(vault, entry, S, ana.address), 'no proof')

let narrowed = 0
for (let high = 1000; high > 975; high -= 5) {
  const terms = await s.postTerms(shop, offer('Closing in', [{ fact: 1, low: 940, high }]))
  await s.answer(vault, entry, terms, ana.address).then(() => narrowed++, (e) => { if (!(e instanceof NoProof)) throw e })
}
if (narrowed) throw new Error('The shop could close in on the number')
console.log('  a shop closing in with five slightly different questions: the vault can make no proof for any of them')

const height = await s.postTerms(shop, offer('Height', [{ fact: 6, low: 1, high: 2500 }]))
await expect('a fact with no rule for this shop', () => s.answer(vault, entry, height, ana.address), 'no proof')
const allowsHeight: Vault = { ...vault, pages: [{ ...vault.pages[0], switches: { ...vault.pages[0].switches, 6: 'prove' }, questions: [...shirtM.asks, { fact: 6, low: 1, high: 2500 }] }] }
await expect('a switch changed on her device but not sealed', () => s.answer(allowsHeight, entry, height, ana.address), 'no proof')
await expect('a fact changed on her device but not sealed', () => s.answer({ ...vault, facts: { ...vault.facts, 1: 1000 } }, entry, M, ana.address, 15, 9n), 'no proof')
await expect('a question for one exact value, which would put it on chain', () => s.postTerms(shop, offer('Exact', [{ fact: 1, low: 983, high: 983 }])), 'BadAsk')

console.log('Ana changes her mind')
const before = await s.answer(vault, entry, M, ana.address, 15, 3n)
const never: Vault = { ...vault, pages: [{ ...vault.pages[0], switches: { ...vault.pages[0].switches, 1: 'never' } }] }
const resealGas = (await s.reseal(deployer, entry, never)).gasUsed
await expect('the answer made before she switched chest to Never', () => pay(ana, M, before, 15, 3n), 'OldProof')
await expect('a new answer after the switch', () => s.answer(never, entry, M, ana.address, 15, 3n), 'no proof')
await s.reseal(deployer, entry, allowsHeight)
await expect('a fact she never filled in', () => s.answer(allowsHeight, entry, height, ana.address), 'no proof')
await s.reseal(deployer, entry, allowsS)
await expect('a size that does not fit, with a rule for it', () => s.answer(allowsS, entry, S, ana.address), 'no proof')
await expect('somebody else changing her entry', async () => {
  const seals = [BigInt(entry), 5n, 6n]
  const signature = await otherShop.signMessage({ message: { raw: await s.list.read('changeMessage', seals) } })
  return s.list.send(otherShop, 'change', [...seals, signature])
}, 'WrongKey')

console.log('Same circuit, other settings: a club asks "20 or over?" and takes only a checked birthday')
const adult = atMost(8, day('2006-12-25'))
const card: Vault = { secret: newSecret(), facts: { 8: day('1998-03-14') }, pages: [{ shop: otherShop.address, switches: { 8: 'prove' }, questions: [adult] }] }
await expect('an ID card nobody checked', () => s.join(deployer, card, s.checkedList), 'NotVouched')
await s.checkedList.send(issuer, 'vouch', [factsSeal(card)])
const { entry: cardEntry } = await s.join(deployer, card, s.checkedList)
const door = await s.postTerms(otherShop, { ...offer('Club night, 20 or over', [adult]), list: s.checkedList.address })
await expect('20 or over, birthday not shown', async () => pay(ana, door, await s.answer(card, cardEntry, door, ana.address, 15, 0n, s.checkedList)), 'accepted')
const older: Vault = { ...card, facts: { 8: day('1980-01-01') } }
await expect('swapping the checked birthday for another', () => s.reseal(deployer, cardEntry, older, s.checkedList), 'NotVouched')
const selfMade: Vault = { ...card, secret: newSecret() }
const { entry: selfEntry } = await s.join(deployer, selfMade)
await expect('a birthday vouched for only by herself', async () => pay(ana, door, await s.answer(selfMade, selfEntry, door, ana.address, 15, 1n), 15, 1n), 'OldProof')

console.log('Share: the exact value, for one shop, and never on chain')
const sharing: Vault = { ...vault, pages: [{ shop: shop.address, switches: { 1: 'share' } }] }
await s.reseal(deployer, entry, sharing)
const exact = packQuestion([{ fact: 1, low: 983, high: 983 }])
await expect('chest is exactly 98.3 cm, checked by the shop on its own computer', async () => {
  const answer = await prove(proverInput(sharing, { shop: shop.address, question: exact, order: 77n }, await s.place(entry)), proverFiles)
  const key = JSON.parse(readFileSync(new URL('../app/public/zk/answer.vk.json', import.meta.url), 'utf8'))
  if (answer.shown[3] !== exact || !(await snarkjs.groth16.verify(key, answer.shown.map(String), answer.raw))) throw new Error('not valid')
}, 'accepted')

const numbers = {
  circuit: { constraints: 6387, publicNumbers: 5, privateNumbers: 22, facts: 12, questionsPerProof: 4, curve: 'BLS12-381', system: 'Groth16' },
  proofOnThisMacInNodeMs: proveMs,
  gas: { payWithProof: Number(payGas), joinList: Number(joinGas), changeASwitch: Number(resealGas) },
}
const file = new URL('../zk/numbers.json', import.meta.url) // tools/ adds the browser's time and the cost to it, and they stay
writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file, 'utf8')), ...numbers }, null, 2) + '\n')
console.log('\nMeasured:', JSON.stringify(numbers))
await chain.stop()
process.exit(0)
