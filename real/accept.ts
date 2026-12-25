// The losing side accepts the ruling, and the money moves at once. If the appeal time is over, the
// order is settled by the final ruling instead.
//   node real/accept.ts [order number, 1 or 2] [go]
import { Refused, addressOf, command, coreAbi, orderNumber, pick, usdc, type Role } from './shared.ts'
import { APPEAL, FINAL, OPENING, answers, caseOf, stands } from './kleros.ts'

await command(async (net, words) => {
  const slot = orderNumber(words)
  const s = net.stillwater()
  const { id, order } = await pick(net, slot)
  if (order.state === 4) return console.log(`Already done. Order ${slot} is settled.`)
  if (!order.disputeId) throw new Refused('This order has no case at Kleros.')
  const c = await caseOf(net, order)
  // All votes can be in with nobody having closed the voting yet. Our contract closes it then.
  const votesIn = c.period === OPENING && await net.pub.simulateContract({ account: addressOf('deployer'), address: c.core, abi: coreAbi, functionName: 'passPeriod', args: [c.id] }).then(() => true, () => false)
  if (c.period < APPEAL && !votesIn) throw new Refused(`There is no ruling yet. ${stands(c)}`)

  const final = c.period === FINAL
  // The side that lost accepts. When the jurors refused to rule, both give up half, so both accept.
  const losers: Role[] = c.ruling === 1 ? ['customer'] : c.ruling === 2 ? ['garment'] : ['customer', 'garment']
  const who = final ? 'deployer' : losers[0]
  const go = await net.plan(who, [
    `the ruling: ${answers[c.ruling]}`,
    final ? 'the time to appeal is over, so settle the order by the final ruling' : `${losers.map((r) => `the ${r} wallet`).join(' and ')} accept${losers.length > 1 ? '' : 's'} it. After that nobody can appeal for this order`,
    `the contract pays out the ${usdc(order.amount)} it holds`,
  ], final ? ['settleByRuling'] : losers.map(() => 'acceptRuling'))
  if (!go) return
  if (final) await s.deal.send(addressOf('deployer'), 'settleByRuling', [id])
  else for (const role of losers) await s.deal.send(addressOf(role), 'acceptRuling', [id])
  console.log(`\nOrder ${slot} is settled: ${answers[c.ruling]}.`)
})
