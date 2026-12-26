// The whole real run on a copy of Gnosis, through the same steps a person clicks: three orders with a case
// and each of the three endings, and one that only shows the payment while another order waits for its case. It also tries what must not work.
//   node gnosis/rehearse.ts
import { formatEther, parseEther } from 'viem'
import { jurors, startCopy } from './copy.ts'
import { history } from './history.ts'
import { COURT, addressOf, xdai } from './net.ts'
import { PAID, SETTLED, ordersOf, plansFor, push } from './steps.ts'
import { rmSync } from 'node:fs'

const started = Date.now()
const check = (fine: unknown, problem: string) => { if (!fine) throw new Error(problem) }
const say = (words: string) => console.log(`\n${words}  [${((Date.now() - started) / 1000).toFixed(0)} s]`)
rmSync(new URL('.state/31337/', import.meta.url), { recursive: true, force: true })
const net = await startCopy(8630)
/** Order 3 is paid while order 2 waits for its case, as on the stage. It must not touch the court fee of order 2. */
async function onlyPay(run: number) {
  const did: string[] = []
  for (let n = 0; n < 6; n++) {
    const next = (await plansFor(net, run)).find((p) => p.ready && !p.done)
    if (!next || next.key === 'back') break
    const at = Date.now(); await next.act(); did.push(`${next.key} ${((Date.now() - at) / 1000).toFixed(1)} s`)
  }
  check((await ordersOf(net))[run - 1]?.order.state === PAID, `Order ${run} is not paid. Done: ${did.join(', ')}`)
  const fee: bigint = await net.deal('caseFee')
  check(await net.pub.getBalance({ address: addressOf('customer') }) > fee, 'The customer cannot pay the court any more')
  console.log(`    Order ${run} only shows the payment: ${did.join(', ')}. The main wallet still holds ${xdai(await net.pub.getBalance({ address: addressOf('main') }))}.`)
}
async function giveBack(run: number) {
  const before = await net.pub.getBalance({ address: addressOf('customer') })
  await (await plansFor(net, run)).find((p) => p.key === 'back')!.act()
  check((await ordersOf(net))[run - 1].order.state === SETTLED && await net.pub.getBalance({ address: addressOf('customer') }) - before === parseEther('0.5'), 'The money did not come back')
  console.log(`    Order ${run}: the shop gave the 0.50 back.`)
}
try {
  const endings = [
    { votes: [2, 2, 1], buyer: '2.75', shop: '0.00', name: 'the shirt does not match, and the buyer gets her money and the court fee back' },
    { votes: [1, 1, 1], buyer: '0.00', shop: '2.75', name: 'the shirt matches, and the shop is paid' },
    { votes: [0, 1, 2], buyer: '1.375', shop: '1.375', name: 'a tie, and the money is split' },
  ]
  for (const [i, ending] of endings.entries()) {
    const run = [1, 2, 4][i]
    say(`Run ${run}: ${ending.name}`)
    const did: string[] = []
    for (let n = 0; n < 20; n++) {
      const next = (await plansFor(net, run)).find((p) => p.ready && !p.done)
      if (!next || next.key === 'settle') break
      if (run === 2 && next.key === 'case') await onlyPay(3)
      if (i === 0) console.log(`\n> ${next.title} (${next.cost})\n${next.plan.map((l) => `    - ${l}`).join('\n')}`)
      await next.act()
      did.push(next.key)
      const same = (await plansFor(net, run)).find((p) => p.key === next.key)!
      check(same.done || next.key === 'fund' && !same.ready, `${next.key} is not done after it was done`)
    }
    check(did.includes('case'), `The case was not opened. Done: ${did.join(', ')}`)
    const before = { customer: await net.pub.getBalance({ address: addressOf('customer') }), garment: await net.pub.getBalance({ address: addressOf('garment') }) }
    const play = jurors(net, ending.votes)
    const mine = (await ordersOf(net))[run - 1]
    check(await net.pub.simulateContract({ account: addressOf('customer'), address: net.contracts().deal, abi: (await import('./net.ts')).dealAbi, functionName: 'settleByRuling', args: [mine.id] } as any).then(() => false, (e) => /NoRulingYet/.test(String(e))), 'Money could move before there is a ruling')
    check(await net.pub.simulateContract({ account: addressOf('customer'), address: net.contracts().deal, abi: (await import('./net.ts')).dealAbi, functionName: 'rule', args: [mine.order.disputeId, 2n] } as any).then(() => false, (e) => /NotAllowed/.test(String(e))), 'Somebody who is not the court could rule')
    let settledInAppeal = false
    for (let n = 0; n < 60; n++) {
      const moved = await push(net, run)
      if (moved) { console.log(`    ${moved}`); if (/money moved/.test(moved)) settledInAppeal = (await net.court('disputes', [mine.order.disputeId]))[3] === 3 }
      else if (!(await play(mine.order.disputeId))) break
    }
    const dispute = await net.court('disputes', [mine.order.disputeId])
    check(dispute[7], 'Kleros did not carry its ruling to our contract')
    check(settledInAppeal, 'The money did not move before the appeal hour was over')
    const got = { customer: await net.pub.getBalance({ address: addressOf('customer') }) - before.customer, garment: await net.pub.getBalance({ address: addressOf('garment') }) - before.garment }
    check(got.customer === parseEther(ending.buyer) && got.garment === parseEther(ending.shop), `The money went wrong: ${formatEther(got.customer)} and ${formatEther(got.garment)}`)
    const h = await history(net), r = h.runs[run - 1]
    check(r.state === 'settled' && r.ended?.toBuyer === xdai(parseEther(ending.buyer)) && r.case?.final && r.case.votes.map((v) => v.choice).join() === ending.votes.join(), `The history is wrong: ${JSON.stringify(r)}`)
    console.log(`    The buyer got ${xdai(got.customer)}, the shop got ${xdai(got.garment)}. ${h.happened.filter((x) => x.run === run).length} transactions in the history.`)
    if (run === 2) await giveBack(3)
  }
  say(`All three endings work on Kleros' real contract ${COURT}.`)
  for (const t of net.state().sent.filter((t) => t.run === 1 || t.run === null)) console.log(`    ${t.step.padEnd(22)} ${String(t.gas).padStart(9)} gas`)
  net.stop(); process.exit(0)
} catch (error) { console.error(error); net.stop(); process.exit(1) }
