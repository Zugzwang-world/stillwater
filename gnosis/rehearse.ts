// The whole real run on a copy of Gnosis, through the same steps a person clicks: three orders, three
// cases, and each of the three endings. It also tries what must not work.
//   node gnosis/rehearse.ts
import { formatEther, parseEther } from 'viem'
import { jurors, startCopy } from './copy.ts'
import { history } from './history.ts'
import { COURT, addressOf, xdai } from './net.ts'
import { ordersOf, plansFor, push } from './steps.ts'
import { rmSync } from 'node:fs'

const started = Date.now()
const check = (fine: unknown, problem: string) => { if (!fine) throw new Error(problem) }
const say = (words: string) => console.log(`\n${words}  [${((Date.now() - started) / 1000).toFixed(0)} s]`)
rmSync(new URL('.state/31337/', import.meta.url), { recursive: true, force: true })
const net = await startCopy(8630)
try {
  const endings = [
    { votes: [2, 2, 1], buyer: '2.75', shop: '0.00', name: 'the shirt does not match, and the buyer gets her money and the court fee back' },
    { votes: [1, 1, 1], buyer: '0.00', shop: '2.75', name: 'the shirt matches, and the shop is paid' },
    { votes: [0, 1, 2], buyer: '1.375', shop: '1.375', name: 'a tie, and the money is split' },
  ]
  for (const [i, ending] of endings.entries()) {
    const run = i + 1
    say(`Run ${run}: ${ending.name}`)
    const did: string[] = []
    for (let n = 0; n < 20; n++) {
      const next = (await plansFor(net, run)).find((p) => p.ready && !p.done)
      if (!next || next.key === 'settle') break
      if (i === 0) console.log(`\n> ${next.title} (${next.cost})\n${next.plan.map((l) => `    - ${l}`).join('\n')}`)
      await next.act()
      did.push(next.key)
      const same = (await plansFor(net, run)).find((p) => p.key === next.key)!
      check(same.done || next.key === 'fund' && !same.ready, `${next.key} is not done after it was done`)
    }
    check(did.includes('case'), `The case was not opened. Done: ${did.join(', ')}`)
    const before = { customer: await net.pub.getBalance({ address: addressOf('customer') }), garment: await net.pub.getBalance({ address: addressOf('garment') }) }
    const play = jurors(net, ending.votes)
    const mine = (await ordersOf(net))[i]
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
    const h = await history(net), r = h.runs[i]
    check(r.state === 'settled' && r.ended?.toBuyer === xdai(parseEther(ending.buyer)) && r.case?.final && r.case.votes.map((v) => v.choice).join() === ending.votes.join(), `The history is wrong: ${JSON.stringify(r)}`)
    console.log(`    The buyer got ${xdai(got.customer)}, the shop got ${xdai(got.garment)}. ${h.happened.filter((x) => x.run === run).length} transactions in the history.`)
  }
  say(`All three endings work on Kleros' real contract ${COURT}.`)
  for (const t of net.state().sent.filter((t) => t.run === 1 || t.run === null)) console.log(`    ${t.step.padEnd(22)} ${String(t.gas).padStart(9)} gas`)
  net.stop(); process.exit(0)
} catch (error) { console.error(error); net.stop(); process.exit(1) }
