// One command: Ana's vault proves that a whole shirt fits, the contract checks it, and every way
// around her rules is tried and refused. Run it with: npm run proof
import { writeFileSync } from 'node:fs'
import { giveUsdc, people, startPracticeChain } from './chain.ts'
import { madeUpVault, stillwater } from './stillwater.ts'
import { NoProof, type Answer } from '../zk/prove.ts'
import { atMost, newSecret, type Ask, type Vault } from '../zk/vault.ts'

console.error = () => {} // the prover names the failing line; the vault itself never passes that on
const chain = await startPracticeChain(8601)
const { deployer, ana, shop, stranger: otherShop } = people
const s = await stillwater(chain, deployer)
const PRICE = 12_500_000n
await Promise.all([ana, otherShop].map((p) => giveUsdc(chain, p.address, PRICE * 20n)))
await s.approve(ana, PRICE * 20n)
await s.approve(otherShop, PRICE * 20n)

// Body measurements in millimetres. Fact 1 chest, 2 waist, 3 shoulders, 4 sleeve, 8 birthday (days since 1900).
const day = (iso: string) => Math.round((Date.parse(iso) - Date.parse('1900-01-01')) / 86_400_000)
const sizeM: Ask[] = [
  { fact: 1, low: 940, high: 1020 }, { fact: 2, low: 780, high: 860 },
  { fact: 3, low: 430, high: 470 }, { fact: 4, low: 590, high: 640 },
]
const vault: Vault = {
  secret: newSecret(),
  facts: { 1: 983, 2: 812, 3: 451, 4: 612, 8: day('1998-03-14') }, // an invented person
  pages: [{ shop: shop.address, switches: { 1: 'prove', 2: 'prove', 3: 'prove', 4: 'prove' }, narrowest: { 1: 40, 2: 40, 3: 20, 4: 20 } }],
}
for (let i = 0; i < 3; i++) await s.join(deployer, madeUpVault())
const { entry, gas: joinGas } = await s.join(deployer, vault)
for (let i = 0; i < 3; i++) await s.join(deployer, madeUpVault())

const shirt = (asks: Ask[], title = 'Linen shirt, size M') => ({
  price: PRICE, title, asks, pledge: 'The shirt matches our size M: chest 106 to 110 cm.', jurorQuestion: 'Does the shirt match the chart for size M?',
})
const M = await s.postTerms(shop, shirt(sizeM))
const pay = (who: typeof ana, terms: bigint, answer: Answer, keep = 15, number = 0n) =>
  s.deal.send(who, 'payWithProof', [terms, keep, number, answer.tag, answer.proof])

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

const sameElsewhere = await s.postTerms(otherShop, shirt(sizeM))
await expect('another shop asking the same thing', () => s.answer(vault, entry, sameElsewhere, ana.address), 'no proof')
await expect('the first shop\'s answer handed to another shop', () => pay(ana, sameElsewhere, spare, 15, 1n), 'ProofRefused')

const S = await s.postTerms(shop, shirt([{ fact: 1, low: 860, high: 940 }], 'Linen shirt, size S'))
await expect('a size that does not fit', () => s.answer(vault, entry, S, ana.address), 'no proof')
const zoom = await s.postTerms(shop, shirt([{ fact: 1, low: 980, high: 990 }], 'Zoom in'))
await expect('a question narrower than Ana allows', () => s.answer(vault, entry, zoom, ana.address), 'no proof')
const overlap = await s.postTerms(shop, shirt([{ fact: 1, low: 940, high: 985 }, { fact: 1, low: 980, high: 1020 }], 'Overlap'))
await expect('two wide questions that overlap in a sliver', () => s.answer(vault, entry, overlap, ana.address), 'no proof')
const birthday = await s.postTerms(shop, shirt([atMost(8, day('2006-12-25'))], '20 or over'))
await expect('a fact with no rule for this shop', () => s.answer(vault, entry, birthday, ana.address), 'no proof')
const height = await s.postTerms(shop, shirt([{ fact: 6, low: 1, high: 2500 }], 'Height'))
const allowsEmpty = { ...vault, pages: [{ ...vault.pages[0], switches: { ...vault.pages[0].switches, 6: 'prove' as const } }] }
await expect('switches changed on her device but not sealed', () => s.answer(allowsEmpty, entry, birthday, ana.address), 'no proof')

console.log('Ana changes her mind')
const before = await s.answer(vault, entry, M, ana.address, 15, 3n)
const never: Vault = { ...vault, pages: [{ ...vault.pages[0], switches: { ...vault.pages[0].switches, 1: 'never' } }] }
const resealGas = (await s.reseal(deployer, entry, never)).gasUsed
await expect('the answer made before she switched chest to Never', () => pay(ana, M, before, 15, 3n), 'ProofRefused')
await expect('a new answer after the switch', () => s.answer(never, entry, M, ana.address, 15, 3n), 'no proof')
await s.reseal(deployer, entry, allowsEmpty)
await expect('a fact she never filled in', () => s.answer(allowsEmpty, entry, height, ana.address), 'no proof')
await expect('somebody else changing her entry', async () => {
  const leaf = 5n
  const signature = await otherShop.signMessage({ message: { raw: await s.list.read('changeMessage', [BigInt(entry), leaf]) } })
  return s.list.send(otherShop, 'change', [BigInt(entry), leaf, signature])
}, 'WrongKey')

console.log('Same circuit, other settings')
const club: Vault = { ...vault, pages: [{ shop: otherShop.address, switches: { 8: 'prove' } }] }
await s.reseal(deployer, entry, club)
const door = await s.postTerms(otherShop, shirt([atMost(8, day('2006-12-25'))], 'Club night, 20 or over'))
await expect('a club asks "20 or over?"', async () => pay(ana, door, await s.answer(club, entry, door, ana.address)), 'accepted')
await expect('the shirt shop, whose page is gone', () => s.answer(club, entry, M, ana.address, 15, 4n), 'no proof')

console.log('A share answer opens the exact value, for the shop\'s eyes only')
const sharing: Vault = { ...vault, pages: [{ ...vault.pages[0], switches: { 1: 'share' } }] }
await s.reseal(deployer, entry, sharing)
const exact = await s.postTerms(shop, shirt([{ fact: 1, low: 983, high: 983 }], 'Exact'))
await expect('chest is exactly 98.3 cm, with the switch on Share', () => s.answer(sharing, entry, exact, ana.address), 'accepted')

const numbers = {
  circuit: { constraints: 5670, publicNumbers: 5, privateNumbers: 21, facts: 12, questionsPerProof: 4, curve: 'BLS12-381', system: 'Groth16' },
  proofOnThisMacInNodeMs: proveMs,
  gas: { payWithProof: Number(payGas), joinList: Number(joinGas), changeASwitch: Number(resealGas) },
}
writeFileSync(new URL('../zk/numbers.json', import.meta.url), JSON.stringify(numbers, null, 2) + '\n')
console.log('\nMeasured:', JSON.stringify(numbers))
await chain.stop()
process.exit(0)
