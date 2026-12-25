// Sends everything that is left to the main wallet: first the USDC, then the ETH.
//   node real/home.ts <main address> [go]
import { encodeFunctionData, isAddress, isAddressEqual, type Address } from 'viem'
import { USDC } from '../practice/chain.ts'
import { Refused, addressOf, command, eth, hasKey, roles, usdc, usdcAbi } from './shared.ts'

await command(async (net, [given]) => {
  // Only the address that belongs to the MAIN key counts. Look-alikes turn up in transaction lists.
  const main = addressOf('main')
  if (!given || !isAddress(given) || !isAddressEqual(given, main)) throw new Refused(`${given ?? 'No address'} is not the main wallet. The address that belongs to the MAIN key is ${main}. Nothing was sent.`)
  const deals = await net.deals()
  if (deals.some((d) => d.orders.some((o) => o.state > 0 && o.state < 4))) throw new Refused('An order is still open, and the contract holds its money. Finish it first (watch shows where it stands). Nothing was sent.')

  const others = roles.filter((r) => r !== 'main' && hasKey(r))
  const price = (await net.pub.getBlock()).baseFeePerGas!
  const worth = price * 21_000n * 4n // less than this costs about as much to send as it is
  const holdings = await Promise.all(others.map(async (role) => ({ role, eth: await net.pub.getBalance({ address: addressOf(role) }), usdc: await net.read(USDC, usdcAbi, 'balanceOf', [addressOf(role)]) as bigint })))
  const full = holdings.filter((h) => h.usdc > 0n || h.eth > worth)
  if (!full.length) return console.log('Already done. Nothing worth sending is left in the other wallets.')

  const go = process.argv.includes('go')
  console.log(`${go ? 'Doing this now' : 'This will'}: send everything to the main wallet ${main}`)
  for (const h of full) console.log(`  - from the ${h.role} wallet ${addressOf(h.role)}: ${usdc(h.usdc)} and about ${eth(h.eth)}`)
  console.log(`Cost: about ${eth(price * 25_000n)} for each ETH transfer and ${eth(price * 60_000n)} for each USDC transfer, taken from the wallet it leaves.`)
  if (!go) return console.log('\nNothing has been sent. To do it, run the same line again with the word go at the end.')
  console.log()
  for (const h of full) {
    if (h.usdc) await net.send(h.role, { to: USDC, data: encodeFunctionData({ abi: usdcAbi, functionName: 'transfer', args: [main, h.usdc] }) })
    if ((await net.pub.getBalance({ address: addressOf(h.role) })) > worth) await net.send(h.role, { to: main, everything: true })
  }
  const total = async (address: Address) => `${eth(await net.pub.getBalance({ address }))} and ${usdc(await net.read(USDC, usdcAbi, 'balanceOf', [address]))}`
  console.log(`\nThe main wallet now holds ${await total(main)}.`)
})
