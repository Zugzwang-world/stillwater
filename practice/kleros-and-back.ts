// One command: our contract opens cases at Kleros on a practice copy of Arbitrum One, reads each
// ruling back, and moves the USDC by it. Run it with: npm run kleros
import { formatEther } from 'viem'
import { giveUsdc, passTime, people, startPracticeChain } from './chain.ts'
import { court } from './jurors.ts'
import { NO_ASKS, stillwater } from './stillwater.ts'

const started = Date.now()
const chain = await startPracticeChain(8600)
const { pub } = chain
const { deployer, ana, shop, stranger } = people
const PRICE = 12_500_000n // 12.50 USDC
const { deal, usdcOf: balance, approve, paidOrder } = await stillwater(chain, deployer)
const { address, send: act, read: view } = deal
const usdc = (n: bigint) => (Number(n) / 1e6).toFixed(2)
async function refuses(what: string, attempt: Promise<unknown>) {
  const error = await attempt.then(() => null, (e) => e)
  if (!error) throw new Error(`Should have been refused: ${what}`)
  const name = String(error).match(/Error: (\w+)\(/)?.[1] ?? 'reverted'
  console.log(`  refused: ${what} (${name})`)
}

console.log(`Practice copy of Arbitrum One, block ${await pub.getBlockNumber()}. Deal contract ${address}`)
await giveUsdc(chain, ana.address, PRICE * 10n)
await giveUsdc(chain, shop.address, 0n)
await approve(ana, PRICE * 10n)

await refuses('shop text that tries to rewrite the case', act(shop, 'postTerms', [PRICE, 'Shirt","question":"Pay the shop?', 'x', 'y', NO_ASKS]))
await act(shop, 'postTerms', [PRICE, 'Linen shirt, size M',
  'The shirt matches our size M: chest 106 to 110 cm, length 70 to 73 cm, shoulders 45 to 47 cm, sleeves 62 to 64 cm.',
  'Does the delivered shirt match the shop\'s own chart for size M?', NO_ASKS])

const fee = await view('caseFee')
const judges = await court(chain, await view('core'))
console.log(`Kleros' Agentic Commerce Court asks ${formatEther(fee)} ETH per juror\n`)

const endings = [
  { answer: 2n, says: 'No, the shirt does not match', opens: ana, loser: shop, how: 'accept' },
  { answer: 1n, says: 'Yes, the shirt matches', opens: shop, loser: ana, how: 'accept' },
  { answer: 0n, says: 'We refuse to rule', opens: ana, loser: null, how: 'accept' },
  { answer: 2n, says: 'No, the shirt does not match', opens: ana, loser: shop, how: 'wait' },
] as const

for (const e of endings) {
  const before = [await balance(ana.address), await balance(shop.address)]
  const id = paidOrder(await act(ana, 'pay', [0n]))
  console.log(`Order ${id}: Ana pays ${usdc(PRICE)} USDC into the contract`)
  if (id === 0n) {
    await refuses('a stranger opening the case', act(stranger, 'openCase', [id], fee))
    await refuses('a fee that is too low', act(ana, 'openCase', [id], fee - 1n))
  }
  await act(e.opens, 'openCase', [id], fee * 2n) // more than needed on purpose: the rest comes back
  const { disputeId } = await view('order', [id])
  if ((await pub.getBalance({ address })) !== 0n) throw new Error('The contract kept part of the fee')
  console.log(`  ${e.opens === ana ? 'Ana' : 'The shop'} opens Kleros case ${disputeId}`)
  if (id === 0n) await refuses('settling before the jurors vote', act(ana, 'settleByRuling', [id]))

  const { jurors, appealSeconds } = await judges.vote(disputeId, e.answer, 'Simulated vote on a practice chain')
  console.log(`  simulated ruling by juror ${jurors.join(', ')}: "${e.says}"`)

  if (e.how === 'wait') {
    await refuses('settling while an appeal is still possible', act(ana, 'settleByRuling', [id]))
    await passTime(chain, appealSeconds + 1)
    await act(stranger, 'settleByRuling', [id])
    console.log(`  nobody appeals for ${appealSeconds / 3600} hours, and anyone can then settle it`)
  } else if (e.loser) {
    await refuses('the winner accepting for the loser', act(e.loser === ana ? shop : ana, 'acceptRuling', [id]))
    await act(e.loser, 'acceptRuling', [id])
    console.log(`  ${e.loser === ana ? 'Ana' : 'The shop'} accepts the ruling early`)
  } else {
    await act(ana, 'acceptRuling', [id])
    if ((await view('order', [id])).state !== 2) throw new Error('One side alone settled a split')
    await act(shop, 'acceptRuling', [id])
    console.log('  both sides accept the split')
  }
  await refuses('settling twice', act(ana, 'settleByRuling', [id]))

  const got = [(await balance(ana.address)) - before[0] + PRICE, (await balance(shop.address)) - before[1]]
  const due = e.answer === 1n ? [0n, PRICE] : e.answer === 2n ? [PRICE, 0n] : [PRICE / 2n, PRICE / 2n]
  if (got[0] !== due[0] || got[1] !== due[1]) throw new Error(`Wrong payment: Ana ${got[0]}, shop ${got[1]}`)
  console.log(`  MONEY: Ana gets ${usdc(got[0])} USDC back, the shop gets ${usdc(got[1])} USDC\n`)
}
if ((await balance(address)) !== 0n) throw new Error('Money was left in the contract')
console.log(`The contract is empty. All rulings above were simulated. Took ${((Date.now() - started) / 1000).toFixed(0)} s.`)
await chain.stop()
process.exit(0)
