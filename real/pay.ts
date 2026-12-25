// The customer proves that the size fits, without showing a measurement, and pays.
//   node real/pay.ts [order number, 1 or 2] [go]
import { isAddressEqual } from 'viem'
import { privateKeyToAccount } from 'viem/accounts'
import { facts } from '../app/src/facts.ts'
import { newSecret, vaultKey, type Ask, type Vault } from '../zk/vault.ts'
import { Refused, addressOf, clock, command, orderNumber, usdc, usdcAbi } from './shared.ts'
import { USDC } from '../practice/chain.ts'

/** The questions as the contract holds them, so that the customer's rule allows exactly these. */
const unpack = (packed: bigint): Ask[] => [0n, 1n, 2n, 3n].map((i) => (packed >> (44n * i)) & ((1n << 44n) - 1n))
  .filter((q) => q).map((q) => ({ fact: Number(q & 15n), low: Number((q >> 4n) & 0xfffffn), high: Number(q >> 24n) }))
/** An invented measurement, never right on the edge of the range. */
const between = (low: number, high: number) => low + 1 + crypto.getRandomValues(new Uint32Array(1))[0] % (high - low - 1)

await command(async (net, words) => {
  const slot = orderNumber(words)
  const s = net.stillwater()
  const [customer, garment] = [addressOf('customer'), addressOf('garment')]
  const before = await net.orders()
  const mine = before[slot - 1]
  if (mine) return console.log(`Already done. Order ${slot} is paid: ${usdc(mine.order.amount)}. The contract calls it order ${mine.id}.`)
  if (before.length < slot - 1) throw new Refused(`Order ${slot} comes after order ${before.length + 1}. Pay that one first.`)

  const [count] = await s.deal.read('counts')
  const posted = await Promise.all(Array.from({ length: Number(count) }, (_, i) => s.terms(BigInt(i))))
  const termsId = posted.findLastIndex((t) => isAddressEqual(t.shop, garment)) // the garment shop's newest offer
  if (termsId < 0) throw new Refused('The garment shop has no offer yet. Run offer first.')
  const terms = posted[termsId]
  const asks = unpack(terms.asks)

  const go = await net.plan('customer', [
    `the deployer wallet adds the customer's sealed vault to the list, if it is not there yet (the customer's own wallet never touches the list)`,
    `prove that the invented customer fits ${terms.title}, without showing a number: ${asks.map((a) => facts[a.fact].name.toLowerCase()).join(', ')}`,
    `let the contract take exactly ${usdc(terms.price)}, and pay for offer ${termsId}. The contract holds the money until the order is settled`,
  ], ['approve', 'payWithProof', 'join'], { usdc: terms.price })
  if (!go) return

  // One vault per offer, made on first use. Its facts are invented, inside this offer's ranges, and
  // its only rule is this shop with exactly these questions.
  const file = net.file('vaults.json')
  const vaults = net.load<Record<string, Vault>>(file, {})
  const name = `${terms.shop}:${terms.asks}`
  if (!vaults[name]) {
    vaults[name] = {
      secret: newSecret(), facts: Object.fromEntries(asks.map((a) => [a.fact, between(a.low, a.high)])),
      pages: [{ shop: terms.shop, switches: Object.fromEntries(asks.map((a) => [a.fact, 'prove'])), questions: asks }],
    }
    net.save(file, vaults)
  }
  const vault = vaults[name]

  const key = privateKeyToAccount(vaultKey(vault)).address
  const size = Number(await s.list.read('size'))
  const keys = await Promise.all(Array.from({ length: size }, (_, i) => s.list.read('keyOf', [BigInt(i)])))
  const at = keys.indexOf(key)
  const entry = at >= 0 ? at : (await s.join(addressOf('deployer'), vault)).entry

  const started = Date.now()
  const answer = await s.answer(vault, entry, BigInt(termsId), customer, 15, BigInt(slot))
  console.log(`The proof is ready after ${((Date.now() - started) / 1000).toFixed(1)} seconds.`)
  const allowed = await net.read(USDC, usdcAbi, 'allowance', [customer, s.deal.address])
  if (allowed !== terms.price) await s.approve(customer, terms.price) // this price and nothing more
  const id = s.paidOrder(await s.payWithProof(customer, BigInt(termsId), answer, 15, BigInt(slot)))
  console.log(`\nOrder ${slot} is paid. The contract calls it order ${id}. The shop has until ${clock(Number((await s.order(id)).deadline))} to pack it.`)
})
